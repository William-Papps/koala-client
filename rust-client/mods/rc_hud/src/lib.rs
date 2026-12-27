//! Rust Client HUD: the boxes Horizon doesn't have yet, in one set of colours.
//!
//! It reads the player's own data and draws. It never moves the player, clicks, changes timing or
//! sends anything to a server.
mod layout;
mod names;
mod search;
mod settings;
mod theme;
mod timer;

use std::sync::{Mutex, MutexGuard, PoisonError};

use mod_api::client::hud_layout::PoseOp;
use mod_api::{
    ClientHost, ClientPlayerLoggingInEvent, ClientPlayerLoggingOutEvent, ClientSidebar, ClientTickPostEvent,
    DrawContext, Flow, GuiDraw, GuiLayerPreEvent, Hand, Hooks, Identifier, ItemKey, ItemStack, Registrar,
    RegistrationContext, RenderGuiPostEvent, ScreenCharTypedPreEvent, ScreenClosingEvent,
    ScreenKeyPressedPreEvent, ScreenRenderForegroundEvent, SettingChangedEvent, TabListLatencyDrawEvent,
    TabListLatencyWidthEvent, TabListPlayersEvent, Text,
};

use search::Search;
use settings::{Config, ID, ITEMS, Sidebar};
use theme::{Theme, argb, opaque};

/// A line's height and the space round a box's contents, in GUI pixels.
const LINE: f32 = 10.0;
const PAD: f32 = 3.0;
/// The coloured bar on a box's left edge.
const BAR: f32 = 1.0;
/// An item icon in the counter, and its row's height.
const ICON: f32 = 16.0;
/// GLFW's bit for Control.
const CONTROL: u32 = 2;
/// The room a ping needs in the player list.
const PING_WIDTH: i32 = 40;
/// What stands in for your name while it is hidden.
const ALIAS: &str = "You";

/// The scoreboard, laid out once each time the server changes it.
#[derive(Debug, Default)]
struct Board {
    source: Option<ClientSidebar>,
    /// Text with its place, from the box's own top left.
    draws: Vec<GuiDraw>,
    size: [f32; 2],
}

#[derive(Debug, Default)]
struct State {
    /// None until read, and again when a setting changes.
    config: Option<Config>,
    /// `millis` when this server or world was joined.
    joined: Option<u64>,
    /// The timer's text and the second it is for.
    clock: (u64, String),
    keys: Option<[Option<ItemKey>; ITEMS.len()]>,
    counts: Vec<(ItemKey, String)>,
    alerts: Vec<&'static str>,
    board: Board,
    search: Search,
    /// Whether each slot of the open container matches the search; None for an empty slot.
    found: Vec<Option<bool>>,
}

#[derive(Default)]
struct RcHud {
    state: Mutex<State>,
}

impl RcHud {
    fn state(&self) -> MutexGuard<'_, State> {
        self.state.lock().unwrap_or_else(PoisonError::into_inner)
    }
}

impl State {
    fn config(&mut self, host: &dyn ClientHost) -> Config {
        self.config.get_or_insert_with(|| Config::read(host)).clone()
    }

    /// Brings everything that is drawn up to date, once a tick.
    fn refresh(&mut self, host: &dyn ClientHost) {
        let config = self.config(host);
        let now = host.millis();
        let joined = *self.joined.get_or_insert(now);
        let played = now.saturating_sub(joined);
        if self.clock.1.is_empty() || self.clock.0 != played / 1000 {
            self.clock = (played / 1000, timer::format(played));
        }

        let keys = *self
            .keys
            .get_or_insert_with(|| ITEMS.map(|(_, id, _)| host.item_key(&Identifier::parse(id).ok()?)));
        self.counts.clear();
        self.alerts.clear();
        let held = Hand::BOTH.map(|hand| host.local_held_stack(hand));
        if config.items.is_some() || config.totem {
            let mut stacks: Vec<ItemStack> =
                host.local_inventory().unwrap_or_default().into_iter().flatten().collect();
            let [_, off] = &held;
            stacks.extend(off.clone());
            let count = |key: ItemKey| -> u32 {
                stacks.iter().filter(|s| s.item() == key).map(ItemStack::count).sum()
            };
            if config.items.is_some() {
                self.counts = keys
                    .iter()
                    .zip(config.counted)
                    .filter_map(|(key, on)| key.filter(|_| on))
                    .map(|key| (key, count(key).to_string()))
                    .collect();
            }
            if let (true, Some(totem)) = (config.totem, keys[0]) {
                let holding = held.iter().flatten().any(|s| s.item() == totem);
                if !holding && count(totem) > 0 {
                    self.alerts.push("rc_hud.alert.totem");
                }
            }
        }
        if let (Some(limit), Some(player)) = (config.low_health, host.local_player()) {
            let health = host.living(player.entity()).and_then(|me| me.health(host)).unwrap_or(f32::MAX);
            if health > 0.0 && health <= limit {
                self.alerts.insert(0, "rc_hud.alert.health");
            }
        }
        self.refresh_board(host, &config);
        self.refresh_search(host);
    }

