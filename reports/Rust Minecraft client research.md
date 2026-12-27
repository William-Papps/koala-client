# Build on Horizon, but test first

The best route is to build your client as a set of mods plus a theme on top of **Horizon**, an existing free Minecraft 26.4.1 rewrite in Rust, but only after it beats your current setup in a test on your own PC. Horizon already has what would take the most work to build: native code, multiplayer, singleplayer, resource packs, an add-on system and many of your HUD features. It used **40–47% less RAM** than Java with speed mods in the two tests that compared them. Its speed advantage is not proven, because no published test compares it with today's fastest common Java setup: Minecraft 26.4 with the Sodium mod on Vulkan. **A 20x gain is not possible.** A fair target for your PC is about 1.2–1.5x what you get now, whichever route wins. If Horizon fails the test, the fallback is a normal Fabric mod on top of Sodium. That is safer on servers and has clearer permission from Mojang, but it keeps Java's memory use. Writing a client from scratch, or using the stalled wgpu-mc project, is not worth it.

*Checked 27 December 2026. No client was installed or run for this report. "Confirmed" means read at the source, "claim" means a project describing itself, and "estimate" means a judgement made for this report. "Vanilla" is unmodified Minecraft. Fabric is a tool that loads Java mods, and Sodium is the main free speed mod for it. Vulkan and OpenGL are two ways a game talks to the graphics card; Vulkan is the newer one.*

## 1. The short answer: a thin layer on Horizon, if it passes your test

**Recommendation.** Install nothing new until you have measured your current setup (section 10). Then compare three setups on your PC:

1. Lunar, as you use it now
2. Minecraft 26.4.1 with Sodium on Vulkan
3. Official Horizon

Suggested pass mark for Horizon (a judgement, not a standard): **at least 20% higher average FPS, or 30% better 1% lows, than the best Java setup**, plus clearly lower RAM and no unexplained kicks or rubber-banding over several hours. "1% low" is the FPS during the worst 1% of frames, which you feel as stutter. "Rubber-banding" is the server pulling you back to an earlier position.

If it passes, build mods and a theme for official Horizon. Move to a *fork* (your own changed copy of its code) only when something can't be done as a mod. If it fails, build a Fabric mod on Sodium, started from the official launcher.

**What is achievable (estimate).** About 120–360 FPS where you now see 100–240, whichever setup wins. A sensible goal is 240 FPS in normal play with 1% lows above 120. No evidence supports 240 FPS in every crowded hub. Lower RAM is the most dependable gain. Better 1% lows come next, but one independent test showed the opposite (section 2).

