//! The settings page (Options > Mods > Rust Client HUD > Config) and the values read from it.
use mod_api::{ClientHost, SettingSpecBuilder};

use crate::theme::{THEMES, Theme};

/// The mod's id: its settings folder and its assets' namespace.
pub const ID: &str = "rc_hud";
/// How solid the boxes are before you change it, in percent.
pub const DEFAULT_OPACITY: f64 = 80.0;

/// The items the counter can show: the setting's name, the item, and whether it starts on.
pub const ITEMS: [(&str, &str, bool); 12] = [
    ("totem", "minecraft:totem_of_undying", true),
    ("golden_apple", "minecraft:golden_apple", true),
    ("enchanted_golden_apple", "minecraft:enchanted_golden_apple", false),
    ("ender_pearl", "minecraft:ender_pearl", true),
    ("arrow", "minecraft:arrow", false),
    ("firework_rocket", "minecraft:firework_rocket", false),
    ("experience_bottle", "minecraft:experience_bottle", false),
    ("end_crystal", "minecraft:end_crystal", false),
    ("obsidian", "minecraft:obsidian", false),
    ("cobweb", "minecraft:cobweb", false),
    ("cooked_beef", "minecraft:cooked_beef", false),
    ("torch", "minecraft:torch", false),
];

/// What happens to the server's scoreboard.
#[derive(Clone, Copy, Debug, Default, PartialEq, Eq)]
pub enum Sidebar {
    /// Minecraft draws it as usual.
    #[default]
    Vanilla,
    Themed,
    Hidden,
}

pub const SIDEBARS: [(Sidebar, &str); 3] =
    [(Sidebar::Vanilla, "vanilla"), (Sidebar::Themed, "themed"), (Sidebar::Hidden, "hidden")];

/// Every setting, in the order the page shows them.
pub fn declare() -> SettingSpecBuilder {
    let mut b = SettingSpecBuilder::new(ID);
    let place = |b: &mut SettingSpecBuilder, x: f64, y: f64| {
        b.range("x", 0.0, 100.0, 1.0, x);
        b.range("y", 0.0, 100.0, 1.0, y);
    };
    b.group("look", |b| {
        b.choice("theme", THEMES.map(|t| format!("rc_hud.theme.{}", t.key)), 0);
        b.range("opacity", 0.0, 100.0, 5.0, DEFAULT_OPACITY);
        b.range("scale", 0.5, 2.0, 0.1, 1.0);
        b.toggle("shadow", true);
    });
    b.group("timer", |b| {
        b.toggle("on", true);
        place(b, 100.0, 100.0);
    });
    b.group("items", |b| {
        b.toggle("on", true);
        place(b, 100.0, 88.0);
        for (name, _, on) in ITEMS {
            b.toggle(name, on);
        }
    });
    b.group("alerts", |b| {
        b.toggle("health", true);
        b.range("hearts", 1.0, 10.0, 0.5, 3.0);
        b.toggle("totem", false);
        place(b, 50.0, 62.0);
    });
    b.group("sidebar", |b| {
        b.choice("mode", SIDEBARS.map(|(_, name)| format!("rc_hud.sidebar.{name}")), 0);
        b.toggle("numbers", false);
        place(b, 100.0, 40.0);
    });
    b.group("lists", |b| {
        b.toggle("hide_boss_bar", false);
        b.toggle("ping_numbers", true);
    });
    b.group("privacy", |b| {
        b.toggle("hide_name", false);
    });
    b.group("search", |b| {
        b.toggle("on", true);
    });
    b
}

/// The values the boxes are drawn with, read when a setting changes and not every frame.
#[derive(Clone, Debug)]
pub struct Config {
    pub theme: Theme,
    pub opacity: f32,
    pub scale: f32,
    pub shadow: bool,
    pub timer: Option<[f64; 2]>,
    pub items: Option<[f64; 2]>,
    /// Which of [`ITEMS`] are counted.
    pub counted: [bool; ITEMS.len()],
    pub low_health: Option<f32>,
    pub totem: bool,
    pub alerts_at: [f64; 2],
    pub sidebar: Sidebar,
    pub sidebar_numbers: bool,
    pub sidebar_at: [f64; 2],
    pub hide_boss_bar: bool,
    pub ping_numbers: bool,
    pub hide_name: bool,
    pub search: bool,
}

impl Config {
    pub fn read(host: &dyn ClientHost) -> Self {
        let on = |key: &str| host.setting_bool(key).unwrap_or(false);
        let number = |key: &str, or: f64| host.setting_f64(key).unwrap_or(or);
        let pick = |key: &str| host.setting_choice(key).unwrap_or(0) as usize;
        let at = |group: &str| [number(&format!("{group}.x"), 0.0), number(&format!("{group}.y"), 0.0)];
        Self {
            theme: THEMES[pick("look.theme").min(THEMES.len() - 1)],
            opacity: number("look.opacity", DEFAULT_OPACITY) as f32 / 100.0,
            scale: number("look.scale", 1.0) as f32,
            shadow: on("look.shadow"),
            timer: on("timer.on").then(|| at("timer")),
            items: on("items.on").then(|| at("items")),
            counted: ITEMS.map(|(name, ..)| on(&format!("items.{name}"))),
            // Settings are in hearts and the game counts half hearts.
            low_health: on("alerts.health").then(|| number("alerts.hearts", 3.0) as f32 * 2.0),
            totem: on("alerts.totem"),
            alerts_at: at("alerts"),
            sidebar: SIDEBARS[pick("sidebar.mode").min(SIDEBARS.len() - 1)].0,
            sidebar_numbers: on("sidebar.numbers"),
            sidebar_at: at("sidebar"),
            hide_boss_bar: on("lists.hide_boss_bar"),
            ping_numbers: on("lists.ping_numbers"),
            hide_name: on("privacy.hide_name"),
            search: on("search.on"),
        }
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use mod_api::SettingKind;
    use std::collections::HashSet;

    const LANG: &str = include_str!("../assets/rc_hud/lang/en_us.json");

    #[test]
    fn the_game_takes_every_setting_and_no_key_repeats() {
        let mut seen = HashSet::new();
        for built in declare().build() {
            assert_eq!(built.spec.check(), Ok(()), "{}", built.spec.key);
            assert!(seen.insert(built.spec.key.clone()), "{} twice", built.spec.key);
        }
        assert!(seen.len() > 30, "only {} settings", seen.len());
    }

    #[test]
    fn every_label_on_the_page_has_english_text() {
        let mut keys = Vec::new();
        for built in declare().build() {
            keys.push(built.spec.label.clone());
            keys.extend(built.spec.tooltip.clone());
            keys.extend(built.category.clone());
            if let SettingKind::Choice { options, .. } = &built.spec.kind {
                keys.extend(options.iter().cloned());
            }
        }
        for key in keys {
            assert!(LANG.contains(&format!("\"{key}\":")), "no text for {key}");
        }
    }
}
