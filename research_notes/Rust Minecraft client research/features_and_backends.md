# Features and backends for a native Rust Minecraft: Java Edition client

Research date: 27 December 2026. All pages were read online on that date.

**Labels used**
- **[Fact]** = stated by a primary source (official docs, a server's own rules, package registry data).
- **[Claim]** = a project or company describing itself; not independently checked.
- **[Report]** = a third party's first-hand report, or a forum quote of an official text.
- **[Excerpt]** = seen only as a search-engine excerpt because the page refused my reader. Lower confidence.
- **[Estimate]** = my own judgement or arithmetic.

**Two findings the report should lead with**
1. An open-source Rust rewrite of Minecraft Java Edition already exists and is popular: Horizon (26.4.1, LGPL-3.0, WebAssembly and native mods, HUD editor, resource packs). See the "Prior art" section. It changes the build-from-scratch question.
2. Some servers only allow named clients, so a new client can be against the rules there no matter which features are switched off. See the restrictions section.

---

## 1. Feature table: what each feature does, needs, costs, and whether servers restrict it

### Takeaway
Most must-have features are small HUD work once the protocol, inventory and renderer exist. Of the 64 features, the ones with a clear server-rule problem are minimap, waypoints, freelook, hit-distance display and fullbright; several others are limited in part (zoom, fog, hitboxes, building guide, text hotkeys, coordinates, multiple accounts).

### How to read the table
- "How it works" and "Needs" are **[Estimate]**: my analysis from observed behaviour and general protocol knowledge. They are not quotes from Lunar or Doki. Check packet-level details against the protocol notes.
- "Difficulty" is **[Estimate]** and assumes the base client (protocol, world, renderer, inventory, text rendering, settings storage) already exists. Small = days, medium = a week or two, large = many weeks.
- "Restricted?" means: **Yes** = at least one server rule or official-guide quote bans it; **Sometimes** = banned in part, only in some forms, or a vanilla server setting switches it off; **No evidence** = I found no ban in the rule pages I read. "No evidence" is not permission.
- Separately, Lunar and Feather let any server switch off almost any mod, so "a server can turn it off in Lunar" is true for nearly every row ([Apollo mod list](https://lunarclient.dev/apollo/introduction), [Feather mod list](https://feather-server-api.pages.dev/server-api/mods)). I did not count that as evidence of a restriction.

### Must-have features

| Feature | What it does | How it works | Needs | Difficulty | Restricted? |
|---|---|---|---|---|---|
| FPS counter | Shows frames per second | Rolling average of frame times | Frame timer | Small | No evidence. One server lists FPS displays as allowed ([Peanut SMP, 17 Aug 2026](https://peanutsmp.com/mod-guide)) |
| Keystrokes | Shows WASD, mouse, space presses | Mirrors local input state | Input layer | Small | No evidence |
| CPS counter | Clicks per second | Counts clicks in a 1 s sliding window | Input layer | Small | No evidence for the display. Auto-clicking is banned ([Peanut SMP](https://peanutsmp.com/mod-guide)) |
| Ping display | Shows latency | Reads the server's player-list latency value; no extra packets needed | Player list data | Small | No evidence |
| Coordinates and direction | XYZ and facing | Reads local player position | Player state; server's reduced-debug flag | Small | **Sometimes.** The vanilla `reduced_debug_info` rule hides the F3 position line ([Minecraft Wiki, debug screen](https://minecraft.wiki/w/F3)); a fair client should hide its own readout too, as Horizon does ([Horizon pvp.md](https://github.com/horizon-rust/horizon/blob/main/docs/pvp.md)) |
| Armor and item durability | Own gear and wear | Reads damage values on own inventory items | Inventory, item components | Small | No evidence for your own gear. **Showing other players' armor or health is banned** in Hypixel's guide as quoted in Nov 2023 ([Hypixel forum](https://hypixel.net/threads/allowed-mods-and-resource-packs.5545563/)) and by [CraftHorizon, 1 Jul 2026](https://classicscraftworks.gitbook.io/crafthorizon/extra-documentation/banned-restricted-mods) |
| Potion effect timers | Active effects and time left | Tracks effect add/remove events, counts down locally | Effect state | Small | No evidence |
| Drag-and-resize HUD editor | Move, scale, snap widgets | Edit mode over a widget layout tree, anchors stored as screen percentages | HUD system, saved layout, undo | Medium | No evidence |
| Toggle sprint and sneak | Press once to keep sprinting or sneaking | Latches the key state locally; same packets as holding | Input layer | Small | No evidence for the toggle; [Pika Network](https://support.pika-network.net/articles/modifications) and [Minr](https://wiki.minr.org/Mod_Whitelist) list it as allowed. **Leave out "fly boost"**, which Lunar bundles here ([Lunar options](https://lunarclient.dev/apollo/developers/mods/togglesneak)) and Pika limits to one game mode |
| Custom crosshair | Own shape, color, size | Replaces the crosshair sprite with drawn shapes | HUD renderer | Small | No evidence; listed as allowed by [Peanut SMP](https://peanutsmp.com/mod-guide) |
| Zoom | Narrows view while held | Animates field of view and mouse sensitivity | Camera | Small | **Sometimes.** Hive lists "FOV changers" that zoom as denied ([Hive, a Bedrock network, Excerpt](https://support.playhive.com/allowed-and-denied-mods/)). Allowed by Peanut SMP and Minr |
| Waypoints | Saved places shown in the world | Stores points per server and dimension; projects them to screen | Local storage, world-to-screen math | Medium | **Yes.** [Parallel](https://parallelmc.org/?p=751) lists "Minimap or waypoint mods" as cheating (undated page, © 2026) |
| Low input delay mode | Reduces time from click to screen | Short frame queue, sleep before reading input, vendor low-latency modes | Swapchain control, precise sleep, optional Vulkan extensions | Medium (basic), large (vendor modes) | No evidence. Must not touch attack or hit timing: Pika bans "hit delay fix" style mods ([Pika](https://support.pika-network.net/articles/modifications)) |
| Skip hidden mobs and players | Doesn't draw entities behind walls | Visibility test per entity against solid blocks, off the main thread. The common Java mod uses asynchronous path tracing ([Entity Culling](https://modrinth.com/mod/entityculling)) | World block data, worker threads | Medium | No evidence; allowed by [Minr](https://wiki.minr.org/Mod_Whitelist). It hides things, so it gives no advantage |
| Frame time graph | Shows stutter | Ring buffer of CPU and GPU times drawn as bars | GPU timestamp queries | Small | No evidence |
| Built-in benchmark | Repeatable test | Fixed world, fixed camera path, warm-up, then average, 1% low and slowest frame | Local world or recorded scene, frame timer | Medium | No evidence |
| Settings presets | Low, balanced, high | Named bundles of settings | Settings system | Small | No evidence |
| Low FPS in background | Saves power when unfocused | Caps frame rate on focus loss | Window events | Small | No evidence; [Minr](https://wiki.minr.org/Mod_Whitelist) allows the equivalent mod |
| Official skins and capes | Shows real skins; change skin or cape | Reads signed `textures` data; uploads through Mojang's profile API ([Mojang API](https://minecraft.wiki/w/Mojang_API)) | Login token, image cache | Medium | No evidence |
| Microsoft login | Signs in with a paid account | Microsoft, Xbox Live, XSTS, Minecraft token, ownership check, profile ([auth flow](https://minecraft.wiki/w/Microsoft_authentication)) | **Mojang approval of your app ID**, secure token storage | Medium, plus waiting time | No evidence |
| Server list, quick join | Saved servers, one-click join | Status ping, stored list; optionally imports `servers.dat` | Status protocol, local file | Small | No evidence |
| Settings profiles | Switch whole setups, per server | Named copies of settings with auto-switch rules | Settings system | Small | No evidence |
| Color themes | Rust-colored and other looks | Design tokens applied to all UI | UI system | Small if planned from day one | No evidence |
| Import my resource packs | Loads existing packs | See section 5 | Full asset pipeline | Large | **Sometimes.** X-ray packs are banned ([Pika](https://support.pika-network.net/articles/modifications), [Parallel](https://parallelmc.org/?p=751)). Lunar refuses to load them ([Lunar FAQ](https://www.lunarclient.com/faq)) |
| Add-on browser | Find and install add-ons | Reads a signed index, checks hashes, shows permissions | Section 4 | Large | **Sometimes**, by add-on. Whitelist servers ban anything unlisted ([Minr](https://wiki.minr.org/Mod_Whitelist)) |

### Nice-to-have features

| Feature | What it does | How it works | Needs | Difficulty | Restricted? |
|---|---|---|---|---|---|
| Item counter | Counts arrows, blocks, potions | Sums matching stacks | Inventory | Small | No evidence |
| Scoreboard controls | Move, scale, hide numbers | Restyles the server scoreboard | Scoreboard data | Small | No evidence |
| Boss bar, player list tweaks | Move, resize, show ping numbers | Restyles existing data | Boss bar and player list data | Small | No evidence |
| Clock, session timer | Real time and play time | System clock | None | Small | No evidence |
| Hit color | Changes the red hurt flash | Tint in the entity shader | Entity renderer | Small | No evidence |
| Combo and hit distance | Hits in a row; reach of last hit | Counts confirmed hits; measures eye to hit point | Combat events, hitboxes | Small to medium | **Yes for hit distance.** Hypixel's guide, quoted Nov 2023, excludes "player distance/range" ([Hypixel forum](https://hypixel.net/threads/allowed-mods-and-resource-packs.5545563/)). No evidence for the combo count. **Possible unfair advantage** if it highlights who is in range |
| Low fire, low shield | Moves overlays out of view | Offsets first-person overlays | First-person renderer | Small | No evidence |
| Hitbox display | Outlines entity boxes | Draws box lines | Entity data | Small | **Sometimes.** `reduced_debug_info` disables the F3+B effect ([game rules](https://minecraft.wiki/w/Gamerules)). [Purity Vanilla, 14 Jan 2026](https://blog.purityvanilla.com/Rules-Clarification) allows two hitbox mods. Keep to what F3+B shows |
| Low health, totem alerts | Warns you | Watches own health and item count | Player state | Small | No evidence |
| Old 1.7-style animations | Old swing, block and hit look | Alternate first-person animation curves | Animation system | Medium | No evidence. Must be visual only |
| Freelook | Look around without turning | Separates camera angle from player angle | Camera | Small | **Yes. Unfair-advantage risk.** Disabled on Hoplite ([Lunar, Excerpt](https://lunarclient.com/news/why-lunar-client-is-the-best-for-playing-hoplite)); Hypixel's guide bars changing the player's perspective ([Hypixel forum, Nov 2023](https://hypixel.net/threads/allowed-mods-and-resource-packs.5545563/)); absent from Purity's exhaustive list. Allowed by [Pika](https://support.pika-network.net/articles/modifications) |
| Fullbright | Removes darkness | Overrides the light map | Lighting shader | Small | **Yes on some.** [Parallel](https://parallelmc.org/?p=751) lists it as cheating. Allowed by Peanut SMP and CraftHorizon. **Possible unfair advantage** |
| Block outline style | Color, thickness, fill | Restyles the targeted-block outline | Line renderer | Small | **Sometimes.** [Minr](https://wiki.minr.org/Mod_Whitelist) bars persistent block highlighting. Only outline the targeted, visible block |
| Time and weather changer | Local sky and weather | Overrides client-side values | Sky renderer | Small | No evidence |
| Fog control | More or less fog | Overrides fog distances | Fog shader | Small | **Sometimes. Unfair-advantage risk.** Peanut SMP bans removing fog under lava ([Peanut SMP](https://peanutsmp.com/mod-guide)) |
| Particle controls | Hide or reduce particles | Filter by type | Particle system | Small | No evidence |
| Camera shake and bobbing | Tone down motion | Scales hurt tilt and bobbing | Camera | Small | No evidence |
| Name tag tweaks | Size, background, own tag | Restyles tags | Text in world | Small | No evidence for styling. Lunar's API lets servers override tag render distance ([Server Rule module](https://lunarclient.dev/apollo/developers/modules/serverrule)). Never draw tags vanilla hides |
| Minimap | Corner map | Builds a top-down image from loaded chunks | Chunk data, map cache | Large | **Yes. Unfair-advantage risk.** Hypixel's guide excludes mini-maps ([forum, Nov 2023](https://hypixel.net/threads/allowed-mods-and-resource-packs.5545563/)); Parallel bans them; Pika bans ones showing players or mobs; Peanut SMP and Purity need entity radar and cave mode off |
| Better chat | Tabs, search, timestamps | Stores messages locally and filters | Chat, text layout | Medium | No evidence; chat mods allowed by Peanut SMP |
| Shulker and map previews | Hover to see contents | Reads item component data already sent | Tooltips | Small | No evidence; allowed by [Peanut SMP](https://peanutsmp.com/mod-guide) |
| Inventory search | Highlights matching items | Name filter over open container | Container UI | Small | No evidence for searching. **Auto-sorting is different:** Pika bans Inventory Tweaks, Peanut SMP says own risk |
| Screenshot manager | View, copy, delete | Local gallery | File access, image decode | Small | No evidence |
| Chunk borders | Shows chunk edges | Line grid | Line renderer | Small | **Sometimes.** `reduced_debug_info` disables F3+G ([game rules](https://minecraft.wiki/w/Gamerules)) |
| Light level overlay | Shows where mobs can spawn | Reads block light near player | Light data | Medium | No evidence; allowed by Peanut SMP and CraftHorizon |
| Building guide | Ghost blocks from a schematic | Loads a schematic, draws it, marks mistakes | Schematic parser, translucent rendering | Large | **Sometimes.** Viewing is limited to one world on [BossCraft, Oct 2026 or Jun 2026 (date written 06/10/2026)](https://bosscraft.gitbook.io/bosscraft/rules). Automatic placing is banned by Parallel, Peanut SMP, Purity and CraftHorizon |
| Text hotkeys | Key sends a saved message | One key, one message or command | Chat | Small | **Sometimes.** Peanut SMP allows single actions only; Lunar's article on Hypixel counts chat macros as disallowed automation ([Lunar, Feb 2023](https://www.lunarclient.com/news/is-lunar-client-an-approved-mod-on-hypixel-network)); Pika allows them |
| Hide my name | Replaces your name on your screen | Text substitution at draw time | Text renderer | Small | No evidence |
| Distant low-detail terrain | Shows land past server range | Saves seen chunks, builds simplified meshes | Storage, level-of-detail renderer | Large | **Sometimes.** Allowed by Peanut SMP and CraftHorizon. Mine in Abyss bans mods that download the map, naming Bobby ([rules](https://outline.mineinabyss.com/s/home/doc/rules-UnvYizZ7Y0)), which could cover it. [Hello Miners](https://hellominers.com/t/announcement-distant-horizons-mod/24369) allows it but can withdraw that (2022). **Possible unfair advantage** |
| RAM limit setting | Caps memory | A native client has no Java heap; cap mesh, texture and chunk caches instead | Cache budgets | Medium | No evidence |
| Item customizer | Scale and position held items | Transform before drawing | First-person renderer | Small | No evidence |
| Custom capes | Capes other users of this client see | Backend maps player ID to approved image | Section 3 | Medium client, large service | No evidence from servers. Mojang's rules bar servers from selling capes (section 3) |
| Emotes | Dances others can see | Client plays a keyframe animation; backend relays "player X started emote Y" | Player animation system, live relay | Large | No evidence |
| Discord status | Shows what you play | Local link to the Discord app | Discord crate | Small | No evidence |
| Friends list | Add friends, see online | Mojang now has an official friends and presence API since 26.2 (section 3) | Login token | Small to medium | No evidence |
| See friends' server | Shows server address | Needs own opt-in service; official presence doesn't show the address | Section 3 | Medium | No evidence. Privacy risk |
| Multiple accounts | Switch logins | Several stored tokens | Secure storage | Small | **Sometimes.** The feature is fine, but alt use is limited: [BossCraft](https://bosscraft.gitbook.io/bosscraft/rules) allows alts only as chunk loaders |
| Automatic updates | Installs new versions | Signed update check | Section 7 | Medium | No evidence |
| Crash reports | Helps fix bugs | Saves a crash file, asks before sending | Section 8 | Medium | No evidence |

### Cited Findings: servers that limit whole clients, not just features
- [Fact] Minr allows only Vanilla, Forge, Fabric, Quilt and OptiFine, names Lunar and Feather as not allowed, and treats any unlisted client as forbidden — [Minr whitelist, edited 21 Nov 2026](https://wiki.minr.org/Mod_Whitelist)
- [Fact] BossCraft allows Badlion, Lunar, Feather and 5Zig and "NOTHING ELSE!" — [BossCraft rules](https://bosscraft.gitbook.io/bosscraft/rules)
- [Fact] Purity Vanilla calls its allowed-mod list exhaustive and says other modifications may be bannable — [Purity, 14 Jan 2026](https://blog.purityvanilla.com/Rules-Clarification)
- [Excerpt] Hypixel's official guide says a modification that doesn't clearly fit an allowed category should be assumed disallowed — [Hypixel support](https://support.hypixel.net/hc/en-us/articles/6472550754962/)

### Cited Findings: how servers switch map features off
- [Fact] Xaero's map mods obey hidden chat codes a server can send to turn off cave mode and entity radar. It relies on the client cooperating — [Planet Minecraft page](https://www.planetminecraft.com/mod/xaeros-minimap/), [Fair Play for Xaero's Maps](https://www.modpackindex.com/mod/168912/fair-play-for-xaeros-maps) (both Excerpt)

### Inferences
- [Estimate] A built-in "fair play" profile, on by default on any multiplayer server, would avoid most problems: minimap without entities or caves, no freelook, no fullbright, no hit distance, no waypoints on servers that ban them, fog left at vanilla.
- [Estimate] A per-server rules file (feature off, with a link to that server's rule) is cheap to build and fits a player with no fixed servers. It needs hand upkeep.
- [Estimate] Identify the client honestly in the "brand" field rather than claiming to be vanilla. Hiding it would look like evasion to server staff.

### Gaps
- Hypixel's, Hive's and MCC Island's official rule pages refused my reader (HTTP 403). I used forum quotes from Nov 2023 and search excerpts, so current wording needs a manual check.
- DonutSMP's official mod rules: could not verify. Only modpack marketing claims turned up.
- A search excerpt said Mine in Abyss names Distant Horizons, Voxy and Fullbright. The page I opened named only Bobby. Could not verify the rest.
- No page I read banned keystrokes, CPS, combo counters, item counters or old animations, but I read about ten servers, not a full sample.

---

## 2. What Doki Client and Lunar Client actually are

### Takeaway
The description of Doki is correct on all points: a Rust launcher plus an in-game client that runs on normal Java Minecraft, with Sodium, Iris and 84 listed mods. Neither Doki nor Lunar has replaced the Java game; both are fast because they tune it.

### Cited Findings: Doki Client
- [Claim] Launcher "built in Rust" with Tauri 2, version 2.0.0, for Windows and Linux, no Mac — [dokiclient.com](https://dokiclient.com/)
- [Claim] The in-game part, doki Core, has 84 mods, opens with Right Shift, and works on 1.21.11 and 26.x. Iris is included and matched to the bundled Sodium — [dokiclient.com](https://dokiclient.com/)
- [Claim] Exact doki Core versions: 1.21.11, 26.1.2, 26.2, 26.3, 26.4.1. Any Fabric mod can run beside it — [doki vs Lunar page](https://dokiclient.com/compare/doki-vs-lunar-client)
- [Claim] Its benchmark ran Doki and Lunar on Java 25, and added a small Fabric recorder mod to every client — [doki benchmark](https://dokiclient.com/benchmark). This confirms the in-game client runs on Java.
- [Claim] Only some of the 84 mods are named publicly: Keystrokes, CPS, Coordinates, FPS, Waypoints, Zoom, Freelook, Toggle Sprint, emote wheel — [doki client page](https://dokiclient.com/client)
- [Claim] Source code is private. Installers and checksums are public on GitHub. The Windows installer isn't code-signed, so SmartScreen warns — [doki trust page](https://dokiclient.com/trust)
- [Claim] Friends, chat and cosmetics use doki's own service. Emotes are passed to nearby players and not stored; messages are deleted after a day; under-18s are asked to have a guardian's permission — [doki privacy policy, 25 Dec 2026](https://dokiclient.com/legal/privacy)
- [Claim] It offers offline profiles for people without a paid account — [dokiclient.com](https://dokiclient.com/)

**Doki's own benchmark** [Claim], Minecraft 26.3, i5-12400, RTX 2060 SUPER, 1080p, 32 chunks, 26 Dec 2026 — [doki benchmark](https://dokiclient.com/benchmark)

| Client | Average FPS | 1% low | Slowest frame |
|---|---|---|---|
| Lunar | 1,233 | 503 | 18 ms |
| doki | 1,200 | 591 | 16 ms |
| Fabulously Optimized | 708 | 310 | 29 ms |
| Vanilla | 589 | 253 | 19 ms |

This is a company testing its own product in a flat, frozen world. Real servers will be far lower.

### Cited Findings: Lunar Client
- [Claim] Free "modpack" with over 75 mods for 1.7, 1.8, 1.12 and 1.16 to 1.21, on Windows, macOS and Linux — [Lunar FAQ](https://www.lunarclient.com/faq). The FAQ is behind the changelog.
- [Claim] Support now reaches 26.4.1, including NeoForge (21 Dec 2026). It uses its own Java runtime on Fabric and NeoForge — [Lunar changelog](https://lunarclient.com/changelog)
- [Fact] Apollo, its server API, documents option pages for roughly 100 mods, which is the best public feature list — [Apollo introduction](https://lunarclient.dev/apollo/introduction)
- [Claim] Cosmetics are sold in a store and tied to the player's UUID. Lunar+ is a subscription — [Lunar FAQ](https://www.lunarclient.com/faq)

### Cited Findings: what Apollo lets servers do
- [Fact] A server can turn any mod on or off and change single settings, per player or for everyone. The player's own value returns when the override is cleared — [Mod Setting module](https://lunarclient.dev/apollo/developers/modules/modsetting)
- [Fact] Other rules include blocking shaders, blocking chunk reloads, overriding brightness and overriding name tag distance — [Server Rule module](https://lunarclient.dev/apollo/developers/modules/serverrule)
- [Fact] MIT licensed; runs on Bukkit, Folia, Minestom, BungeeCord and Velocity — [Apollo on GitHub](https://github.com/LunarClient/Apollo)
- [Excerpt] Servers detect Lunar when the client registers the `lunar:apollo` plugin channel — [Apollo player detection docs](https://98a45b48.lunarclient-dev.pages.dev/apollo/developers/lightweight/json/player-detection)
- [Fact] Feather has the same idea: "blocked" mods can't be turned back on, "disabled" ones can — [Feather server API](https://feather-server-api.pages.dev/server-api/mods). [Excerpt] Badlion also has one and can cap clicks per second — [Badlion mod API](https://github.com/BadlionClient/BadlionClientModAPI/blob/master/readme.md)

### Inferences
- [Estimate] Copy the idea, not the channel. Registering `lunar:apollo` would tell servers the player is on Lunar, which is false. Publish a small open channel of your own where a server can list features to switch off.
- [Estimate] Doki's offline profiles are something to avoid. Horizon removed the same option on 9 Nov 2026 and now requires an account that owns the game ([Horizon account doc](https://github.com/horizon-rust/horizon/blob/main/docs/microsoft-account.md)).

### Gaps
- The full list of Doki's 84 mods: could not verify. The site names only a few.
- No independent benchmark of Doki was found.

---

## 3. Cosmetics and friends: backend, identity, cost, duties

### Takeaway
A tiny cosmetics service can run at $0 on Cloudflare's free tier, and roughly $5 to $20 a month at 10,000 daily users. The best identity proof is Mojang's player certificate, checked offline, because a developer reported that Mojang blocks calls from Cloudflare Workers. Friends may not need a backend at all.

### Cited Findings: proving identity without passwords
**Option A, the join/hasJoined handshake**
- [Fact] The client posts its token, UUID and a server ID to Mojang's `join` endpoint. A server then asks `hasJoined` with the name and the same ID, and gets the verified profile back — [protocol encryption page](https://minecraft.wiki/w/Java_Edition_protocol/Encryption)
- [Estimate] So the backend sends a random one-time ID, the client joins with it, and the backend checks. The token goes only to Mojang.
- [Fact] Joins are limited to 6 per 30 seconds per account — [Mojang API](https://minecraft.wiki/w/Mojang_API)

**Option B, the player certificate (recommended)**
- [Fact] Mojang issues each signed-in player a key pair and signs the public key, and publishes the keys needed to check that signature — [Mojang API](https://minecraft.wiki/w/Mojang_API)
- [Report] A Rust launcher project moved from A to B because "Mojang's firewall answers every request from a Cloudflare Worker with 403". Its backend checks the certificate offline with bundled Mojang keys, then checks a signed challenge. The signature covers the UUID, expiry and key. Merged 23 Oct 2026 — [ash-backend PR 17](https://github.com/sisi-j/ash-backend/pull/17)
- [Report] An older Mojang bug ticket about Cloudflare Workers being throttled was closed "Won't Fix" — [WEB-6431, Excerpt](https://bugs-legacy.mojang.com/browse/WEB-6431)

### Cited Findings: friends without a backend
- [Fact] Java Edition has had an official friends list since 26.2, with an API for friends and presence — [Friends List](https://minecraft.wiki/w/Friends_List), [Mojang API](https://minecraft.wiki/w/Mojang_API)
- [Fact] It shows Offline, Online or In a world. Joining through it was removed before 26.2 shipped, and incoming requests are off by default — [Friends List](https://minecraft.wiki/w/Friends_List)
- Whether Mojang allows third-party clients to use this API: could not verify.

### Cited Findings: free tiers, checked 27 Dec 2026

| Service | Free allowance | Catch | Source |
|---|---|---|---|
| Cloudflare Workers | 100,000 requests/day, 10 ms CPU each | Paid plan starts at $5/month | [pricing, 21 Dec 2026](https://developers.cloudflare.com/workers/platform/pricing/) |
| Cloudflare D1 (database) | 5M rows read/day, 100,000 written/day, 5 GB | Don't store live presence here | same |
| Cloudflare Durable Objects (live links) | 100,000 requests/day, 13,000 GB-s/day | Use WebSocket hibernation or idle time is billed | same |
| Cloudflare R2 (images) | 10 GB, 1M writes, 10M reads/month, free downloads | Storage price rises to $0.0185/GB on 1 Jan 2027 | [R2 pricing, 15 Dec 2026](https://developers.cloudflare.com/r2/pricing/) |
| Supabase | 500 MB database, 5 GB egress, 200 live connections, 50,000 monthly users | Pauses after 1 week idle; Pro is $25/month | [pricing](https://supabase.com/pricing) |
| Fly.io | $5 of usage a month once a card is added, up to 3 machines | Card needed; smallest machine is $2.19/month | [pricing](https://docs.fly.io/about/pricing) |
| Oracle Always Free | 2 Arm cores and 12 GB RAM total, 200 GB disk, 10 TB egress | Idle machines can be reclaimed; capacity shortages; you run the server yourself | [Oracle docs](https://docs.oracle.com/en-us/iaas/Content/FreeTier/freetier_topic-Always_Free_Resources.htm) |

### Inferences: monthly cost [Estimate]
Assumptions per active user per day: 60 API requests, 10 live connections, 200 small messages, 20 seconds of active relay time, 60 image reads, one 20 KB cape stored.

| Users active each day | Requests/day | Cost per month |
|---|---|---|
| 1 | 60 | $0 |
| 100 | 6,000 | $0 |
| About 1,600 | 100,000 | $0, at the free limit |
| 10,000 | 600,000 | About $15: $5 plan, $2.40 requests, $0.75 relay requests, $4.40 relay time, $2.90 image reads |

- If 10,000 is the number of registered users and 10 to 20% play daily, it sits near the free limit: $0 to $5.
- Caching capes on the player's PC and asking for many players in one request matters more than the choice of host.
- Not included: a domain name, moderation time, legal advice.
- On the free plan, going over a limit means failures rather than a bill. That is the safer default with no budget. The client must work normally when the service is down.

### Inferences: smallest design that works [Estimate]
1. Launch with a fixed set of capes and emotes shipped inside the client. The backend then stores only "player ID, cape number". No uploads means almost no moderation.
2. Look up capes in batches, by hashed player ID if possible, so the service doesn't learn who plays near whom.
3. Relay emotes only between users of this client, with a rate limit.
4. Add uploaded capes much later, with approval by hand before anyone else sees them.
5. Show a friend's server only if that friend turns it on for that person.

### Cited Findings: duties once others use it
- [Excerpt] UK: the Online Safety Act puts duties on whoever controls a user-to-user service, including an illegal content risk assessment and a way to report content. Duties scale with size and risk, with no exemption to apply for — [Ofcom Q&A, 28 May 2025](https://www.ofcom.org.uk/siteassets/resources/documents/online-safety/information-for-industry/other/online-safety-act-explained-qa-web.pdf?v=409647), [GOV.UK explainer](https://www.gov.uk/government/publications/online-safety-act-explainer/online-safety-act-explainer)
- [Excerpt] UK: the Children's code covers games and apps children are likely to use, and small businesses aren't exempt — [ICO](https://ico.org.uk/for-organisations/uk-gdpr-guidance-and-resources/childrens-information/childrens-code-guidance-and-resources/age-appropriate-design-a-code-of-practice-for-online-services/services-covered-by-this-code/)
- [Excerpt] US: amended COPPA rules took full effect on 22 April 2026, including a written retention policy and no indefinite retention of children's data — [FTC, Dec 2026](https://www.ftc.gov/news-events/news/press-releases/2026/12/ftc-warns-four-companies-about-compliance-childrens-privacy-law)
- [Excerpt] Mojang's guidelines let servers sell cosmetics except capes or anything imitating them — [Usage Guidelines](https://www.minecraft.net/en-us/usage-guidelines)
- [Estimate] Practical minimum: a privacy page, a delete-my-data button, short log retention, a report link, no chat, no ads, and no sale of capes. This isn't legal advice.

### Gaps
- minecraft.net timed out twice, so I read its guidelines only as excerpts. Whether free custom capes in a client are tolerated: could not verify.
- The Cloudflare block rests on one project's report. Test it before choosing.
- Which privacy laws apply depends on where the operator and users live, which I did not assume.

---

## 4. Add-on system

### Takeaway
Use WebAssembly (wasmtime) as the only format for add-ons from other people, start with a small HUD-only API, and never expose tokens or raw packets. Add Luau later if beginners need simple scripts. Do not accept native Rust plugins from strangers, because nothing can contain them.

### Cited Findings: versions and licenses
From the crates.io API on 27 Dec 2026 [Fact].

| Crate | Version | Released | License |
|---|---|---|---|
| [wasmtime](https://crates.io/crates/wasmtime) | 52.0.1 | 22 Dec 2026 | Apache-2.0 WITH LLVM-exception |
| [wit-bindgen](https://crates.io/crates/wit-bindgen) | 0.64.1 | 11 Dec 2026 | Apache-2.0 WITH LLVM-exception OR Apache-2.0 OR MIT |
| [wasmi](https://crates.io/crates/wasmi) (interpreter) | 2.0.6 | 11 Dec 2026 | MIT/Apache-2.0 |
| [extism](https://crates.io/crates/extism) | 1.42.0 | 7 Dec 2026 | BSD-3-Clause |
| [mlua](https://crates.io/crates/mlua) (Lua and Luau) | 0.12.3 | 22 Nov 2026 | MIT |
| [libloading](https://crates.io/crates/libloading) (native) | 0.9.1 | 13 Nov 2026 | ISC |
| [abi_stable](https://crates.io/crates/abi_stable) (native) | 0.11.3 | 12 Oct 2023 | MIT/Apache-2.0 |
| [stabby](https://crates.io/crates/stabby) (native) | 72.1.16 | 20 Jul 2026 | EPL-2.0 OR Apache-2.0 |

### Comparison

| Question | WebAssembly (wasmtime) | Luau (mlua) | Native Rust plugin |
|---|---|---|---|
| Can it reach files or network by itself? | No, only what the host hands over ([wasmtime security](https://docs.wasmtime.dev/security.html)) | No; `io` and `package` removed, `os` cut down ([Luau sandbox](https://luau.org/sandbox)) | Yes, everything the player can |
| Memory limit | Yes, set by host | Yes, `set_memory_limit` ([mlua docs](https://docs.rs/mlua/latest/mlua/struct.Lua.html)) | No |
| Stop a stuck add-on | Yes. Epoch checks cost around 10%; fuel is exact but slower ([docs](https://docs.wasmtime.dev/examples-interrupting-wasm.html)) | Yes, `set_interrupt` (Luau only) | No |
| Speed [Estimate] | Near native inside; batch the calls out | Slower, fine for HUD text | Fastest |
| Beginner ease [Estimate] | Harder: needs a compiler | Easiest: edit a text file | Hardest, breaks between compiler versions |
| Crash isolation [Estimate] | Good | Good | None |
| Safe for strangers' code? [Estimate] | Yes, best choice | Mostly | No |

### Cited Findings: lessons from others
- [Fact] Zed runs extensions as WebAssembly components on wasmtime, with a versioned interface so old add-ons keep working. A GitHub repository is its source of truth for the list — [Zed blog, 21 Oct 2024](https://zed.dev/blog/zed-decoded-extensions)
- [Fact] Zed's sandbox was escaped through the installer, not the runtime: an archive with a symbolic link could write anywhere. CVE-2026-27976, score 8.8 — [OSV, Excerpt](https://osv.dev/vulnerability/CVE-2026-27976)
- [Claim] Horizon has three kinds: data-only mods, sandboxed WebAssembly mods, and native mods described as "Full speed, full trust" — [Horizon modding intro](https://github.com/horizon-rust/horizon/blob/main/docs/modding/src/introduction.md)
- [Claim] Obsidian now scans every plugin version automatically and saves manual review for popular or flagged ones — [Obsidian blog, Excerpt](https://obsidian.md/blog/future-of-plugins/)
- [Fact] wasmtime ships a major version monthly. Versions divisible by 12 get 24 months of support, others 2 months — [release policy](https://docs.wasmtime.dev/stability-release.html). [Estimate] So pin 48, not 52.

### Inferences: limits that work [Estimate]
**Can be stopped**
- Token theft from memory: add-ons never receive tokens, and a sandboxed one can't read host memory.
- File and network access: off by default. Offer "fetch from this one listed address" only as a permission the player sees.
- Freezing the game: a time budget per frame (start with 0.2 ms per add-on, 1 ms total), then pause the add-on.
- Most cheats: offer no function for sending packets, clicking, moving, aiming, or listing entities the player can't see.
- Installer attacks: accept a single `.wasm` file plus a manifest, not an archive. If archives are needed, reject links and `..` paths.

**Can't be stopped**
- A bug in the sandbox itself. Keep the engine updated.
- Tricking the player, for example a HUD panel that asks for a password. Label every add-on's panel with its name.
- Misuse of allowed data. If an add-on can read player positions and draw, it can build a radar. Don't offer that data.
- Someone changing the client itself. Open source or not, a determined person can add cheats. Only servers can police that.

### Inferences: a free reviewed list on GitHub [Estimate]
1. One public repository holds `index.json`. Each entry has name, version, author, source link, permissions, file hash (SHA-256) and client API version.
2. Authors open a pull request. An automated job builds the add-on from source and compares hashes. You read the permissions and the code, then merge.
3. Reviewed files are copied to your own GitHub release, so an author can't swap them later.
4. The index is signed with an offline key ([minisign-verify](https://crates.io/crates/minisign-verify) 0.3.2, MIT). The public key is built into the client.
5. The client refuses anything with a bad signature or hash, an older index than it last saw, or a listed block. The block list is how you pull a bad add-on.

Supporting facts: release files must be under 2 GiB, with no limit on total size or bandwidth ([GitHub releases](https://docs.github.com/en/repositories/releasing-projects-on-github/about-releases)). GitHub Pages has a soft 100 GB/month limit ([Pages limits](https://docs.github.com/en/pages/getting-started-with-github-pages/github-pages-limits)). Artifact attestations show which source built a file, but don't prove it is safe ([GitHub docs](https://docs.github.com/en/actions/concepts/security/artifact-attestations)).

With little coding experience, reviewing strangers' code is the weak point. Until someone experienced can help, publish only your own add-ons, or only ones with no permissions.

### Gaps
- Current cost per call for WebAssembly components: no reliable benchmark found. Measure it with real HUD add-ons.
- How Horizon reviews and signs mods: the pages I read don't say.

---

## 5. Resource packs in 26.x

### Takeaway
Loading a player's existing packs means building most of Minecraft's asset system: models, item definitions, atlases, fonts, sounds and languages. Packs that replace core shaders are the hard part for a non-Java renderer. Connected textures and emissive textures are the OptiFine extras to do first.

### Cited Findings: what a pack holds
- [Fact] Folders under `assets/<namespace>`: `atlases`, `blockstates`, `equipment`, `font`, `items`, `lang`, `models`, `particles`, `post_effect`, `shaders`, `sounds`, `texts`, `textures`, `waypoint_style`, plus `sounds.json`. `pack.mcmeta` is the only required file — [Resource pack](https://minecraft.wiki/w/Resource_pack)
- [Fact] `min_format` and `max_format` replaced `pack_format`. Formats now have minor numbers — [Pack format](https://minecraft.wiki/w/Pack_format)

| Version | Format | Notable change |
|---|---|---|
| 26.1 | 84.0 | Light map inputs changed; many entity textures moved |
| 26.2 | 88.0 | Several shader sets merged into `core/block` and `core/text`; beds became block models |
| 26.3 | 97.1 | Armor trim palettes moved and are built on demand |
| 26.4 | 102.0 at snapshot 7 | Final number: could not verify |

Sources: [Pack format](https://minecraft.wiki/w/Pack_format), [Resource pack](https://minecraft.wiki/w/Resource_pack)

- [Fact] Item definitions are small decision trees: `model`, `composite`, `condition`, `select`, `range_dispatch`, `empty`, `bundle/selected_item`, `special`, with rules for damage, time, use and custom data — [Items model definition](https://minecraft.wiki/w/Items_model_definition)
- [Fact] Font providers: `bitmap`, `space`, `ttf`, `unihex`, `reference` — [Font definition](https://minecraft.wiki/w/Font_definition)

### Cited Findings: OptiFine-style extras
OptiFine's format documentation is community-written, not official.

| Extra | What it does | Java equivalent today | Priority [Estimate] |
|---|---|---|---|
| CTM, connected textures | Glass and shelves join up; 10 main methods plus overlays, up to 47 tiles ([CTM](https://optifine.readthedocs.io/ctm.html)) | [Continuity](https://modrinth.com/mod/continuity) | High |
| Emissive | Parts of a texture glow ([docs](https://optifine.readthedocs.io/emissive_textures.html)) | [ETF](https://modrinth.com/mod/entitytexturefeatures) | High |
| Random entity textures | Mob variety | ETF | Medium |
| CIT, custom item textures | Renamed or enchanted items look different ([CIT](https://optifine.readthedocs.io/cit.html)) | [CIT Resewn](https://modrinth.com/mod/cit-resewn), last updated Oct 2024 | Medium; vanilla item definitions now cover much of it |
| CEM, custom entity models | New mob shapes and animations, `.jem` and `.jpm` files ([CEM](https://optifine.readthedocs.io/cem.html)) | [EMF](https://modrinth.com/mod/entity-model-features) | Later, large |
| Custom menus | Restyled containers | [OptiGUI](https://modrinth.com/mod/optigui) | Later |

### Cited Findings: how far a Rust client has got
- [Claim] Horizon fully supports block and item models, item definitions, all font types, sounds, atlases, languages, overlays and server packs. Core shaders, connected textures, emissive, CIT and CEM are partial — [Horizon resource-packs.md](https://github.com/horizon-rust/horizon/blob/main/docs/resource-packs.md)
- [Claim] It caps server packs at 250 MiB and checks them with SHA-1 — same page

### Inferences
- [Estimate] Build order: pack stacking and `pack.mcmeta`, textures and atlases, block models, item definitions, fonts, languages, sounds, server packs, connected textures and emissive, then the rest.
- [Estimate] Treat packs as untrusted input. Limit sizes and image dimensions, and reject `..` paths. Server packs come from strangers.
- [Estimate] For core-shader packs, detect them and tell the player what won't show, rather than failing.
- The player supplies their own game files. Don't ship Mojang's assets.

### Gaps
- What share of popular packs need each extra: no data found.
- Shader packs (Iris/OptiFine format) are a separate, much larger job and weren't in this section's scope.

---

## 6. HUD and menu UI in Rust

### Takeaway
Draw the in-game HUD with a small custom retained system on the game's own renderer, and use egui for developer tools and early menus. General UI toolkits either cost too much per frame at 240 Hz or are built to own the window.

### Cited Findings

| Option | Version, license | Fit |
|---|---|---|
| [egui](https://crates.io/crates/egui) | 0.38.1 (15 Dec 2026), MIT OR Apache-2.0 | Runs inside a wgpu game. Its own page says to expect 1 to 2 ms per frame, lays out everything each frame, and styling isn't as powerful as CSS ([README](https://github.com/emilk/egui)) |
| [iced](https://crates.io/crates/iced) | 0.14.0 (7 Dec 2025), MIT | Redraws only on change, has an animation API ([releases](https://github.com/iced-rs/iced/releases)). Better for a separate launcher window [Estimate] |
| [Slint](https://crates.io/crates/slint) | 1.19.1 (24 Nov 2026), GPL-3.0, royalty-free or paid | Free for closed desktop apps if you credit Slint ([pricing](https://slint.dev/pricing)) |
| [gpui](https://crates.io/crates/gpui) | 0.3.0 (9 Dec 2026), Apache-2.0 | Zed's toolkit; built around owning the window [Estimate] |
| Custom, from [taffy](https://crates.io/crates/taffy) 0.17.0 (MIT) for layout and [parley](https://crates.io/crates/parley) 0.14.0 or [cosmic-text](https://crates.io/crates/cosmic-text) 0.19.0 (both MIT/Apache-2.0) for text | see left | Full control of look and cost; more work |

### Inferences [Estimate]
- At 240 Hz a frame is 4.17 ms. 1 to 2 ms of UI would be 24 to 48% of it. A small egui HUD would cost less than that, but the budget should be under 0.2 ms.
- Retained design: each widget keeps its finished shapes and rebuilds only when its value changes (FPS twice a second, coordinates on movement). Draw the whole HUD in one or two draw calls from one texture atlas.
- Themes: name colors by role (background, surface, accent, warning), never by value. Each colorway is then one small file, and add-ons can match the theme.
- Animate position, opacity and color in the shader or by simple interpolation, so moving a panel doesn't redo its layout.
- Minecraft menus also need pack textures, so container screens must use the pack system, not a general toolkit.

### Cited Findings: low input delay
- [Fact] wgpu 31.0.1 has a "maximum frame latency" setting. 1 gives the least delay, 2 is the default — [wgpu docs](https://docs.rs/wgpu/latest/wgpu/type.SurfaceConfiguration.html)
- [Claim] A Java mod sleeps at the start of each frame so input is read as late as possible, and uses NVIDIA Reflex and AMD Anti-Lag 2 through Vulkan on 26.2 and later. It publishes no measurements — [Reflex AntiLag](https://modrinth.com/mod/reflex-antilag)
- [Estimate] Start with latency 1, no vertical sync and a frame cap just under the monitor's rate. Vendor modes can follow; whether wgpu exposes those extensions directly: could not verify.

### Gaps
- No neutral benchmark of these toolkits as a 240 Hz game overlay was found.

---

## 7. Updates and Windows distribution

### Takeaway
With no budget, publish unsigned builds from GitHub with signed updates and accept the SmartScreen warning at first. If the project becomes open source, apply to SignPath for free signing. The Microsoft Store is the only free route without warnings, but approval for this kind of app is uncertain.

### Cited Findings

| Option | Cost | Who can use it | Warning on first run? |
|---|---|---|---|
| Microsoft Store, MSIX package | Free, free developer account | Worldwide | No |
| [SignPath Foundation](https://signpath.org/terms.html) | Free | Open source only, all parts under approved licenses, already released, multi-factor login, manual approval per release. Publisher shows as SignPath Foundation | Yes at first [Estimate, as for other certificates] |
| Azure Artifact Signing | About $9.99/month | Individuals in the USA and Canada only; organizations in more places | Yes, until reputation builds |
| Standard (OV) certificate | $150 to $300/year | Worldwide | Yes, until reputation builds |
| EV certificate | $400+/year | Worldwide | Yes; the instant pass ended in 2024 |
| No signature | Free | Anyone | Yes, stronger, and every version starts from zero |

Sources: [code signing options, 10 Nov 2026](https://learn.microsoft.com/en-us/windows/apps/package-and-deploy/code-signing-options), [SmartScreen reputation, 17 Aug 2026](https://learn.microsoft.com/en-us/windows/apps/package-and-deploy/smartscreen-reputation), [Artifact Signing quickstart, 20 Nov 2026](https://learn.microsoft.com/en-us/azure/artifact-signing/quickstart)

- [Fact] Building reputation can take several weeks and hundreds of clean installs — [SmartScreen reputation](https://learn.microsoft.com/en-us/windows/apps/package-and-deploy/smartscreen-reputation)
- [Fact] Windows 11's Smart App Control can block unsigned files outright unless they have a good reputation — same page
- **Conflict:** Velopack's docs say EV and Azure certificates gain reputation immediately ([Velopack](https://docs.velopack.io/packaging/signing)). Microsoft's own pages say they don't. Trust Microsoft.

**Update crates** [Fact, crates.io]

| Crate | Version | License | Note |
|---|---|---|---|
| [velopack](https://crates.io/crates/velopack) | 1.2.161 (29 Sep 2026) | MIT | Installer plus updates. Feed lists SHA-256 where available ([docs, Excerpt](https://docs.velopack.io/reference/cs/Velopack/VelopackAsset/properties/SHA256)). I found no separate update signature |
| [tauri-plugin-updater](https://crates.io/crates/tauri-plugin-updater) | 2.14.1 (28 Oct 2026) | Apache-2.0 OR MIT | Requires a signature that can't be turned off; works from GitHub releases ([docs](https://v2.tauri.app/plugin/updater/)). Only for Tauri apps |
| [self_update](https://crates.io/crates/self_update) | 1.4.0 (12 Dec 2026) | MIT | Simple GitHub updater |
| [minisign-verify](https://crates.io/crates/minisign-verify) | 0.3.2 (10 Dec 2026) | MIT | Add your own signature check to any of these |

### Inferences [Estimate]
- For personal use at first, no signing is needed.
- Safe pattern: build on GitHub Actions, sign the update file with an offline key, check signature and version in the client, keep the last version for rollback. Never put the signing key in the repository or give it to an AI agent.
- SmartScreen and update signing solve different problems. The first is about Windows trusting you; the second stops a hacked download. Do the second from day one.

### Gaps
- Whether the Microsoft Store or SignPath would accept an unofficial Minecraft client: could not verify.

---

## 8. Discord status and crash reports

### Takeaway
Both are small jobs. Use `discord-rich-presence`, off until the player turns it on. For crashes, write a local report first and send nothing without a click.

### Cited Findings
- [Fact] [discord-rich-presence](https://crates.io/crates/discord-rich-presence) 1.2.0 (21 Dec 2026, MIT) talks to the Discord app on the same PC and needs only a client ID — [docs](https://docs.rs/discord-rich-presence/latest/discord_rich_presence/)
- [Fact] Alternatives: [discord-presence](https://crates.io/crates/discord-presence) 3.2.0 (Jan 2026, MIT) and [discord-sdk](https://crates.io/crates/discord-sdk) 0.4.0 (Dec 2024, MIT OR Apache-2.0)
- [Fact] Crash crates: [human-panic](https://crates.io/crates/human-panic) 2.0.9 writes a readable local report; [crash-handler](https://crates.io/crates/crash-handler) 0.8.1, [minidumper](https://crates.io/crates/minidumper) 0.11.0 and [minidump-writer](https://crates.io/crates/minidump-writer) 0.15.0 capture hard crashes; [sentry](https://crates.io/crates/sentry) 0.49.6 (MIT) uploads
- [Fact] Memory dumps can contain passwords and file paths. Sentry doesn't keep dumps by default, and doesn't clean ones you choose to keep — [Sentry minidumps](https://docs.sentry.io/platforms/native/guides/minidumps/)
- [Fact] Sentry's free plan: 5,000 errors a month, 1 user, 30 days — [Sentry pricing](https://sentry.io/pricing/)

### Inferences [Estimate]
- A dump of this client could contain the Minecraft login token. Prefer a text report: version, graphics card, driver, settings, and the error location, with user name and server address removed.
- Free and private route: a "copy report" button that opens a GitHub issue form for the player to review and send.
- Don't show the server address in Discord by default.

---

## 9. Prior art and naming risks that affect the plan

### Takeaway
Horizon already does much of what this project wants, in Rust, on 26.4.1, under a license that allows building on it. The name "Rust" is also risky for a public release.

### Cited Findings: Horizon
- [Claim] "Minecraft 26.4 rewritten in Rust", supports 26.4.1, multiplayer and full singleplayer, a mod system, HDR and long view distances, on Windows, macOS and Linux. Ships no Minecraft files. LGPL-3.0 or later. The GitHub page showed 16.2k stars and 2.7k forks — [Horizon](https://github.com/horizon-rust/horizon)
- [Claim] 38% more FPS than Java with Sodium, in its own benchmark — same page
- [Claim] Already has a HUD editor, armor, effects, ping, coordinates, combo, reach, FPS, CPS and keystrokes widgets, custom crosshair, hit color, low fire and shield, chat search and a PvP preset — [pvp.md](https://github.com/horizon-rust/horizon/blob/main/docs/pvp.md)
- [Claim] It leaves out freelook, minimap entities and auto-clicking on purpose, and turns fullbright off on other people's servers — [pvp.md](https://github.com/horizon-rust/horizon/blob/main/docs/pvp.md), [extras.md](https://github.com/horizon-rust/horizon/blob/main/docs/extras.md)
- [Report] A second, much smaller Rust launcher and client called ash is in early development — [ash](https://github.com/sisi-j/ash)

### Cited Findings: sign-in approval
- [Fact] New apps must be approved by Mojang by hand before sign-in works — [auth flow](https://minecraft.wiki/w/Microsoft_authentication). [Report] It takes days to weeks, the form asks for a project URL, and you may not use another project's ID — [Horizon account doc](https://github.com/horizon-rust/horizon/blob/main/docs/microsoft-account.md)

### Cited Findings: the name
- [Fact] The Rust Foundation requires written permission to put its "Rust" mark inside another trademark — [policy](https://rustfoundation.org/policy/rust-trademark-policy)
- [Fact] Rust is also a well-known survival game by Facepunch — [Facepunch](https://facepunch.com/games/rust). Its trademark registrations: could not verify.
- [Excerpt] Minecraft's name can't be the main part of a product name — [Usage Guidelines](https://www.minecraft.net/en-us/usage-guidelines)

### Inferences [Estimate]
- Compare three routes before writing the spec: build from scratch, build on Horizon and focus on theme, HUD, cosmetics and add-ons, or write add-ons for Horizon. The second reaches a playable client far sooner for one person with little coding experience.
- "Rust Client" is fine as a private working title. For a public release, pick a name that keeps the rusty look without the bare word, and check it first.

### Gaps
- I did not run Horizon or check its code, so its quality, server compatibility and FPS claims are unconfirmed. I also don't know how servers treat it.
