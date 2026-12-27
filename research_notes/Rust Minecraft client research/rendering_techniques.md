# Rendering, threading and latency techniques for a native Rust Minecraft: Java Edition client

Research date: 27 December 2026. Target PC: Ryzen 5 3600, RTX 2060 6 GB, 32 GB RAM, Windows 11, 2560x1440 at about 240 Hz, 12-16 chunks on public servers.

Labels: **[Fact]** = primary documentation, source code or a device report I read. **[Claim]** = a project's or author's own statement or benchmark, not independently checked. **[Estimate]** = my own reasoning or arithmetic. "RD" = render distance in chunks. No measurement below was made on this PC, and I found none made on an RTX 2060 at 1440p.

## Overall: what should be built first, and is wgpu or direct Vulkan the better base?

### Takeaway
Use **wgpu 31 with its Vulkan backend**, keep the renderer behind a small internal interface, and drop to raw Vulkan only for presentation and latency features. At 12-16 chunks the wins come from frame pacing, few draw calls, batched entities/HUD, and stutter-free chunk uploads. Mesh shaders and GPU-driven culling can wait.

**Warning for the project's premise:** the Java baseline moved in 2026. Minecraft 26.4 uses Vulkan by default and Sodium supports it. One test shows Sodium itself gaining 79% at RD 16 just from OpenGL to Vulkan. Any "faster than Java" goal must be measured against Sodium on Vulkan, on this PC.

### Cited Findings

**Ranked techniques (rank = expected benefit on this PC at 12-16 chunks; the ranking, difficulty and risk columns are [Estimate], the evidence is cited)**

