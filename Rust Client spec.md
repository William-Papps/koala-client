# Rust Client: build spec

*Version 1.2, 27 December 2026. "Rust Client" is a private working name.*

> **Out of date.** You later chose your own copy of Horizon, named Koala Client. See `README.md`. The research and server rules here still apply.

**How to use this document.** Give the whole file to your AI coding agent and ask it to do one milestone at a time, starting with Milestone 1. Don't start the next milestone until every "done when" check passes.

**Changed on 27 December 2026:** you chose to build first and measure later. The mod, theme and setup files are in `rust-client/`, so parts of milestones 2 to 9 are already written. Milestone 1 can be run at any time, and Horizon's speed on your PC stays unknown until then.

**How sure each statement is:**

- **Confirmed**: read at the source. This includes "Horizon's documentation says so". Nothing here has been installed or run yet.
- **Claim**: a project describing its own results.
- **Estimate**: a judgement made for this spec.

**Words used often**

| Word | Meaning |
|---|---|
| Vanilla | Unmodified Minecraft |
| Horizon | An existing free rewrite of Minecraft 26.4.1 in Rust |
| Sodium | The main free speed mod for Java Minecraft. Fabric is the tool that loads it |
| 1% low | FPS during the worst 1% of frames. You feel a low value as stutter |
| WebAssembly mod | A small program Horizon runs in a sandbox, so it can't touch the rest of your PC |
| Native mod | Rust code compiled into the game. It can do anything a normal program can |
| Instance | A separate game folder with its own settings, mods and packs |
| Nightly | A new Horizon build, published almost every day |

### Rules for the coding agent

1. Work on one milestone at a time. Finish with its "done when" list, marking each check as passed, failed or not tested. Never report an untested check as passed.
2. The user has little coding experience. Explain in plain words, and give checks they can do by playing.
3. **No Mojang material.** Never add Minecraft code, textures, sounds or data files to this project. Never open, copy or translate decompiled game code, including the copies Horizon's own developer tools can create.
4. **No copying from Lunar or Doki.** Recreate features from how they behave. Draw original art.
5. **No cheats.** No kill aura, reach, x-ray, aim help, auto-clicking, entity radar, or anything that hides from anti-cheat. Refuse even if a later request asks for it.
6. **Draw and read only.** The project's own mods may draw on the screen and read the player's own data. They must not change movement, attacks, timing or messages sent to a server.
7. Prefer a setting that already exists, then an existing reviewed mod, then a WebAssembly mod. Write a native mod only if the user agrees after hearing why.
8. Before promising a feature, check that the Horizon functions it needs exist and are not marked `Not on wasm`. If one is missing, stop and say so.
9. Ask the user before installing software, signing in, joining a server they don't own, or publishing anything.
10. Never test on a public server by yourself. Horizon has a control interface for AI agents. Use it only in singleplayer or on the local test server.
11. Record every source of an idea or a piece of code in `docs/sources.md`.

---

## 1. Summary and recommended route

Build Rust Client as a **curated setup on top of official Horizon**: a set of saved settings, a few reviewed mods, one small mod of your own called `rc_hud`, and an original rusty theme. First, prove on your PC that Horizon beats the best Java setup. If it doesn't, build a normal Fabric mod on Sodium instead.

**Why this route**

- **Most of the work already exists.** By Horizon's documentation, 38 of your 64 features are built in and 8 more exist as mods. That is more than the 24 my research report counted, because I have now read its launcher, graphics and mod pages too.
- **Lower RAM is the most dependable gain.** Horizon used 40–47% less than Java with speed mods in the two tests that compared them (one is its own claim, one is independent).
- **You avoid Mojang's login approval**, which your own launcher or a changed copy of Horizon would need.
- **Horizon's team follows new Minecraft versions**, so you don't have to.

**Why test first**

- **20x is not possible.** That would be 2,000–4,800 FPS. A fair goal is about 1.2–1.5x the 100–240 FPS you reported (estimate).
- **Horizon might be slower than the best Java setup.** Its published lead is over Java on the older OpenGL graphics system. In two separate tests, Sodium ran about 1.8x faster on the newer Vulkan system.
- **Servers may flag it.** Fixes for anti-cheat problems were still landing on 24 and 26 December.

---

## 2. Confirmed requirements

| Topic | Decision |
|---|---|
| Goal | FPS and smoothness first. Stutter, low FPS, input delay and RAM all matter |
| PC | Ryzen 5 3600, RTX 2060 6 GB, 32 GB RAM, Windows 11, 2560x1440 at about 240 Hz |
| Today | Lunar Client 26.2, 100–240 FPS, 9–16 chunks. These are your own figures and won't be measured |
| Test comparison | Horizon against Java with Sodium. Lunar is not part of the test, by your choice |
| Game version | Minecraft: Java Edition 26.4.1 |
| Play style | PvP, survival, minigames and singleplayer, on public survival servers with no fixed list |
| Account | Your own Microsoft account that owns the game |
| Add-ons | A Lunar-style preset, plus Horizon's mod system for anything extra |
| Packs | Server packs, your own packs, and shader packs that are off by default |
| Look | Clean, modern and dark, with a rusty theme and several colour presets |
| Audience | You first, possibly public later |
| Your time and budget | 20+ hours a week, little coding experience, no extra spending |