    fn refresh_search(&mut self, host: &dyn ClientHost) {
        self.found.clear();
        if !self.search.filtering() {
            return;
        }
        let Some(menu) = host.screen_menu() else { return };
        for slot in 0..menu.slot_count(host).unwrap_or(0) {
            let stack = menu.slot(host, slot).flatten();
            self.found.push(stack.map(|stack| self.search.matches(&host.hover_name(&stack))));
        }
    }

    fn refresh_board(&mut self, host: &dyn ClientHost, config: &Config) {
        if config.sidebar != Sidebar::Themed {
            self.board = Board::default();
            return;
        }
        let source = host.client_session().client_sidebar();
        if source == self.board.source {
            return;
        }
        self.board = Board::default();
        let Some(sidebar) = &source else { return };
        let name = config.hide_name.then(|| host.local_player()?.name(host)).flatten();
        let shown = |text: &Text| {
            let mut text = text.clone();
            if let Some(name) = &name {
                names::replace_in(&mut text, name, ALIAS);
            }
            text
        };
        let width = |text: &Text| host.text_width(text).unwrap_or(0);
        let title = shown(&sidebar.title);
        let rows: Vec<_> = sidebar
            .lines
            .iter()
            .map(|line| {
                let text = shown(&line.name);
                let score = config.sidebar_numbers.then(|| (line.score.clone(), width(&line.score)));
                let wide = width(&text) + score.as_ref().map_or(0, |(_, w)| w + 8);
                (text, score, wide)
            })
            .collect();
        let inner = rows.iter().map(|r| r.2).max().unwrap_or(0).max(width(&title));
        let (left, top) = ((BAR + PAD) as i32, PAD as i32);
        let theme = config.theme;
        let text = |text: Text, x: i32, y: i32, rgb: u32| GuiDraw::Text {
            text,
            x,
            y,
            color: opaque(rgb),
            shadow: config.shadow,
        };
        let title_x = left + (inner - width(&title)) / 2;
        self.board.draws.push(text(title, title_x, top, theme.accent));
        let mut y = top + LINE as i32 + 2;
        for (name, score, _) in rows {
            self.board.draws.push(text(name, left, y, theme.text));
            if let Some((score, w)) = score {
                self.board.draws.push(text(score, left + inner - w, y, theme.muted));
            }
            y += LINE as i32;
        }
        self.board.size = [inner as f32 + BAR + 2.0 * PAD, y as f32 + PAD - 1.0];
        self.board.source = source;
    }
}

/// A box in the theme's colours, its contents starting `BAR + PAD` in and `PAD` down.
fn panel(draw: &mut dyn DrawContext, theme: &Theme, opacity: f32, [x, y]: [f32; 2], [w, h]: [f32; 2]) {
    if opacity > 0.0 {
        draw.fill([x, y, w, h], argb(theme.panel, opacity));
        draw.fill([x, y, BAR, h], argb(theme.accent, opacity));
    }
}

/// One line of text in a box of its own.
fn label(draw: &mut dyn DrawContext, config: &Config, line: &str, at: [f64; 2], rgb: u32, down: f32) {
    let scale = config.scale;
    let size = [(draw.text_width(line) + BAR + 2.0 * PAD) * scale, (LINE - 1.0 + 2.0 * PAD) * scale];
    let [x, y] = layout::place(draw.size(), size, at);
    let y = y + down * (size[1] + 2.0);
    panel(draw, &config.theme, config.opacity, [x, y], size);
    let start = [x + (BAR + PAD) * scale, y + PAD * scale];
    draw.text_scaled(line, start, opaque(rgb), config.shadow, scale);
}

#[mod_api::horizon_mod]
impl Hooks for RcHud {
    fn register(&self, r: &mut dyn Registrar, _: &RegistrationContext) {
        for built in settings::declare().build() {
            let key = built.spec.key.clone();
            // The tests check every setting, so a refusal here means the game's rules changed.
            if r.register_setting(built.spec).is_ok()
                && let Some(category) = built.category
            {
                let _ = r.categorize_setting(&key, &category);
            }
        }
    }