| Biggest risk | Why it matters |
|---|---|
| **1. There may be no FPS win** | Horizon's published lead is against Java on the older OpenGL graphics system. Sodium gains a lot from Vulkan. |
| **2. Servers may flag or refuse it** | Anti-cheat fixes were still landing on 24 and 26 December ([#27772](https://github.com/horizon-rust/horizon/issues/27772), [#29220](https://github.com/horizon-rust/horizon/issues/29220)). Horizon also tells servers it is `vanilla`, which is a transparency problem. |
| **3. You depend on a very young project** | Horizon is 85 days old, mostly AI-written and changes many times a day. Mojang's rules don't address clients like it. If it breaks or disappears, so does your client. |

## 2. 20x is not possible; 1.2–1.5x over your current setup is a fair target

Twenty times your current FPS would be 2,000–4,800 FPS. Your screen shows about 240. The largest gain over normal Minecraft found in any usable test was 5.3x, at 64 chunks, on a much faster graphics card, using a Java mod, in its maker's own test ([Meshelium](https://modrinth.com/mod/meshelium)).

### Estimates for your PC

These are estimates for a Ryzen 5 3600 and RTX 2060 at 1440p. No published test on that combination was found. The ranges show what a well-built client could reach, Rust or Java.

| Situation | Against vanilla 26.4 | Against Lunar | Against Sodium on Vulkan |
|---|---|---|---|
| Open terrain, 12–16 chunks | 1.3–2x, 3x at best | 0.7–1.4x | 0.7–1.4x |
| Crowded hub, 12–16 chunks | 2–3x | 1.3–1.7x | 2.5–3x |
| 32 chunks | 1.2–3x | 0.7–1.7x | 0.7–1.7x |
| With a shader pack | about 1x | about 1x | about 1x |
| RAM, 12–16 chunks | about 40–50% less | probably less, not measured fairly | about 40–50% less |

Two warnings about this table:

- **The low end, 0.7x, would mean slower than today, and it can't be ruled out.** At 16 chunks Horizon averaged 1.31x Java with mods, but that Java setup used OpenGL. In another test, Sodium itself went from 806 to 1,444 FPS (1.79x) by switching to Vulkan ([Nvidium-vk](https://www.curseforge.com/minecraft/mc-mods/nvidium-vk)). Dividing one by the other gives about 0.7x. The two tests used different PCs, so this is a warning and not a prediction. A second, independent test points the same way: Sodium on 26.4 averaged 408 FPS on Vulkan and 221 on OpenGL ([ModHunter](https://themodhunter.com/mods/sodium-26-4/)).
- **The crowd gain is not special to Rust.** It comes from Patchwork, which is a **Java** client built on Fabric and Sodium. Much of that gain is also reachable on the fallback route. No crowd test of Horizon was found.

On your PC the processor is the likelier limit at 9–16 chunks without shaders. At 32 chunks and 1440p the graphics card may take over (estimate).

### What has been measured

**Horizon against Java**, average FPS across four scenes. This is the project's own test on a Ryzen 7 9800X3D and RTX 5080 at 1280x720 in singleplayer. Horizon ran on Vulkan and Java 26.3 on OpenGL ([report](https://github.com/horizon-rust/horizon/blob/main/benchmarks/perf/windows-9800x3d-5080-2026-10-29.md)). The ratios are calculated from its table. Horizon's 1% lows were better than modded Java's in 11 of 12 scenes.

| Chunks | Average vs vanilla | Average vs Java with mods | 1% low vs Java with mods | RAM: Horizon / Java with mods |
|---|---|---|---|---|
| 8 | 1.35x | 1.39x | 1.9x | 1,082 / 1,904 MB |
| 16 | 1.26x | 1.31x | 1.4x | 1,236 / 2,327 MB |
| 32 | 1.19x | 1.39x | 1.2x, but **0.48x over ocean** | 1,730 / 2,895 MB |

**ClientBench**, average FPS / 1% low, on a Ryzen 5 4500 and RTX 5060 with 26.3 at 32 chunks ([data](https://clientbench.org/data/results-v0.3.json)). This is the closest processor match to yours. The site is run by Patchwork's developer, every entry is still marked `parity: pending`, and Lunar ran on OpenGL while the others used Vulkan ([method](https://clientbench.org/method.html)).

| Scene | Vanilla | Lunar | Sodium pack | Patchwork (Java) |
|---|---|---|---|---|
| Terrain flight | 177 / 58 | 481 / 118 | 521 / 182 | 536 / 218 |
| Crowd | 198 / 150 | 314 / 214 | 188 / 166 | 467 / 375 |
| NPC lobby | 174 / 135 | 275 / 188 | 168 / 146 | 471 / 370 |
| 500 named armour stands | 110 / 83 | 430 / 242 | 126 / 113 | 298 (average only) |

Lunar already captures most of the easy gain, so judge any new client against Lunar and not against vanilla.

| Other evidence | Who ran it | Result |
|---|---|---|
| [M1 Pro Mac, 8 chunks](https://minecraftblueprints.org/guides/minecraft-rust-edition) | Independent; the only such Horizon test found | Horizon 178 and 159 FPS; Java with mods 184 and 180. Horizon's 1% lows were **worse** (49 and 48 against 79 and 83). RAM 1,020 against 1,862 MiB |
| [Sodium on 26.4, Ryzen 9 3900X](https://themodhunter.com/mods/sodium-26-4/) | Independent | Sodium averaged 408 FPS on Vulkan and 221 on OpenGL. Vanilla on Vulkan reached 252 |
| [Doki's own test, RTX 2060 SUPER](https://dokiclient.com/benchmark) | Doki | Lunar 1,233, Doki 1,200, vanilla 589 FPS at 1080p in a flat, frozen world |
| [Velo's own test](https://velo-client.com/) | A Lunar competitor | Lunar on 26.2 used 4.9 GB of RAM |

The Doki test uses the graphics card closest to yours. It suggests your 100–240 FPS on real servers is limited by server content (players, text, incoming chunks) more than by drawing simple terrain. That is an inference.

You have 32 GB of RAM, so saving 1–2 GB is welcome but won't raise FPS by itself.

## 3. Four routes compared: only two are worth your time

The Horizon route is split in two, because mods and a fork have very different costs. Effort and risk ratings are estimates.

| | (a) From scratch | (b1) Mods on Horizon | (b2) Fork of Horizon | (c) Fabric mod on Sodium | (d) wgpu-mc |
|---|---|---|---|---|---|
| **FPS potential** | High in theory, nothing to start from | Same as Horizon; unproven against Sodium on Vulkan | Same, and you can change the renderer | Good, with the best published crowd figures of these routes (Patchwork) | Unknown; no figures published |
| **RAM** | Low | Low (about 1.1–1.7 GB measured) | Low | Java level (about 1.9–2.9 GB with a 2 GB limit) | Java level |
| **Server compatibility** | You build it all | Works, with open reports | Same | Best: it is the real game | Real game, unfinished renderer |
| **Fabric mods** | No | No | No | **Yes** | Yes, in principle |
| **Effort** | Extreme | Low to medium | High | Medium | Very high |
| **Upkeep** | Every game version, about four or five a year | Horizon's team follows the game; your mods may need fixes | You merge a very fast-moving codebase | Update for each version; Sodium does its own part | You finish someone else's rewrite |
| **Ban or flag risk** | High at first | Medium | Medium, higher if you touch movement | Low if the features are allowed | Unknown |
| **Login approval** | Needed from Mojang | Not needed on official Horizon | **Needed** | Not needed from the official launcher | Not needed from the official launcher |
| **Written permission** | Not addressed | Not addressed for Horizon itself | Not addressed | **Clearest:** original mods are allowed | Mod rules apply; licence unclear |

**Why (b1) comes first.** It is the only route that starts with native speed, lower RAM, singleplayer, resource packs and an add-on system all working. Horizon's team absorbs the version changes.

**Its weak points.** You would be making a mod collection and theme, not a standalone "Rust Client". You inherit Horizon's bugs and its `vanilla` label. The theme is only partly settled. Horizon mods can [draw on the HUD and in screens](https://github.com/horizon-rust/horizon/blob/main/docs/modding/src/how-to/client/hud-drawing.md) and get their own page under [Options > Mods](https://github.com/horizon-rust/horizon/blob/main/docs/modding/src/how-to/mod-settings.md), and a [resource pack](https://github.com/horizon-rust/horizon/blob/main/docs/resource-packs.md) can change button art and the title background. Whether a mod can replace whole menus or add a settings-profile page was not confirmed. The mods run only on Horizon, so little carries over to route (c) except designs.

**Why (c) is the fallback.** It keeps the real game's movement and network code, so it carries the least server risk. It is also the best-documented path to better crowd performance. A similar project already exists: [Arctic](https://github.com/brksfrb/arctic-launcher) claims a Rust launcher with 129 built-in mods and 53 HUD widgets. Leave out a launcher of your own at first, because it would need Mojang's login approval.

**Why not (a) or (d).** Route (a) repeats Horizon's work, then adds login approval and long accuracy work. Pomme, a serious from-scratch attempt, still lacks basics after nine months. Route (d) has had no commits since 12 June 2026 ([commits](https://github.com/wgpu-mc/wgpu-mc/commits/main)) and has conflicting licence files.

## 4. Existing projects: Horizon is far ahead, but young

| Project | Status on 27 Dec 2026 | What works | What's missing or broken |
|---|---|---|---|
| **[Horizon](https://github.com/horizon-rust/horizon)** | 26.4.1. Created 3 Oct 2026. 16,162 stars, 56,307 commits, 428 open issues | Claims multiplayer, singleplayer, own server, resource packs, PvP HUD and three kinds of mods | No Fabric mods. Anti-cheat and stutter reports. Its older-server support isn't fully tested |
| **[Pomme](https://github.com/PommeMC/Client)** | Built for 26.3. 1,011 commits, one main developer | Login, terrain, mobs, server packs, signed chat | Cannot join 26.4. [75 of 157 entities](https://pomme.rs/parity) built in November. No mods. No FPS figures |
| **[Azalea](https://github.com/azalea-rs/azalea)** | 26.4.1 on its main branch | A library for bots: login, network, physics | No graphics, by design. Known physics and inventory gaps |
| **[wgpu-mc](https://github.com/wgpu-mc/wgpu-mc)** | No commits since 12 June 2026 | Early work on a Rust renderer inside real Minecraft | Unfinished rewrite, no releases |
| **[Patchwork](https://patchworkclient.com/)** | Java, on Fabric and Sodium | Strong crowd results in its developer's own tests | Not vetted for this report |
| **[Arctic](https://github.com/brksfrb/arctic-launcher)** | New, 51 stars | Claims most of your feature list on real Minecraft | Not tested; no FPS effect found |

### Horizon in more detail

**Mods.** Horizon has three kinds, all packed as `.hmod` files ([introduction](https://github.com/horizon-rust/horizon/blob/main/docs/modding/src/introduction.md)):

| Kind | What it is | Trust |
|---|---|---|
| Content | Data and assets, no code | Safest |
| WebAssembly | Small programs kept in a sandbox | Limited to what Horizon allows |
| Native Rust | Compiled into the game on the player's PC | Full trust: it can do anything a normal program can |

There are tutorials, a guide file for coding agents, and an AI skill for porting Java mods. That suits how you plan to work.

**Problems that matter for you:**

| Report | Status |
|---|---|
| A 6 GB RTX 3050 ran out of video memory at 128 chunks ([#13624](https://github.com/horizon-rust/horizon/issues/13624)). Your card also has 6 GB | Partly fixed, open |
| 150–400 ms freezes on a non-Horizon server with far terrain on ([#18554](https://github.com/horizon-rust/horizon/issues/18554)) | Fix merged 23 Dec, no retest shown |
| About half a second of mouse click delay ([#16346](https://github.com/horizon-rust/horizon/issues/16346)) | Open |
| FPS drop while holding Tab ([#29354](https://github.com/horizon-rust/horizon/issues/29354)) | Open |
| Disconnected from a public server that vanilla and Lunar could join ([#25692](https://github.com/horizon-rust/horizon/issues/25692)) | Open |

**How it is made.** The project says most of its code is written by AI agents and that not every line is read by a person ([how it is built](https://github.com/horizon-rust/horizon/blob/main/docs/how-horizon-is-built.md)). It relies on automated comparison with the real game.

**Safety.** Horizon confirms that a look-alike site, `horizonlauncher.net`, spread password-stealing malware in November 2026 ([security page](https://github.com/horizon-rust/horizon/blob/main/docs/security.md)). **Use only playhorizon.dev or the GitHub repository.** Pomme's README also warns of a fake site.

**Privacy.** A setting that is on by default lets anyone look up whether your account played Horizon in the last three hours ([telemetry](https://github.com/horizon-rust/horizon/blob/main/docs/telemetry.md)). You may want to turn it off.

### Licences: what a fork or release requires

A licence is the author's terms for reusing code. Private changes carry no duty to publish under these licences ([GPL FAQ](https://www.gnu.org/licenses/gpl-faq.en.html)).

| Project | Licence | If you publish something based on it |
|---|---|---|
| Horizon | LGPL-3.0-or-later; older code also MIT | Share the full matching source of the fork, keep notices, mark changes. A fork also needs its own login approval ([forking rules](https://github.com/horizon-rust/horizon/blob/main/docs/forking.md)) |
| Pomme | GPL-3.0-or-later; singleplayer part AGPL | The whole client must stay open under the same licence |
| Azalea | MIT | Keep the copyright notice |
| wgpu-mc | MPL-2.0 file, but the mod says GPL3 | Ask the author first |
| Sodium | [PolyForm Shield 1.0.0](https://github.com/CaffeineMC/sodium/blob/dev/LICENSE.md), with a noncompete clause | Having players install it is different from forking it. Check the redistribution terms before bundling it |

Which licence a separately published Horizon mod must use was not checked.

## 5. Performance: entities, HUD and stutter matter more than terrain

At 240 Hz each frame has 4.17 milliseconds. At 9–16 chunks, Sodium and Lunar already draw terrain well. What costs time on servers is players, name tags, HUD text and incoming chunks (estimate, supported by the crowd results above).

**Most of this list is only for someone who changes the renderer.** On the Horizon mod route, your main job is to keep your own HUD cheap.

The ranking is a judgement for your PC at 9–16 chunks.

| Rank | Technique | Best evidence | Who can use it |
|---|---|---|---|
| 1 | Draw entities, text and HUD in large batches | HUD 335 → 630 FPS; 1,000 cows 21 → 82 FPS ([ImmediatelyFast](https://modrinth.com/mod/immediatelyfast), its own test) | Route (c): mods exist. Horizon: your own HUD only, unless forked |
| 2 | Keep at most one frame waiting, and read the mouse last | Fewer waiting frames cut delay from 32.3 to 15.5 ms at 60 Hz ([Themaister](https://themaister.net/blog/2026/07/), Linux) | Fork or from scratch |
| 3 | Prepare chunks in the background, with a limit per frame | Sodium does this ([PR 2887](https://github.com/CaffeineMC/sodium/pull/2887)) | Fork or from scratch |
| 4 | Skip caves and faces you can't see | Removes about 50–99% of geometry ([Checchi](https://tomcc.github.io/2014/08/31/visibility-1.html)) | Fork or from scratch; Sodium has it |
| 5 | Send many draw commands at once | 20–58% less draw time in one test ([McDonald](https://nickmcd.me/2021/04/04/high-performance-voxel-engine/)) | Fork or from scratch |
| 6 | Build all shader programs at start-up | Avoids stutter during play | Fork or from scratch |
| 7 | Smaller terrain data | Mostly saves video memory | Fork or from scratch |
| 8 | Mesh shaders (a newer way to draw terrain) | At 16 chunks slightly **slower**: 1,380 against 1,444 FPS ([Nvidium-vk](https://www.curseforge.com/minecraft/mc-mods/nvidium-vk)) | Not worth it at your distance |
| 9 | Distant low-detail terrain | On servers it mostly shows places you've already visited ([Distant Horizons](https://www.curseforge.com/minecraft/mc-mods/distant-horizons)) | Later, if at all |

**wgpu or direct Vulkan?** wgpu is a Rust library that sits on top of Vulkan and catches many mistakes. Horizon uses it (with its own patches) and Pomme talks to Vulkan directly. If you ever fork or write a renderer, stay with wgpu. Its errors are readable, which matters when an AI writes the code and you can't debug it. No fair test of wgpu's speed cost was found.

**Input delay.** Each waiting frame adds about 4.2 ms at 240 Hz. On any client, turn VSync off and try an FPS cap just below what your PC holds steadily. NVIDIA Reflex helps most when the graphics card is the limit ([NVIDIA](https://www.nvidia.com/en-us/geforce/news/reflex-2-even-lower-latency-gameplay-with-frame-warp)), which is unlikely here. A "low input delay" feature must never send actions to the server early.

**Stutter.** Native code removes Java's memory-cleaning pauses. It does not remove stutter from loading chunks, uploading to the graphics card or game logic. That is probably why Horizon has lost on 1% lows in some tests.

**Shader packs.** Expect little gain, because the graphics card becomes the limit. Existing packs on a non-Java renderer are among the hardest features. Horizon has a loader for them ([shaders](https://github.com/horizon-rust/horizon/blob/main/docs/shaders.md)), but another project page describes that work as being rebuilt and off by default ([roadmap](https://raw.githubusercontent.com/ludovic111/horizon/master/ROADMAP.md)). Keeping shaders late and off fits the evidence.

## 6. Joining servers: use 26.4.1, and avoid needing your own login approval

### Version choice

**Use 26.4.1**, released 17 December 2026 ([Mojang's version list](https://piston-meta.mojang.com/mc/game/version_manifest_v2.json)). Horizon targets it, and Sodium and Lunar ([changelog](https://lunarclient.com/changelog)) support it. Your current 26.2 is two feature releases old. Four releases in 2026 each changed the *protocol*, the language client and server speak, and 26.4.1 changed it again ([protocol list](https://minecraft.wiki/w/Protocol_version)).

| Server version | Share of about 191,300 servers |
|---|---|
| 26.3 | 35.7% |
| 1.21.11 | 19.1% |
| 26.2 | 12.5% |
| 26.4 and 26.4.1 | 7.7% |

Source: [bStats](https://bstats.org/api/v1/plugins/1/charts/minecraftVersion/data), percentages calculated. It counts servers and not players, and misses large custom networks.

So most servers aren't on 26.4.1 yet. A newer client can join an older server if the owner installed ViaVersion, a translation plugin ([project family](https://github.com/ViaVersion/ViaBackwards)). How many have it is unknown.

Horizon also claims a built-in translator down to 1.20.2, but its documentation says older movement and combat aren't fully matched ([older servers](https://github.com/horizon-rust/horizon/blob/main/docs/native-client.md)). Its multiplayer page names only 26.4.1, 26.3 and Horizon's own servers ([multiplayer](https://playhorizon.dev/docs/multiplayer)). **For your first tests, stay on 26.4.1 and 26.3 servers.**

One source of disagreement: for anyone writing their own movement code, 26.3 is the safer first target, because the common server software Paper still labels 26.4.1 builds experimental ([Paper](https://papermc.io/downloads/paper)). That doesn't affect the mod route.

### What a client must handle

| Topic | Plain explanation | What it means for you |
|---|---|---|
| **Microsoft login** | Six steps from Microsoft account to proof you own the game ([steps](https://minecraft.wiki/w/Microsoft_authentication)) | Official Horizon and the official launcher already do this |
| **Approval** | Mojang must add each new app to an allow list ([Mojang](https://help.minecraft.net/hc/en-us/articles/16254801392141)). Unapproved apps get error 403, `Invalid app registration` | Needed only for a fork, a from-scratch client or your own launcher |
| **Encryption** | 26.4 replaced the old method ([Mojang 26.4](https://www.minecraft.net/en-us/article/minecraft-java-edition-26-4)). Projects describe the new one as X25519 | Older tutorials are out of date |
| **Signed chat** | Each message is signed with a key from Mojang. By default, servers refuse unsigned messages ([explanation](https://gist.github.com/kennytv/ed783dd244ca0321bbd882c347892874)) | Must work before a client is usable on public servers |
| **Registry data** | At join, the server sends numbered lists of game content, such as biomes. An unknown number disconnects you ([packets](https://minecraft.wiki/w/Java_Edition_protocol/Packets)) | Already handled by the real game and claimed by Horizon; extra work for a from-scratch client |
| **Server resource packs** | Declining a required pack kicks you ([wiki](https://minecraft.wiki/w/Resource_pack)). Limit 250 MiB | Horizon claims support |

**If you ever need approval:** Mojang's form requires an ownership check before play and says apps that skip it won't be approved ([form](https://aka.ms/mce-reviewappid)). Horizon's documentation says approval takes days to weeks ([account guide](https://github.com/horizon-rust/horizon/blob/main/docs/microsoft-account.md)). Reported results are mixed: one launcher was rejected four times and then approved ([report](https://github.com/WTFLauncher/WTFLauncher/issues/5)), while another says its app was blocked with no reason given ([report](https://learn.microsoft.com/en-us/answers/questions/6056639/minecraft-services-appid-confirmed-blocked-is-ther)). Never borrow another project's login ID.

## 7. Gameplay accuracy decides whether servers trust the client

Many servers run anti-cheat that recalculates what the real game would have done and compares. A client can be completely honest and still be flagged if its movement differs slightly. [Grim](https://github.com/GrimAnticheat/Grim), a common open-source one, starts counting at tiny differences ([settings](https://raw.githubusercontent.com/GrimAnticheat/Grim/2.0/common/src/main/resources/config/en.yml)):

| Check | Default limit in Grim |
|---|---|
| Movement mismatch | Counted from 0.001 blocks per tick (a tick is 1/20 second) |
| Immediate pull-back | 0.1 blocks in one tick |
| Knockback | 0.001 blocks |
| Attack reach | 0.0005 blocks |
| Game speed | 120 ms of drift |

What must match includes walking, jumping, ice, slime, water, knockback, sprint hits, block breaking and the exact order of messages in each tick. Version 26.4 changed several of these rules, including water currents and how angles are rounded ([Grim's code](https://raw.githubusercontent.com/GrimAnticheat/Grim/2.0/common/src/main/java/ac/grim/grimac/utils/math/V26_4VanillaMath.java)).

| Client | What was found |
|---|---|
| **Route (c)** | Keeps the game's own movement and network code, so this work is already done |
| **Horizon** | At least ten separate Grim causes between October and December, mostly fixed ([search](https://api.github.com/search/issues?q=repo:horizon-rust/horizon+GrimAC+OR+%22Grim%22+in:title,body&per_page=30&sort=created)). It passed Grim and was still pulled back on Hypixel ([#14918](https://github.com/horizon-rust/horizon/issues/14918)). That cause was fixed; a later report ([#17703](https://github.com/horizon-rust/horizon/issues/17703)) is closed, but a cure isn't shown |
| **Pomme** | An open report of flags while walking ([#776](https://github.com/PommeMC/Client/issues/776)) |
| **Azalea** | Failed fall checks on two servers ([#320](https://github.com/azalea-rs/azalea/issues/320)) |

No confirmed ban caused only by one of these clients was found. That is weak evidence, because private forums and Discord servers can't be searched. Honest vanilla players are sometimes flagged too.

Horizon's own accuracy pages also disagree. Its [status page](https://github.com/horizon-rust/horizon/blob/main/docs/status.md) says no known gaps remain, but it was last checked on 13 October against 26.3. Its undated [roadmap](https://raw.githubusercontent.com/horizon-rust/horizon/main/ROADMAP.md) lists missing piston pushing, slime bounce and honey behaviour.

**Practical rule:** your mods should draw things and read your own data. They should not change movement, attacks or messages to the server. Toggle sprint is the exception that needs its own test, because Grim lists "Always Sprint" mods as incompatible ([list](https://github.com/GrimAnticheat/Grim/wiki/Known-incompatible-client-mods)).

**If you ever fork,** build automatic comparison with the real game before changing any movement code. It is the only reliable way for you to see whether the AI's work is right.

## 8. Features: Horizon documents 24 of your 64, and six more in part

According to Horizon's own pages, **13 of your 25 must-haves and 11 of your 39 nice-to-haves** exist, built in or as listed mods. Three more from each list exist in part. One, freelook, is left out on purpose. The other 33 were not checked, which doesn't mean they are missing.

**How to read the table.** Priority: M = must-have, N = nice-to-have. Size is the relative work (S, M or L) if you had to build it on a finished client. "None found" means no ban in the rule pages read, **not** permission. The Horizon column comes from its [PvP page](https://github.com/horizon-rust/horizon/blob/main/docs/pvp.md), [extras page](https://github.com/horizon-rust/horizon/blob/main/docs/extras.md), [official mods](https://github.com/horizon-rust/horizon/blob/main/docs/modding/src/start/installing.md) and [mod list](https://playhorizon.dev/mods).

| Feature | Priority | Size | Depends on | Server restrictions | In Horizon |
|---|---|---|---|---|---|
| FPS counter | M | S | Frame timer | None found | Built in |
| Keystrokes | M | S | Key input | None found | Built in |
| CPS counter | M | S | Mouse input | Display fine; auto-clicking banned | Built in |
| Ping display | M | S | Player list | None found | Built in |
| Coordinates and direction | M | S | Player position | Some servers [hide coordinates](https://minecraft.wiki/w/F3); respect that | Built in |
| Armor and item durability | M | S | Inventory | Own gear only; showing others' is [banned on some](https://classicscraftworks.gitbook.io/crafthorizon/extra-documentation/banned-restricted-mods) | Built in |
| Potion effect timers | M | S | Effects | None found | Built in |
| Drag-and-resize HUD editor | M | M | HUD system | None found | Built in |
| Toggle sprint and sneak | M | S | Key input | Allowed by [Pika](https://support.pika-network.net/articles/modifications) and [Minr](https://wiki.minr.org/Mod_Whitelist); check Hypixel | Not checked |
| Custom crosshair | M | S | HUD | None found | Built in |
| Zoom | M | S | Camera | Mostly allowed | Official mod |
| Waypoints | M | M | Saved places | Banned by [Parallel](https://parallelmc.org/?p=751) | Listed mods |
| Low input delay mode | M | M–L | Renderer | None found; must not change hit timing | Not checked; one click-delay report |
| Skip hidden mobs and players | M | M | World data | None found | Not checked |
| Frame time graph | M | S | Frame timer | None found | Not checked |
| Built-in benchmark | M | M | Fixed test world | None found | Developer tool exists; in-game not checked |
| Settings presets | M | S | Settings | None found | PvP preset; others not checked |
| Low FPS in background | M | S | Window focus | None found | Not checked |
| Official skins and capes | M | M | Login | None found | Not checked |
| Microsoft login | M | M | Mojang approval | None found | Built in |
| Server list, quick join | M | S | Status check | None found | Not checked |
| Settings profiles | M | S | Settings | None found | Not checked |
| Color themes | M | S | Menu system | None found | Not checked |
| Import my resource packs | M | L | Asset system | X-ray packs banned | Built in; some extras partial |
| Add-on browser | M | L | Add-on system | Depends on the add-on | Website list; in-game not checked |
| Item counter | N | S | Inventory | None found | Held item only |
| Scoreboard controls | N | S | Scoreboard | None found | Not checked |
| Boss bar and player list | N | S | Server data | None found | Not checked |
| Clock and session timer | N | S | Clock | None found | Clock; timer not checked |
| Hit color | N | S | Entity drawing | None found | Built in |
| Combo and hit distance | N | S–M | Combat events | Distance display [barred in older Hypixel quotes](https://hypixel.net/threads/allowed-mods-and-resource-packs.5545563/) | Built in |
| Low fire and low shield | N | S | Hand view | None found | Built in |
| Hitbox display | N | S | Entity data | Servers can disable it; stay with F3+B | F3+B only |
| Low health and totem alerts | N | S | Own health | Own only; [DonutSMP](https://rules.donutsmp.net/) bans showing others' health | Not checked |
| Old 1.7-style animations | N | M | Animations | None found | Built in (1.8.9 style) |
| Freelook | N | S | Camera | **Banned on several**, such as [MCC Island](https://support.mccisland.net/Approved-Minecraft-Mods-ce2abc6a9c47488ca9a8c5cb4fd9fcfd); Pika allows it | **Left out on purpose** |
| Fullbright | N | S | Lighting | Banned by Parallel; allowed by MCC Island | Built in; off on others' servers |
| Block outline style | N | S | Line drawing | Targeted block only | Built in |
| Time and weather changer | N | S | Sky | None found | Built in |
| Fog control | N | S | Fog | Removing lava fog banned by [Peanut SMP](https://peanutsmp.com/mod-guide) | Not checked |
| Particle controls | N | S | Particles | None found | Not checked |
| Camera shake and bobbing | N | S | Camera | None found | Not checked |
| Name tag tweaks | N | S | World text | Never show hidden tags | Not checked |
| Minimap | N | L | Chunk data | **Often limited:** DonutSMP allows terrain only; MCC Island bans it | Official mod, no entities |
| Better chat | N | M | Chat | None found | Timestamps, search, compact |
| Shulker and map previews | N | S | Tooltips | None found | Not checked |
| Inventory search | N | S | Containers | Searching fine; auto-sorting banned by Pika | Not checked |
| Screenshot manager | N | S | Files | None found | Not checked |
| Chunk borders | N | S | Line drawing | Servers can disable it | Not checked |
| Light level overlay | N | M | Light data | Few rules mention it | Not checked |
| Building guide overlay | N | L | Schematic files | Viewing often allowed; **auto-placing banned** | Listed mods |
| Text hotkeys | N | S | Chat | Mixed; one key, one message at most | Not checked |
| Hide my name | N | S | Text drawing | None found | Not checked |
| Distant low-detail terrain | N | L | Storage, renderer | Could conflict with [map-download bans](https://outline.mineinabyss.com/s/home/doc/rules-UnvYizZ7Y0) | Built in; keep off for now |
| RAM limit setting | N | M | Memory budgets | None found | Not checked |
| Item customizer | N | S | Hand view | None found | Not checked |
| Custom capes | N | M + service | Online service | See below: **drop** | Has own cosmetics; not checked |
| Emotes | N | L | Online service | None found | Not checked |
| Discord status | N | S | Discord app | None found | Not checked |
| Friends list | N | S–M | Mojang service | None found | Not checked |
| See friends' server | N | M | Online service | None found; privacy risk | Not checked |
| Multiple accounts | N | S | Token storage | Second accounts limited on [some servers](https://bosscraft.gitbook.io/bosscraft/rules) | Not checked |
| Automatic updates | N | M | Release system | None found | Not checked |
| Crash reports | N | M | Error capture | None found | Not checked |

Horizon's PvP page is limited to fair-play features on purpose. Your mods should follow the same idea: risky features off by default on public servers, plus an easy off switch per server.

**Custom capes: drop them.** One applicant reported that Mojang's standards for login approval rule out third-party capes ([report](https://github.com/SamuelChung2010/MineGo-Launcher/issues/91)). That text was found nowhere else, so treat it as reported and not official. Mojang also excludes capes from the cosmetics that servers may sell ([Usage Guidelines](https://www.minecraft.net/en-us/usage-guidelines)). Capes also need a server, image moderation and care with children's data. Official Mojang capes are fine.

**Emotes and online services.** A tiny service could run on Cloudflare's free tier, up to about 1,600 daily users by one estimate ([pricing](https://developers.cloudflare.com/workers/platform/pricing/)). Emotes only show for people using the same client, so they add little while the client is just for you.

**Friends.** Java Edition has had an official friends list since 26.2 ([wiki](https://minecraft.wiki/w/Friends_List)). It doesn't show which server a friend is on. Whether other clients may use it could not be confirmed.

**Add-ons.** Horizon's mod system meets the need, though it isn't your *own* system. Prefer WebAssembly mods. Treat native mods like any downloaded program, because nothing contains them. How Horizon reviews mods was not found.

**Resource packs.** Horizon claims full support for models, fonts, sounds and server packs. Connected textures, glowing textures, custom item and mob models and core shaders are partial ([page](https://github.com/horizon-rust/horizon/blob/main/docs/resource-packs.md)). Test your favourite packs early.

## 9. Rules, permission and naming: mods have the clearest footing

*This is information, not legal advice.*

**What Mojang's texts say.** The [EULA](https://www.minecraft.net/en-us/eula) allows sharing original mods for Java Edition that contain no substantial Mojang code. They can't be sold. Sharing modded versions of the game itself is not allowed. Tools are allowed if they don't look official. **Independent from-scratch clients are not addressed**, and neither are mods made for one. So route (c) has clearer written permission than anything built on Horizon. The [Usage Guidelines](https://www.minecraft.net/en-us/usage-guidelines) are relaxed about personal use, but treat sharing as commercial use even when free, and ask for written permission for anything not covered. The [Microsoft Services Agreement](https://www.microsoft.com/en-us/servicesagreement) also applies. It restricts reverse engineering and unauthorised third-party apps that give access to its services. How that applies to a client like Horizon isn't stated.

**What has happened.** On 14 October 2026 a takedown notice targeted a project that called itself a clean-room rewrite, alleging copied files and code ([notice](https://github.com/github/dmca/blob/master/2026/10/2026-10-14-minecraft-5.md)). No Mojang statement about Horizon or Pomme was found. Being online shows tolerance so far, not permission.

**Instruct your AI agent to:** never add Mojang code, textures, sounds or data files to your project, never translate decompiled game code, and note where each idea came from. Horizon itself builds game data from the copy you own.

### Server rules

No page read bans from-scratch clients by name, and none approves them by name.

| Server | Position | Advice |
|---|---|---|
| [Hypixel](https://support.hypixel.net/hc/en-us/articles/6472550754962/) (search excerpts only) | Anything not clearly allowed counts as disallowed | Avoid |
| [Minr](https://wiki.minr.org/Mod_Whitelist) | Allows only listed clients; even Lunar is not allowed | Avoid |
| [BossCraft](https://bosscraft.gitbook.io/bosscraft/rules) | Allows only four named clients | Avoid |
| [DonutSMP](https://rules.donutsmp.net/) | Bans "hacked clients, modified Minecraft clients, or mods that give unfair advantages". No approved list | Ambiguous; avoid until you've checked by hand |
| [Wynncraft](https://forums.wynncraft.com/threads/game-forum-rules.111874/) | Modified clients that give an advantage count as hacking | Check by hand |
| [PvP Legacy](https://pvplegacy.net/mods) | Other clients are allowed if they follow its guidelines | The clearest candidate found for a later test, though it isn't a survival server; read the current page first |
| [2b2t](https://www.2b2t.org/mods/) | Survival. Allows modifications but blocks some, mainly movement cheats | Permissive on paper; its game version and anti-cheat were not checked |

The DonutSMP sentence can be read as targeting only unfair advantage, or as covering any changed client. Every client, launcher and mod must follow its rules, and staff have the final say.

**The `vanilla` label.** Clients send servers a name called the *brand*. Horizon sends `vanilla` to other people's servers ([code](https://github.com/horizon-rust/horizon/blob/main/crates/horizon-client/src/net.rs), [change](https://github.com/horizon-rust/horizon/pull/7978)). The community protocol documentation recommends that third-party clients use their own name ([wiki](https://minecraft.wiki/w/Java_Edition_protocol/Plugin_channels)). Staff therefore can't tell what you are using, and it can look like hiding. The honest approach is to ask staff first, naming Horizon, and to respect a no. If you ever fork, send your own name.

### Naming

"Rust Client" is fine privately and poor for a release. Facepunch owns RUST for games software ([Australian register](https://search.ipaustralia.gov.au/trademarks/search/view/2392187/details)), and its game's program is called `RustClient.exe` ([support page](https://support.facepunchstudios.com/hc/en-us/articles/15041503601437/comments/19119624742941)). The [Rust Foundation](https://rustfoundation.org/policy/rust-trademark-policy/) requires written permission to put its mark inside another trademark. "Minecraft" can't be the main part of a name either.

| Names | Quick check only, nothing is cleared |
|---|---|
| Ferrite, Oxide, Patina, Hematite, Oxidized, Rusty | Already used by Minecraft or Rust-game projects: avoid |
| Verdigris, Corrode | Some overlap |
| Burnish, Corten, Tarnish, Ochre | No Minecraft project found: worth a proper search |

The rusty look itself can stay. A public release also needs a prominent notice that it isn't an official Minecraft product, and a contact address.

## 10. How to run the deciding test fairly

You don't need to code for this. Your AI agent can set up the local server and work out the averages.

**Tools.** [PresentMon](https://github.com/GameTechDev/PresentMon/blob/main/README.md) or [CapFrameX](https://github.com/CXWorld/CapFrameX), which is built on it. Both measure from outside the game, so every client is treated the same. Don't compare in-game FPS counters.

1. **Record today's setup first.** Run Lunar on 26.2 exactly as you use it now. Save screenshots of the settings.
2. **Prepare the three setups on 26.4.1:** Lunar, Fabric with Sodium 0.9.4, and Horizon from playhorizon.dev. Note whether each uses Vulkan or OpenGL. Consider adding Patchwork as a fourth, since it is the strongest Java result found in crowds. It was not vetted here. Horizon needs you to own the game and to have started 26.4.1 once in the official launcher.
3. **Match the settings.** Use 2560x1440 fullscreen with the same render distance, field of view and resource pack. Turn off VSync, G-Sync, Reflex, FPS caps, shaders and far terrain. Close other programs.
4. **Use one local world.** Run Mojang's 26.4.1 server on your PC, reachable only from your PC, with a fixed seed and the area already explored. Join it with all three clients.
5. **Use the same scenes:** standing still, a fixed walk, a fast flight, a crowd of about 100 mobs and armour stands, and a busy HUD with scoreboard and name tags. Test 12 and 16 chunks, then 32.
6. **Warm up, then record.** Wait until FPS is steady, then record 60 seconds. Do five runs after a throwaway run, take the middle result, and rotate the order of the clients ([method](https://clientbench.org/method.html)).
7. **Avoid two PresentMon traps.** Select the game by its process number, because launchers and the local server also run as Java. Above about 800 FPS, add `--set_circular_buffer_size 16384` ([notes](https://github.com/merenotnoonereal/clientbench/blob/main/harness/CAPTURE.md)).
8. **Record memory.** In Task Manager's Details tab, add the columns for private working set (RAM in use), commit size (RAM reserved) and dedicated GPU memory (video memory). Read them at the same moment in each run. Whether the video memory column covers every client was not checked.
9. **Repeat one scene at 1280x720.** If FPS barely changes, your processor is the limit.
10. **Test servers last.** Play on your local server first. Then play for several hours on a 26.4.1 or 26.3 server whose rules clearly allow the client. Write down every kick, pull-back or odd click delay. Don't rank FPS from public servers, because they can't be repeated.

**Reading the result.** Compare Horizon with the best Java result, including Patchwork if you tested it. Differences of 5% or less are a tie. Compare 1% lows only when the same tool calculated them, because there are at least three definitions. Horizon's own 1% lows changed by about 50% between two of its test sessions, so **a 30% win in one session isn't enough. Repeat it on another day.**

| Result | Next step |
|---|---|
| Horizon meets the pass mark twice, with no server problems | Route (b1): mods and theme on official Horizon |
| Faster or lighter, but with kicks or pull-backs | Wait, report the bug, retest a later version |
| Horizon ties or loses on speed | Route (c), or simply use the fastest Java setup now |

Keep the results private for now. Lunar's terms contain no benchmark ban, but they restrict promotional use of the service ([terms](https://www.lunarclient.com/legal/terms)).

A false flag could cost you access to a server, so only test where you could accept that.

## 11. What could not be verified, and what to check by hand

| Open question | Why it matters | How to settle it |
|---|---|---|
| Horizon against Java 26.4 with Sodium on Vulkan | Decides the whole project | Your test |
| Any client on a Ryzen 5 3600 and RTX 2060 at 1440p | Every FPS range here is an estimate | Your test |
| FPS on a busy public server | All good data is singleplayer or lab scenes | Your notes from step 10 |
| Whether Horizon mods can replace whole menus or add settings profiles | HUD, button art and backgrounds can be themed; a fully custom menu might need a fork | Try one small mod |
| The "not checked" features in section 8 | Decides how much work is left | Go through Horizon's menus with the table |
| Whether Horizon mods keep working across its frequent updates | Decides upkeep | Build one small mod, then update Horizon |
| What the 26.4 mod list, which tells servers about client mods, contains in Horizon | Transparency | Ask the project |
| Lunar's graphics system on your version | ClientBench saw OpenGL; [Velo](https://velo-client.com/) labels its run Vulkan | Look at the F3 screen |

**Pages to open yourself,** because they refused automated reading or were seen only in part:

- Hypixel's [allowed modifications](https://support.hypixel.net/hc/en-us/articles/6472550754962/)
- [CubeCraft](https://www.cubecraft.net/threads/official-list-of-allowed-mods.122155/) and Minehut rules (only old forum threads were readable)
- [PvP Legacy's mod policy](https://pvplegacy.net/mods), because it bans multi-version tools and Horizon has a built-in translator
- Horizon's [forking](https://github.com/horizon-rust/horizon/blob/main/docs/forking.md) and [account](https://github.com/horizon-rust/horizon/blob/main/docs/microsoft-account.md) pages, before any fork
- The rules page of every server you want to join

## 12. Sources

Sources are linked where the claims appear. These are the ones that carry the main conclusions.

| Topic | Sources |
|---|---|
| Horizon | [Repository](https://github.com/horizon-rust/horizon) · [benchmark report](https://github.com/horizon-rust/horizon/blob/main/benchmarks/perf/windows-9800x3d-5080-2026-10-29.md) · [PvP page](https://github.com/horizon-rust/horizon/blob/main/docs/pvp.md) · [modding](https://github.com/horizon-rust/horizon/blob/main/docs/modding/src/introduction.md) · [forking](https://github.com/horizon-rust/horizon/blob/main/docs/forking.md) · [accounts](https://github.com/horizon-rust/horizon/blob/main/docs/microsoft-account.md) · [security](https://github.com/horizon-rust/horizon/blob/main/docs/security.md) |
| Other projects | [Pomme](https://github.com/PommeMC/Client) · [Azalea](https://github.com/azalea-rs/azalea) · [wgpu-mc](https://github.com/wgpu-mc/wgpu-mc) · [Arctic](https://github.com/brksfrb/arctic-launcher) · [Patchwork](https://patchworkclient.com/) · [Sodium licence](https://github.com/CaffeineMC/sodium/blob/dev/LICENSE.md) |
| Independent performance tests | [Minecraft Blueprints](https://minecraftblueprints.org/guides/minecraft-rust-edition) · [The ModHunter](https://themodhunter.com/mods/sodium-26-4/) |
| Tests by someone with a stake | [ClientBench](https://clientbench.org/data/results-v0.3.json) · [Doki](https://dokiclient.com/benchmark) · [Velo](https://velo-client.com/) · [Nvidium-vk](https://www.curseforge.com/minecraft/mc-mods/nvidium-vk) · [Meshelium](https://modrinth.com/mod/meshelium) |
| Versions and joining | [Mojang version list](https://piston-meta.mojang.com/mc/game/version_manifest_v2.json) · [26.4 changes](https://www.minecraft.net/en-us/article/minecraft-java-edition-26-4) · [login approval](https://help.minecraft.net/hc/en-us/articles/16254801392141) · [approval form](https://aka.ms/mce-reviewappid) · [bStats](https://bstats.org/api/v1/plugins/1/charts/minecraftVersion/data) |
| Accuracy and anti-cheat | [Grim](https://github.com/GrimAnticheat/Grim) · [Grim settings](https://raw.githubusercontent.com/GrimAnticheat/Grim/2.0/common/src/main/resources/config/en.yml) · [Horizon #14918](https://github.com/horizon-rust/horizon/issues/14918) |
| Rules and naming | [EULA](https://www.minecraft.net/en-us/eula) · [Usage Guidelines](https://www.minecraft.net/en-us/usage-guidelines) · [DonutSMP](https://rules.donutsmp.net/) · [Rust trademark policy](https://rustfoundation.org/policy/rust-trademark-policy/) |