### Out of scope

| Left out | Reason |
|---|---|
| A client written from scratch, or on wgpu-mc | Repeats Horizon's work, or relies on a stalled project |
| Your own launcher or login | Needs Mojang's approval |
| Automatic conversion of Fabric mods | Code mods can't be converted automatically. **Closest option:** Horizon's launcher says it can carry over Java mods that contain only data and assets, and it has an AI guide for rewriting others one at a time |
| Large Java modpacks | Use a normal Java launcher for these |
| Custom capes | Dropped, as agreed. Official Minecraft capes are fine |
| Freelook | Several servers ban it, and Horizon leaves it out on purpose |
| Seeing which server friends are on | Needs an online service and raises privacy issues |
| Replay, motion blur, item physics, auto-reconnect, hats, wings, auras, trails, direct messages, party invites, voice chat | You marked these as skip |
| Speeding up Horizon's renderer | Mods can't do this properly. Report problems to Horizon instead |

---

## 3. Performance targets

All targets are **estimates** until Milestone 1 replaces them with your real numbers. No published test uses your exact PC.

### Pass mark for Horizon

Horizon must meet all four on **two different days**:

1. At least **20% higher average FPS**, or **30% better 1% lows**, than the best Java setup in the walking and flying scenes at your normal render distance.
2. No more than 5% worse than the best Java setup on the other measure, or in the crowd scene.
3. Clearly lower RAM: at least 25% less private working set.
4. No unexplained kicks or pull-backs over several hours on a server that allows it.

These marks are my judgement, not an industry standard. Two days are needed because Horizon's own 1% lows moved by about 50% between two of its test sessions.

### Targets for the finished setup

| Measure | Target | How to measure |
|---|---|---|
| Average FPS, 12–16 chunks | 240 | PresentMon, 60 seconds, middle of 5 runs |
| 1% low, 12–16 chunks | Above 120 | Same recording, same formula for every client |
| Average FPS, 32 chunks | 120 or more | Same |
| Crowd scene | No worse than the best Java setup | Local test world, 100 mobs and 50 named armour stands |
| Long freezes | None over 100 ms after warm-up | Slowest frame in each recording |
| RAM at 12–16 chunks | 1.7 GB or less | Task Manager, private working set |
| Reserved RAM | Record only | Task Manager, commit size |
| Video memory | Under 5 GB of your 6 GB | Task Manager, dedicated GPU memory |
| Click-to-screen delay | No worse than the best Java setup | PresentMon's `MsClickToPhotonLatency` |
| Cost of all added mods | 5% or less | Same scene with mods on and off |

Three limits to know about:

- **The test can't show whether Horizon beats Lunar.** It only compares Horizon with Sodium. In ClientBench's crowd scene, Lunar averaged 314 FPS and the Sodium pack 188, so Horizon could beat Sodium in crowds and still be slower than Lunar.
- **240 FPS in every crowded hub is not a promise.** Nothing I found supports it.
- **PresentMon's click delay is a software figure.** It is good for comparing clients, but it doesn't include all of your mouse's and monitor's own delay.

### Fair-test rules

- Use one local world, one resolution (2560x1440 fullscreen), and the same render distance, field of view and resource pack.
- Turn off VSync, G-Sync, FPS caps, shaders, distant terrain and frame generation.
- Measure from outside the game. In-game FPS counters may calculate things differently.
- Do one throwaway run, then five recorded runs. Rotate the order of the clients.
- Treat differences of 5% or less as a tie.
- Write down each client's version, graphics system (Vulkan or OpenGL), driver version and date.

---

## 4. Architecture

### Parts

| Part | What it is | Made by |
|---|---|---|
| Horizon launcher | Login, instances, mods, updates, accounts | Horizon |
| Horizon game | Drawing, networking, movement, singleplayer | Horizon |
| Reviewed mods | Zoom, waypoints and similar | Mod authors |
| **Setups** | Three instances with saved settings: Public, Everything, Shaders | You |
| **`rc_hud`** | One WebAssembly mod for the missing features | You |
| **`rc_theme`** | One resource pack with original button art and backgrounds | You |
| **Test kit** | Local server, data pack and capture script | You |

`rc_hud` is a single mod on purpose. One mod means one settings page, one build and one thing to update.

**Why instances and not one big menu?** Horizon's launcher gives each instance its own options, packs and mods. That covers your settings profiles, and it keeps features that some servers ban completely out of the setup you use there.

### Data flow

```text
 Server ──packets──▶ Horizon game ──▶ world, inventory, sidebar, health
                          │
                          │ read-only data, through Horizon's mod functions
                          ▼
                       rc_hud ──▶ text and boxes ──▶ Horizon draws the frame
                          ▲
                          │
              its settings page (Options > Mods) and colour preset

 rc_hud never sends anything to the server.
```

