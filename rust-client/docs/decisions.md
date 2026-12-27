# Decisions

| Date | Decision | Why |
|---|---|---|
| 2026-12-27 | Build on official Horizon with mods, not a fork or a new client | Singleplayer, login and most wanted features exist already |
| 2026-12-27 | Build first, measure speed later | The player asked to skip the test. Horizon's speed on this PC is still unknown |
| 2026-12-27 | One WebAssembly mod | It runs in Horizon's sandbox. Native mods get full access to the PC |
| 2026-12-27 | Menu theme as five resource packs | Horizon reads standard packs, and players can switch them in the menu |
| 2026-12-27 | Inventory and chest windows keep Minecraft's look | Their text is dark, so it would be hard to read on a dark background |
| 2026-12-27 | Search highlights, and never moves items | Some servers ban automatic sorting |
| 2026-12-27 | Fullbright, combo and hit distance only in the Everything setup | Some servers ban such features |
| 2026-12-27 | Hidden from other Horizon players (`horizonListed:false`) | Private by default. It can be turned on in the game |
| 2026-12-27 | Mod SDK pinned to `0342a42bd8279d6d5ba4b06ef6f3271b797f5667` | Newest one when the mod was written |
| 2026-12-27 | Setups locked to `nightly-2026-12-25-0342a42` | Horizon promises no range of versions for a WebAssembly mod, so an automatic update could stop it loading |
| 2026-12-27 | Build tools: Rust 1.99.1 (GNU) and WinLibs GCC 16.2.0 | Smaller than Microsoft's C++ tools. Horizon's launcher uses the same compiler |