    fn setting_changed(&self, _: &mut dyn ClientHost, _: &mut SettingChangedEvent<'_>) {
        let mut state = self.state();
        state.config = None;
        state.board = Board::default();
    }

    fn client_player_logging_in(&self, host: &mut dyn ClientHost, _: &mut ClientPlayerLoggingInEvent) {
        *self.state() = State { joined: Some(host.millis()), ..State::default() };
    }

    fn client_player_logging_out(&self, _: &mut dyn ClientHost, _: &mut ClientPlayerLoggingOutEvent) {
        *self.state() = State::default();
    }

    fn client_tick_post(&self, host: &mut dyn ClientHost, _: &mut ClientTickPostEvent) {
        let host = &*host;
        if host.on(ID) && host.local_player().is_some() {
            self.state().refresh(host);
        }
    }

    fn render_gui_post(&self, host: &dyn ClientHost, event: &mut RenderGuiPostEvent<'_>) {
        if !host.on(ID) || host.debug_overlay_visible() {
            return;
        }
        let mut state = self.state();
        if state.joined.is_none() {
            return;
        }
        let config = state.config(host);
        let draw = &mut *event.draw;
        if let (Some(at), false) = (config.timer, state.clock.1.is_empty()) {
            label(draw, &config, &state.clock.1, at, config.theme.text, 0.0);
        }
        if let (Some(at), false) = (config.items, state.counts.is_empty()) {
            let scale = config.scale;
            let widest = state.counts.iter().map(|(_, n)| draw.text_width(n)).fold(0.0, f32::max);
            let size = [
                (BAR + 3.0 * PAD + ICON + widest) * scale,
                (ICON * state.counts.len() as f32 + 2.0 * PAD) * scale,
            ];
            let [x, y] = layout::place(draw.size(), size, at);
            panel(draw, &config.theme, config.opacity, [x, y], size);
            for (row, (key, count)) in state.counts.iter().enumerate() {
                let top = y + (PAD + ICON * row as f32) * scale;
                let left = x + (BAR + PAD) * scale;
                draw.item(*key, [left, top], ICON * scale);
                let rgb = if count == "0" { config.theme.muted } else { config.theme.text };
                let text_at = [left + (ICON + PAD) * scale, top + 4.0 * scale];
                draw.text_scaled(count, text_at, opaque(rgb), config.shadow, scale);
            }
        }
        for (row, key) in state.alerts.iter().enumerate() {
            let line = host.translate(key).unwrap_or_else(|| (*key).to_owned());
            label(draw, &config, &line, config.alerts_at, config.theme.warn, row as f32);
        }
        if !state.board.draws.is_empty() {
            let scale = config.scale;
            let size = state.board.size.map(|v| v * scale);
            let at = layout::place(draw.size(), size, config.sidebar_at);
            panel(draw, &config.theme, config.opacity, at, size);
            let mut ops = Vec::with_capacity(state.board.draws.len() + 2);
            ops.push(GuiDraw::Push(vec![PoseOp::Translate(at[0], at[1]), PoseOp::Scale(scale, scale)]));
            ops.extend(state.board.draws.iter().cloned());
            ops.push(GuiDraw::Pop);
            let _ = draw.gui_paint(&ops);
        }
    }

    /// Hides Minecraft's own scoreboard while the themed one shows, and what you chose to hide.
    fn gui_layer_pre(&self, host: &dyn ClientHost, event: &mut GuiLayerPreEvent<'_>) -> Flow {
        let sidebar = event.layer == "minecraft:scoreboard_sidebar";
        if !sidebar && event.layer != "minecraft:boss_overlay" || !host.on(ID) {
            return Flow::Continue;
        }
        let config = self.state().config(host);
        let hide = if sidebar { config.sidebar != Sidebar::Vanilla } else { config.hide_boss_bar };
        if hide { Flow::Cancel } else { Flow::Continue }
    }

    fn tab_list_latency_width(&self, host: &dyn ClientHost, event: &mut TabListLatencyWidthEvent) {
        if host.on(ID) && self.state().config(host).ping_numbers {
            event.width = event.width.max(PING_WIDTH);
        }
    }