### Inside `rc_hud`

| Module | Job |
|---|---|
| `theme` | Colour presets used by every other module |
| `layout` | Position and size of each box |
| `timer` | Session timer |
| `items` | Counts for items you choose |
| `sidebar` | Hide, move or simplify the scoreboard |
| `bars` | Boss bar and player list options |
| `names` | Hide my name, and name tag style |
| `alerts` | Your own low health and totem count |
| `search` | Highlight matching items in an open container |

### Threading

- Horizon already uses separate threads for building chunks and optional culling (skipping hidden things). Don't change this.
- WebAssembly mods can't create threads. Horizon limits their time and memory, and switches off a mod that goes over.
- Drawing functions run every frame, and a frame at 240 Hz lasts 4.17 ms. So `rc_hud` must keep finished text and rebuild it only when the value changes.
- No file access, network access or long searches while drawing. Update timers and counts once per game tick (20 times a second) or less.

### Exact tools and libraries

**For `rc_hud`**

| Item | Version | Licence |
|---|---|---|
| Rust compiler | 1.99.1, pinned by Horizon's 25 December mod kit. The mod tool needs 1.95 or newer | MIT or Apache-2.0 |
| `cargo-horizon-mod` (build tool) | From Horizon's repository, at the commit of your chosen build | LGPL-3.0-or-later |
| `horizon-mod-api` | 0.1.0, mod API 0.2, supplied by the mod kit | LGPL-3.0-or-later |
| `serde` | 1 (comes with the API) | MIT or Apache-2.0 |
| `serde_json` | 1.0.151 (comes with the API) | MIT or Apache-2.0 |
| `log` | 0.4 (comes with the API) | MIT or Apache-2.0 |
| `bytemuck` | 1.24 (comes with the API) | Zlib, Apache-2.0 or MIT |
| `glam` | 0.30 (comes with the API) | MIT or Apache-2.0 |

Add no other libraries without a written reason. **Never** get `horizon-mod-api` from crates.io, Rust's public library site. Horizon's documentation warns that anyone could publish something under that name there.

Newest mod kit seen: build `0342a42bd8279d6d5ba4b06ef6f3271b797f5667`, 25 December 2026. Check for a newer one at Milestone 4, then keep that build fixed until you choose to update.

**Already inside Horizon, listed for information only**

| Item | Version | Licence |
|---|---|---|
| `wgpu` (graphics) | 31.0.1, with Horizon's own changes | MIT or Apache-2.0 |
| `wasmtime` (sandbox) | 50.0.4 | Apache-2.0 with LLVM exception |
| `winit` (window and input) | 0.30.13 | Apache-2.0 |

### Project folder

```text
rust-client/
  AGENTS.md            the agent rules from this spec
  mods/rc_hud/         your mod
  packs/rc_theme/      your theme
  setups/              notes and saved settings for each instance
  tests/bench/         local server data pack, capture script, results
  docs/sources.md      where each idea came from
  docs/decisions.md    what was chosen and why
```

**Suggested licence for your own work:** MIT. Many mods in Horizon's list use it. This isn't legal advice.

---

## 5. Features

**Priority:** M is must-have, N is nice-to-have.

**Size** is the work left for this project: – means none, then S, M or L. Sizes are estimates.

**"None found"** means I saw no ban in the rule pages I read. It is **not** permission, so check each server.

| Status | Meaning | Count |
|---|---|---|
| **Ready** | In Horizon, its launcher or vanilla's own options, by its documentation | 38 |
| **Settings** | Reached by choosing the right settings | 1 |
| **Mod** | An existing mod from Horizon's list | 8 |
| **Build** | Goes in `rc_hud` | 9 |
| **Check** | Look in the game first, then decide | 4 |
| **No** | Not planned, with the reason | 4 |

Horizon reviews mods before listing them, but says a listing is not an endorsement. Many of these mods are listed for 26.3. Horizon's rules let the launcher offer those on 26.4.1 when they are compatible, so check each one at install.

### Must-have

