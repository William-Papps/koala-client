# Gameplay accuracy: what a native third-party Java Edition client must reproduce exactly

Research date: 27 December 2026. Scope: an honest client with no cheats. Nothing here is about bypassing, evading or spoofing anti-cheat.

**Labels used**
- **[Confirmed]** = stated by a primary source or by the source code of the project concerned.
- **[Claim]** = a project describing itself; not independently checked.
- **[Wiki]** = Minecraft Wiki or MCPK wiki (community documentation, usually good, not official).
- **[Estimate]** = my own reasoning.

**Reading method and its limit.** Pages and source files were read online through a fetch tool that returns a summary, not the raw text. Numbers taken from source files (Grim, Azalea) should be re-checked against the file before anyone codes from them. Grim's code is a third party's model of vanilla, not vanilla itself.

## Which version should be targeted, and do newer versions change the rules?

### Takeaway
26.2 is no longer current. The newest release is 26.4.1 (17 December 2026, protocol 779), and both 26.3 and 26.4 changed movement and packet rules, so "26.2 physics" sent under a 26.4 protocol number would be wrong. Pick one version, implement that version's physics exactly, and keep every version-dependent rule behind a version switch.

### Cited Findings
**Releases**

| Version | Released | Protocol | Source |
|---|---|---|---|
| 26.1 | 24 Mar 2026 | 775 | [Wiki 26.1](https://minecraft.wiki/w/Java_Edition_26.1) |
| 26.2 | 16 Jun 2026 | 776 | [Wiki 26.2](https://minecraft.wiki/w/Java_Edition_26.2) |
| 26.3 | 15 Sep 2026 | 777 | [Wiki 26.3](https://minecraft.wiki/w/Java_Edition_26.3) |
| 26.4 | 8 Dec 2026 | 778 | [Wiki 26.4](https://minecraft.wiki/w/Java_Edition_26.4) |
| 26.4.1 | 17 Dec 2026 | 779 | [Wiki 26.4.1](https://minecraft.wiki/w/Java_Edition_26.4.1) |
| 27.1 | Planned Q1 2027, no snapshots listed | – | [Wiki 27.1](https://minecraft.wiki/w/Java_Edition_27.1) |

**What changed in 26.2**
- [Wiki] New attributes `friction_modifier`, `air_drag_modifier` and `bounciness`; beds bounce at 75% instead of 66%; a `#suppresses_bounce` block tag; potent sulfur geysers that push entities upward — [Wiki 26.2](https://minecraft.wiki/w/Java_Edition_26.2)
- [Confirmed, Grim code] Bounce uses a new formula from 26.2: the greater of block restitution and entity bounciness, instead of simply reversing fall speed — [Grim MovementTicker](https://raw.githubusercontent.com/GrimAnticheat/Grim/2.0/common/src/main/java/ac/grim/grimac/predictionengine/movementtick/MovementTicker.java), [Grim BlockProperties](https://raw.githubusercontent.com/GrimAnticheat/Grim/2.0/common/src/main/java/ac/grim/grimac/utils/nmsutil/BlockProperties.java)

**What changed in 26.3**
- [Confirmed, Grim code] Fluid height and eye submersion are tracked per fluid type instead of per water/lava tag — [Grim EntityFluidInteractionV26_3](https://raw.githubusercontent.com/GrimAnticheat/Grim/2.0/common/src/main/java/ac/grim/grimac/predictionengine/EntityFluidInteractionV26_3.java)
- [Confirmed, Grim code] Straw bed has 0 bounce; shelf mushroom has 0.75 — [Grim BlockProperties](https://raw.githubusercontent.com/GrimAnticheat/Grim/2.0/common/src/main/java/ac/grim/grimac/utils/nmsutil/BlockProperties.java)
- [Wiki] Confirm Teleportation now also reports the resulting position and rotation — [Wiki packets](https://minecraft.wiki/w/Java_Edition_protocol/Packets)
- [Wiki] The 26.3 serverbound packet list has separate `attack` and `punch` packets and no serverbound swing packet — [Wiki packets](https://minecraft.wiki/w/Java_Edition_protocol/Packets)
- [Wiki] Fixed: pistons desyncing the client (MC-295756), boats stopping on ice (MC-264003), boats on slime (MC-298431), a swing packet being echoed back (MC-276079) — [Wiki 26.3](https://minecraft.wiki/w/Java_Edition_26.3)

**What changed in 26.4 (large for physics)**
- [Confirmed, Grim code] The sine lookup changed. 26.4+ rounds to the nearest table entry and handles negative angles by symmetry; 1.21.11–26.3 truncates — [26.4 table](https://raw.githubusercontent.com/GrimAnticheat/Grim/2.0/common/src/main/java/ac/grim/grimac/utils/math/V26_4VanillaMath.java), [1.21.11–26.3 table](https://raw.githubusercontent.com/GrimAnticheat/Grim/2.0/common/src/main/java/ac/grim/grimac/utils/math/V1_21_11VanillaMath.java)
- [Confirmed, Grim code] Each fluid type tracks its own current; impulses are summed and the minimum push is applied once to the sum — [Grim EntityFluidInteractionV26_4](https://raw.githubusercontent.com/GrimAnticheat/Grim/2.0/common/src/main/java/ac/grim/grimac/predictionengine/EntityFluidInteractionV26_4.java)
- [Confirmed, Grim code] Fall distance is scaled by fluids after moving, not before; swimming checks the eyes after this tick's fluid update, where older versions used the previous tick — [Grim PlayerBaseTick](https://raw.githubusercontent.com/GrimAnticheat/Grim/2.0/common/src/main/java/ac/grim/grimac/predictionengine/PlayerBaseTick.java)
- [Confirmed, Grim code] The hop out of water needs jumping or swimming from 26.4 — [Grim PredictionEngine](https://raw.githubusercontent.com/GrimAnticheat/Grim/2.0/common/src/main/java/ac/grim/grimac/predictionengine/predictions/PredictionEngine.java). This fits the fixed bugs MC-8959, MC-44560, MC-50749, MC-135211 and MC-135212 about unwanted jumping in water — [Wiki 26.4](https://minecraft.wiki/w/Java_Edition_26.4)
- [Confirmed, Grim code] Explosion push is sent in the newer compact velocity format from 26.4 — [Grim VectorPrecisionConverter](https://raw.githubusercontent.com/GrimAnticheat/Grim/2.0/common/src/main/java/ac/grim/grimac/checks/impl/velocity/VectorPrecisionConverter.java)
- [Wiki] Also: delayed block breaking fix (MC-311994), a stutter from the 26.3 entity interpolation method fixed (MC-311974), item cooldown now applies when using items on entities, snowballs knock players back, a Freezing effect that slows movement, brittle ice that breaks underfoot, non-slippery packed ice bricks — [Wiki 26.4](https://minecraft.wiki/w/Java_Edition_26.4)
- [Wiki] The 26.4 server "more consistently disconnects clients when a packet they sent causes an error" — [Wiki 26.4](https://minecraft.wiki/w/Java_Edition_26.4)
- [Wiki] 26.4.1 lists no movement change; it caps FOV from effects at 135 — [Wiki 26.4.1](https://minecraft.wiki/w/Java_Edition_26.4.1)

**Server and tool support right now**
- [Confirmed] Paper's download page offers 26.3 as the main build, with 26.4.1 behind an "experimental builds" toggle — [Paper downloads](https://papermc.io/downloads/paper)
- [Confirmed] Grim's README says 1.8–26.3, while its code already has 26.4 branches and a 23 Dec commit about 26.4 interpolation — [Grim README](https://raw.githubusercontent.com/GrimAnticheat/Grim/2.0/README.md), [Grim commits](https://github.com/GrimAnticheat/Grim/commits/2.0)
- [Confirmed] Azalea's main branch targets 26.4.1 — [Azalea](https://github.com/azalea-rs/azalea); Horizon targets 26.4.1 — [Horizon](https://github.com/ludovic111/horizon); Pomme joins 1.20–26.3 — [Pomme](https://github.com/PommeMC/Client)

### Inferences
- [Estimate] Best choice today: **build against 26.3 rules first, with 26.4.1 as the immediate next step**, because Paper and Grim are mature on 26.3 and only experimental on 26.4.1. If work starts a month or more from now, go straight to 26.4.x. Choosing 26.2 buys nothing and leaves two rule changes to redo.
- [Estimate] A server can accept a client version through translation, but Grim still judges movement by the *client's* version. The physics must match the version the client announces.

### Gaps
- The wiki's protocol history page returned 404, so I could not date each packet change exactly (for example the version that introduced `punch`).
- Could not verify whether Paper 26.4.1 builds or a Grim release for 26.4.1 are considered stable.

## Movement: which rules, order and number details matter?

### Takeaway
Movement must match vanilla to about a thousandth of a block per tick, because Grim's default mismatch threshold is 0.001. That means the same order of operations, the same float/double mix and the same sine table as vanilla. "Looks right" is not enough.

### Cited Findings
**Base formulas (20 ticks per second)**
- [Wiki] Each tick: add acceleration, move, then apply drag — [MCPK horizontal](https://www.mcpk.wiki/wiki/Horizontal_Movement_Formulas)
- [Wiki] Ground: `v = v_prev × slip_prev × 0.91 + 0.1 × move × effects × (0.6 / slip)³`. Air: `v = v_prev × slip_prev × 0.91 + 0.02 × move`. Sprint multiplier 1.3, sneak 0.3. A sprint-jump adds 0.2 in the facing direction — [MCPK horizontal](https://www.mcpk.wiki/wiki/Horizontal_Movement_Formulas)
- [Wiki] Slipperiness: default 0.6, slime 0.8, ice 0.98 — [MCPK horizontal](https://www.mcpk.wiki/wiki/Horizontal_Movement_Formulas). Blue ice is 0.989 — [Grim BlockProperties](https://raw.githubusercontent.com/GrimAnticheat/Grim/2.0/common/src/main/java/ac/grim/grimac/utils/nmsutil/BlockProperties.java)
- [Wiki] Vertical: jump 0.42 (+0.1 per Jump Boost level), then `v = (v − 0.08) × 0.98` — [MCPK vertical](https://www.mcpk.wiki/wiki/Vertical_Movement_Formulas)
- [Confirmed, Azalea code] Constants are the exact float/double values, not rounded ones: ground factor `0.21600002 / friction³`, air speed `0.02` or `0.025999999` sprinting, vertical drag `0.9800000190734863` — [Azalea lib.rs](https://raw.githubusercontent.com/azalea-rs/azalea/main/azalea-physics/src/lib.rs), [Azalea travel.rs](https://raw.githubusercontent.com/azalea-rs/azalea/main/azalea-physics/src/travel.rs)

**Input scaling (1.21.5 and later)**
- [Confirmed, Grim code] Order: normalise the input vector, multiply by 0.98, multiply by the item-use factor (0.2, or the item's own value from 1.21.11), multiply by the sneaking factor, then a "square" adjustment capped at 1.0. All in 32-bit float. Net effect: straight = 0.98, diagonal = 1.0 — [Grim ModernInputTransformer](https://raw.githubusercontent.com/GrimAnticheat/Grim/2.0/common/src/main/java/ac/grim/grimac/predictionengine/predictions/input/impl/ModernInputTransformer.java)

**Small-speed cut-off**
- [Confirmed, Azalea code] Players zero X and Z *together* when squared horizontal speed is below 9.0e-6; other entities zero each axis below 0.003 — [Azalea lib.rs](https://raw.githubusercontent.com/azalea-rs/azalea/main/azalea-physics/src/lib.rs). MCPK still describes a per-axis cut-off (0.005 before 1.9, 0.003 after), which is out of date for players on current versions — [MCPK horizontal](https://www.mcpk.wiki/wiki/Horizontal_Movement_Formulas)

**Sine table**
- [Confirmed, Grim code] 65,536 float entries, no interpolation. The index rule differs by version (float multiply and `int` cast before 1.21.11; double and `long` truncation for 1.21.11–26.3; rounding for 26.4+) — [VanillaMath](https://raw.githubusercontent.com/GrimAnticheat/Grim/2.0/common/src/main/java/ac/grim/grimac/utils/math/VanillaMath.java), [1.21.11](https://raw.githubusercontent.com/GrimAnticheat/Grim/2.0/common/src/main/java/ac/grim/grimac/utils/math/V1_21_11VanillaMath.java), [26.4](https://raw.githubusercontent.com/GrimAnticheat/Grim/2.0/common/src/main/java/ac/grim/grimac/utils/math/V26_4VanillaMath.java)
- [Confirmed, Grim code] Grim compares offsets as small as 1e-5 to guess whether a client uses the vanilla or the OptiFine table, so a different table is measurable — [Grim TrigHandler](https://raw.githubusercontent.com/GrimAnticheat/Grim/2.0/common/src/main/java/ac/grim/grimac/utils/math/TrigHandler.java)
- [Confirmed] Grim lists a mod as incompatible because it "Violates vanilla mathematical rules" (FPS Plus Legacy Fabric) — [Grim incompatible mods](https://github.com/GrimAnticheat/Grim/wiki/Known-incompatible-client-mods)

**Order of operations in one player tick (from Azalea's port)**
1. Fluid state and fluid pushing
2. Save old position
3. Update swimming
4. "AI step": jump cooldown, small-speed cut-off, sneaking in water (−0.04 Y), jump (10-tick cooldown while held)
5. Travel: one of fluid, gliding or air
6. Effects from blocks touched
— [Azalea lib.rs](https://raw.githubusercontent.com/azalea-rs/azalea/main/azalea-physics/src/lib.rs)
- [Confirmed, Grim code] Within the move step: stuck-speed reset, collisions, on-ground, new box, fall distance, horizontal collision, bounce, tiny-move discard, block speed factor. Block effects run after travel since 1.21.2 — [Grim MovementTicker](https://raw.githubusercontent.com/GrimAnticheat/Grim/2.0/common/src/main/java/ac/grim/grimac/predictionengine/movementtick/MovementTicker.java), [Grim Collisions](https://raw.githubusercontent.com/GrimAnticheat/Grim/2.0/common/src/main/java/ac/grim/grimac/utils/nmsutil/Collisions.java)
- [Confirmed, Grim commit] Stepping on slime also moved after travel (1.21.4+ slowdown) — [Grim commits](https://github.com/GrimAnticheat/Grim/commits/2.0)

**Block-specific effects**

| Block / state | Rule | Source |
|---|---|---|
| Honey | Speed ×0.4; sliding clamps fall to −0.05 and resets fall distance | [BlockProperties](https://raw.githubusercontent.com/GrimAnticheat/Grim/2.0/common/src/main/java/ac/grim/grimac/utils/nmsutil/BlockProperties.java), [Collisions](https://raw.githubusercontent.com/GrimAnticheat/Grim/2.0/common/src/main/java/ac/grim/grimac/utils/nmsutil/Collisions.java) |
| Soul sand | Speed ×0.4; blended toward 1.0 by the movement efficiency attribute since 1.21 | [BlockProperties](https://raw.githubusercontent.com/GrimAnticheat/Grim/2.0/common/src/main/java/ac/grim/grimac/utils/nmsutil/BlockProperties.java) |
| Slime | Friction 0.8, bounce 1.0; sneaking stops entity bounce | [BlockProperties](https://raw.githubusercontent.com/GrimAnticheat/Grim/2.0/common/src/main/java/ac/grim/grimac/utils/nmsutil/BlockProperties.java) |
| Cobweb, sweet berries | Set a "stuck speed" multiplier that also wipes velocity | [Collisions](https://raw.githubusercontent.com/GrimAnticheat/Grim/2.0/common/src/main/java/ac/grim/grimac/utils/nmsutil/Collisions.java) |
| Powder snow | Since 1.21.5: solid 0.9-high shape after a long fall (over 2.5); slowdown comes from a modifier sent by the server | [Collisions](https://raw.githubusercontent.com/GrimAnticheat/Grim/2.0/common/src/main/java/ac/grim/grimac/utils/nmsutil/Collisions.java), [PlayerBaseTick](https://raw.githubusercontent.com/GrimAnticheat/Grim/2.0/common/src/main/java/ac/grim/grimac/predictionengine/PlayerBaseTick.java) |
| Bubble column | Surface: cap +1.8 / −0.9 in steps of 0.1 / 0.03. Inside: cap +0.7 / −0.3 in steps of 0.06 / 0.03 | [Azalea lib.rs](https://raw.githubusercontent.com/azalea-rs/azalea/main/azalea-physics/src/lib.rs) |
| Ladders, vines | Clamp horizontal ±0.15, fall −0.15; sneaking holds; climb 0.2 (scaffolding is an exception) | [Azalea lib.rs](https://raw.githubusercontent.com/azalea-rs/azalea/main/azalea-physics/src/lib.rs) |
| Water / lava | Water slows ×0.8 (×0.9 sprinting); lava ×0.5; lava at or below 0.4 depth uses a different path | [Azalea travel.rs](https://raw.githubusercontent.com/azalea-rs/azalea/main/azalea-physics/src/travel.rs), [MovementTicker](https://raw.githubusercontent.com/GrimAnticheat/Grim/2.0/common/src/main/java/ac/grim/grimac/predictionengine/movementtick/MovementTicker.java) |
| Elytra | Lift from cos² of pitch in 64-bit; drag 0.99 / 0.98 / 0.99 | [Azalea travel.rs](https://raw.githubusercontent.com/azalea-rs/azalea/main/azalea-physics/src/travel.rs) |
| Slow Falling | Gravity becomes the smaller of normal gravity and 0.01 | [MovementTicker](https://raw.githubusercontent.com/GrimAnticheat/Grim/2.0/common/src/main/java/ac/grim/grimac/predictionengine/movementtick/MovementTicker.java) |

**Attributes and effects: trust the server only**
- [Confirmed, Horizon tests] On a server, vanilla never applies item, enchantment or potion modifiers itself; it uses exactly what the server sends. Horizon applied them locally and got 7–8 Grim Simulation flags per run when Speed ran out mid-sprint; 0 after the fix — [Horizon Grim search](https://api.github.com/search/issues?q=repo:horizon-rust/horizon+GrimAC+OR+%22Grim%22+in:title,body&per_page=30&sort=created) (PR #12101), [Horizon #14918](https://github.com/horizon-rust/horizon/issues/14918)
- [Confirmed, Horizon analysis] After respawn or a dimension change the client copies its old attributes to the new player, because the server does not resend them — [Horizon #14918](https://github.com/horizon-rust/horizon/issues/14918)

**Entity pushing and vehicles**
- [Confirmed, Horizon tests] Entities tick in the order they were added, normally the player first. Getting this wrong gave 8 flags walking and 16 sprinting into a pig; 0 after the fix — [Horizon #12388](https://github.com/horizon-rust/horizon/pull/12388)
- [Confirmed, Horizon tests] Boats need water/lava current push, input latched from the previous tick, and riders must not claim to be on the ground — [Horizon Grim search](https://api.github.com/search/issues?q=repo:horizon-rust/horizon+GrimAC+OR+%22Grim%22+in:title,body&per_page=30&sort=created) (#6435, #3875, #4196)
- [Confirmed, Grim code] Grim has separate movement models for horse, camel, pig, strider, happy ghast and nautilus, so each needs its own rules — [Grim file tree](https://api.github.com/repos/GrimAnticheat/Grim/git/trees/2.0?recursive=1)

**Knockback**
- [Confirmed, Grim config] Knockback mismatch threshold is 0.001 — [Grim config](https://raw.githubusercontent.com/GrimAnticheat/Grim/2.0/common/src/main/resources/config/en.yml)
- [Confirmed, Grim code] Before 1.21.9 velocity came in steps of 1/8000; 1.21.9+ uses a compact vector (LpVec3). The client must decode it exactly — [Grim VectorPrecisionConverter](https://raw.githubusercontent.com/GrimAnticheat/Grim/2.0/common/src/main/java/ac/grim/grimac/checks/impl/velocity/VectorPrecisionConverter.java)

### Inferences
- [Estimate] Use 32-bit floats exactly where vanilla does. Do not enable fast-math or fused multiply-add in the physics crate, because either can change the last bits of a result.
- [Estimate] Sine table entries must equal Java's `StrictMath.sin` rounded to float. Generate the table once, store it as data and test it against a table exported from a local Java run.

### Gaps
- Full elytra, riptide, wind-charge, piston and spear-lunge formulas were not collected; each needs its own comparison test.
- Could not verify the exact version in which the player-only combined small-speed cut-off arrived (Grim gates a related rule at 1.21.5).

## What must the client send each tick, and in what order?

### Takeaway
Vanilla sends a strict sequence, and both the vanilla server and Grim check it. At most one movement packet per tick, then a tick-end packet. Actions come before movement, never after it.

### Cited Findings
**Hard rules on the vanilla server (kick or reset)**
- [Wiki] `client_tick_end` must be sent before the next position packet, otherwise the client is kicked with "Invalid move player packet received" — [Wiki packets](https://minecraft.wiki/w/Java_Edition_protocol/Packets). Horizon's team also states vanilla kicks two positions within one client tick — [Horizon #4607](https://github.com/horizon-rust/horizon/pull/4607)
- [Wiki] NaN or infinite coordinates: kick. Over 80 airborne ticks without an exemption: kick for flying — [Wiki packets](https://minecraft.wiki/w/Java_Edition_protocol/Packets)
- [Wiki] Offsets over 0.25 blocks from the server's own collision result: "moved wrongly!" and reset. Too fast: "moved too quickly!" and reset — [Wiki packets](https://minecraft.wiki/w/Java_Edition_protocol/Packets). Paper exposes these as `moved-wrongly-threshold: 0.0625` (squared distance) and `moved-too-quickly-multiplier: 10.0` — [Paper docs](https://docs.papermc.io/paper/reference/spigot-configuration/)
- [Confirmed] Paper's default packet limiter kicks above a rate of 500 packets with a 7-second interval, and Paper also kicks for recipe-click spam. The page summary did not make clear whether 500 is per second or per interval — [Paper global config](https://docs.papermc.io/paper/reference/global-configuration/)

**Movement packets**
- [Confirmed, Azalea code] Send position when it moved more than 2.0e-4 blocks since last sent, or every 20 ticks. Send rotation on any change. If neither, send a status-only packet when the ground flag changed — [Azalea movement.rs](https://raw.githubusercontent.com/azalea-rs/azalea/main/azalea-client/src/plugins/movement.rs)
- [Wiki] The flags byte holds on-ground (0x01) and pushing against a wall (0x02) — [Wiki packets](https://minecraft.wiki/w/Java_Edition_protocol/Packets)
- [Wiki] `player_input` carries forward, back, left, right, jump, sneak and sprint, sent when keys change. Sprint start/stop is still a separate Player Command — [Wiki packets](https://minecraft.wiki/w/Java_Edition_protocol/Packets)

**Order inside a tick**
- [Confirmed, Azalea code] Input packet if changed, then sprint command if changed, then one movement packet — [Azalea movement.rs](https://raw.githubusercontent.com/azalea-rs/azalea/main/azalea-client/src/plugins/movement.rs)
- [Confirmed, Grim code] After the movement packet and before the next transaction reply, these are out of order: attack, punch, interact, use item, block place, digging, abilities, held-slot change, most player commands. Container clicks are exempt since 1.13 — [Grim Post](https://raw.githubusercontent.com/GrimAnticheat/Grim/2.0/common/src/main/java/ac/grim/grimac/checks/impl/misc/Post.java)
- [Confirmed, Grim code] Attack comes first, then the swing/punch (1.9+) — [Grim PacketOrderB](https://raw.githubusercontent.com/GrimAnticheat/Grim/2.0/common/src/main/java/ac/grim/grimac/checks/impl/packetorder/PacketOrderB.java)
- [Confirmed, Grim code] Not allowed in the same tick: attacking after right-clicking, picking, releasing or digging; swapping hands, dropping or opening the inventory after attacking, using or digging; changing held slot after attacking, using, sneaking or sprinting changes — [PacketOrderI](https://raw.githubusercontent.com/GrimAnticheat/Grim/2.0/common/src/main/java/ac/grim/grimac/checks/impl/packetorder/PacketOrderI.java), [PacketOrderG](https://raw.githubusercontent.com/GrimAnticheat/Grim/2.0/common/src/main/java/ac/grim/grimac/checks/impl/packetorder/PacketOrderG.java), [PacketOrderE](https://raw.githubusercontent.com/GrimAnticheat/Grim/2.0/common/src/main/java/ac/grim/grimac/checks/impl/packetorder/PacketOrderE.java)
- [Confirmed, Grim code] TickTimer flags a missing tick-end or more than one movement packet per tick (teleport replies excluded) — [Grim TickTimer](https://raw.githubusercontent.com/GrimAnticheat/Grim/2.0/common/src/main/java/ac/grim/grimac/checks/impl/timer/TickTimer.java)
- [Confirmed, Horizon harness] Pongs, chunk-batch acks, teleport accepts, chat acks and keep-alives go out only *between* ticks — [Horizon #10082](https://github.com/horizon-rust/horizon/pull/10082)

**Mismatches Horizon found and fixed (a ready-made bug list)**
- A teleport during a dig did not abort the dig; a newly selected slot was sent at the end of the tick instead of the start of the next; rider sprint and boat paddle order was wrong; the block sequence did not restart on a new level; sneaking for item use read the live key instead of last tick's input — [Horizon #10081](https://github.com/horizon-rust/horizon/issues/10081)
- Tick-end packets were sent before the server's Login packet; the brand must come before client information — [Horizon Grim search](https://api.github.com/search/issues?q=repo:horizon-rust/horizon+GrimAC+OR+%22Grim%22+in:title,body&per_page=30&sort=created) (#9297, #9298)
- `PlayerLoaded` was sent before the player's chunk section was compiled, causing GroundSpoof and AimDuplicateLook flags on 5 of 5 joins; 0 of 3 after the fix — same search (#27778)

**Teleports**
- [Wiki] Reply with Confirm Teleportation (same ID), then a position-and-rotation packet. The server ignores movement until it is confirmed — [Wiki packets](https://minecraft.wiki/w/Java_Edition_protocol/Packets)
- [Confirmed, Azalea issue] Azalea read the relative-teleport flags in the wrong bit order until 17 Dec 2026, landing in wrong places — [Azalea issues](https://api.github.com/search/issues?q=repo:azalea-rs/azalea+grim+OR+anticheat+OR+physics&per_page=50) (#412)

### Inferences
- [Estimate] Working order for each tick: (1) handle network replies between ticks; (2) held-slot change; (3) inventory, swap, drop; (4) attack or use or dig, each followed by its swing; (5) physics; (6) player input if changed; (7) sprint command if changed; (8) one movement packet; (9) tick end. Confirm the exact place of steps 2–6 with a packet capture of vanilla.
- [Estimate] A high frame rate must never change this. Rendering and mouse look can run per frame, but game actions must be queued and sent on the tick.
- [Estimate] The user's "low input delay" feature must not send packets early. It can only shorten the path from mouse to screen and to the next tick.

### Gaps
- The wiki lists digging status 7 as "stab", while Grim treats stab-as-digging as existing only before 26.3. These conflict; check with a capture.

## Collision: shapes, order and edge cases

### Takeaway
Collision resolves Y first, then the two horizontal axes. Shapes should be exported from the user's own copy of the game, not typed by hand. Wrong shapes are among the most visible bugs in existing clients.

### Cited Findings
- [Confirmed, Grim code] In the normal case only the two Y-first orders (Y-X-Z and Y-Z-X) are possible. All six are tried only under movement uncertainty — [Grim Collisions](https://raw.githubusercontent.com/GrimAnticheat/Grim/2.0/common/src/main/java/ac/grim/grimac/utils/nmsutil/Collisions.java)
- [Weak sources, search excerpts only] Secondary sources disagree on which horizontal axis goes first. One article says the order depends on speed and puts the *smaller* axis first; a code comment in a modder's gist says the axis with the *greatest* motion goes first — [mc-mod.net](https://www.mc-mod.net/understanding-block-collision-detection/), [Cadiboo gist](https://gist.github.com/Cadiboo/5c1d72fcb9d891a2e64119aaecce5de7)
- [Confirmed, Grim code] Epsilon is 1.0E-7. Stepping since 1.21 collects candidate step heights and takes the first that gives more horizontal movement — [Grim Collisions](https://raw.githubusercontent.com/GrimAnticheat/Grim/2.0/common/src/main/java/ac/grim/grimac/utils/nmsutil/Collisions.java)
- [Confirmed, Grim code] Sneaking at an edge backs movement off in steps of 0.05, X then Z then both; since 1.20.5 only the space under the feet is checked — [Grim Collisions](https://raw.githubusercontent.com/GrimAnticheat/Grim/2.0/common/src/main/java/ac/grim/grimac/utils/nmsutil/Collisions.java)
- [Confirmed, Grim code] Dynamic shapes need their own logic: doors, chests, chorus plants, stairs, piston bases and heads, trapdoors, fences, panes, walls — [Grim file tree](https://api.github.com/repos/GrimAnticheat/Grim/git/trees/2.0?recursive=1)
- [Confirmed] Azalea stores generated shapes in a 1.3 MB Rust file — [Azalea file tree](https://api.github.com/repos/azalea-rs/azalea/git/trees/main?recursive=1)
- [Confirmed] Pomme had shapes only for 26.2 until 25 Oct 2026, so glass panes, doors, mud, trapdoors and fences collided wrongly on other versions. It now generates shapes per version — [Pomme issue search](https://api.github.com/search/issues?q=repo:PommeMC/Client+anticheat+OR+grim+OR+rubberband+OR+kicked+OR+flagged&per_page=40) (#780)
- [Confirmed] Horizon runs vanilla's data generator plus small exporters against the user's own jars and keeps the results local — [Horizon native-client](https://raw.githubusercontent.com/horizon-rust/horizon/main/docs/native-client.md)
- [Confirmed] Custom blocks that a server plugin shows as something else can cause flags even for vanilla players — [Grim issue search](https://api.github.com/search/issues?q=repo:GrimAnticheat/Grim+%22custom+client%22+OR+azalea+OR+pomme+OR+horizon+OR+%22third-party+client%22&per_page=40) (#2627)

### Inferences
- [Estimate] Shulker boxes, moving pistons, entities you can stand on (boats, shulkers, happy ghasts), scaffolding, powder snow and the world border are the edge cases most likely to be missed. Each deserves its own test.
- [Estimate] My understanding is Y first, then the horizontal axis with the larger speed. Grim's code only confirms "Y first". Settle this with one diagonal corner-collision test against vanilla before building on it.

### Gaps
- I did not confirm the exact tie-break when |X| equals |Z|.

## Combat

### Takeaway
On the client, combat accuracy is mostly about three things: picking the right target at the right reach, sending attack then punch in the right tick, and slowing yourself down exactly when vanilla would after a sprint hit. Damage itself is computed by the server.

### Cited Findings
- [Wiki] Default reach is 3 blocks, set by an `attack_range` component. The server accepts attacks only within 4 blocks and unobstructed — [Wiki melee](https://minecraft.wiki/w/Melee_attack), [Wiki packets](https://minecraft.wiki/w/Java_Edition_protocol/Packets)
- [Confirmed, Grim code] Grim expands hitboxes by only 0.0005, meant to detect 3.0005+ reach. With custom attack ranges, both the item at tick start and the current item must allow the hit — [Grim config](https://raw.githubusercontent.com/GrimAnticheat/Grim/2.0/common/src/main/resources/config/en.yml), [Grim Reach](https://raw.githubusercontent.com/GrimAnticheat/Grim/2.0/common/src/main/java/ac/grim/grimac/checks/impl/combat/Reach.java)
- [Wiki] Cooldown in ticks is 20 / attack speed. Damage scales by `0.2 + 0.8 × p²` — [Wiki melee](https://minecraft.wiki/w/Melee_attack)
- [Confirmed, Horizon analysis] A sprint hit above 0.9 attack strength multiplies the attacker's horizontal speed by 0.6 and stops sprinting, on the attacker's own client too — [Horizon #14918](https://github.com/horizon-rust/horizon/issues/14918)
- [Confirmed, Horizon report] A wrong local attack speed made Horizon skip that slowdown and Hypixel set the player back, while **Grim did not flag it**. After the fix, 46 scripted fights matched vanilla's packets — [Horizon #14918](https://github.com/horizon-rust/horizon/issues/14918)
- [Claim, one reporter] Hypixel setbacks continued on sprint hits; the reporter suspected old 1.8 combat rules behind a translation layer. Closed 23 Nov 2026 by a commit about attributes at login; whether that cured the cause is not shown — [Horizon #17703](https://github.com/horizon-rust/horizon/issues/17703)
- [Confirmed, Horizon issue] Swinging at a player just out of reach with a block behind sends only a miss swing in vanilla, not a dig — [Horizon #14918](https://github.com/horizon-rust/horizon/issues/14918)
- [Wiki] Critical hits need falling, no sprinting, not on ground, water or ladder, no vehicle, no Slow Falling, Blindness or Levitation. Sprint knockback takes priority over crits and sweeps — [Wiki melee](https://minecraft.wiki/w/Melee_attack)
- [Wiki] Spears: reach 2 to 4.5 blocks, hitbox margin 0.125, jab needs full charge, cannot break blocks; charge damage depends on relative speed — [Wiki spear](https://minecraft.wiki/w/Spear)
- [Confirmed, Horizon issues] Spears must not send an extra movement packet mid-tick. A report that spear lunge motion caused setbacks on Grim was closed as "not planned" with no fix — [Horizon Grim search](https://api.github.com/search/issues?q=repo:horizon-rust/horizon+GrimAC+OR+%22Grim%22+in:title,body&per_page=30&sort=created) (#16850, #17296)
- [Confirmed, Horizon tests] Items a server turns into blocking or consumable items must slow the player from the first tick. Missing this gave NoSlow flags on every block — same search (#12468)
- [Wiki] 26.3 added item components for attack and interact animation (`whack` or `stab`, with a duration) — [Wiki 26.3](https://minecraft.wiki/w/Java_Edition_26.3)
- [Wiki] 26.3 allows stepped entity movement: one packet can carry several timed position steps — [Wiki packets](https://minecraft.wiki/w/Java_Edition_protocol/Packets)

### Inferences
- [Estimate] The wiki's "84.8%" threshold for crits and Horizon's "0.9 attack strength" agree: `0.2 + 0.8 × 0.9² = 0.848`. Code against 0.9 strength.
- [Estimate] Entity interpolation decides where the target's hitbox is on your screen when you click. If it differs from vanilla, honest hits at maximum range can be judged as too far.
- [Estimate] The user's hitbox display feature should draw the interpolated box that the targeting code really uses.

### Gaps
- No mace mechanics or shield timing details were collected.
- The exact 26.3/26.4 interpolation algorithm was not found in readable documentation.

## Block interaction

### Takeaway
Predict block changes at once, number every action, and undo them when the server disagrees. Break timing must follow vanilla's tick count and the pause between blocks.

### Cited Findings
- [Wiki] Placing, using and digging carry a sequence number. When the server acknowledges it, the client shows the server's block state instead of its prediction — [Wiki packets](https://minecraft.wiki/w/Java_Edition_protocol/Packets)
- [Confirmed, Grim code] The sequence must rise by exactly 1 per action, a cancelled dig must send 0, and it resets on world change. The check is marked experimental, so it is off by default — [Grim BadPacketsH](https://raw.githubusercontent.com/GrimAnticheat/Grim/2.0/common/src/main/java/ac/grim/grimac/checks/impl/badpackets/BadPacketsH.java)
- [Wiki] Break time: hardness × 1.5 with the right tool, × 5 without, in seconds before tool speed. Breaking under water without Aqua Affinity or off the ground is 5× slower each — [Wiki breaking](https://minecraft.wiki/w/Breaking)
- [Wiki] After a non-instant break there is a 6-tick (0.3 s) delay before the next block — [Wiki breaking](https://minecraft.wiki/w/Breaking)
- [Confirmed, Grim code] FastBreak forgives finishing up to 25 ms early and lets small errors build up to about 1000 ms before flagging; it expects about 275–300 ms between blocks — [Grim FastBreak](https://raw.githubusercontent.com/GrimAnticheat/Grim/2.0/common/src/main/java/ac/grim/grimac/checks/impl/breaking/FastBreak.java)
- [Confirmed, Grim code] A placement must be reachable by a ray from a possible eye height along the current or previous look direction, with no angle tolerance — [Grim RotationPlace](https://raw.githubusercontent.com/GrimAnticheat/Grim/2.0/common/src/main/java/ac/grim/grimac/checks/impl/scaffolding/RotationPlace.java)
- [Confirmed] "Accurate" or "smart" block placement mods and Litematica-style printers are listed as incompatible or at your own risk — [Grim incompatible mods](https://github.com/GrimAnticheat/Grim/wiki/Known-incompatible-client-mods), [Polar compatibility](https://docs.polar.top/compatibility)
- [Confirmed, Grim code] A server option can remove placements that have only air around them on the server; it is off by default — [Grim GhostBlockMitigation](https://raw.githubusercontent.com/GrimAnticheat/Grim/2.0/common/src/main/java/ac/grim/grimac/checks/impl/misc/GhostBlockMitigation.java)
- [Confirmed, Azalea README] Azalea does not predict block placement yet — [Azalea](https://github.com/azalea-rs/azalea)

### Inferences
- [Estimate] The checklist's "building guide overlay" is safe as a picture only. Letting it place or aim for the player would cross into what these anti-cheats list as unsupported.

### Gaps
- The full break-speed formula was garbled in the wiki extract; take it from a vanilla comparison test.

## Inventory

### Takeaway
Most inventory mistakes cause a resync (items jump back), not a kick. A wrong packet format does cause a kick. Item hashing is the hard part, because it is poorly documented.

### Cited Findings
- [Wiki] A container click sends the window ID, state ID, slot, button, mode, the changed slots (up to 128) and the carried item. A wrong state ID makes the server resend the whole container — [Wiki packets](https://minecraft.wiki/w/Java_Edition_protocol/Packets)
- [Wiki] Items in that packet are sent as CRC32C hashes of each component. The wiki says how the hash is made is "currently undocumented" — [Wiki slot data](https://minecraft.wiki/w/Java_Edition_protocol/Slot_data)
- [Project docs, seen as search excerpts only] SteelMC documents a Rust hasher meant to match vanilla exactly, and Azalea's click packet has one too, noting that some components hash differently depending on server registries — [SteelMC hash docs](https://steel-foundation.github.io/SteelMC/steel_utils/hash/index.html), [Azalea click packet](https://azalea.matdoes.dev/src/azalea_protocol/packets/game/s_container_click.rs.html)
- [Confirmed] Pomme was kicked on 26.1.x when placing an item with components into a creative slot, because the item was encoded wrongly. Fixed 26 Oct 2026 — [Pomme issue search](https://api.github.com/search/issues?q=repo:PommeMC/Client+anticheat+OR+grim+OR+rubberband+OR+kicked+OR+flagged&per_page=40) (#791)
- [Confirmed] Mouse Tweaks, Inventory Profiles Next and "move while in inventory" mods are listed as breaking vanilla rules — [Grim incompatible mods](https://github.com/GrimAnticheat/Grim/wiki/Known-incompatible-client-mods)
- [Wiki] 26.3 fixed a desync when dropping an item while switching slots (MC-154881); 26.4 fixed ghost items from the creative scroll wheel (MC-311473) — [Wiki 26.3](https://minecraft.wiki/w/Java_Edition_26.3), [Wiki 26.4](https://minecraft.wiki/w/Java_Edition_26.4)
- [Claim] Horizon compares over 8,000 menu-click sequences, 6,000 recipe-book placements and 1,600 loom and crafter screens with vanilla — [Horizon status](https://raw.githubusercontent.com/horizon-rust/horizon/main/docs/status.md)
- [Confirmed] Paper kicks after about 20 rapid recipe clicks — [Paper global config](https://docs.papermc.io/paper/reference/global-configuration/)

### Inferences
- [Estimate] Send the client's real predicted result with every click. If hashing is not finished, expect resyncs and flickering, not bans.

### Gaps
- Bundles, stonecutter, trading and anvil details were not collected individually. What happens on a hash mismatch was not documented in the pages read.

## Server screens, dialogs and displays

### Takeaway
These rarely affect anti-cheat, but public survival servers depend on them. A missing screen or custom font can make a server unusable.

### Cited Findings
- [Wiki] Dialogs have five types (`notice`, `confirmation`, `multi_action`, `server_links`, `dialog_list`), four input kinds (text, boolean, single option, number range), and settings for Escape and for what happens after an action, including a "Waiting for Response" screen — [Wiki dialog](https://minecraft.wiki/w/Dialog)
- [Wiki] Resending Open Screen with the same window ID changes the title without closing the window — [Wiki packets](https://minecraft.wiki/w/Java_Edition_protocol/Packets)
- [Wiki] 26.4 warns when a player seems to be typing an email address into a dialog — [Wiki 26.4](https://minecraft.wiki/w/Java_Edition_26.4)
- [Confirmed] As of 14 Nov 2026 Pomme had 13 of 21 screens (missing merchant, smithing, stonecutter, loom and others) and no display entities — [Pomme parity](https://pomme.rs/parity)
- [Confirmed] A Pomme user reported empty menus on servers with custom GUIs — [Pomme #776](https://github.com/PommeMC/Client/issues/776)

### Inferences
- [Estimate] Chest-based menus need exact click handling, custom fonts with negative spacing, and item models from the server resource pack. Test these early on a local Paper server with a menu plugin.

### Gaps
- No detailed research was done on scoreboards, boss bars, text displays or font rules here.

## Anti-cheat: how it works, what it tolerates, and what happens to non-vanilla clients

### Takeaway
Prediction anti-cheats recompute what vanilla would have done and compare. Tolerance is tiny, but default Grim corrects position and alerts staff rather than banning. I found Grim flags for Azalea, Pomme and Horizon, and Hypixel setbacks for Horizon, but no documented ban of any of the three. That is weak evidence, not proof of safety.

### Cited Findings
**How Grim works**
- [Claim] Grim describes a "1:1 replication of the player's possible movements" and queues world changes until they reach the player, so lag alone should not flag — [Grim README](https://raw.githubusercontent.com/GrimAnticheat/Grim/2.0/README.md)
- [Confirmed, Grim docs] Its authors say a "falseless" anti-cheat that catches tiny deviations is not possible — [Grim design philosophy](https://github.com/GrimAnticheat/Grim/wiki/Design-Philosophy)
- [Confirmed] In the five days before this research Grim merged fixes for false flags with swift sneak, powder snow, boats, vehicles and slow falling, so honest vanilla players also get flagged sometimes — [Grim commits](https://github.com/GrimAnticheat/Grim/commits/2.0)

**Grim's default tolerances**

| Check | Default | Source |
|---|---|---|
| Movement mismatch counted from | 0.001 blocks in a tick | [OffsetHandler](https://raw.githubusercontent.com/GrimAnticheat/Grim/2.0/common/src/main/java/ac/grim/grimac/checks/impl/prediction/OffsetHandler.java) |
| Immediate setback | 0.1 blocks in a tick | [config](https://raw.githubusercontent.com/GrimAnticheat/Grim/2.0/common/src/main/resources/config/en.yml) |
| Setback from build-up | 1 block total; clean ticks reduce it by only 0.1% each | [config](https://raw.githubusercontent.com/GrimAnticheat/Grim/2.0/common/src/main/resources/config/en.yml) |
| Knockback / explosion | 0.001 | [config](https://raw.githubusercontent.com/GrimAnticheat/Grim/2.0/common/src/main/resources/config/en.yml) |
| Reach | 0.0005 blocks | [config](https://raw.githubusercontent.com/GrimAnticheat/Grim/2.0/common/src/main/resources/config/en.yml) |
| Timer | 120 ms of drift | [config](https://raw.githubusercontent.com/GrimAnticheat/Grim/2.0/common/src/main/resources/config/en.yml) |
| Extra room near boats, shulkers, happy ghasts | 1.2 blocks for 3 ticks | [UncertaintyHandler](https://raw.githubusercontent.com/GrimAnticheat/Grim/2.0/common/src/main/java/ac/grim/grimac/predictionengine/UncertaintyHandler.java) |

**Other anti-cheats**

| Name | What was found | Source |
|---|---|---|
| Polar | Unsupported: any client "that does not follow the Vanilla protocol, such as Console clients". Unstable software may cause false positives | [Polar docs](https://docs.polar.top/compatibility) |
| Intave | Simulates movement and adds heuristics; shut down mid-2025, then released source-available (search excerpts) | [Modrinth](https://modrinth.com/plugin/intave), [GitHub](https://github.com/intave/Intave) |
| Vulcan | Listing title says 1.8–26.1.2; a search excerpt says it expects vanilla packet behaviour. Page not read | See Gaps |
| Hypixel Watchdog | Looks for "irregularities from a vanilla client" (search excerpt) | [Hypixel support](https://support.hypixel.net/hc/en-us/articles/360019613300-About-the-Hypixel-Watchdog-System) |
| Horizon's own | On by default, never bans by itself; movement prediction allows 0.03 blocks and only logs | [Horizon anticheat docs](https://raw.githubusercontent.com/horizon-rust/horizon/main/docs/anticheat.md) |

**Bedrock players through Geyser**
- [Confirmed] Grim exempts them completely "to prevent false positives" — [Grim README](https://raw.githubusercontent.com/GrimAnticheat/Grim/2.0/README.md)
- [Community list] GrimAC, Intave, Matrix, Spartan, Verus and Vulcan skip Bedrock players; NoCheatPlus, GodsEye and Wraith give false positives without an add-on (most entries last checked 2023–2024) — [GeyserMC](https://geysermc.org/wiki/geyser/anticheat-compatibility)
- That exemption belongs to Bedrock accounts. A native Java client gets no such exemption.

**Reports about third-party clients**

| Client | Report | Outcome |
|---|---|---|
| Azalea | A bot failed "falling checks" on Universocraft and BlocksMC (Feb 2026) | Open — [#320](https://api.github.com/search/issues?q=repo:azalea-rs/azalea+grim+OR+anticheat+OR+physics&per_page=50) |
| Azalea | Bubble column and honey/ice flags on Grim were also reproduced on vanilla 26.2, so Grim was wrong | Fixed in Grim — [#2828, #2829](https://api.github.com/search/issues?q=repo:GrimAnticheat/Grim+%22custom+client%22+OR+azalea+OR+pomme+OR+horizon+OR+%22third-party+client%22&per_page=40) |
| Pomme | "grim still flags (only while walking, not flying)", 26 Oct 2026 | Issue still open — [#776](https://github.com/PommeMC/Client/issues/776) |
| Horizon | At least ten separate Grim flag causes, Oct–Dec 2026 (elytra landing, boats, mob pushes, effects, blocking, join timing and more) | Mostly fixed — [search](https://api.github.com/search/issues?q=repo:horizon-rust/horizon+GrimAC+OR+%22Grim%22+in:title,body&per_page=30&sort=created) |
| ViaFabricPlus (Java mod) | "Often doesn't properly emulate how a client version functions" | Listed as incompatible — [Grim](https://github.com/GrimAnticheat/Grim/wiki/Known-incompatible-client-mods) |

**How to identify honestly**
- [Wiki] The client sends its name on `minecraft:brand` after login. The wiki recommends third-party clients use their own name; the brand is not used for validation — [Wiki plugin channels](https://minecraft.wiki/w/Java_Edition_protocol/Plugin_channels)
- [Confirmed, Grim code] Grim does not block unknown brands. It tells staff about any brand that is not on a short ignore list (vanilla, fabric, quilt, lunarclient, Feather, labymod) — [Grim ClientBrand](https://raw.githubusercontent.com/GrimAnticheat/Grim/2.0/common/src/main/java/ac/grim/grimac/checks/impl/misc/ClientBrand.java), [Grim config](https://raw.githubusercontent.com/GrimAnticheat/Grim/2.0/common/src/main/resources/config/en.yml)
- [Confirmed] Horizon chose the opposite: since 3 Nov 2026 it sends `vanilla` to external servers — [Horizon #7978](https://github.com/horizon-rust/horizon/pull/7978)
- [Search excerpt] Hypixel says modifications that change how the client communicates with its server are disallowed, and anything not clearly allowed counts as disallowed. No statement on from-scratch clients was found — [Hypixel support](https://support.hypixel.net/hc/en-us/articles/6472550754962/)

### Inferences
- [Estimate] Send a truthful brand such as `rust-client`. Staff may see an alert and ask about it, which is better than being caught claiming to be vanilla. Some servers may refuse the client; that is their decision to make.
- [Estimate] Passing Grim is necessary, not sufficient. Horizon passed Grim and was still set back on Hypixel.
- [Estimate] Because the user has no fixed servers, the client should show a first-join note telling players to check each server's rules on third-party clients. Use a spare account for early public tests.

### Gaps
- Vulcan: SpigotMC returned an error, and a mirror page was blocked by this session's permission system, so I did not read it or try another route.
- Matrix and NoCheatPlus: nothing beyond the Geyser list.
- Hypixel's policy pages refused the fetch; the statements come from search excerpts. No ban reports were found, but Discord servers and private forums were not searchable.

## How accurate are Azalea, Pomme and Horizon, and what can be reused?

### Takeaway
Horizon has by far the strongest testing against vanilla and the most useful public bug history. Azalea is a clean, readable physics library with known gaps. Pomme ports vanilla line by line but still had an open Grim report. None is proven flag-free.

### Cited Findings
**Azalea**
- [Claim] "Don't flag anti-cheats" is a stated goal. The README says entity pushing and sprint-swimming are not implemented — [Azalea](https://github.com/azalea-rs/azalea)
- [Confirmed, code] Also missing: Slow Falling, Dolphin's Grace, world border collision, freezing, and food, blindness and item-use limits on sprinting (hard-coded off) — [travel.rs](https://raw.githubusercontent.com/azalea-rs/azalea/main/azalea-physics/src/travel.rs), [lib.rs](https://raw.githubusercontent.com/azalea-rs/azalea/main/azalea-physics/src/lib.rs), [movement.rs](https://raw.githubusercontent.com/azalea-rs/azalea/main/azalea-client/src/plugins/movement.rs)
- [Confirmed, issues] Open: honey, slime and soul sand (#354), ice edges (#350), creative flight (#372), a false first movement packet at login (#367). A pull request for several blocks is open (#376) — [Azalea issues](https://api.github.com/search/issues?q=repo:azalea-rs/azalea+grim+OR+anticheat+OR+physics&per_page=50)
- [Confirmed] Merged elytra, sneaking and water changes were tested against Grim by contributors — same search (#342, #237, #344)
- [Confirmed] Tests: 8 physics tests plus simulation tests that check movement, sneaking, sprint-sneaking, teleport and mining packets. The physics test file does not say where its expected values come from — [physics.rs](https://raw.githubusercontent.com/azalea-rs/azalea/main/azalea-physics/tests/physics.rs), [file tree](https://api.github.com/repos/azalea-rs/azalea/git/trees/main?recursive=1)
- [Confirmed] Active: latest commits 20–22 Dec 2026 — [commits](https://api.github.com/repos/azalea-rs/azalea/commits?per_page=15)

**Pomme**
- [Claim] Physics is "ported line by line from the decompiled game, and checked against it" — [Pomme](https://github.com/PommeMC/Client)
- [Claim] 110 of 111 scenarios matched vanilla 26.2 on 14 Nov 2026 (Player: 17 of 18). 82 of 157 entities were not built, including projectiles and minecarts — [Pomme parity](https://pomme.rs/parity)
- [Confirmed] License GPL-3.0-or-later. Its README warns of a fake download site; use only its GitHub or pomme.rs — [Pomme](https://github.com/PommeMC/Client)

**Horizon**
- [Claim] Every vanilla port needs a parity script that runs "a small Java oracle against the real game and a Rust probe against Horizon" — [Horizon CONTRIBUTING](https://raw.githubusercontent.com/horizon-rust/horizon/main/CONTRIBUTING.md)
- [Claim] 16 scripted scenarios match vanilla's serverbound packets one for one (closed 12 Dec 2026) — [Horizon #10081](https://github.com/horizon-rust/horizon/issues/10081)
- [Conflict] Its status page reports 0 open player-visible gaps (audit 13 Oct 2026), but its undated roadmap says pistons do not push players and slime bounce and honey stickiness are missing — [status](https://raw.githubusercontent.com/horizon-rust/horizon/main/docs/status.md), [roadmap](https://raw.githubusercontent.com/horizon-rust/horizon/main/ROADMAP.md)
- [Confirmed] License LGPL-3.0-or-later; code merged before the change stays MIT — [Horizon](https://github.com/ludovic111/horizon)

**Other**
- prismarine-physics (JavaScript, MIT) has tests but states no supported versions or accuracy on its page — [prismarine-physics](https://github.com/PrismarineJS/prismarine-physics)

### Inferences
- [Estimate] No independent, public conformance suite or recorded movement traces were found. The closest is Horizon's `wire_stream` harness.
- [Estimate] Horizon's closed Grim issues are the best free test plan available: turn each one into a test for the new client.
- [Estimate] Copying code from Pomme or Horizon brings their license duties (GPL or LGPL). Reading issues to learn which behaviors matter does not involve copying code.

### Gaps
- Azalea's license was not checked in this session.
- Horizon's harness for player physics specifically is not listed on its status page.

## How can the new client be tested against vanilla automatically?

### Takeaway
Use four layers: compare single functions with the real game, compare per-tick positions, compare packet streams, then run on a local Paper server with Grim set to report only. All can run on the user's PC with their own copy of the game and an offline-mode local server.

### Cited Findings
- [Confirmed] **Packet-stream comparison exists and works.** Horizon runs vanilla and its own client with identical per-tick scripts through a capture proxy against one local vanilla server in offline mode, cuts both streams at tick-end, and compares field by field. It takes about 15 minutes — [Horizon #10082](https://github.com/horizon-rust/horizon/pull/10082)
- [Confirmed] Its 16 scenarios: walk, idle, sprint-jump, strafe, w-tap, sneak, hit target, sprint combo, block-hit, rod, bow, eat, bridge, inventory, hotbar swap, teleport while digging — [Horizon #10082](https://github.com/horizon-rust/horizon/pull/10082)
- [Confirmed] **Scripted server tests.** Pomme downloads each server jar from Mojang's version list, checks its hash, starts a flat offline world and runs step scripts with checks — [Pomme in-game tests](https://raw.githubusercontent.com/PommeMC/Client/master/tests/ingame/README.md)
- [Confirmed] **Grim without movement setbacks.** Setting `immediate-setback-threshold` and `max-advantage` to -1 disables them for the Simulation check. Knockback has its own pair, and other checks can still cancel packets, so a fully report-only setup needs each check reviewed — [Grim config](https://raw.githubusercontent.com/GrimAnticheat/Grim/2.0/common/src/main/resources/config/en.yml)
- [Search excerpt] **Driving vanilla.** Fabric has client game tests that start a real client and server — [Fabric docs](https://docs.fabricmc.net/develop/automatic-testing)
- [Confirmed] **World comparison.** SteelMC compares 7,500 chunks block by block with a vanilla reference — [SteelMC](https://github.com/Steel-Foundation/SteelMC)

### Inferences
**Recommended test ladder [Estimate]**

| Layer | What it compares | Pass mark | When |
|---|---|---|---|
| 1. Function tests | Sine table, input scaling, friction, step-up, bounce, item hashes, break ticks | Bit-exact | Every change |
| 2. Tick traces | Position, velocity, on-ground, fall distance per tick from the same inputs in vanilla and the new client | Target 0; fail above 0.0001 blocks | Every change to physics |
| 3. Packet streams | Which packets, order, fields, tick boundaries | Identical | Nightly |
| 4. Paper + Grim, report only | Flags in scripted play; run vanilla too as a control | No flag that vanilla does not also get | Before each release |
| 5. Real servers | Human play, spare account, servers that allow it | No setbacks in an hour | Before public release |

- Always run vanilla as a control. Grim has had false flags of its own.
- Turn on Grim's `experimental-checks` in one of the runs to find order mistakes early.
- Add artificial delay and packet jitter to layer 4, since most rubber-banding appears only with lag.

### Gaps
- Could not confirm from the pages read whether Fabric's client tests can hold keys for exact ticks. Horizon's script hook shows it can be done with a small mod.
- Grim's debug and verbose commands were not checked.

## Built-in singleplayer later: what would it need?

### Takeaway
It is a second project at least as large as the client. World generation parity has been shown to be possible in Rust. Mobs, redstone and survival rules are the long tail. Embedding an existing Rust server is far more realistic than writing one.

### Cited Findings

| Project | World gen | Mobs / AI | Redstone | Saving | License / state |
|---|---|---|---|---|---|
| [SteelMC](https://github.com/Steel-Foundation/SteelMC) | All 7,500 tested chunks match vanilla block for block [Claim] | "a small number of entities have meaningful behavior" | Not mentioned | Yes | AGPL-3.0+, pre-alpha, targets 26.3 |
| [Pumpkin](https://github.com/Pumpkin-MC/Pumpkin) | Listed, status unclear | Work in progress | Listed, status unclear | Yes | GPL-3.0, "under heavy development" |
| [FerrumC](https://github.com/ferrumc-rs/ferrumc) | "very rudimentary" | Not done | Not listed | Imports worlds | MIT, 1.21.8, "isn't actively maintained" |
| [Horizon](https://raw.githubusercontent.com/horizon-rust/horizon/main/docs/status.md) | 2,352 chunks compared [Claim] | 92 AI scenarios [Claim] | Compared [Claim] | Opens saves from 1.8 up [Claim] | LGPL-3.0+, targets 26.4.1 |

- [Confirmed] Pomme did not write its own: its singleplayer embeds SteelMC, and that part is AGPL — [Pomme](https://github.com/PommeMC/Client)
- [Confirmed] Horizon's repository shows 56,304 commits — [Horizon](https://github.com/horizon-rust/horizon)

### Inferences
- [Estimate] One person with an AI agent should not plan a from-scratch singleplayer. Horizon's scale (tens of thousands of commits, seven named team members) is the realistic size of that work.
- [Estimate] Order of difficulty, easiest first: saving and loading, crafting, world generation (large but testable), redstone (exact update order), mob AI, villages, raids, bosses.
- [Estimate] Practical first step: let singleplayer start a local vanilla server from the user's own copy in the background, then swap in a Rust server later. This costs RAM and needs Java, but gives exact behavior on day one.

### Gaps
- Pumpkin's checkbox states were not visible in the captured page.

## Legal and practical facts about reading Mojang's code (no legal conclusions)

### Takeaway
The game's code is now readable without decoding names, and other projects openly read it. Being readable does not by itself grant a license. The official license text could not be opened in this session, so it must be read before anything is published.

### Cited Findings
- [Wiki] 26.1 is the first release "fully unobfuscated without an accompanying obfuscated variant" — [Wiki 26.1](https://minecraft.wiki/w/Java_Edition_26.1)
- [Search excerpts of news reports] Mojang announced this around the start of November 2025 — [ADTmag, 4 Nov 2025](https://adtmag.com/Articles/2025/11/04/Mojang-Studios-to-Remove-Code-Obfuscation-from-Minecraft-Java-Edition.aspx), [Windows Central](https://www.windowscentral.com/gaming/minecraft/mojang-studios-is-removing-obfuscation-from-minecraft-java-edition)
- [Search excerpts of official translated pages, not read in full] The EULA defines a Mod as something original that "doesn't contain a substantial part of our copyrightable code or content", forbids distributing "Modded Versions", and allows tools and services if they do not look official — [EULA, Danish page](https://www.minecraft.net/da-dk/eula), [EULA, French page](https://www.minecraft.net/fr-fr/eula)

**How other projects handle it**

| Project | Practice |
|---|---|
| Horizon | "Read the vanilla code before writing Horizon's." Never commits game files or decompiled source; a script enforces it. Builds data from the user's own game — [CONTRIBUTING](https://raw.githubusercontent.com/horizon-rust/horizon/main/CONTRIBUTING.md) |
| Pomme | Ports "line by line from the decompiled game"; pull requests name the vanilla classes compared. Says it contains no Mojang code — [CONTRIBUTING](https://raw.githubusercontent.com/PommeMC/Client/master/CONTRIBUTING.md), [README](https://github.com/PommeMC/Client) |
| SteelMC | Contributors generate vanilla source locally and check behavior against it — [README](https://github.com/Steel-Foundation/SteelMC) |

### Inferences
- [Estimate] The lowest-risk working method that still allows exact behavior: keep the game files out of the repository, write behavior specs in words and formulas, write Rust from the specs, and prove it with comparison tests. This is a practical suggestion, not legal advice.

### Gaps
- minecraft.net did not respond (three tries). The exact EULA wording on reverse engineering, its last-updated date, and any license note in the obfuscation announcement could not be verified.
- I found no statement by Mojang about Pomme or Horizon.

## Master checklist: behavior, strictness, test, and how others do

### Takeaway
"Exact" rows cause flags or setbacks when wrong by about a thousandth of a block or one tick. Build and test them in the order shown.

Strictness: **Exact** = bit- or tick-exact. **High** = small errors cause setbacks or flags. **Medium** = causes resyncs or visual errors. **Low** = cosmetic. The strictness ratings and tests are [Estimate], based on the findings and sources above.

### Cited Findings

| # | Behavior | Strictness | How to test | Existing implementations |
|---|---|---|---|---|
| 1 | One movement packet per tick, then tick end | Exact (kick) | Packet stream | Horizon matched after fixes ([#10081](https://github.com/horizon-rust/horizon/issues/10081)) |
| 2 | Action packets before movement; attack, then punch | Exact | Packet stream, Grim Post and PacketOrder | Horizon matched |
| 3 | 20 ticks per second, never faster | High (120 ms drift) | Grim Timer, 1-hour run | – |
| 4 | Teleport confirm and reply, relative flags | Exact | Teleport while moving, digging, riding | Azalea bug fixed 17 Dec ([#412](https://api.github.com/search/issues?q=repo:azalea-rs/azalea+grim+OR+anticheat+OR+physics&per_page=50)) |
| 5 | Join sequence, waiting for chunks before "loaded" | High | 20 joins on local Grim | Horizon fixed 24 Dec (#27778) |
| 6 | Sine table for the chosen version | Exact | Compare all 65,536 entries and 1M angles | Grim models each version |
| 7 | Input scaling, sneaking, item-use slowdown | Exact | All key combinations, tick trace | Azalea lacks item use |
| 8 | Walk, sprint, jump, air control | Exact | Tick trace | Pomme had a walking flag report ([#776](https://github.com/PommeMC/Client/issues/776)) |
| 9 | Sprint start and stop rules | High | Hunger, blindness, walls, shield, water | Azalea partly hard-coded |
| 10 | Block shapes for every state | Exact | Compare exported shapes; walk over each | Pomme fixed 25 Oct (#780) |
| 11 | Step-up and sneaking at edges | Exact | Stairs, slabs, carpets, fences by walls | Grim itself fixed false flags here on 26 Dec |
| 12 | Ice, slime, honey, soul sand | Exact | Tick trace per block and at block edges | Azalea open (#350, #354) |
| 13 | Cobweb, powder snow, berries | Exact | Enter, leave, jump, fall in | Azalea pull request open (#376) |
| 14 | Water, lava, currents, swimming, bubble columns | Exact, changed in 26.3 and 26.4 | Tick trace per version | Azalea lacks sprint-swimming |
| 15 | Ladders, vines, scaffolding | Exact | Climb, hold, jump off | Azalea covers most |
| 16 | Attributes and effects from the server only | Exact | Let Speed expire mid-sprint; change dimension | Horizon fixed ([#14918](https://github.com/horizon-rust/horizon/issues/14918)) |
| 17 | Knockback and explosions | Exact (0.001) | Scripted hits while moving | – |
| 18 | Sprint-hit slowdown (×0.6) | Exact | Scripted fights | Horizon fixed; Hypixel was stricter than Grim |
| 19 | Entity pushing order | Exact | Walk and sprint into mobs | Horizon fixed ([#12388](https://github.com/horizon-rust/horizon/pull/12388)); Azalea missing |
| 20 | Elytra start, glide, landing | Exact | Landing with jump held; low ceilings | Horizon needed three tries (#7616, #8295, #9739) |
| 21 | Boats, horses, other mounts | High | Currents, ice, mount and dismount | Horizon fixed several; Azalea limited |
| 22 | Pistons, geysers, moving blocks | High | Piston and slime machines | Horizon roadmap lists pistons as missing |
| 23 | Attack reach and hitboxes | Exact (0.0005) | Hits at 2.99 and 3.01 blocks | Horizon reports no alerts at maximum reach |
| 24 | Entity interpolation | High | Compare rendered target position per tick | Changed in 26.3, fixed in 26.4 |
| 25 | Spears, lunge, maces | High | Scripted, on Grim | Horizon lunge report closed without a fix (#17296) |
| 26 | Break timing and 6-tick pause | High | All tools, effects, water, air | Azalea mining delay still open (#310) |
| 27 | Placement ray and fast placing | High | Bridging while turning quickly | Azalea does not predict placement |
| 28 | Sequence numbers and rollback | High | Reject placements on the server | – |
| 29 | Container clicks, state IDs, item hashes | Medium (kick if badly encoded) | Thousands of random click sequences | Horizon claims 8,000+ |
| 30 | Moving while a screen is open | High | Open every screen while running | Common mod mistake in Grim's list |
| 31 | Dialogs, chest menus, custom fonts, displays | Medium | Local Paper with a menu plugin | Pomme incomplete |
| 32 | Resource-pack reply, brand, client settings | Medium | Join tests | – |

### Inferences
- [Estimate] Features from the user's list that are safe if purely visual: HUD, zoom, crosshair, fullbright, hitbox display, waypoints, minimap without hidden information (server rules differ).
- [Estimate] Features needing care: toggle sprint and sneak (send exactly what a held key would send), freelook (must not send camera-only rotation), text hotkeys (Grim flags commands sent with movement keys held, as Horizon found in [#29221](https://api.github.com/search/issues?q=repo:horizon-rust/horizon+GrimAC+OR+%22Grim%22+in:title,body&per_page=30&sort=created)), low FPS in background (must not slow the 20 Hz tick), and low input delay mode.
- [Estimate] "Always Sprint" appears on Grim's incompatible list, so toggle sprint is a known source of trouble and needs its own test — [Grim incompatible mods](https://github.com/GrimAnticheat/Grim/wiki/Known-incompatible-client-mods).
- [Estimate] With an AI agent writing code, the comparison harness (layers 1–3) should be built *before* the physics. It is the only reliable way for someone with little coding experience to see whether the agent's work is right.

### Gaps
- Rows marked "–" have no evidence either way from existing clients.
- Strictness on servers running closed-source anti-cheats cannot be measured from public sources.