| # | Technique | Best evidence | Difficulty | Main risk |
|---|---|---|---|---|
| 1 | Latency-first frame loop: no-VSync present mode, at most 1 queued frame, input sampled last | Blocking on the previous frame cut queueing from 32.3 to 15.5 ms at 60 Hz FIFO ([Themaister, Jul 2026](https://themaister.net/blog/2026/07/), Linux) | Low-medium | NVIDIA Windows present quirks |
| 2 | One big vertex arena plus multi-draw indirect | 20-58% lower draw time in static tests ([McDonald, 2021](https://nickmcd.me/2021/04/04/high-performance-voxel-engine/)) | Medium | Arena fragmentation |
| 3 | Batch or instance entities, block entities, text and HUD | With Sodium: HUD 335 to 630 FPS, 1,000 cows 21 to 82 FPS ([ImmediatelyFast](https://modrinth.com/mod/immediatelyfast), Ryzen 5 1600 + GTX 1060) | Medium | Many special cases to match vanilla |
| 4 | Background meshing with time and byte budgets per frame | Sodium moved to duration- and size-limited scheduling ([PR #2887](https://github.com/CaffeineMC/sodium/pull/2887)) | Medium | Race conditions, stale meshes |
| 5 | CPU cave-culling graph, frustum culling, per-face-direction buckets | Cave culling removes about 50-99% of geometry ([Tommaso Checchi, 2014](https://tomcc.github.io/2014/08/31/visibility-1.html)) | Medium | Wrongly hidden sections |
| 6 | Build every pipeline at start-up; keep the count small | On a phone, rebuilding pipelines took 50.4 ms without a cache and 24.4 ms with one ([Khronos sample](https://docs.vulkan.org/samples/latest/samples/performance/pipeline_cache/README.html)) | Low | Few |
| 7 | Compact vertices, later one packed record per quad | Sodium 20 bytes per vertex; Voxy 8 bytes per quad (sources below) | Low, then medium | Precision and lighting artefacts |
| 8 | Buffered raw mouse input | Godot at 8 kHz: 173 to 1,103 FPS ([Godot, Aug 2026](https://godotengine.org/article/fixing-high-polling-rate-mice-on-windows/)) | Low-medium | Only matters above about 1-2 kHz polling |
| 9 | Partition-tree translucency sorting | 132 ns per quad to build, 18 ns to sort ([douira thesis](https://douira.dev/assets/document/douira-master-thesis.pdf)) | High | Start with distance sort instead |
| 10 | Bitmask face culling, plus greedy merging only where light, tint and texture match | 65 µs fast path or 300 µs full path per 62³ chunk on a Ryzen 5 5500 ([Rust crate](https://docs.rs/crate/binary-greedy-meshing/0.5.2/source/README.md)) | Medium | Merging gains shrink with smooth light |
| 11 | GPU compute culling and depth-pyramid occlusion | Horizon leaves it off by default and only auto-enables it when the CPU is the limit ([graphics.md](https://raw.githubusercontent.com/horizon-rust/horizon/master/docs/graphics.md)) | High | Hard to debug |
| 12 | NVIDIA Reflex (VK_NV_low_latency2) | 56 to 27 ms in a GPU-bound 4K game; works best when the GPU is the limit ([NVIDIA, Jan 2025](https://www.nvidia.com/en-us/geforce/news/reflex-2-even-lower-latency-gameplay-with-frame-warp)) | Medium-high | Needs the native Vulkan swapchain |
| 13 | Mesh shaders | RD 16: 1,444 FPS without, 1,380 with ([Nvidium-vk](https://www.curseforge.com/minecraft/mc-mods/nvidium-vk)) | High | No gain at this distance |
| 14 | Distant low-detail terrain | Useful only for explored areas on servers | High | VRAM and disk use |
| 15 | Existing Iris/OptiFine shader packs | Vitrail shows it is possible on Vulkan, in beta | Very high | Licence and scope |

**The baseline has moved**
- **[Fact]** Minecraft 26.4 shipped with Vulkan as the default renderer and OpenGL as a fallback — [GamingOnLinux, 9 Dec 2026](https://www.gamingonlinux.com/2026/12/minecraft-java-edition-26-4-deep-freeze-is-out-with-vulkan-as-the-default-lots-of-new-content/). Mojang's [26.4 Snapshot 1 notes](https://www.minecraft.net/en-us/article/minecraft-26-4-snapshot-1) say the same, but I could read those only through search results because the page did not load.
- **[Fact]** Sodium 0.9.0 for 26.2 was its first version with experimental Vulkan support — [release notes](https://newreleases.io/project/github/CaffeineMC/sodium/release/mc26.2-0.9.0). Sodium 0.9.4 supports 26.4 (8 Dec 2026) — [Modrinth changelog](https://modrinth.com/mod/sodium/changelog).
- **[Claim]** RTX 3070 Laptop, 1600x900, same world and camera — [Nvidium-vk, Nov 2026](https://www.curseforge.com/minecraft/mc-mods/nvidium-vk):

| RD | Sodium OpenGL | Sodium Vulkan | Nvidium-vk (mesh shaders) on Vulkan |
|---|---|---|---|
| 16 | 806 | 1,444 | 1,380 |
| 24 | 673 | 997 | 1,086 |
| 32 | 588 | 752 | 926 |

**A native Rust + wgpu client already exists and publishes measurements**
- **[Fact]** Horizon is a Rust reimplementation of Java Edition that uses wgpu: Vulkan by default on Windows and Linux, Metal on macOS — [benchmark.md](https://raw.githubusercontent.com/horizon-rust/horizon/master/docs/benchmark.md). Licence LGPL-3.0-or-later, with older parts MIT — [repository](https://github.com/horizon-rust/horizon).
- **[Claim]** Horizon v0.2.97 against Java 26.3 with Sodium, Lithium, FerriteCore and ImmediatelyFast. Ryzen 7 9800X3D, RTX 5080, 1280x720, RD 16, average / 1% low FPS — [report, 29 Oct 2026](https://raw.githubusercontent.com/horizon-rust/horizon/master/benchmarks/perf/windows-9800x3d-5080-2026-10-29.md):

| Scene | Horizon | Java + mods (OpenGL) |
|---|---|---|
| Forest | 2,424 / 709 | 1,746 / 461 |
| Mountain | 1,961 / 537 | 1,500 / 408 |
| Ocean | 2,201 / 554 | 1,815 / 514 |
| Village | 1,712 / 593 | 1,282 / 343 |

- **[Claim]** Same report, RD 16 steady working set: Horizon 1,236 MB, Java + mods 2,327 MB. At RD 32 over ocean, Horizon's 1% low was worse (155 against 325).
- **[Fact]** That report compares Horizon on Vulkan with Java on **OpenGL**, and says so. The project publishes no Vulkan Java figures.
- **[Fact]** Horizon ships a locally patched copy of wgpu-hal 31.0.1 (swapchain, DXGI, OpenGL, Metal and Vulkan fixes) and of naga 31.0.1 — [Cargo.toml](https://raw.githubusercontent.com/horizon-rust/horizon/master/Cargo.toml).

### Inferences
- **[Estimate]** Horizon's lead over Sodium-on-OpenGL at RD 16 is about 21-39% on average FPS. Sodium's own OpenGL-to-Vulkan gain was 79% on other hardware. So a native client may not beat Sodium-on-Vulkan on average FPS. Better 1% lows, lower latency and about half the RAM are more defensible goals.
- **[Estimate]** Why wgpu over direct Vulkan here:
  - Horizon proves wgpu can reach four-digit FPS at RD 16, so wgpu is unlikely to be what limits a 240 FPS target.
  - wgpu reports most misuse as a readable error. Raw Vulkan misuse often ends in a lost device or a corrupted picture. That matters when an AI writes the code and the user cannot debug it.
  - wgpu exposes raw Vulkan handles, so choosing it does not close the door.
- **[Estimate]** Cost of that choice: wgpu releases a breaking major version about every three to five months, some bugs need a patched wgpu-hal (as Horizon shows), and Reflex or present-wait need unsafe code.
- **[Estimate]** Suggested triggers for moving to `ash`: measured wgpu CPU time above about 0.5 ms per frame after batching, or a required extension that the hooks cannot reach.
- **[Estimate]** Frame budget at 240 Hz is 4.17 ms for CPU and GPU each. 2560x1440 is 3.69 million pixels, so each full layer of overdraw at 240 FPS costs about 885 million shaded pixels per second. At RD 12-16 the RTX 2060 may be limited by pixels rather than vertices, which favours front-to-back drawing and cheap fragment shaders.

### Gaps
- No RTX 2060 or 1440p benchmark was found for Sodium on Vulkan, Horizon or Nvidium-vk. The user's 100-240 FPS on Lunar should be re-measured on 26.4 with Sodium and Vulkan first.
- Which part limits this PC now (CPU or GPU) is unknown.

## How do greedy, binary greedy and per-face meshing compare for Minecraft-style worlds?

### Takeaway
Start with fast per-face meshing, using bitmasks to skip hidden faces. Add greedy merging later, and only for faces with identical texture, light, ambient occlusion and tint. I found no source that measured GPU frame time for greedy against per-face meshing on real Minecraft terrain.

### Cited Findings
- **[Claim]** Binary greedy meshing v2: 50-200 µs per chunk typical; 74 µs average single-threaded and 108 µs in a thread pool on a Ryzen 3800X. Chunks are up to 64³ including neighbour data, output is 8 bytes per quad — [cgerikj](https://github.com/cgerikj/binary-greedy-meshing). Its README mentions baked ambient occlusion only for v1.0.0.
- **[Claim]** The Rust version (0.5.2) reports, per 62³ chunk on a Ryzen 5 5500: 65 µs fast path and 300 µs full path for opaque blocks, or 90 and 340 µs with transparent blocks. It packs each quad into 8 bytes and does not mention ambient occlusion — [docs.rs](https://docs.rs/crate/binary-greedy-meshing/0.5.2/source/README.md).
- **[Claim]** On spherical test data, greedy meshing gave about one third of the quads but took roughly three times longer than per-face — [block-mesh](https://docs.rs/block-mesh/latest/block_mesh/).
- **[Claim]** A greedy meshing mod for Sodium lists the practical problems: coarser lighting when merging across ambient occlusion boundaries, fixed texture rotation, black or missing water faces, and fallback to face culling only with shader packs. It publishes no FPS numbers — [Modrinth](https://modrinth.com/mod/greedy-meshing-mod).
- **[Claim]** Horizon merges matching faces mainly for distant terrain and offers greedy meshing as an option — [graphics.md](https://raw.githubusercontent.com/horizon-rust/horizon/master/docs/graphics.md).

### Inferences
- **[Estimate]** Smooth light and ambient occlusion differ at block corners, so on natural terrain many neighbouring faces cannot merge without a visible change. Flat floors, walls and oceans benefit most.
- **[Estimate]** Merged faces need a repeating texture, which means a texture array or shader-side tiling instead of a plain atlas. Choosing texture arrays at the start keeps this option open.
- **[Estimate]** Non-cube models (stairs, fences, plants) need a separate general path in every approach. Difficulty: per-face low, bitmask culling medium, greedy with light matching medium-high.

### Gaps
- No measured GPU comparison on Minecraft terrain. No statement from Sodium's developers on why Sodium has no greedy meshing was found.

## What vertex formats do Sodium, Nvidium and Voxy use, and does vertex pulling help?

### Takeaway
Sodium uses 20 bytes per vertex (80 per quad), Nvidium 16 (64 per quad), and Voxy 8 bytes per whole quad. Begin with a Sodium-size vertex, which is easy to debug, then move cube faces to a packed per-quad record.

### Cited Findings

| Project | Size | Contents | Source |
|---|---|---|---|
| Sodium | **[Fact]** 20 bytes per vertex | 20-bit position per axis, colour multiplied by ambient occlusion, 16-bit UVs, block and sky light, material, section index | [CompactChunkVertex.java](https://raw.githubusercontent.com/CaffeineMC/sodium/dev/common/src/main/java/net/caffeinemc/mods/sodium/client/render/chunk/vertex/format/impl/CompactChunkVertex.java) |
| Nvidium | **[Fact]** 16 bytes per vertex, inferred from the unpacking code | 16-bit positions, RGB colour, light, UVs, cutoff and mip flags | [vertex_format.glsl](https://raw.githubusercontent.com/MCRcortex/nvidium/dev/src/main/resources/assets/nvidium/shaders/terrain/vertex_format.glsl) |
| Voxy | **[Fact]** 8 bytes per quad | Face, size up to 16x16, position, block state, biome, one light value | [quad_format.glsl](https://raw.githubusercontent.com/MCRcortex/voxy/dev/src/main/resources/assets/voxy/shaders/lod/quad_format.glsl) |

- **[Claim]** Sodium 0.5.6 (January 2024) went back to 20 bytes because the format introduced in 0.5 caused lighting problems, and accepted a slight slowdown — [Sodium 0.5.6](https://modrinth.com/mod/sodium/version/mc1.20.3-0.5.6?dep=1) (read through search results only). The current source still uses 20 bytes (table above).
- **[Claim]** On an RTX 3090 with a 27-million-triangle model, mesh shaders took 0.9 ms against 1.8 ms for vertex shaders with 32-bit indices, but 0.8 against 1.1 ms once the vertex shader version used split 16-bit buffers. Nothing was drawn to pixels and no culling was used — [NVIDIA, Dec 2020](https://developer.nvidia.com/blog/using-mesh-shaders-for-professional-graphics). This suggests data size matters as much as the pipeline type.

### Inferences
- **[Estimate]** Voxy's 8 bytes work because each quad has one light value and no per-corner smooth light. Near terrain needs four corners of block light, sky light and ambient occlusion.
- **[Estimate]** A 16-byte per-quad record looks feasible for full cube faces: about 15 bits position, 3 face, 16 texture, 16 tint index, and about 60 for four light corners. That is five times smaller than Sodium's 80 bytes per quad.
- **[Estimate]** At RD 12-16, a smaller format mainly saves VRAM and upload time. FPS gains should be modest.

### Gaps
- No isolated measurement of vertex pulling against ordinary vertex buffers on Turing was found.

## Which GPU-driven features does the RTX 2060 support, and which matter at 12-16 chunks?

### Takeaway
A current RTX 2060 driver exposes nearly every modern Vulkan feature asked about. The exception is resizable BAR. At RD 12-16, multi-draw indirect is worth using, while mesh shaders and GPU occlusion culling are not worth the early effort.

### Cited Findings
- **[Fact]** RTX 2060, Windows 11, driver 621.47, Vulkan 1.4.357, report dated 5 Dec 2026 — [gpuinfo report 53955](https://vulkan.gpuinfo.org/displayreport.php?id=53955):

| Feature | RTX 2060 |
|---|---|
| VK_EXT_mesh_shader (mesh and task) | Yes; 256 vertices and 256 primitives per mesh workgroup, 128 invocations |
| multiDrawIndirect, drawIndirectCount | Yes |
| Descriptor indexing (bindless), descriptor buffer, descriptor heap | Yes |
| Device-generated commands, shader objects, graphics pipeline library | Yes |
| VK_KHR_present_wait and present_wait2, present_id2, VK_EXT_present_timing | Yes |
| VK_NV_low_latency2 (Reflex) | Yes, revision 3 |
| VK_KHR_swapchain_maintenance1, VK_EXT_full_screen_exclusive | Yes |
| Present modes | IMMEDIATE, MAILBOX, FIFO, FIFO_RELAXED and one the site shows as "unknown" |
| CPU-writable video memory | One heap of 224,395,264 bytes (about 214 MiB), so no resizable BAR |

- **[Fact]** NVIDIA's resizable BAR announcement covers the RTX 30 series and says nothing about older cards — [NVIDIA](https://www.nvidia.com/en-us/geforce/news/gfecnt/20211/geforce-rtx-30-series-resizable-bar-support/). Turing cards need a modified UEFI to get it — [Tom's Hardware](https://www.tomshardware.com/pc-components/gpus/nvidia-turing-graphics-cards-get-resizable-bar-support-if-youre-willing-to-flash-a-modified-uefi). That is not recommended here.
- **[Claim]** Nvidium-vk says that at RD 16 its fixed per-frame work does not pay off: -4% at RD 16, +9% at 24, +23% at 32 (from the table above) — [Nvidium-vk](https://www.curseforge.com/minecraft/mc-mods/nvidium-vk).
- **[Claim]** Meshelium, another mesh shader mod, shows 1.5x at RD 12 and 1.91x at RD 16 on an RX 9070 XT, but against Minecraft's renderer **without** Sodium. It publishes Sodium comparisons only for RD 64 and 96, and turns on occlusion culling automatically only at RD 48 — [Modrinth](https://modrinth.com/mod/meshelium).
- **[Claim]** Horizon's GPU culling is off by default. Auto mode turns it on only when CPU time is at least 1.5 ms and over 1.3 times GPU time — [graphics.md](https://raw.githubusercontent.com/horizon-rust/horizon/master/docs/graphics.md).
- **[Claim]** Horizon's batched translucent draws on an RTX 4090 gave 4-16% more FPS at RD 32. Over ocean at RD 64, draw calls fell from 3,832 to 354 for 43% more FPS — same source.
- **[Claim]** On a Steam Deck with Vulkan, building a depth pyramid took 0.73-0.79 ms. Two-pass occlusion culling saved 0.46 and 1.35 ms in two scenes and cost 0.25 ms in a third — [student project, Jan 2025](https://portfolio-web-354.pages.dev/project/two-pass-hzb-occlusion-culling/).
- **[Fact]** NVIDIA recommends up to 64 vertices and 126 primitives per meshlet on Turing — [NVIDIA](https://developer.nvidia.com/blog/introduction-turing-mesh-shaders). It also advises against switching often between pipelines that use different sets of task, mesh or geometry stages — [Vulkan dos and don'ts](https://developer.nvidia.com/blog/vulkan-dos-donts).

### Inferences
- **[Estimate]** Order to build: CPU culling with multi-draw indirect first, then an optional compute culling pass writing the same draw buffer, then mesh shaders only if long distance becomes a real goal.
- **[Estimate]** The RTX 2060 is far faster than a Steam Deck, so the pyramid should cost much less than 0.7 ms here. The lesson is that occlusion culling can lose when little is hidden, which is likelier at short distance after cave culling.
- **[Estimate]** Without resizable BAR, upload meshes through staging buffers and keep the 214 MiB heap for small per-frame data.

### Gaps
- Mesh shader performance on Turing specifically was not found. Gains from bindless textures alone were not found.

## How do CPU visibility approaches (cave culling) work, and what do they gain?

### Takeaway
Build the section visibility graph early. It is cheap, well understood, and the largest single geometry reduction for a Minecraft world. Run the search on a worker once the simple version works.

### Cited Findings
- **[Claim]** Each 16³ section stores 15 bits saying which pairs of its faces are connected through non-opaque blocks. The renderer then searches outward from the camera. It removes about 50-99% of geometry, and rebuilding one section's data took 0.1-0.2 ms on 2014 phones — [Tommaso Checchi, 2014](https://tomcc.github.io/2014/08/31/visibility-1.html).
- **[Fact]** Sodium merged asynchronous graph culling in May 2026. The slow search runs on another thread, and an octree produces render lists each frame. A synchronous search remains for teleports and very fast movement — [PR #2887](https://github.com/CaffeineMC/sodium/pull/2887).
- **[Claim]** From that PR's commit log: tracking view angles raised search cost from about 225 to 355 ns per section (about 0.5 ms total) and culled 5-25% more sections. The PR gives no FPS figures.
- **[Claim]** Skipping faces that point away from the camera, by keeping six buckets per chunk, cut drawing from 42 to 27 ms in one integrated-GPU test — [McDonald](https://nickmcd.me/2021/04/04/high-performance-voxel-engine/).

### Inferences
- **[Estimate]** RD 16 in the Overworld is at most 1,089 chunks x 24 sections, about 26,000 sections. At 225-355 ns each, a full search would cost 6-9 ms, but most sections are never reached. A plain synchronous version is fine to start; the async version removes spikes later.
- **[Estimate]** Difficulty: basic version medium, Sodium's async version high. Risk: terrain wrongly disappearing, so add a debug key that turns culling off.

### Gaps
- No measured gain for the visibility graph at RD 12-16 on a desktop GPU.

## How should translucent blocks (water, stained glass) be sorted, and what does order-independence cost?

### Takeaway
Sort quads per section on worker threads, starting with distance sorting and moving to Sodium's partition-tree method if glitches show. Skip order-independent transparency.

### Cited Findings
- **[Claim]** Sodium's method, measured per quad: tree build 123-140 ns, tree sort 12-27 ns, distance sort 23-36 ns, static topological sort 298-316 ns. Distance sorting takes about 60% longer than tree sorting, and tree sorting is needed less often because the program knows which camera movements change the order — [douira master's thesis](https://douira.dev/assets/document/douira-master-thesis.pdf), tables 4.7 and 4.8. The hardware is not stated in the pages I read.
- **[Claim]** In its test scenes, a large share of translucent sections needed no sorting or one static sort — same source.
- **[Claim]** Weighted blended transparency can show artefacts with high opacity variation or many layers — [JCGT paper](https://www.jcgt.org/published/0002/02/09/paper.pdf). Per-pixel linked lists need unbounded memory and per-pixel sorting — [NVIDIA HPG 2016](https://research.nvidia.com/sites/default/files/pubs/2016-06_Exploring-and-Expanding/hpg16_oitContinuum.pdf). Both read through search results only.

### Inferences
- **[Estimate]** A section with 1,000 translucent quads distance-sorts in roughly 0.03 ms, so the simple approach is affordable at RD 12-16 if only nearby sections are re-sorted.
- **[Estimate]** Difficulty: distance sort low, partition tree high.

### Gaps
- No millisecond comparison of order-independent methods against sorting was found.

## How should entities, block entities, items, particles, text and HUD be drawn?

### Takeaway
This is probably where a server client wins or loses. Published gains from batching here (1.9x to 9x in stress scenes) are larger than any terrain technique offers at short distance.

### Cited Findings

| Case | Before | After | Setup and source |
|---|---|---|---|
| **[Claim]** Full HUD, with Sodium | 335 FPS | 630 FPS | Ryzen 5 1600, GTX 1060, Minecraft 1.19.3 — [ImmediatelyFast](https://modrinth.com/mod/immediatelyfast) |
| **[Claim]** 1,000 cows, with Sodium | 21 FPS | 82 FPS | Same |
| **[Claim]** 200 filled signs, with Sodium | 110 FPS | 300 FPS | Same |
| **[Claim]** 18,000 chests drawn as terrain | 50 FPS | 470 FPS | RTX 5060 Laptop, Minecraft 26.1.2 — [Optimized Block Entities](https://www.curseforge.com/projects/1575743) |
| **[Claim]** About 3,000 entities, instanced | 122 FPS (70 1% low) | 311 FPS (145) | RTX 5070, 1.21.11 — [Rentities](https://modrinth.com/mod/rentities) |

- **[Claim]** Rentities instances each entity type, keeps per-entity state in a storage buffer and animates in the vertex shader. Its known faults include wrong armour stand poses, mirrored textures and approximate animation — same source.
- **[Claim]** Optimized Block Entities draws chests and similar blocks as part of the terrain mesh while they are still, and as separate objects while they animate — same source.
- **[Claim]** Horizon uses 64-byte particle records that a compute pass expands, and per-section buffers for static block entities — [graphics.md](https://raw.githubusercontent.com/horizon-rust/horizon/master/docs/graphics.md).

### Inferences
- **[Estimate]** Suggested design:
  - Entities: one mesh per model part, with a per-frame buffer of bone transforms, light, overlay colour and texture layer.
  - Block entities: bake into terrain when idle.
  - Text and HUD: one glyph atlas and one dynamic quad buffer, redrawing only what changed.
  - Particles: camera-facing instanced quads.
- **[Estimate]** HUD work costs the same at any render distance. That matters for this project because the feature list is HUD-heavy.
- **[Estimate]** Difficulty medium per system, but the number of vanilla special cases makes it one of the largest work items.

### Gaps
- All figures are the authors' own stress tests. No profile of a busy public server at RD 12-16 was found.

## How does distant low-detail terrain work, and what is possible on multiplayer?

### Takeaway
Keep it out of the first versions. On a server without LOD support, the client can only show terrain the player has already visited.

### Cited Findings
- **[Claim]** Distant Horizons works on servers without the mod, but only shows areas the player has explored, which it saves between sessions. Its FAQ suggests 6-8 GB of RAM for Minecraft on CPUs with 4-8 cores — [CurseForge](https://www.curseforge.com/minecraft/mc-mods/distant-horizons).
- **[Claim]** If the server also runs Distant Horizons support, it can send distant terrain to clients — same source. An unofficial equivalent for Voxy needs its mod on both client and server — [LOD Server Support](https://modrinth.com/mod/lod-server-support).
- **[Fact]** Voxy uses 8-byte quads and 32-byte section records that include a detail level — [quad_format.glsl](https://raw.githubusercontent.com/MCRcortex/voxy/dev/src/main/resources/assets/voxy/shaders/lod/quad_format.glsl), [section.glsl](https://raw.githubusercontent.com/MCRcortex/voxy/dev/src/main/resources/assets/voxy/shaders/lod/section.glsl). Its changelog says it still requires OpenGL (October 2026) and capped geometry at 2 GB in March 2026 to help NVIDIA on Linux — [Modrinth](https://modrinth.com/mod/voxy/changelog).
- **[Claim]** Voxy has five detail levels and picks sections with compute-shader traversal and occlusion culling — [DeepWiki](https://deepwiki.com/MCRcortex/voxy) (third-party, read through search results only).
- **[Claim]** A modpack page suggests 64-128 chunks for 6 GB cards of RTX 2060 class — [Voxy with Shaders](https://www.curseforge.com/minecraft/modpacks/voxy-with-shaders) (read through search results only, not a controlled test).

### Inferences
- **[Estimate]** At 8 bytes per quad, 100 million distant quads need 800 MB of VRAM, which is affordable on 6 GB. Disk storage and background conversion are the harder parts.
- **[Estimate]** Reserve for it now by keeping mesh building separate from the live chunk store. Difficulty high.

### Gaps
- No reliable VRAM, RAM or disk figures for Voxy or Distant Horizons were found.

## How should work be split across threads on a 6-core CPU?

### Takeaway
One render/main thread, one world/simulation thread at 20 ticks per second, one mostly idle network thread, and **4 low-priority mesh workers to start** (adjustable up to 6). Limit uploads by both time and bytes each frame.

### Cited Findings
- **[Fact]** Sodium's automatic worker count is `clamp(max(cores/3, cores-6), 1, 10)` using logical processors. That gives 6 on a Ryzen 5 3600. Workers run two steps below normal Java priority — [ChunkBuilder.java](https://raw.githubusercontent.com/CaffeineMC/sodium/dev/common/src/main/java/net/caffeinemc/mods/sodium/client/render/chunk/compile/executor/ChunkBuilder.java).
- **[Fact]** Sodium ranks tasks by waiting time, distance, type and whether they are in view. It limits work per frame by estimated duration and size, so it no longer depends on frame rate — [PR #2887](https://github.com/CaffeineMC/sodium/pull/2887).
- **[Fact]** The 3600 has two groups of three cores — [TechPowerUp](https://techpowerup.com/review/amd-ryzen-5-3600/3.html). AnandTech lists 87-91 ns between cores in different groups — [AnandTech](https://at-web1.www.anandtech.com/show/15787/amd-ryzen-5-3600-review-amazons-best-selling-cpu/2). Both read through search results only.
- **[Fact]** NVIDIA advises few queue submissions, sub-allocating from large memory blocks, and creating pipelines off the render path — [Vulkan dos and don'ts](https://developer.nvidia.com/blog/vulkan-dos-donts).

### Inferences
- **[Estimate]** Data flow without locks on the render thread:
  1. Network thread decodes packets and sends them over a channel.
  2. World thread applies them and publishes immutable, reference-counted section snapshots.
  3. Workers mesh from a section and its neighbours' snapshots.
  4. Finished meshes return over a channel, and stale versions are discarded.
- **[Estimate]** Use a small dedicated worker pool with a priority queue for meshing. Rayon's global pool suits start-up jobs, but it has no task priorities and can occupy cores the render thread needs.
- **[Estimate]** Starting budget: at most 0.5 ms of CPU upload work and 2-4 MB per frame. At 240 FPS that is still 480-960 MB per second. Let a player's own block changes skip the queue.
- **[Estimate]** Difficulty medium. This is the main defence against stutter when flying or joining a server.

### Gaps
- No measurement of worker counts on a 6-core CPU was found. Test 3, 4, 5 and 6 with the built-in benchmark.

## How should chunk data be laid out, and how much memory does it need?

### Takeaway
Keep the server's palette format in memory and collapse uniform sections. Expect roughly 100-175 MB of block and light data at 12-16 chunks at worst, so RAM is not a constraint on this PC.

### Cited Findings
- **[Fact]** Block sections hold 4,096 entries. They are stored as a single value, a palette of 4-8 bits per entry, or 15 bits direct. Entries do not cross 64-bit boundaries. A 384-block-high world has 24 sections — [Minecraft Wiki](https://minecraft.wiki/w/Java_Edition_protocol/Chunk_format).
- **[Claim]** Horizon's whole process used 1,082 MB at RD 8, 1,236 MB at RD 16 and 1,730 MB at RD 32 — [benchmark report](https://raw.githubusercontent.com/horizon-rust/horizon/master/benchmarks/perf/windows-9800x3d-5080-2026-10-29.md).

### Inferences
- **[Estimate]** Per non-uniform section: blocks at 5 bits take 2,736 bytes, and two light arrays at 4 bits per block take 4,096 bytes. That is about 6.8 KB plus small overhead.
- **[Estimate]** Worst case with all 24 sections non-uniform: about 162 KB per chunk. That is about 100 MB at RD 12 (625 chunks) and about 172 MB at RD 16 (1,089 chunks). Air sections and full skylight collapse to single values, so real use should be well below this.
- **[Estimate]** Mesh memory: at 80 bytes per quad, 5 million quads need 400 MB. At 16 bytes they need 80 MB.
- **[Estimate]** Use one large GPU buffer with a range allocator, and grow it in fixed pages. Difficulty low-medium.

### Gaps
- No published per-chunk memory measurement or real quad counts at RD 12-16 were found.

## Which input-latency techniques work at 240 Hz, and which does wgpu expose?

### Takeaway
At 240 Hz each queued frame adds about 4.2 ms. Use IMMEDIATE (or MAILBOX to avoid tearing), allow one frame of queueing, cap FPS slightly below what the GPU can hold, and read the mouse just before writing the camera. wgpu can do all of that today. Reflex and present-wait need raw Vulkan calls.

### Cited Findings

**What wgpu 31.0.1 exposes**

| Technique | wgpu 31.0.1 | Source |
|---|---|---|
| Immediate, Mailbox, Fifo, FifoRelaxed | Built in | **[Fact]** [PresentMode](https://docs.rs/wgpu/latest/wgpu/enum.PresentMode.html) |
| Frame queue limit | Hint only, default 2. On Vulkan it sets the swapchain image count | **[Fact]** [SurfaceConfiguration](https://docs.rs/wgpu/latest/wgpu/type.SurfaceConfiguration.html) |
| Presenting through DXGI from Vulkan on Windows | Built in, off by default. Set by option or `WGPU_VULKAN_SWAPCHAIN_KIND` | **[Fact]** [Changelog](https://raw.githubusercontent.com/gfx-rs/wgpu/trunk/CHANGELOG.md) |
| VK_NV_low_latency2 (Reflex) | Not built in. wgpu-hal has hooks to attach the needed structures | **[Fact]** Same changelog, v31.0.0 |
| VK_KHR_present_wait | Not built in. Proposed in an open issue since 2022 | **[Fact]** [Issue #2869](https://github.com/gfx-rs/wgpu/issues/2869) |
| VK_EXT_present_timing | Not built in. A user got data through hooks in Oct 2026 on Mesa/Intel | **[Claim]** Same issue |
| Enabling extra extensions | `open_with_callback` when creating the device | **[Fact]** [wgpu-hal Adapter](https://docs.rs/wgpu-hal/latest/wgpu_hal/vulkan/struct.Adapter.html) |

- **[Fact]** The present and swapchain hooks **panic when the DXGI swapchain is used**. So wgpu offers DXGI pacing or Vulkan Reflex/present-wait, not both — [wgpu-hal Surface](https://docs.rs/wgpu-hal/latest/wgpu_hal/vulkan/struct.Surface.html).
- **[Fact]** v31 fixed added latency in Immediate and Mailbox on Windows Vulkan: it now waits on the acquire fence only in Fifo modes — [changelog](https://raw.githubusercontent.com/gfx-rs/wgpu/trunk/CHANGELOG.md).
- **[Claim]** wgpu says DXGI swapchains are generally more consistent and allow better control of frame pacing. It gives no measurements — same changelog.
- **[Fact]** wgpu's docs list FifoRelaxed as "AMD on Vulkan", but the RTX 2060 report shows it supported — [PresentMode](https://docs.rs/wgpu/latest/wgpu/enum.PresentMode.html); contradicted by [gpuinfo](https://vulkan.gpuinfo.org/displayreport.php?id=53955). Query support at run time.

**Measured latency**
- **[Claim]** Linux, AMD GPU: a CPU-bound game at 9.21 ms per frame took 22.1 ms on average from input to display, 14.8 ms of it before the present call. Cyberpunk while GPU-bound took 75.9 ms, falling to 50.0 ms with anti-lag. Mailbox waited about 6.5 ms for display — [Themaister, Jul 2026](https://themaister.net/blog/2026/07/).
- **[Claim]** NVIDIA, RTX 5070, THE FINALS at 4K maximum settings: 56 ms without Reflex and 27 ms with it. NVIDIA says Reflex Low Latency works best when the GPU is the bottleneck — [NVIDIA, 6 Jan 2025](https://www.nvidia.com/en-us/geforce/news/reflex-2-even-lower-latency-gameplay-with-frame-warp).
- **[Fact]** Microsoft says flip-model windows can match exclusive fullscreen efficiency, that a waitable swapchain can reach one frame of latency, and that allowing tearing can go lower — [DirectX blog, 2018](https://devblogs.microsoft.com/directx/dxgi-flip-model/).

**Mouse input**
- **[Claim]** Asking Windows for raw input still delivers ordinary mouse-move messages. Above about 1-2 kHz they flood the program. Godot's fix reads raw input in batches and handles ordinary moves once per frame — [Godot, 24 Aug 2026](https://godotengine.org/article/fixing-high-polling-rate-mice-on-windows/).
- **[Claim]** Bevy, which uses winit, has an open report of frame times rising from about 10 ms at 1,000 Hz to 80 ms at 4,000 Hz. Hiding and locking the cursor avoided it for one user — [Bevy #12679](https://github.com/bevyengine/bevy/issues/12679).

### Inferences
- **[Estimate]** Recommended frame loop: wait until at most one frame is unfinished, poll input, compute the camera, write it to the GPU buffer, submit, present in IMMEDIATE. Difficulty low.
- **[Estimate]** When the CPU is the limit, which is likely at RD 12-16, Reflex adds little. An FPS cap that keeps the GPU below about 95% load gives most of the same benefit without unsafe code.
- **[Estimate]** Borderless fullscreen is enough. Exclusive fullscreen is not worth building.
- **[Estimate]** Test both swapchain kinds on this PC with the environment variable before writing any Reflex code.

### Gaps
- No independent 240 Hz latency measurement for Vulkan present modes on NVIDIA under Windows was found. Blur Busters pages refused access.
- Whether the user's monitor and mouse use G-SYNC or a polling rate above 1,000 Hz is unknown.

## What is the state of wgpu and its alternatives, and what does wgpu cost?

### Takeaway
wgpu 31.0.1 covers everything the first versions need. Its real CPU overhead against raw Vulkan is **unmeasured in any source I found**, but it is paid per command, so a renderer with few draw calls should barely notice it.

### Cited Findings

| Crate | Version (date) | Licence | Note |
|---|---|---|---|
| wgpu | **[Fact]** 31.0.1 (5 Dec 2026) — [crates.io](https://crates.io/api/v1/crates/wgpu) | MIT or Apache-2.0 | Three major versions in 2026 |
| ash | **[Fact]** 0.38.0+1.3.281 (1 Apr 2024) — [crates.io](https://crates.io/api/v1/crates/ash) | MIT or Apache-2.0 | Raw bindings; wgpu-hal uses it ([dependencies](https://crates.io/api/v1/crates/wgpu-hal/31.0.1/dependencies)) |
| vulkano | **[Fact]** 0.35.2 (16 Aug 2025) — [crates.io](https://crates.io/api/v1/crates/vulkano) | MIT or Apache-2.0 | Safe Vulkan wrapper |
| blade-graphics | **[Fact]** 0.9.0 (6 Sep 2026) — [crates.io](https://crates.io/api/v1/crates/blade-graphics) | MIT | Lean, small community |
| bevy | **[Fact]** 0.20.1 (28 Oct 2026) — [crates.io](https://crates.io/api/v1/crates/bevy) | MIT or Apache-2.0 | Full engine on wgpu |
| winit | **[Fact]** 0.30.13 stable; 0.31.0-beta.5 (8 Dec 2026) — [crates.io](https://crates.io/api/v1/crates/winit) | Apache-2.0 | Window and input |

- **[Fact]** wgpu 31.0.1 features on Vulkan — [Features](https://docs.rs/wgpu/latest/wgpu/struct.Features.html):
  - `MULTI_DRAW_INDIRECT_COUNT`, `TEXTURE_BINDING_ARRAY`, `BUFFER_BINDING_ARRAY`, `PARTIALLY_BOUND_BINDING_ARRAY`
  - `PIPELINE_CACHE` (Vulkan only), `TIMESTAMP_QUERY`, `IMMEDIATES` (formerly push constants)
  - `EXPERIMENTAL_MESH_SHADER` (still marked experimental)
  - `PASSTHROUGH_SHADERS` for precompiled SPIR-V
- **[Fact]** Raw Vulkan is reachable through `as_hal`, `open_with_callback`, `set_next_submit_chain`, `set_next_present_chain` and external semaphores — [Device](https://docs.rs/wgpu/latest/wgpu/struct.Device.html), [Queue](https://docs.rs/wgpu-hal/latest/wgpu_hal/vulkan/struct.Queue.html), [Surface](https://docs.rs/wgpu-hal/latest/wgpu_hal/vulkan/struct.Surface.html).
- **[Claim]** wgpu-native on Vulkan, RTX 5090, Linux: 32.5 µs per dispatch when each has its own encoder and submit. Submit took 12.9 µs, set pipeline 1.4, set bind group 1.0, the dispatch call 0.6. There is no raw Vulkan baseline — [arXiv 2604.02344](https://arxiv.org/html/2604.02344v1).
- **[Claim]** In a draw-heavy test on one Windows laptop, wgpu-hal handled 60,000 sprites where wgpu handled 20,000. The author calls it a worst case — [Blade performance notes](https://rust-digger.code-maven.com/src/blade-graphics-0.5.0/etc/performance.md) (seen through search results; the page now returns 404, and it is an old version).
- **[Claim]** Bevy 0.16 drew a heavy scene in 10.16 ms against 33.55 ms in 0.15 (mobile RTX 4090, Vulkan, Linux) after adding GPU-driven rendering. The gain includes every other optimization between the versions — [Bevy](https://bevy.org/news/bevy-0-16/).
- **[Fact]** wgpu can check indirect draw buffers with an extra compute pass — [wgpu-core source](https://wgpu.rs/doc/src/wgpu_core/indirect_validation/draw.rs.html). The flag is `VALIDATION_INDIRECT_CALL`; the docs say instance flags default to none in builds without debug assertions — [InstanceFlags](https://docs.rs/wgpu/latest/wgpu/struct.InstanceFlags.html).
- **[Fact]** Shader bounds checks and loop limits can be turned off per shader with `create_shader_module_trusted` — [ShaderRuntimeChecks](https://docs.rs/wgpu/latest/wgpu/struct.ShaderRuntimeChecks.html).

### Inferences
- **[Estimate]** At about 3 µs per draw with state changes, 50-200 such draws cost about 0.15-0.6 ms per frame, and the 3600 may be slower than the test CPU. Batching into tens of draws matters more than the choice of API.
- **[Estimate]** Because `ash` covers Vulkan 1.3.281, newer extensions such as present_wait2 and present_timing would need hand-written bindings. Reflex and the original present_wait are old enough to be included.
- **[Estimate]** Debugging: keep Vulkan validation on in development builds. RenderDoc captures only the D3D12 side when the DXGI swapchain is on ([docs](https://docs.rs/wgpu/latest/wgpu/enum.VulkanSwapchainKind.html)), so use the native swapchain while debugging.
- **[Estimate]** Alternatives: ash gives full control but the most crash risk; vulkano is safer but updates slowly; blade is lean with few users to learn from; Bevy brings engine structure this project would fight.

### Gaps
- No like-for-like wgpu against ash benchmark was found. Confirm the release default of `VALIDATION_INDIRECT_CALL` in code and set it explicitly.

## How can shader stutter be avoided?

### Takeaway
A client with its own fixed shaders needs only a few dozen pipelines. Build all of them behind the loading screen and this problem disappears.

### Cited Findings
- **[Fact]** wgpu's `PipelineCache` works only on Vulkan. The docs say most desktop drivers already keep their own cache, so gains there are small — [PipelineCache](https://docs.rs/wgpu/latest/wgpu/struct.PipelineCache.html).
- **[Claim]** In a Khronos sample on a phone (Mali G76), re-creating pipelines took 24.4 ms with a cache and 50.4 ms without — [Khronos](https://docs.vulkan.org/samples/latest/samples/performance/pipeline_cache/README.html). Desktop times will differ.
- **[Claim]** Roblox warns that drivers do little checking of cache files, so validate them and be ready to discard them — [Roblox, 2021](https://about.roblox.com/newsroom/2021/02/creating-a-robust-pipeline-cache-with-vulkan).
- **[Fact]** NVIDIA advises creating pipelines asynchronously and using specialization constants — [NVIDIA](https://developer.nvidia.com/blog/vulkan-dos-donts).

### Inferences
- **[Estimate]** Difficulty low. Imported shader packs are the exception: compile them while a pack loads, never during play.

### Gaps
- None that affect the design.

## What would running existing Iris/OptiFine shader packs require?

### Takeaway
It needs a second, separate renderer path that imitates Minecraft's OpenGL-era pipeline. Projects that support packs either disable their fast terrain path or keep packs optional. Ship built-in lighting first and treat pack support as a late, optional mode.

### Cited Findings

**What a pack expects**
- **[Fact]** Stages: shadow map, shadow composite, prepare, G-buffer programs, deferred, G-buffer translucents, composite, final. Compute and geometry shaders are allowed — [OptiFine docs](https://optifine.readthedocs.io/shaders_dev.html).
- **[Fact]** Extra vertex data: block ID (`mc_Entity`), sprite centre (`mc_midTexCoord`), tangent, offset to block centre, and movement since the last frame for entities — same source.
- **[Fact]** About 71 general uniforms, plus shadow, depth and colour textures. Some change per object, such as `entityId`, `blockEntityId` and `entityColor` — [OptiFine uniforms](https://optifine.readthedocs.io/shaders_dev/uniforms.html).

**Who has done it**

| Project | Status |
|---|---|
| Iris on Vulkan | **[Claim]** Not supported; players must use OpenGL — [modpack notes](https://modrinth.com/modpack/distant-horizons-iris-shaders/version/0.4.2+26.2.fabric) |
| Vitrail | **[Claim]** Runs unmodified OptiFine-format packs (BSL, Complementary, Photon, Bliss and others) on Minecraft's Vulkan renderer by translating GLSL once at load. Beta; some packs render wrongly. LGPL-3.0, partly adapted from Iris — [CurseForge](https://www.curseforge.com/minecraft/mc-mods/vitrail-shaders) |
| Horizon (native Rust client) | **[Claim]** Removed its Java shader-pack code after an Iris developer said it referenced Iris source — [PBX Science, 27 Oct 2026](https://pbxscience.com/horizon-a-rust-rewrite-of-minecraft-java-edition-draws-attention-within-weeks/). Being rebuilt from public format documentation, off by default — [roadmap](https://raw.githubusercontent.com/ludovic111/horizon/master/ROADMAP.md) |
| Horizon's own format | **[Fact]** WGSL packs in which Horizon keeps control of culling, batching and meshing — [shaders.md](https://raw.githubusercontent.com/horizon-rust/horizon/master/docs/shaders.md) |

- **[Fact]** Nvidium turns itself off when Iris shaders are active — [Modrinth](https://modrinth.com/mod/nvidium). Rentities recommends turning itself off with shader packs — [Modrinth](https://modrinth.com/mod/rentities).
- **[Claim]** In Horizon's own format, the shadow map is most of a pack's cost because terrain is drawn again from the light's view — [shaders.md](https://raw.githubusercontent.com/horizon-rust/horizon/master/docs/shaders.md).

### Inferences
- **[Estimate]** Conflicts with a fast terrain path: packs need much larger vertices, their own vertex shaders, a second visibility pass for shadows, and per-object state that fights batching.
- **[Estimate]** A separate optional path is the usual answer. It would translate GLSL to SPIR-V outside wgpu's own shader compiler and load it with `PASSTHROUGH_SHADERS`. Horizon's patches to naga's GLSL support suggest that using naga for this is painful.
- **[Estimate]** Write it from the public format documentation, never from Iris source, unless the project accepts LGPL terms.
- **[Estimate]** Full packs at 1440p will not reach 240 FPS on an RTX 2060. Difficulty very high.

### Gaps
- I could not confirm that any native client runs unmodified packs today. Aperture, described as an upcoming Vulkan-capable shader mod, has no release date I could find.

## What known failures affect NVIDIA Turing or Windows with these features?

### Takeaway
The documented trouble is in **presentation**, not in GPU-driven rendering. Avoid relying on FIFO VSync, keep both swapchain kinds selectable, and test each driver update. I found no confirmed Turing-only bug for mesh shaders, indirect draws or bindless.

### Cited Findings

| Problem | Hardware and driver | Workaround | Source |
|---|---|---|---|
| **[Claim]** FIFO reuses the same image, causing stutter. Reported Dec 2025 to Nov 2026; NVIDIA could not reproduce it | RTX 5070 Ti, 5060 Ti, 4070 Ti, 3060 | Wait on a fence at acquire; native present method; FPS cap | [NVIDIA forum](https://forums.developer.nvidia.com/t/vulkan-swapchain-fifo-stutter-due-to-incorrect-image-rotation/355848) |
| **[Claim]** FIFO through DXGI does not hold to the refresh rate. NVIDIA calls non-blocking present intended | RTX 5070 Ti, 610.47, several monitors | present_wait helps; native present removed it | [NVIDIA forum, Jun-Dec 2026](https://forums.developer.nvidia.com/t/vsync-behaviour-with-dxgi-swapchain/372433) |
| **[Claim]** About one second of input lag with FIFO and no frame pacing | GPU not stated, 552.22 and 556.12 | Limit queued frames | [NVIDIA forum, Jul 2024](https://forums.developer.nvidia.com/t/severe-user-input-lag-in-vulkan-on-windows/299584) |
| **[Claim]** Present blocks for most of the frame even with present_wait | RTX 3060, Windows 11 | Limit frames with fences | [NVIDIA forum, 2023-2025](https://forums.developer.nvidia.com/t/presentkhr-still-blocks-on-windows-even-when-using-vk-khr-present-wait/251142) |
| **[Claim]** Foliage flicker with VK_EXT_mesh_shader | RTX 4070 Ti, Linux, 535 and 545 | None confirmed | [NVIDIA forum, 2023-2024](https://forums.developer.nvidia.com/t/bug-report-remnant-2-flickering-glitches-when-using-vk-ext-mesh-shader/260986) |

- **[Fact]** wgpu worked around poor FIFO frame pacing on AMD and NVIDIA under Windows in 27.0.4, blaming the drivers' DXGI swapchain — [changelog](https://raw.githubusercontent.com/gfx-rs/wgpu/trunk/CHANGELOG.md).
- **[Claim]** One user reported a repeatable lost device on an RTX 5070 with driver 616.92 when sampling a depth texture. Two Turing cards ran the same code without the fault — [NVIDIA forum, 18 Sep 2026](https://forums.developer.nvidia.com/t/rtx-5070-driver-616-92-0-vk-error-device-lost/383602).
- **[Fact]** NVIDIA's December 2026 beta drivers still list Turing with full Vulkan 1.4 support, and the page mentions no end date — [NVIDIA](https://developer.nvidia.com/vulkan-driver).

### Inferences
- **[Estimate]** IMMEDIATE and MAILBOX avoid most of these reports, which suits a 240 Hz competitive-style setup.
- **[Estimate]** Add a "safe graphics" launch option from the start: native swapchain, FIFO, no optional features. A non-coding user can then recover from a bad driver update.

### Gaps
- The searches were broad, not exhaustive. NVIDIA's own release-note issue lists were not read in full.