| Feature | Pri. | Status and source | Size | Depends on | Server restrictions |
|---|---|---|---|---|---|
| FPS counter | M | Ready: PvP & HUD page | – | None | None found |
| Keystrokes | M | Ready: PvP & HUD page | – | None | None found |
| CPS counter | M | Ready: PvP & HUD page | – | None | Display is fine; auto-clicking is banned |
| Ping display | M | Ready: PvP & HUD page | – | None | None found |
| Coordinates and direction | M | Ready: hidden when the server hides them | – | None | Some servers hide coordinates |
| Armor and item durability | M | Ready: your own gear only | – | None | Showing other players' gear is banned on some |
| Potion effect timers | M | Ready: PvP & HUD page | – | None | None found |
| Drag-and-resize HUD editor | M | Ready for Horizon's own boxes. `rc_hud` needs its own position settings | S | `rc_hud` layout | None found |
| Toggle sprint and sneak | M | Ready: vanilla's own option in Controls | – | None | Use only this option. Grim, a common anti-cheat, lists "Always Sprint" **mods** as incompatible |
| Custom crosshair | M | Ready: PvP & HUD page | – | None | None found |
| Zoom | M | Mod: `zoom` (MIT, official) | S | Mod install | Mostly allowed |
| Waypoints | M | Mod: `simple_waypoints` (MIT) | S | Mod install | Banned by ParallelMC |
| Low input delay mode | M | Settings: VSync off, chosen present mode, FPS cap. No single "mode" found | S | Milestone 2 test | Must never change hit timing |
| Skip hidden mobs and players | M | Ready: Entity Culling. Horizon turns it off when you use non-vanilla resource packs | – | None | None found |
| Frame time graph | M | Ready: performance overlay | – | None | None found |
| Built-in benchmark | M | Ready: Graphics Benchmark in Video Settings | – | None | None found |
| Settings presets | M | Ready: five graphics presets and a PvP preset | – | None | None found |
| Low FPS in background | M | Mod: `dynamicfps` (MIT, native). Vanilla's own inactivity limit covers part of this | S | Mod install | None found |
| Official skins and capes | M | Check: not described in the pages I read | – | Login | None found |
| Microsoft login | M | Ready: Horizon launcher | – | Horizon's approval | None found |
| Server list and quick join | M | Ready: server list, plus a launcher command that joins an address directly | – | None | None found |
| Settings profiles | M | Ready as launcher instances. No in-game switch found | S | Instances | None found |
| Color themes | M | Build: `rc_hud` presets, launcher accent colour and `rc_theme` | M | Horizon's draw functions | None found |
| Import my resource packs | M | Ready: some advanced pack features are only partly supported | – | None | X-ray packs are banned |
| Add-on browser | M | Ready: launcher's Mods page. The in-game list shows content mods only | – | None | Depends on each add-on |

### Nice-to-have

| Feature | Pri. | Status and source | Size | Depends on | Server restrictions |
|---|---|---|---|---|---|
| Item counter | N | Build: chosen items. The held item's count is ready | S | Own inventory | None found |
| Scoreboard controls | N | Build | S | Sidebar functions | None found |
| Boss bar and player list tweaks | N | Build. `betterpingdisplay` (MIT) adds ping numbers | S | HUD functions | None found |
| Clock and session timer | N | Build the timer. The clock is ready | S | None | None found |
| Hit color | N | Ready | – | None | None found |
| Combo and hit distance | N | Ready | – | None | Distance display was barred in older Hypixel quotes |
| Low fire and low shield | N | Ready | – | None | None found |
| Hitbox display | N | Ready: vanilla's F3+B only | – | None | Servers can disable it |
| Low health and totem alerts | N | Build: your own only | S | Own health and inventory | DonutSMP bans showing others' health |
| Old 1.7-style animations | N | Ready: 1.8.9 style | – | None | None found |
| Freelook | N | **No:** banned on several servers | – | – | Banned by MCC Island and others |
| Fullbright | N | Ready: put it in the Everything setup only | – | None | Banned by ParallelMC |
| Block outline style | N | Ready | – | None | None found |
| Time and weather changer | N | Ready: changes only your view | – | None | None found |
| Fog control | N | Ready: on and off. `fog_control` (MIT, native) adds more | – | None | Removing lava fog is banned by Peanut SMP |
| Particle controls | N | Ready: levels and block-break particles. `smart_particles` (MIT, native) adds limits | – | None | None found |
| Camera shake and bobbing | N | Ready: vanilla's options. `betterhurtcam` (MIT, native) changes the hurt tilt | – | None | None found |
| Name tag tweaks | N | Build: never show hidden tags | S | Name tag functions | Showing hidden tags is unfair |
| Minimap | N | Mod: `minimap_worldmap_waypoints_reworked` (GPL-3.0, native). Check for mob and cave display first | S | Mod review | **Often limited:** DonutSMP allows terrain only; MCC Island bans it |
| Better chat | N | Ready: timestamps, search, compact chat | – | None | None found |
| Shulker box and map previews | N | Mod: `shulkerboxtooltip_hzn` and `map_preview` (both MIT) | S | Mod install | None found |
| Inventory search | N | Build: open container only, never move items | M | Container functions | Auto-sorting is banned on some |
| Screenshot manager | N | Ready: launcher's Home page | – | None | None found |
| Chunk borders | N | Check: vanilla uses F3+G | S | – | Servers can disable it |
| Light level overlay | N | Mod: `minihud` (LGPL-3.0, native) | S | Mod review | Few rules mention it |
| Building guide overlay | N | Mod: `litematica` (LGPL-3.0, native). Never add the printer version | S | Mod review | Viewing is often allowed; **auto-placing is banned** |
| Text hotkeys | N | Mod: `macro_keys` (MIT, native). One key, one message | S | Mod review | Mixed rules |
| Hide my name | N | Build: changes only what you see | S | Text functions | None found |
| Distant low-detail terrain | N | Ready: keep it off | – | None | May conflict with map-download bans. It caused freezes on servers; the fix has no shown retest |
| RAM limit setting | N | **No:** Rust has no Java memory pool to limit. Render distance is the real control | – | – | – |
| Item customizer | N | Check: try `lively_hands` or `living_hands` (both MIT, native), then decide | M | Hand view functions | None found |
| Custom capes | N | **No:** dropped | – | – | – |
| Emotes | N | Ready: Horizon's own service, and only Horizon players see them | – | Horizon's service | None found |
| Discord status | N | Ready, and **on by default** | – | Discord app | None found |
| Friends list | N | Check: Horizon has friend invite codes. The official friends list wasn't confirmed | S | Mojang's service | None found |
| See friends' server | N | **No:** needs an online service | – | – | – |
| Multiple accounts | N | Ready: launcher's account menu | – | Accounts you own | Second accounts are limited on some servers |
| Automatic updates | N | Ready: launcher. Keep it off while testing | – | None | None found |
| Crash reports | N | Ready: saved on your PC | – | None | None found |

