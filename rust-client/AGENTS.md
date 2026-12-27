# Rust Client: rules for coding agents

> **No longer used.** Koala Client replaced this. See `../README.md`.

A Lunar-style setup on top of the official Horizon client (Minecraft 26.4.1): one WebAssembly mod, one menu theme in five colours, and three saved setups. The full plan is in `../Rust Client spec.md`.

## Rules

- **No cheats.** The mod draws and reads the player's own data. It never moves, attacks, clicks, changes timing, or sends anything to a server. Never show other players' health, armour or position.
- **Don't copy** Mojang's, Lunar's or Doki's code or art. Every picture comes from `tools/make_theme.js`.
- **Never run Horizon's decompile tools**, and never read decompiled Minecraft code.
- **Test on your own worlds only**, never on public servers.
- **Never handle passwords or sign-ins.** The player signs in to Microsoft themself.
- Get Horizon only from its GitHub (`horizon-rust/horizon`) or `playhorizon.dev`.
- The player doesn't code. Explain results in plain words, and say what was not tested.
- Record choices in `docs/decisions.md`.

## Layout

| Path | What it is |
|---|---|
| `mods/rc_hud/` | The mod. `src/lib.rs` draws, `src/settings.rs` holds every setting, `src/theme.rs` the colours |
| `tools/make_theme.js` | Draws the five packs in `packs/` |
| `tools/make_setups.js` | Builds the three files in `setups/` |
| `build/` | The finished mod |

The colours live only in `src/theme.rs`. The tools read them from there.

## Build, in this order

```sh
cargo install --locked --path <horizon checkout>/crates/cargo-horizon-mod   # once; needs a C compiler: WinLibs GCC or Microsoft's C++ Build Tools
cd mods/rc_hud
cargo horizon-mod build --wasm      # makes target/horizon-mod/rc_hud.hmod
cargo horizon-mod check
cargo test --lib
cp target/horizon-mod/rc_hud.hmod ../../build/
cd ../..
node tools/make_theme.js            # about 20 seconds
node tools/make_setups.js
```

**On Windows, build from a short path.** Build files add about 130 characters to the folder path, and Windows stops at 260. Copy `mods/rc_hud` to a short folder such as `C:/rc`, build there, then copy the `.hmod` back to `build/`.

## Moving to a newer Horizon

The mod is made for one build: `sdk` in `mods/rc_hud/Cargo.toml`. To move, run `cargo horizon-mod update`, rebuild the tool from the same commit, rebuild the mod, then lock each instance to the matching Nightly and note it in `docs/decisions.md`. Never move the instances first.

## Before calling anything done

- `cargo test --lib`, `cargo clippy --lib` and `cargo horizon-mod check` are clean.
- A new setting has its text in `assets/rc_hud/lang/en_us.json`. A test fails without it.
- A new drawing was looked at in the game at GUI scale 2, 3 and 4.
- Work that needn't happen every frame happens in `client_tick_post`, not while drawing.
