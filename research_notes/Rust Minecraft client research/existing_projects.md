# Existing projects a Rust Minecraft: Java Edition client could be built on

Checked 27 December 2026. Labels used below:
- **[Fact]** = seen directly in the repository, GitHub API, crates.io, Modrinth or Mojang's version list on 27 Dec 2026.
- **[Claim]** = the project says so about itself; not independently tested.
- **[Estimate]** = the researcher's own calculation or judgement.
- Nothing was cloned, downloaded, built or run. No claim here comes from playing any of these clients.
- Items marked "(via page summary)" were read through a summarising fetch tool, not line by line.

## Which Minecraft version should the client be based on?

### Takeaway
26.2 is two feature releases old. The newest version is 26.4.1 (17 Dec 2026), and it is the better base: Horizon and Azalea already target it natively, and Sodium, Iris, Lithium and Fabric API already support it. Keep 26.2 as a version to *join*, not the version to build on.

### Cited Findings
- [Fact] Release dates: 26.4.1 on 2026-12-17, 26.4 on 2026-12-08, 26.3 on 2026-09-15, 26.2 on 2026-06-16, 26.1 on 2026-03-24, 1.21.11 on 2025-12-09. — [Mojang version manifest](https://piston-meta.mojang.com/mc/game/version_manifest_v2.json)
- [Fact] Native target of each project: Horizon 26.4.1 ([README](https://github.com/horizon-rust/horizon/blob/main/README.md)); Pomme 26.3 ([version.rs](https://github.com/PommeMC/Client/blob/master/pomme-protocol/src/version.rs)); Azalea main branch 26.4.1 ([Cargo.toml](https://github.com/azalea-rs/azalea/blob/main/Cargo.toml)); wgpu-mc 26.2-rc-1 ([gradle.properties](https://github.com/wgpu-mc/wgpu-mc/blob/main/gradle.properties)).
- [Fact] 26.4 changed the login encryption to an x25519 key exchange. Pomme's draft PR #1114 (last updated 2026-12-09) implements it but states that nothing joins 26.4 until the packet translation lands. — [Pomme PR #1114](https://github.com/PommeMC/Client/pull/1114)
- [Fact] Fabric builds already published for 26.4.1: Sodium 0.9.4 (2026-12-08), Iris 1.12.5 (2026-12-17), Lithium 0.27.1 (2026-12-17), Fabric API 0.170.1 (2026-12-22). For 26.2 the newest are Sodium 0.9.4 (2026-12-08), Iris 1.11.4 (2026-09-13), Lithium 0.25.3 (2026-07-29), Fabric API 0.161.2 (2026-12-13). — [Sodium](https://modrinth.com/mod/sodium/versions), [Iris](https://modrinth.com/mod/iris/versions), [Lithium](https://modrinth.com/mod/lithium/versions), [Fabric API](https://modrinth.com/mod/fabric-api/versions) (read through the Modrinth API)

### Inferences
- Iris and Lithium for 26.2 are no longer updated at the same pace as for 26.4.1, so option (c) also favours 26.4.1.
- A forced move to a new version comes roughly every three months (26.1 Mar, 26.2 Jun, 26.3 Sep, 26.4 Dec). A client written from scratch must pay that cost every time; a fork of an active project mostly inherits it.

### Gaps
- Which versions public survival servers accept today was not researched here.
- Whether 26.4 and 26.4.1 use the same network protocol number: could not verify.

## Horizon (github.com/horizon-rust/horizon)

### Takeaway
Horizon is by far the most complete option: a playable full game (multiplayer, singleplayer, dedicated server, resource packs, shaders, PvP HUD) with published benchmarks. It is also only 85 days old, mostly written by AI agents, roughly 4 million lines of Rust, and changes hundreds of times a day. **"Supports mods" means its own Rust/WebAssembly/data mods; Fabric mods do not run.**

### Cited Findings

**Check of what the user was told**
- Targets 26.4.1: **correct** [Fact]. — [README](https://github.com/horizon-rust/horizon/blob/main/README.md)
- Joins vanilla servers: **correct as a project claim** [Claim]; its built-in translator lists 26.4, 26.3, 26.2, 26.1.x and 1.21.11 down to 1.20.2. — [native-client.md, Older servers](https://github.com/horizon-rust/horizon/blob/main/docs/native-client.md)
- Supports mods and shaders: **correct but misleading** — own mod format only, see below.
- LGPL-3.0-or-later: **correct** [Fact], with one addition: code merged before the change (PR #17111, 15 Nov 2026) is also available under MIT. — [Cargo.toml](https://github.com/horizon-rust/horizon/blob/main/Cargo.toml), [PR #17111](https://github.com/horizon-rust/horizon/pull/17111), [README](https://github.com/horizon-rust/horizon/blob/main/README.md). The website FAQ still says MIT (via page summary), which is out of date. — [FAQ](https://playhorizon.dev/docs/faq)

**What it claims to support**
- [Claim] Windows x64/ARM64, macOS 12+, Linux x86-64. Needs a Vulkan or DirectX 12 GPU on Windows, a Microsoft account that owns Java Edition, a copy of 26.4.1, and Java 25 once for preparing game files. — [Install docs](https://playhorizon.dev/docs/install) (via page summary), [README](https://github.com/horizon-rust/horizon/blob/main/README.md)
- [Claim] Survival, creative, hardcore, all dimensions, LAN, invite codes, own dedicated server, HDR, controllers, terrain up to 1,024 chunks away. — [README](https://github.com/horizon-rust/horizon/blob/main/README.md)
- [Claim] Status page: 0 of 833 catalogued player-visible gaps remain open, and every subsystem scores 1 (rendering, entities, inventory, audio, chat, redstone, world generation, saves). The page warns this measures its test harnesses, was last audited 2026-10-13, and is written against 26.3. — [status.md](https://github.com/horizon-rust/horizon/blob/main/docs/status.md)
- [Fact] The older-server translator has documented holes: older item components, movement, combat and particles are not fully matched, and online-mode login plus full playthroughs on "these versions" have not been validated (the text does not say exactly which versions that covers). — [native-client.md](https://github.com/horizon-rust/horizon/blob/main/docs/native-client.md)
- [Claim] The multiplayer page names only vanilla 26.4.1 and 26.3 servers and Horizon's own as joinable. Realms does not work. — [Multiplayer docs](https://playhorizon.dev/docs/multiplayer) (via page summary)
- [Fact] An open issue (2026-12-14) asks for more 26.2 packet test coverage. — [#23747](https://github.com/horizon-rust/horizon/issues/23747)

**Overlap with the user's feature checklist** [Claim, from the project's own docs; all off by default]
- Built in: custom crosshair, block outline, hit colour, armour durability, potion timers, held-item count, ping, coordinates and direction, combo counter, FPS, CPS, keystrokes, clock, reach, speed, drag-and-scale HUD editor, low fire, shield and totem size, time/weather view, chat timestamps/search/compact, 1.8.9-style animations. — [pvp.md](https://github.com/horizon-rust/horizon/blob/main/docs/pvp.md)
- As official native mods: zoom, minimap, FPS counter, keystrokes, coordinates, recipes. — [installing.md](https://github.com/horizon-rust/horizon/blob/main/docs/modding/src/start/installing.md)
- Fullbright is deliberately switched off on other people's servers; freelook is deliberately left out of the core for fairness. — [extras.md](https://github.com/horizon-rust/horizon/blob/main/docs/extras.md), [pvp.md](https://github.com/horizon-rust/horizon/blob/main/docs/pvp.md)
- The mod catalogue lists 572 entries, including several waypoint/world-map mods and Litematica-style mods (via page summary, page truncated). — [Mods page](https://playhorizon.dev/mods)

**Mods: exactly what kind**
- [Fact] Three kinds, all shipped as `.hmod`: content mods (data and assets, no code), native mods (Rust source the launcher compiles into the game on the player's PC, full trust), and WebAssembly mods (sandboxed). — [Modding introduction](https://github.com/horizon-rust/horizon/blob/main/docs/modding/src/introduction.md)
- [Fact] Fabric and NeoForge jars do not run. Only the data and assets inside them can be carried over. — [installing.md](https://github.com/horizon-rust/horizon/blob/main/docs/modding/src/start/installing.md)
- [Fact] A bridge that would run unchanged Fabric jars is planned only as a separate optional download. When the plan was written (9 Nov 2026) no bridge code existed on main. Current state of that code: could not verify. — [#13914](https://github.com/horizon-rust/horizon/issues/13914), [mods.md](https://github.com/horizon-rust/horizon/blob/main/docs/mods.md)
- [Fact] There is a written AI skill for porting Java mods to Horizon. — [Modding introduction](https://github.com/horizon-rust/horizon/blob/main/docs/modding/src/introduction.md)
- [Fact] Shaders: Iris/OptiFine-format packs have their own loader, and there is also a native WGSL format. — [shaders.md](https://github.com/horizon-rust/horizon/blob/main/docs/shaders.md)

**Activity (GitHub API, 27 Dec 2026)** [Fact]
- First commit 2026-10-03; latest commit 2026-12-27; 56,304 commits, all inside the last 3 months. — [commits](https://github.com/horizon-rust/horizon/commits/main)
- 16,161 stars, 2,711 forks, 430 open issues, 177 open pull requests. — [repository](https://github.com/horizon-rust/horizon)
- More than 100 contributors. Among the top 100, arismoko has 27.7 % and founder ludovic111 22.8 % of commits, so it is not a one-person project. Exact total could not be verified; a secondary article says 336. — [contributors](https://github.com/horizon-rust/horizon/graphs/contributors)
- Several releases a day: launcher 0.2.132 to 0.2.139 were published between 25 and 26 Dec 2026. — [releases](https://github.com/horizon-rust/horizon/releases)

**Known problems**
- [Fact] Anti-cheat: on 2026-10-18 the Grim anti-cheat flagged a *standing-still* Horizon player for several movement-packet checks; closed the same day. Further Grim-related issues were still being found and closed on 24 and 26 Dec 2026. — [#903](https://github.com/horizon-rust/horizon/issues/903), [#27772](https://github.com/horizon-rust/horizon/issues/27772), [#29220](https://github.com/horizon-rust/horizon/issues/29220)
- [Fact] Kicks: one open report of being disconnected from a public server that vanilla and Lunar could join (Mac, 2026-12-20). Older kick bugs (moving items with custom data, crafting) are closed. — [#25692](https://github.com/horizon-rust/horizon/issues/25692), [#2979](https://github.com/horizon-rust/horizon/issues/2979), [#21435](https://github.com/horizon-rust/horizon/issues/21435)
- [Fact] 6 GB graphics cards: a 6 GB RTX 3050 ran out of *video* memory at 128 chunks render distance and crashed. Partly fixed, still open. — [#13624](https://github.com/horizon-rust/horizon/issues/13624) (via page summary)
- [Fact] Stutter on a non-Horizon (Paper) server with far terrain on: 150–400 ms frames about once a second on an RTX 3090, Windows 11. A fix was merged on 23 Dec; retest not shown. Workaround: turn far terrain off. — [#18554](https://github.com/horizon-rust/horizon/issues/18554) (via page summary)
- [Fact] Other open reports: graphics device lost ([#28062](https://github.com/horizon-rust/horizon/issues/28062)), crash on F11 fullscreen ([#25593](https://github.com/horizon-rust/horizon/issues/25593)), FPS drop when holding Tab ([#29354](https://github.com/horizon-rust/horizon/issues/29354)), about 0.5 s mouse click delay ([#16346](https://github.com/horizon-rust/horizon/issues/16346)), crash turning shaders off with full video memory ([#29247](https://github.com/horizon-rust/horizon/issues/29247)).
- [Fact] 72 open issues carry the `perf` label. — [perf issues](https://github.com/horizon-rust/horizon/issues?q=is%3Aissue+is%3Aopen+label%3Aperf)

**Code quality**
- [Fact] 10,315 Rust files, 161.8 MB of Rust source including vendored libraries and inline tests. [Estimate] about 4 million lines at 40 bytes a line. — [source tree](https://github.com/horizon-rust/horizon/tree/main)
- [Fact] About 90 workspace crates; uses `wgpu` 31 (Vulkan, DX12, Metal, OpenGL) with patched copies of wgpu-hal and naga, `winit`, `wasmtime`. — [Cargo.toml](https://github.com/horizon-rust/horizon/blob/main/Cargo.toml)
- [Fact] Of 12 main crates checked, 9 forbid `unsafe` code, `horizon-protocol` denies it, and no such rule was seen in the top file of `horizon-server` and `horizon-shaders`. — e.g. [horizon-client lib.rs](https://github.com/horizon-rust/horizon/blob/main/crates/horizon-client/src/lib.rs)
- [Fact] The project states that most code is written by AI agents and that not every line is read by a person; changes are checked by CI and 691 comparison tests against the real game (Nov 2026). — [how-horizon-is-built.md](https://github.com/horizon-rust/horizon/blob/main/docs/how-horizon-is-built.md)
- [Fact] Licence history: shader code derived from Iris and code translated from OpenJDK had to be removed or rewritten in Oct–Nov 2026. — [THIRD_PARTY_NOTICES.md](https://github.com/horizon-rust/horizon/blob/main/THIRD_PARTY_NOTICES.md)

**Performance (project claims only)**
- [Claim] Ryzen 7 9800X3D + RTX 5080, Windows 11, 1280x720, singleplayer, Horizon v0.2.97 against 26.3 with Sodium, Lithium, FerriteCore and ImmediatelyFast, 29–30 Oct 2026. — [benchmark report](https://github.com/horizon-rust/horizon/blob/main/benchmarks/perf/windows-9800x3d-5080-2026-10-29.md)

| Render distance, scene | Horizon avg / 1% low | Java + mods avg / 1% low | RAM Horizon / Java + mods |
| --- | --- | --- | --- |
| 8, forest | 3495 / 1295 | 2425 / 733 | 1082 / 1904 MB |
| 16, forest | 2424 / 709 | 1746 / 461 | 1236 / 2327 MB |
| 16, village | 1712 / 593 | 1282 / 343 | (same run) |
| 32, forest | 1389 / 504 | 929 / 313 | 1730 / 2895 MB |
| 32, ocean | 1189 / 155 | 1017 / 325 | (same run) |

- The README's headline of 38 % more FPS than Sodium matches the render-distance-16 forest scene. In the 32-chunk ocean scene Horizon's 1% lows are *worse* than Java's. — same report

**Forking rules specific to Horizon**
- [Fact] A fork may not use Horizon's Microsoft sign-in ID. It must register its own Azure app and get Mojang's approval before players can log in; Horizon's docs say approval takes days to weeks. — [forking.md](https://github.com/horizon-rust/horizon/blob/main/docs/forking.md), [microsoft-account.md](https://github.com/horizon-rust/horizon/blob/main/docs/microsoft-account.md)
- [Fact] A build switch (`--no-default-features`) leaves out Horizon's own extras such as cosmetics, but also its PvP & HUD pages. — [forking.md](https://github.com/horizon-rust/horizon/blob/main/docs/forking.md)
- [Fact] No contributor agreement was found; contributions come in under the project licence. — [CONTRIBUTING.md](https://github.com/horizon-rust/horizon/blob/main/CONTRIBUTING.md)

**Server-rule and safety points**
- [Fact] Horizon identifies itself as `vanilla` to servers, and only announces `horizon` to Horizon servers. — [net.rs, `fn brand`](https://github.com/horizon-rust/horizon/blob/main/crates/horizon-client/src/net.rs)
- [Fact] A separate setting, on by default, lets anyone look up whether a signed-in account played Horizon in the last 3 hours. — [telemetry.md](https://github.com/horizon-rust/horizon/blob/main/docs/telemetry.md)
- [Fact] A third-party cheat client for Horizon ("Sunset", 160+ modules) exists. — [sunset-client](https://github.com/PointOfPressure/sunset-client)
- [Fact] Malware campaigns have impersonated Horizon through a look-alike domain; only playhorizon.dev and the GitHub repository are official. — [security.md](https://github.com/horizon-rust/horizon/blob/main/docs/security.md)

### Inferences
- [Estimate] A hard fork would fall behind quickly: about 660 commits a day land upstream, and no single person or agent can review that. Building the user's client as Horizon native mods plus a theme, or as a thin fork with few changed files, keeps updates possible.
- [Estimate] For an RTX 2060 6 GB, video memory is the resource to watch. Normal server render distances (9–16 chunks) with far terrain off avoid the two reported failure cases above, but nobody has published numbers for this hardware.
- All published benchmarks are singleplayer. They do not show FPS on a busy survival server.
- Because it calls itself `vanilla`, servers will judge it by behaviour. Any packet mistake looks like cheating rather than like an unknown client.

### Gaps
- No independent benchmark or server-ban report was found. No statement by a large server about Horizon was found.
- No result for a Ryzen 5 3600 or RTX 2060. — [benchmarks page](https://playhorizon.dev/benchmarks) (via page summary)
- Signed chat on online-mode servers is claimed through the parity table but is described as unvalidated for older-version servers.

## Pomme (github.com/PommeMC/Client)

### Takeaway
Pomme is a real, smaller, cleaner client that is easier to understand than Horizon, but clearly unfinished: many entities, block entities and screens are missing, and it cannot join 26.4 or 26.4.1. One person does most of the work.

### Cited Findings

**Check of what the user was told**
- Joins 1.20–26.3: **it is the project's claim** [Claim] — [README](https://github.com/PommeMC/Client/blob/master/README.md). **Contradicted in part by its own test guide**, which says versions below 1.21.5 do not load chunks yet and that a full version sweep is not green [Fact]. — [tests/ingame/README.md](https://github.com/PommeMC/Client/blob/master/tests/ingame/README.md)
- Microsoft login: **correct** [Fact], in the `pomme-auth` crate. — [pomme-auth](https://github.com/PommeMC/Client/blob/master/pomme-auth/src/lib.rs)
- GPL-3.0-or-later: **correct** [Fact], but the singleplayer crate is **AGPL-3.0-or-later** because it links SteelMC, and it is on by default. — [README](https://github.com/PommeMC/Client/blob/master/README.md), [pomme-singleplayer/Cargo.toml](https://github.com/PommeMC/Client/blob/master/pomme-singleplayer/Cargo.toml)
- Fake-site warning: **confirmed from the README**. The only official sources are the GitHub page and pomme.rs. The fake site was not visited. — [README](https://github.com/PommeMC/Client/blob/master/README.md)

**What works and what is missing**
- [Claim] Works: chunk rendering with GPU culling, mobs with skins, weather, sounds and music, resource packs including server packs, crafting, furnaces, anvils, enchanting, chests, recipe book, signed chat, friends list, controllers. — [README](https://github.com/PommeMC/Client/blob/master/README.md)
- [Claim] Self-measured parity (14 Nov 2026, against 26.2): 110 of 111 scenarios match; 91 of 281 screenshots within tolerance; 75 of 157 entities, 6 of 26 block entities, 13 of 21 screens built. — [pomme.rs/parity](https://pomme.rs/parity) (via page summary)
- [Fact] The rendering tracker (last updated 25 Oct 2026, so partly outdated) lists as missing: most particles, projectiles, boats and minecarts, item frames, bosses, enchantment glint, brightness setting, held items on other players, Nether/End fog. Some have been added since. — [#138](https://github.com/PommeMC/Client/issues/138)
- [Fact] December 2026 commits and open PRs are still adding basics such as shulkers, maps, the loom screen, the fire overlay and the player's own hurt sound. — [commits](https://github.com/PommeMC/Client/commits/master), [pull requests](https://github.com/PommeMC/Client/pulls)
- [Fact] Early Iris/OptiFine shader-pack support exists in the source. — [shaderpack module](https://github.com/PommeMC/Client/blob/master/pomme-client/src/shaderpack/mod.rs)
- [Fact] No mod system: a plugin PR has been open since 22 July 2026. — [#390](https://github.com/PommeMC/Client/pull/390)
- [Fact] Singleplayer runs on SteelMC, which calls itself pre-alpha with incomplete survival. — [SteelMC README](https://github.com/Steel-Foundation/SteelMC/blob/master/README.md)
- [Claim] No FPS or RAM numbers are published. — [pomme.rs](https://pomme.rs) (via page summary)

**Activity (27 Dec 2026)** [Fact]
- First commit 2026-03-08; latest 2026-12-24; 1,011 commits, 428 of them since 27 Sep. — [commits](https://github.com/PommeMC/Client/commits/master)
- 21 contributor accounts including a bot. Purdze has 56 % of all commits and the dependency bot 29 %; without the bot, Purdze has about 79 %. — [contributors](https://github.com/PommeMC/Client/graphs/contributors)
- 318 stars, 69 forks, 30 open issues, 50 open PRs, 32 releases; latest stable v0.2.16 on 2026-12-20 with 465 downloads. — [releases](https://github.com/PommeMC/Client/releases)

**Known problems** [Fact]
- An open bug list includes Grim anti-cheat flags, not marked fixed. — [#776](https://github.com/PommeMC/Client/issues/776)
- Its packet-comparison tracker still lists combat, building, inventory and sprint-jump traffic as not yet compared with vanilla. — [#613](https://github.com/PommeMC/Client/issues/613)
- Placing blocks disconnects the player on 1.20.1 servers. — [#1152](https://github.com/PommeMC/Client/issues/1152)
- Also open: missing or invisible entities ([#1082](https://github.com/PommeMC/Client/issues/1082)), containers not opening in singleplayer ([#686](https://github.com/PommeMC/Client/issues/686)), flickering block faces ([#666](https://github.com/PommeMC/Client/issues/666)). A shader crash on an AMD card on Windows was closed ([#939](https://github.com/PommeMC/Client/issues/939)). No NVIDIA-specific issue was found by title search.

**Code quality** [Fact]
- 546 Rust files, 11.7 MB of Rust. [Estimate] about 300,000 lines, some of it generated tables. — [source tree](https://github.com/PommeMC/Client/tree/master)
- Direct Vulkan through the `pyronyx` crate (no DirectX fallback); `winit`, `tokio`, `mimalloc`, `naga`. Does not use Azalea. — [pomme-client/Cargo.toml](https://github.com/PommeMC/Client/blob/master/pomme-client/Cargo.toml)
- CI, scripted in-game tests against a real vanilla server, pinned nightly toolchain, short contributor guide. — [CONTRIBUTING.md](https://github.com/PommeMC/Client/blob/master/CONTRIBUTING.md)

### Inferences
- [Estimate] Pomme's code is about 14 times smaller than Horizon's, so an AI agent can hold far more of it in view. The price is months of unfinished vanilla features before the custom features start.
- A Vulkan-only client is fine for an RTX 2060.
- A personal build can switch singleplayer off (`--no-default-features`) to avoid the AGPL part.

### Gaps
- Share of AI-written code: not stated; could not verify.
- Whether forks may use Pomme's Microsoft app ID: no policy found. Assume not, and register an own app.
- No contributor agreement was found in CONTRIBUTING.md.

## Azalea (github.com/azalea-rs/azalea)

### Takeaway
Azalea is a library for bots, not a playable client: it has no graphics by design. It is useful as MIT-licensed parts (protocol, login, physics, world data) for a client written from scratch.

### Cited Findings
- "Release supports 26.1": **outdated** [Fact]. The newest crates.io release is 0.17.0+mc26.4 (2026-12-13), and the main branch is at 26.4.1. The 26.1 release was 0.16.0 (2026-03-28). — [crates.io](https://crates.io/crates/azalea/versions), [README](https://github.com/azalea-rs/azalea/blob/main/README.md)
- [Fact] Stated non-goals: graphics, several versions at once, Bedrock. Stated goals include not flagging anti-cheats. — [README](https://github.com/azalea-rs/azalea/blob/main/README.md)
- [Claim] Has: physics (entity pushing and sprint-swimming missing), pathfinding, mining, block interaction without client-side prediction, inventories, attacking, Microsoft login. — [README](https://github.com/azalea-rs/azalea/blob/main/README.md)
- [Fact] Open issues matter for a client: inventory click simulation is wrong in several cases ([#363](https://github.com/azalea-rs/azalea/issues/363), [#364](https://github.com/azalea-rs/azalea/issues/364), [#366](https://github.com/azalea-rs/azalea/issues/366)), a wrong first movement packet ([#367](https://github.com/azalea-rs/azalea/issues/367)), failed falling checks on two servers ([#320](https://github.com/azalea-rs/azalea/issues/320)).
- [Fact] First commit 2021-12-06, latest 2026-12-22, 1,984 commits, 121 since 27 Sep; mat-1 wrote 93 %. 858 stars, 26 open issues and PRs, no GitHub releases (published on crates.io). — [repository](https://github.com/azalea-rs/azalea)
- [Fact] 686 Rust files, 5.5 MB, 17 main crates, built on Bevy ECS 0.20. Licence MIT. The changelog warns that most versions break the API. — [Cargo.toml](https://github.com/azalea-rs/azalea/blob/main/Cargo.toml), [CHANGELOG.md](https://github.com/azalea-rs/azalea/blob/main/CHANGELOG.md)
- [Fact] `azalea-graphics` is an outside experimental fork that adds rendering; its README names 26.2. — [azalea-graphics](https://github.com/urisinger/azalea-graphics)

### Inferences
- Bots tolerate small differences from vanilla that a human player on an anti-cheat server would not. Azalea's prediction and inventory gaps would have to be fixed first.

### Gaps
- Azalea publishes no client performance numbers. AI-code share not stated.

## wgpu-mc (github.com/wgpu-mc/wgpu-mc)

### Takeaway
wgpu-mc is the only listed project that plugs a Rust renderer into real Minecraft, but it is mid-rewrite, has had no commits since June 2026, and is not usable as a base for option (d) today.

### Cited Findings
- [Fact] The README says that since June 2026 it is being largely rewritten for Minecraft's new rendering system. Its Fabric mod, Electrum, aims first at full compatibility with Minecraft's backend interface; Rust terrain rendering comes later. — [README](https://github.com/wgpu-mc/wgpu-mc/blob/main/README.md)
- [Fact] Built against 26.2-rc-1, Java 25, wgpu 29. — [gradle.properties](https://github.com/wgpu-mc/wgpu-mc/blob/main/gradle.properties), [wgpu-mc/Cargo.toml](https://github.com/wgpu-mc/wgpu-mc/blob/main/rust/wgpu-mc/Cargo.toml)
- [Fact] First commit 2021-02-22, last commit 2026-06-12, 506 commits, **none in the last 3 months**; birbe wrote 61 %. 606 stars, 11 open issues, no releases. — [commits](https://github.com/wgpu-mc/wgpu-mc/commits/main)
- [Fact] Old open issues include entity rendering, fluid rendering, item rendering and drawing the hand; whether the rewrite changes them is unclear. — [issues](https://github.com/wgpu-mc/wgpu-mc/issues)
- [Fact] 37 Rust files, 351 KB. [Estimate] about 9,000 lines. — [source tree](https://github.com/wgpu-mc/wgpu-mc/tree/main)
- [Fact] **Licence conflict:** the LICENSE file is MPL-2.0, but the Fabric mod's metadata says GPL3. Ask the author before reusing code. — [LICENSE](https://github.com/wgpu-mc/wgpu-mc/blob/main/LICENSE), [fabric.mod.json](https://github.com/wgpu-mc/wgpu-mc/blob/main/fabric/src/main/resources/fabric.mod.json)

### Inferences
- [Estimate] Even when finished, the first goal (a compatible backend) keeps Minecraft's Java render logic and the Java memory use. It would not deliver the RAM goal.

### Gaps
- No published performance numbers.

## Licences: what forking or releasing would require

### Takeaway
All of these can be forked for personal use with no duties. Publishing a fork of Horizon or Pomme means publishing its full source under the same licence family. Azalea's MIT crates can go into either. This is a plain-language summary, not legal advice.

### Cited Findings

| Project | SPDX identifier | Licence file |
| --- | --- | --- |
| Horizon | LGPL-3.0-or-later (older code also MIT) | [LICENSE](https://github.com/horizon-rust/horizon/blob/main/LICENSE) |
| Pomme | GPL-3.0-or-later; singleplayer crate AGPL-3.0-or-later; allocator crate MIT | [LICENSE](https://github.com/PommeMC/Client/blob/master/LICENSE) |
| Azalea | MIT | [LICENSE.md](https://github.com/azalea-rs/azalea/blob/main/LICENSE.md) |
| wgpu-mc | MPL-2.0 (mod metadata says GPL3) | [LICENSE](https://github.com/wgpu-mc/wgpu-mc/blob/main/LICENSE) |
| Sodium | PolyForm Shield 1.0.0 (not open source) | [LICENSE.md](https://github.com/CaffeineMC/sodium/blob/dev/LICENSE.md) |

- Publishing a modified **Horizon (LGPL)** or **Pomme (GPL)**: offer the complete matching source, keep licence and copyright notices, mark the files as changed with dates, include the licence texts, and add no extra restrictions. A modified LGPL work must stay LGPL or move to GPL. — [LGPL-3.0](https://www.gnu.org/licenses/lgpl-3.0.html), [GPL-3.0](https://www.gnu.org/licenses/gpl-3.0.html)
- **AGPL** adds a duty to offer source to people who use a modified version over a network. — [AGPL-3.0](https://www.gnu.org/licenses/agpl-3.0.html)
- **Azalea inside a GPL or LGPL client: yes.** The FSF lists the MIT (Expat) licence as GPL-compatible; keep Azalea's copyright notice. Horizon's own rules accept MIT code. — [FSF licence list](https://www.gnu.org/licenses/license-list.html), [Horizon CONTRIBUTING.md](https://github.com/horizon-rust/horizon/blob/main/CONTRIBUTING.md). Working example: Torch, an AGPL client, bundles Azalea. — [torch-client](https://github.com/torch-client/torch-client)
- Copying **Pomme code into a Horizon fork** makes the combined client GPL, and upstream Horizon would refuse it. — [Horizon CONTRIBUTING.md](https://github.com/horizon-rust/horizon/blob/main/CONTRIBUTING.md)
- **Sodium** may be used and shared unmodified alongside a mod, but its licence bars products that compete with it, so forking Sodium into an own renderer is risky. — [Sodium LICENSE.md](https://github.com/CaffeineMC/sodium/blob/dev/LICENSE.md)

### Inferences
- **Sign-in is a bigger hurdle than the licence.** Any client that logs in by itself (options a and b) needs its own Azure app and Mojang approval. A Fabric mod (option c) started from an existing approved launcher does not.
- Pomme says it ports the game line by line from decompiled code, and Horizon's structure mirrors Mojang's. Whether publishing such code is safe under Mojang's terms is an open legal question that a fork inherits. — [Pomme README](https://github.com/PommeMC/Client/blob/master/README.md), [Horizon Cargo.toml](https://github.com/horizon-rust/horizon/blob/main/Cargo.toml)

### Gaps
- No trademark or naming policy for forks was found for either project; a public fork should use its own name and logo.

## Other projects worth knowing

### Takeaway
Two finds matter most. **Arctic** is already option (c): a Rust launcher plus Fabric client mod with most of the user's checklist. **Sunrise** appears to be a more restrictively licensed offshoot of Horizon (inferred: it publishes the same v0.2.97 benchmark run, file name included). Among Rust servers, only Horizon's own is close to complete enough for singleplayer.

### Cited Findings

**Clients and launchers** (stars and dates from the GitHub API, 27 Dec 2026)
- **Arctic Launcher** — GPL-3.0, 51 stars, created 2026-09-25, active. [Claim] Rust launcher plus a client mod for real Minecraft 1.7.10 to current: 129 built-in mods with 53 HUD widgets, waypoints, minimap, freelook, friends, cosmetics, replays, and automatic install of Sodium, Lithium, FerriteCore and others. — [arctic-launcher](https://github.com/brksfrb/arctic-launcher)
- **Sunrise** — 181 stars, created 2026-10-29, active. Same feature list and the same benchmark run as Horizon, on 26.3. Its description mentions Forge and Fabric mods, but its README says Java mods do not run. Licence is PolyForm Shield plus extra terms, so not open source. — [sunrise](https://github.com/sunrise-org/sunrise)
- **Torch** — AGPL-3.0, 71 stars, created 2026-09-27. [Claim] joins 26.2, 26.1.1 and 1.21.11; 400 FPS against 180 and 700 MB against 2.3 GB at 32 chunks. Early development. Ships a click-GUI and a seed cracker, which many survival servers would treat as cheating. — [torch-client](https://github.com/torch-client/torch-client)
- **mcrs** — README says MIT or Apache-2.0, 83 stars, active. Bevy-based server and client on a 26.4 snapshot. World generation and rendering work; most gameplay is missing. — [mcrs](https://github.com/PfauLabs/mcrs)
- **Photon** (Vulkan, 26.2, pre-alpha, last push 2026-11-12) and **MCRE** (an experiment, last push 2026-10-26). — [photon-client](https://github.com/PhotonMC/photon-client), [mcre](https://github.com/mcre-engine/mcre)
- **Stevenarella** — Apache-2.0, 1,545 stars, last push 2026-12-20, but its table stops at 1.18.2 and the author calls it just for fun. — [stevenarella](https://github.com/iceiix/stevenarella)
- **Leafish** — Apache-2.0, 920 stars, fork of Stevenarella. Last push 2024-08-02, so effectively dormant; its version table starts at 1.16.5 and marks those versions as missing features. — [Leafish](https://github.com/Lea-fish/Leafish)
- **Minosoft** (Kotlin, not Rust) — GPL-3.0, up to 1.20.4; the author no longer adds versions. — [Minosoft](https://github.com/Bixilon/Minosoft)
- **Radiance** (Java mod with a C++ Vulkan renderer) — GPL-3.0, 1,207 stars, last push 2026-09-30. Shows that option (d) can work, though its focus is ray tracing, not FPS. — [Radiance](https://github.com/Minecraft-Radiance/Radiance)

**Servers that could supply singleplayer later**
- **Horizon server** — in the Horizon repository; already powers its singleplayer. — [server benchmarks](https://github.com/horizon-rust/horizon/blob/main/docs/performance/server-benchmarks.md)
- **Pumpkin** — GPL-3.0, 13,408 stars, pushed 2026-12-27. Under heavy development; mobs, bosses and villagers marked work in progress. [Claim, measured by Horizon on 26.3] 80 MB idle and a 0.1 s start. — [Pumpkin](https://github.com/Pumpkin-MC/Pumpkin)
- **SteelMC** — AGPL-3.0, 1,046 stars, pushed 2026-12-26, 26.3. [Claim] world generation matches vanilla in 7,500 tested chunks; survival incomplete. — [SteelMC](https://github.com/Steel-Foundation/SteelMC)
- **FerrumC** — MIT, 2,479 stars, 1.21.8. Its README says it is not actively maintained. — [ferrumc](https://github.com/ferrumc-rs/ferrumc)
- **Valence** — MIT, 3,289 stars, last push 2026-06-15. A framework without vanilla gameplay. — [valence](https://github.com/valence-rs/valence)
- **Minestom** — Apache-2.0, Java, 26.4.1. Also a framework without vanilla gameplay, and it needs Java. — [Minestom](https://github.com/Minestom/Minestom)

### Inferences
- Dozens of small Rust clients appeared since October 2026. Most have under 50 stars and are too young to depend on.

### Gaps
- None of these clients were tested. Arctic's own FPS effect is not measured in the parts read.

## What this means for the four options

### Takeaway
The evidence argues against (a) and (d). The real choice is between **(b) building on Horizon**, which has the highest FPS and RAM potential with higher risk, and **(c) a Fabric mod on Sodium**, which is the safest on public servers with less to gain. If Horizon is chosen, start with its mod system or a very thin fork, not a hard fork.

### Cited Findings
- See the sections above; no new sources here.

### Inferences
All of these are the researcher's judgement.

| Option | For | Against |
| --- | --- | --- |
| (a) From scratch in Rust | Full control; Azalea (MIT) helps with protocol | Pomme is still missing basics after 9 months; needs own Mojang sign-in approval; anti-cheat risk |
| (b) Horizon | Playable now; most of the checklist exists; best published FPS and RAM | 85 days old, mostly AI-written, huge and fast-moving; anti-cheat fixes still landing this week; no Fabric mods; public fork needs own sign-in approval |
| (b) Pomme | Smaller and clearer code; GPL | No 26.4; many missing entities and screens; no mods; one main developer |
| (c) Rust launcher + Fabric mod on Sodium | Real Minecraft, so full compatibility and all Fabric mods; Arctic proves the model | Java memory use stays; Horizon's own test shows Sodium roughly level with vanilla averages on a fast CPU and better 1% lows |
| (d) wgpu-mc | Keeps Fabric mods with a Rust renderer | Stalled since June, unfinished rewrite, unclear licence |

- A cheap way to decide: the user installs Horizon from its official site and measures FPS, 1% lows, RAM and kicks on their own PC and usual servers, against 26.4.1 with Sodium. That answers the largest unknown before any code is written.
- Use an account the user can afford to lose access with on servers during that test, because an anti-cheat false positive can mean a ban.

### Gaps
- Real multiplayer FPS on a Ryzen 5 3600 and RTX 2060 for any of these options.
- How public survival servers treat Horizon or Pomme.