**Mods to avoid.** These are in Horizon's list but could break server rules: `trailgrid_maps` (shows entities), `litematica_printer` (places blocks), `chest_finder` (searches nearby chests without opening them), `imfast` (removes movement limits) and `nofog` (clear view in lava and water).

---

## 6. Milestones

Each milestone says who does what. I haven't given dates, because I have no reliable basis for them.

### Milestone 1: prove the gain (no coding needed from you)

**1.1 Choose the test settings**
- **You:** tell the agent your usual render distance, field of view and resource pack. If you aren't sure, use 12 chunks, a field of view of 70 and no pack.
- **Done when:** the settings are written down in `tests/bench/`. Every client will use the same ones.

**1.2 Install the test setups**
- **You:** approve and install each item from section 8. Start 26.4.1 once in the official launcher.
- **Setups:** Fabric with Sodium 0.9.4 plus the speed mods in section 6B, and official Horizon. Patchwork, a fast Java client, is an optional third. It would make the crowd test tougher, but I haven't checked it for safety.
- **Privacy:** in Horizon, turn off *Show me as Horizon* and the "I'm playing" ping.
- **Done when:** every client reaches its title screen and you have noted whether it uses Vulkan or OpenGL.

**1.3 Build the local test world**
- **Agent:** set up Mojang's official 26.4.1 server on your PC, open only to your PC. Fix the world seed and generate the area beforehand. Write a small data pack, which is a set of server commands, that carries the player along the same path in every client.
- **You:** read and accept the Minecraft EULA yourself. The agent must not accept it for you.
- **Scenes:** standing still, walking, fast flight, a crowd (100 mobs with no AI and 50 named armour stands), and a busy screen with scoreboard and name tags.
- **Done when:** all clients join the local server, load its chunks and fly the same route.

**1.4 Measure**
- **Agent:** write a script that records 60 seconds with PresentMon, picks the game by its process number, and calculates average FPS, 1% low, slowest frame and click delay with one formula. Check it on one client before the full run.
- **You:** click a few times during one extra run, so click delay can be measured.
- **Runs:** 12 and 16 chunks for every scene, and 32 chunks for the flight. Repeat one scene at 1280x720. If FPS barely changes, your processor is the limit.
- **Done when:** one table shows FPS, 1% low, slowest frame, RAM, reserved RAM and video memory for every client.

**1.5 Play for real**
- **You:** play several hours on a 26.4.1 or 26.3 server whose rules clearly allow the client. Ask staff first and name Horizon. Write down each kick, pull-back or late click.
- **Why ask:** Horizon tells other people's servers that it is `vanilla`, so staff can't see what you use.
- **Done when:** the log is complete, even if it is empty.

**1.6 Repeat and decide**
- **Both:** repeat 1.4 on another day, then use this table.

| Result | Next step |
|---|---|
| Passes both days, no server problems | Milestone 2 |
| Fast and light, but kicked or pulled back | Report the bug to Horizon, wait, then retest. Don't build yet |
| Ties or loses on speed | Section 6B, the backup plan |
| Loses on speed, but RAM matters more to you | Your choice, made with the real numbers |

### Section 6A: Horizon route

**Milestone 2: a complete setup with no code**
- **Do:** create the **Public** instance. Press the PvP preset, arrange the HUD, and pick a graphics preset. Test VSync off with each present mode and an FPS cap slightly below your steady FPS. Go through every "Ready", "Settings" and "Check" row in section 5.
- **Done when:**
  - every row is marked works, broken or missing
  - toggle sprint works through the vanilla option with no pull-backs on the local server
  - your chosen settings are saved in `setups/`
  - FPS and RAM are measured again

**Milestone 3: add reviewed mods**
- **Do:** add `zoom`, `simple_waypoints` and `dynamicfps` one at a time. For a native mod, the agent reads its source and tells you what it does before you allow it. Create the **Everything** instance for features some servers ban.
- **Done when:** each mod works on 26.4.1, survives a restart, and the total FPS cost is 5% or less. The Public instance contains nothing marked as commonly banned.
- **At this point you have a usable client.** Every must-have except colour themes should work, as long as skins and capes passed in Milestone 2.