    fn tab_list_latency_draw(&self, host: &dyn ClientHost, event: &mut TabListLatencyDrawEvent<'_>) -> Flow {
        if !host.on(ID) || event.latency_ms < 0 {
            return Flow::Continue;
        }
        let config = self.state().config(host);
        let [left, top, right, _] = event.bounds;
        let line = format!("{} ms", event.latency_ms);
        let width = event.draw.text_width(&line);
        // Too narrow for the number: keep the usual bars.
        if !config.ping_numbers || width > (right - left) as f32 {
            return Flow::Continue;
        }
        let rgb = if event.latency_ms >= 150 { config.theme.warn } else { config.theme.text };
        event.draw.text(&line, [right as f32 - width, top as f32], opaque(rgb), config.shadow);
        Flow::Cancel
    }

    /// Hide my name: your own row leaves the player list on your screen.
    fn tab_list_players(&self, host: &dyn ClientHost, event: &mut TabListPlayersEvent<'_>) {
        if !host.on(ID) || !self.state().config(host).hide_name {
            return;
        }
        if let Some(me) = host.local_player().map(|p| p.uuid()) {
            event.entries.retain(|entry| entry.player.uuid != me);
        }
    }

    /// Ctrl+F in a container opens the search box. While it is open, keys go to it and not to the
    /// container, so typing "e" doesn't close your inventory.
    fn screen_key_pressed_pre(
        &self,
        host: &dyn ClientHost,
        event: &mut ScreenKeyPressedPreEvent<'_>,
    ) -> Flow {
        if !host.on(ID) || host.screen_menu().is_none() {
            return Flow::Continue;
        }
        let mut state = self.state();
        if !state.config(host).search {
            return Flow::Continue;
        }
        if event.key == "key.keyboard.f" && event.modifiers & CONTROL != 0 {
            if !event.repeat {
                state.search.typing = !state.search.typing;
            }
            return Flow::Cancel;
        }
        if !state.search.typing {
            return Flow::Continue;
        }
        match event.key {
            "key.keyboard.backspace" => state.search.backspace(),
            "key.keyboard.escape" => state.search.close(),
            "key.keyboard.enter" | "key.keyboard.keypad.enter" => state.search.typing = false,
            _ => {}
        }
        Flow::Cancel
    }

    fn screen_char_typed_pre(&self, host: &dyn ClientHost, event: &mut ScreenCharTypedPreEvent<'_>) -> Flow {
        let mut state = self.state();
        if !state.search.typing || !host.on(ID) || host.screen_menu().is_none() {
            return Flow::Continue;
        }
        state.search.push(event.c);
        Flow::Cancel
    }

    fn screen_closing(&self, _: &dyn ClientHost, _: &mut ScreenClosingEvent<'_>) {
        self.state().search.close();
    }

    /// Greys out what doesn't match, outlines what does, and shows what was typed.
    fn screen_render_foreground(&self, host: &dyn ClientHost, event: &mut ScreenRenderForegroundEvent<'_>) {
        let mut state = self.state();
        if !state.search.typing && !state.search.filtering() || !host.on(ID) {
            return;
        }
        let config = state.config(host);
        if let Some(boxes) = host.screen_menu().and_then(|menu| menu.slot_boxes(host)) {
            for (at, found) in boxes.iter().zip(&state.found) {
                let (Some([x, y, w, h]), Some(found)) = (*at, *found) else { continue };
                if !found {
                    event.draw.fill([x, y, w, h], argb(config.theme.panel, 0.75));
                    continue;
                }
                let line = opaque(config.theme.accent);
                for edge in
                    [[x, y, w, 1.0], [x, y + h - 1.0, w, 1.0], [x, y, 1.0, h], [x + w - 1.0, y, 1.0, h]]
                {
                    event.draw.fill(edge, line);
                }
            }
        }
        let cursor = if state.search.typing && (host.millis() / 500).is_multiple_of(2) { "_" } else { "" };
        let prompt = host.translate("rc_hud.search.prompt").unwrap_or_default();
        let line = format!("{prompt} {}{cursor}", state.search.query());
        let [x, y, w, _] = event.screen.rect;
        let size = [w.max(120.0), LINE - 1.0 + 2.0 * PAD];
        let at = [x, (y - size[1] - 2.0).max(0.0)];
        panel(event.draw, &config.theme, 1.0, at, size);
        event.draw.text(&line, [x + BAR + PAD, at[1] + PAD], opaque(config.theme.text), config.shadow);
    }
}

#[cfg(test)]
mod tests {
    #[test]
    fn every_line_the_mod_draws_has_english_text() {
        let lang = include_str!("../assets/rc_hud/lang/en_us.json");
        for key in ["rc_hud.alert.health", "rc_hud.alert.totem", "rc_hud.search.prompt"] {
            assert!(lang.contains(&format!("\"{key}\":")), "no text for {key}");
        }
    }
}