**Milestone 4: first version of `rc_hud`**
- **Do:** set up the Rust tools. Create a WebAssembly mod that shows one session timer, with an on/off switch, position and size.
- **Then:** update Horizon once and rebuild. On 25 December the mod functions changed in a way that can break mods, so learn the cost now.
- **Done when:** the timer shows, its settings survive a restart, automatic tests pass, and it works after the update.

**Milestone 5: rusty theme**
- **Do:** make five colour presets for `rc_hud`. Suggested names: Ember, Oxide Red, Weathered Teal, Charcoal and Pale Steel. Match the launcher's accent colour. Make `rc_theme` with original dark buttons and a background.
- **Limit:** Horizon mods can draw on the HUD and in screens, and a resource pack can change button art. I couldn't confirm that they can replace whole menus. Try the title screen and pause menu, then report what works.
- **Watch:** Horizon turns Entity Culling off with non-vanilla resource packs. Measure FPS with `rc_theme` on and off. If it costs more than 5%, make the pack optional.
- **Done when:** changing preset recolours every `rc_hud` box at once, text stays readable on snow and at night, and no Mojang art is in the pack.

**Milestone 6: item counter and own alerts**
- **Done when:** counts match your inventory in ten checks, and alerts react only to your own health and totems.

**Milestone 7: scoreboard, boss bar and player list**
- **Done when:** each can be hidden or shrunk, returns to normal when switched off, and holding Tab causes no new FPS drop.

**Milestone 8: name options**
- **Do:** hide my name, and name tag background and style.
- **Done when:** your name is replaced in the sidebar, player list and name tag, only on your screen. Hidden players' tags stay hidden.

**Milestone 9: inventory search**
- **Done when:** typing highlights matches in the container you have open. It never moves an item or searches a closed container.

**Milestone 10: optional mods**
- **Do:** review previews, minimap, light levels, building guide, text hotkeys and item customizer, one at a time. Put anything commonly banned in the Everything instance.
- **Done when:** each is marked keep or remove, with its measured FPS cost.

**Milestone 11: packs and shaders**
- **Do:** test your favourite resource packs and one server pack. Make the **Shaders** instance.
- **Expect:** shader packs will be limited by your graphics card on any client, and some may only partly work.
- **Done when:** every pack is marked works, partly works or broken. Shaders are off in the other two instances.

**Milestone 12: singleplayer**
- **Do:** make a test world with your usual farms and redstone. **Back up any real world first and only open a copy.**
- **Done when:** the test world saves and reloads correctly, and problems are listed.

**Milestone 13: friends and public release (only if you want it)**
- **Do:** choose a new name, write a clear "not an official Minecraft product" notice and a contact address, and reread Mojang's rules. Publish `rc_hud` and `rc_theme` with their source. After Horizon's review, make a Horizon modpack file (`.hpack`).
- **Good to know:** that file only lists mods, and each player's launcher downloads them. You don't redistribute other people's work. It can only list mods already in Horizon's list.
- **Done when:** a second PC can install it from the published file, and nothing in it contains Mojang material.

**After each Horizon update:** save the old version, rebuild `rc_hud`, run its tests and the flight scene, then play. Update once every week or two at most, because a new build appears almost every day.

### Section 6B: backup plan, Fabric mod on Sodium

Use this if Horizon fails Milestone 1. It is real Minecraft, so server problems are least likely and permission is clearest. RAM stays at Java level.

| Item | Version for 26.4.1 | Licence |
|---|---|---|
| Java | 25 | Depends on the build you install |
| Fabric Loader | 0.20.1 | Apache-2.0 |
| Fabric API | 0.170.1+26.4.1 | Apache-2.0 |
| Fabric Loom (build tool) | 1.20.2 | MIT |
| Sodium | 0.9.4 | PolyForm Shield 1.0.0 |
| Lithium | 0.27.1 | LGPL-3.0-only |
| FerriteCore | 9.0.0 | MIT |
| ImmediatelyFast | 1.18.1 | LGPL-3.0-or-later |
| EntityCulling | 1.12.3 | The author's own licence; read it first |

| Step | Work | Done when |
|---|---|---|
| B1 | Install the speed mods in the official launcher, on Vulkan. Test memory limits of 2, 3 and 4 GB | The best limit is chosen from measurements |
| B2 | List which features existing mods already cover, and check each licence | Every must-have has a mod or is marked "build" |
| B3 | Make a small Fabric mod in Java with one HUD box and a settings page | It loads, saves its settings and costs 5% FPS or less |
| B4 | Add the missing must-haves, one at a time | Every must-have works on the local server |
| B5 | Add the rusty theme and colour presets. Whole menus can be restyled here | All presets are readable |
| B6 | Add nice-to-haves in small batches | FPS is checked after each batch |

Your own launcher stays out of this plan, because it would need Mojang's login approval. The designs, colours, test kit and feature list carry over. The Rust code doesn't.

---

## 7. Biggest risks

| Risk | How likely (estimate) | What to do |
|---|---|---|
| **Horizon isn't faster than Sodium on Vulkan** | High | Milestone 1 decides before you build anything |
| **A server flags or bans you** | Medium | Ask staff first and name Horizon. Avoid Hypixel, Minr, BossCraft and DonutSMP until you've checked them by hand. Use a server only if you could accept losing access. Never use a second account to get round a ban |
| **Horizon changes and breaks your mod** | High | One small WebAssembly mod, a fixed build, and updates every week or two |
| **Horizon stops or is taken down** | Low to medium | It is under three months old, and Mojang's rules don't mention clients like it. Keep the backup plan and your designs separate from its code |
| **Fake downloads** | Medium | Use only playhorizon.dev or its GitHub page. A look-alike Horizon site spread password-stealing malware in November |
| **A bad native mod** | Low to medium | Read the source first, prefer WebAssembly, and install few |
| **Wrong AI-written code** | Medium | Small milestones, checks you can see, and no changes to movement |
| **Stutter or video memory limits** | Medium | Keep distant terrain off, stay at 12–16 chunks, and watch the 6 GB limit |
| **World damage in singleplayer** | Unknown | Open only copies of your worlds |
| **The theme can't cover every menu** | Medium | Accept a themed HUD, buttons and backgrounds. Copying and changing Horizon is a last resort, because that needs Mojang's approval |

---

## 8. Tools and accounts

| Item | Needed for | Cost | Notes |
|---|---|---|---|
| Microsoft account that owns Minecraft | Milestone 1 | You have it | Sign in yourself. Never give the password to the agent |
| Official Minecraft launcher | Milestone 1 | Free | Start 26.4.1 once |
| Java 25 | Local server, Horizon's setup | Free | Horizon's launcher can fetch Mojang's copy for itself |
| Horizon launcher | Milestone 1 | Free | playhorizon.dev or GitHub only. Version 0.2.139 on 26 December |
| Fabric, Sodium and speed mods | Milestone 1 | Free | Versions in section 6B |
| PresentMon | Milestone 1 | Free | 2.6.1, MIT. Measures from outside the game |
| CapFrameX | Optional | Free | 1.9.3. A friendlier window for the same kind of data |
| Rust, through rustup | Milestone 4 | Free | The mod kit picks its own compiler version |
| Visual Studio C++ Build Tools | Milestone 4 | Free for individual use; check the terms | Rust's usual Windows setup needs them to build the mod tool |
| Git and a code editor | Milestone 4 | Free | For example Visual Studio Code |
| GitHub account | Milestone 13 | Free | Only for publishing |

**You don't need** a Microsoft Azure app, Mojang's approval, a paid server or a domain name.

---

## 9. Open questions

| Question | Who answers it | When |
|---|---|---|
| Is Horizon faster than Sodium on Vulkan on your PC? | The test | Milestone 1 |
| Which server will you use for the real-play test? | You | Before 1.5 |
| Do the "Ready" features really work? I read about them but ran nothing | You and the agent | Milestone 2 |
| Do official skins and capes, chunk borders and the friends list work in Horizon? | You | Milestone 2 |
| Can a mod replace whole menus? | The agent | Milestone 5 |
| Are all the functions `rc_hud` needs available to WebAssembly mods? | The agent | Milestone 4 |
| How often will Horizon updates break `rc_hud`? | The agent | Milestone 4 onward |
| What does Horizon put in the mod list that 26.4 clients send to servers? | Ask the Horizon project | Before 1.5 |
| Does `minimap_worldmap_waypoints_reworked` show mobs or caves? | The agent | Milestone 10 |
| Which name will a public release use? Burnish, Corten, Tarnish and Ochre had no Minecraft project in a quick check, but none is legally cleared | You | Milestone 13 |
| Can you share `rc_hud` under MIT? | You, by asking the Horizon project | Milestone 13 |

---

## 10. Sources

Checked on 27 December 2026.

**Horizon**
- [Repository](https://github.com/horizon-rust/horizon) and [launcher guide](https://github.com/horizon-rust/horizon/blob/main/launcher/README.md)
- [PvP and HUD](https://github.com/horizon-rust/horizon/blob/main/docs/pvp.md), [graphics settings](https://github.com/horizon-rust/horizon/blob/main/docs/graphics.md), [game client guide](https://github.com/horizon-rust/horizon/blob/main/docs/native-client.md) and [extras](https://github.com/horizon-rust/horizon/blob/main/docs/extras.md)
- [Launcher commands](https://github.com/horizon-rust/horizon/blob/main/docs/launcher-commands.md) and [control by AI agents](https://github.com/horizon-rust/horizon/blob/main/docs/agent-control.md)
- [Cosmetics and emotes](https://github.com/horizon-rust/horizon/blob/main/docs/cosmetics.md), [play with friends](https://github.com/horizon-rust/horizon/blob/main/docs/play-with-friends.md) and [telemetry](https://github.com/horizon-rust/horizon/blob/main/docs/telemetry.md)
- [Resource packs](https://github.com/horizon-rust/horizon/blob/main/docs/resource-packs.md), [how it is built](https://github.com/horizon-rust/horizon/blob/main/docs/how-horizon-is-built.md), [security](https://github.com/horizon-rust/horizon/blob/main/docs/security.md) and [forking](https://github.com/horizon-rust/horizon/blob/main/docs/forking.md)
- [The name it sends to servers](https://github.com/horizon-rust/horizon/blob/main/crates/horizon-client/src/net.rs)

**Making Horizon mods**
- [Introduction](https://github.com/horizon-rust/horizon/blob/main/docs/modding/src/introduction.md), [first WebAssembly mod](https://github.com/horizon-rust/horizon/blob/main/docs/modding/src/start/first-wasm-mod.md) and [WebAssembly limits](https://github.com/horizon-rust/horizon/blob/main/docs/modding/src/how-to/wasm-mods.md)
- [HUD drawing](https://github.com/horizon-rust/horizon/blob/main/docs/modding/src/how-to/client/hud-drawing.md), [name tags](https://github.com/horizon-rust/horizon/blob/main/docs/modding/src/how-to/client/field-of-view-and-name-tags.md), [settings pages](https://github.com/horizon-rust/horizon/blob/main/docs/modding/src/how-to/mod-settings.md) and [testing](https://github.com/horizon-rust/horizon/blob/main/docs/modding/src/concepts/testing.md)
- [Mod kit rules](https://github.com/horizon-rust/horizon/blob/main/docs/modding/src/reference/sdk/03-in-a-project.md), [25 December mod kit](https://github.com/horizon-rust/horizon/releases/tag/sdk-0342a42bd8279d6d5ba4b06ef6f3271b797f5667), [modpack format and version rules](https://github.com/horizon-rust/horizon/blob/main/docs/modding/src/reference/registry-index.md) and [publishing](https://github.com/horizon-rust/horizon/blob/main/docs/modding/src/how-to/publish.md)
- [Mod list and its policy](https://github.com/horizon-rust/horizon-mods)

**Performance**
- [Horizon's own benchmark](https://github.com/horizon-rust/horizon/blob/main/benchmarks/perf/windows-9800x3d-5080-2026-10-29.md) (claim)
- [Independent test on an M1 Pro Mac](https://minecraftblueprints.org/guides/minecraft-rust-edition)
- [Sodium on Vulkan and OpenGL](https://themodhunter.com/mods/sodium-26-4/) (independent) and [Nvidium-vk](https://www.curseforge.com/minecraft/mc-mods/nvidium-vk) (claim)
- [ClientBench](https://clientbench.org/data/results-v0.3.json) (run by Patchwork's developer)
- [PresentMon measurements](https://github.com/GameTechDev/PresentMon/blob/main/README-ConsoleApplication.md) and [CapFrameX](https://github.com/CXWorld/CapFrameX)

**Versions and tools**
- [Mojang's version list](https://piston-meta.mojang.com/mc/game/version_manifest_v2.json), [Fabric](https://fabricmc.net/), [Sodium](https://modrinth.com/mod/sodium), [Lithium](https://modrinth.com/mod/lithium), [FerriteCore](https://modrinth.com/mod/ferrite-core), [ImmediatelyFast](https://modrinth.com/mod/immediatelyfast) and [EntityCulling](https://modrinth.com/mod/entityculling)
- [Rust on Windows](https://rust-lang.github.io/rustup/installation/windows-msvc.html)

**Rules and anti-cheat**
- [Minecraft EULA](https://www.minecraft.net/en-us/eula), [Usage Guidelines](https://www.minecraft.net/en-us/usage-guidelines) and [login approval](https://help.minecraft.net/hc/en-us/articles/16254801392141)
- [Grim](https://github.com/GrimAnticheat/Grim) and its [list of incompatible mods](https://github.com/GrimAnticheat/Grim/wiki/Known-incompatible-client-mods)
- Horizon anti-cheat reports [27772](https://github.com/horizon-rust/horizon/issues/27772) and [29220](https://github.com/horizon-rust/horizon/issues/29220), and the far-terrain freeze report [18554](https://github.com/horizon-rust/horizon/issues/18554)
- Server rules: [DonutSMP](https://rules.donutsmp.net/), [ParallelMC](https://parallelmc.org/?p=751), [MCC Island](https://support.mccisland.net/Approved-Minecraft-Mods-ce2abc6a9c47488ca9a8c5cb4fd9fcfd), [Peanut SMP](https://peanutsmp.com/mod-guide), [Minr](https://wiki.minr.org/Mod_Whitelist), [BossCraft](https://bosscraft.gitbook.io/bosscraft/rules) and [Hypixel](https://support.hypixel.net/hc/en-us/articles/6472550754962/) (seen only in search excerpts)

The Stage 2 research report has the full evidence behind these decisions.
