# Measured performance of Minecraft: Java Edition clients, and realistic gains for a native Rust client (as of 27 December 2026)

**How to read this file**

- **[IND]** = measured by someone with no product in the comparison. **[PROJ]** = measured by the maker of one of the products tested (treat as a project or vendor claim, even when the method is good). **[EST]** = my own estimate or arithmetic, not a measurement.
- "RD" = render distance in chunks. "1% low" is defined differently by different testers (see the benchmarking section), so compare lows only inside one source.
- Target PC: Ryzen 5 3600 (Zen 2, 6 cores), RTX 2060 6 GB, 32 GB RAM, 2560x1440 at about 240 Hz, currently Lunar on 26.2 at a rough 100-240 FPS, 9-16 chunks, public servers.
- All pages were read through a fetch tool that summarises pages. Tables were extracted, not copied by hand. Re-open a source before quoting a single figure in public.
- **No source tested a Ryzen 5 3600 + RTX 2060 at 1440p.** Every number for that PC below is an estimate.

**Three facts that change the framing**

1. A Rust rewrite of current Java Edition (Horizon) already exists and publishes repeated head-to-head tests. It is the best evidence for what "native Rust" buys, and the gain is modest: about 1.2-1.4x vanilla's average FPS on a fast PC, not 20x.
2. Vanilla is a moving target. Minecraft 26.4 (8 December 2026) made Vulkan the default renderer.
3. One public benchmark (ClientBench) tested Lunar, Sodium and vanilla on a Ryzen 5 4500, which is also a 6-core Zen 2 chip. That is the closest CPU match found.

## 1. What do published benchmarks show for vanilla vs Sodium and related mods?

### Takeaway
On recent versions Sodium ranges from no average gain (fast CPU, 720p, OpenGL) to about 2-3x (6-core Zen 2, 32 chunks, Vulkan). It does almost nothing for entity-heavy scenes. The old "Sodium triples FPS everywhere" claim does not hold on 26.x.

### Cited Findings

**Evidence table: vanilla vs Sodium (average FPS, then 1% low where given)**

| Source and date | Label | Hardware | Version, resolution, RD | Scene | Vanilla | Sodium | Ratio (avg) |
|---|---|---|---|---|---|---|---|
| [ClientBench v0.3 data](https://clientbench.org/data/results-v0.3.json), 5 Dec 2026 | PROJ (run by the Patchwork developer; neither column is their product) | Ryzen 5 4500, RTX 5060, 16 GB | 26.3, Vulkan, RD 32 ([method](https://clientbench.org/method.html)), resolution not stated | Terrain flight | 177 / 58 | 521 / 182 | 2.95x |
| same | same | same | same | Terrain walk | 405 / 146 | 797 / 303 | 1.97x |
| same | same | same | same | Standing still | 280 / 206 | 748 / 528 | 2.67x |
| same | same | same | same | Crowd (100 armoured zombies + 100 armour stands) | 198 / 150 | 188 / 166 | 0.95x |
| same | same | same | same | NPC (100 player models + 100 stands) | 174 / 135 | 168 / 146 | 0.96x |
| same | same | same | same | 500 named armour stands | 110 / 83 | 126 / 113 | 1.15x |
| same | same | same | same | Particles | 285 / 127 | 276 / 134 | 0.97x |
| [The ModHunter, Sodium 26.4](https://themodhunter.com/mods/sodium-26-4/), measured 13 Dec 2026 | IND | Ryzen 9 3900X (Zen 2), RTX 4070 Ti SUPER | 26.4, Vulkan, 1080p, RD 32 | Mean of 4 scenes | 252 | 408 | 1.62x |
| same | IND | same | Sodium forced to OpenGL | Mean of 4 scenes | 252 (Vulkan) | 221 | 0.88x |
| [The ModHunter, Sodium 26.3](https://themodhunter.com/mods/sodium/), 20 Oct 2026 | IND | RTX 4070 Ti SUPER (CPU not stated on that page) | 26.3, RD 32, resolution not stated | Bay / meadow / forest / sky | 207 / 175 / 194 / 275 | 241 / 243 / 217 / 346 | 1.12-1.39x |
| same | IND | same | RD 16 | Two flights | 305, 339 | 358, 443 | 1.17x, 1.31x |
| [Horizon Windows report](https://github.com/horizon-rust/horizon/blob/main/benchmarks/perf/windows-9800x3d-5080-2026-10-29.md), 29 Oct 2026 | PROJ | Ryzen 7 9800X3D, RTX 5080 | 26.3, OpenGL, 1280x720, RD 16 | Village | 1218 / 318 | 1282 / 343 (Sodium + Lithium + FerriteCore + ImmediatelyFast) | 1.05x |
| same | PROJ | same | RD 32 | Mountain | 815 / 55 | 645 / 166 | 0.79x average, 3.0x on 1% low |
| [Minecraft Blueprints](https://minecraftblueprints.org/guides/minecraft-rust-edition), 13 Nov 2026 | IND | Apple M1 Pro | 26.3, OpenGL, 1920x1080, RD 8 | Village / forest | 151 / 142 (lows 72 / 73) | 184 / 180 with mod set (lows 79 / 83) | 1.22x / 1.27x |
| [Darke.me](https://darke.me/apple-m1-vs-m2-vs-m4-minecraft-1-21-5-performance-showdown-testing-fps-results), 7 Apr 2025 | IND, method not described | Apple M4 | 1.21.5, 2560x1600, RD 32 | New singleplayer world | 170 / 100 | 180 / 130 | 1.06x |
| [Minecraft.pl](https://minecraft.pl/en/guides/optimization/optifine-vs-sodium) | IND, hardware not visible in the excerpt I saw | not stated | 1.21.4, RD 16, Fancy | Standing 3 min | 85 / 52 | 240 / 145 | 2.8x |

- Regressions happen: one bug report describes Sodium cutting FPS from roughly 650-700 to 150-250 on 1.21.11. One user, not a controlled test — [Sodium issue #3976](https://github.com/CaffeineMC/sodium/issues/3976)
- Sodium 0.9.0 (for 26.2) moved all rendering onto Mojang's Blaze3D API, added asynchronous graph culling, and was the first version with experimental Vulkan. The changelog gives no FPS figures — [Sodium 0.9.0 on Modrinth](https://modrinth.com/mod/sodium/version/mc26.2-0.9.0-fabric)

**Long render distance (mesh shaders, LOD mods)**

- Meshelium (a cross-vendor mesh-shader mod, not Nvidium) versus vanilla's own Vulkan renderer, RX 9070 XT, 1080p, one run each [PROJ] — [Meshelium on Modrinth](https://modrinth.com/mod/meshelium)

| RD | Vanilla Vulkan | Meshelium | Ratio |
|---|---|---|---|
| 12 | 1,621 | 2,437 | 1.50x |
| 16 | 1,115 | 2,126 | 1.91x |
| 24 | 641 | 1,709 | 2.67x |
| 32 | 393 | 1,206 | 3.07x |
| 48 | 205 | 761 | 3.71x |
| 64 | 114 | 607 | 5.32x |

- The same page claims about 1.9x over Sodium alone at RD 64, without absolute numbers — [Meshelium on Modrinth](https://modrinth.com/mod/meshelium)
- Voxy vs Distant Horizons: a comparison of the 26.3 builds says neither project page gives a benchmark — [Minecraft Hub](https://minecrafthub.io/articles/distant-horizons-vs-voxy). A widely repeated FPS table on [Technosports](https://technosports.co.in/minecrafts-render-distance-from-32-to-4000-chunks/?amp=1) lists no hardware or method and should not be used.

### Inferences
- [EST] Sodium's benefit is largest where the old terrain path was the CPU bottleneck. The Horizon report used OpenGL for Java; the ClientBench and 26.4 ModHunter tests used Vulkan. Backend, CPU and GPU all differ, so I cannot say which one explains the 0.8x-to-2.9x spread.
- [EST] Sodium does not fix entities, which matter most in server hubs and crowds.

### Gaps
- No good published benchmark found for Lithium alone on the client, Nvidium against Sodium, or Voxy and Distant Horizons with stated hardware, FPS and VRAM.
- ClientBench does not state resolution. Its raw frame files record window size, but I found no published value.

## 2. Are there independent benchmarks of Lunar Client or Doki Client?

### Takeaway
Lunar has been measured several times, but almost always by a competitor. The most useful set shows Lunar at about 2.0-2.7x vanilla in terrain and about 1.6x in crowds on a Zen 2 PC, close to Sodium in terrain and well ahead of it with entities. No Doki Client benchmark was found.

### Cited Findings

**ClientBench method 0.3** (Ryzen 5 4500, RTX 5060, 26.3, RD 32, 5 runs, PresentMon capture, 5-6 Dec 2026). Lunar 2.23.29 ran on OpenGL, the others on Vulkan. [PROJ: the site is run by the developer of Patchwork] — [data](https://clientbench.org/data/results-v0.3.json), [method](https://clientbench.org/method.html)

| Scene | Vanilla avg / P99 low | Lunar avg / P99 low | Sodium pack avg / P99 low | Lunar vs vanilla | Lunar vs Sodium |
|---|---|---|---|---|---|
| Terrain flight | 177 / 58 | 481 / 118 | 521 / 182 | 2.72x | 0.92x |
| Terrain walk | 405 / 146 | 804 / 237 | 797 / 303 | 1.98x | 1.01x |
| Standing still | 280 / 206 | 703 / 506 | 748 / 528 | 2.51x | 0.94x |
| Crowd | 198 / 150 | 314 / 214 | 188 / 166 | 1.58x | 1.67x |
| NPC | 174 / 135 | 275 / 188 | 168 / 146 | 1.58x | 1.64x |
| 500 armour stands | 110 / 83 | 430 / 242 | 126 / 113 | 3.91x | 3.41x |
| Particles | 285 / 127 | 846 / 167 | 276 / 134 | 2.97x | 3.06x |

- Visible stutters per minute in terrain flight: vanilla 332, Lunar 673, Sodium pack 241 — [ClientBench data](https://clientbench.org/data/results-v0.3.json)
- ClientBench says method 0.3 and 0.4 results must not be mixed, and that Lunar has not been measured with 0.4 — [ClientBench](https://clientbench.org/)
- ClientBench says Lunar picks OpenGL itself and does not start on 26.3 with Vulkan — [method](https://clientbench.org/method.html). Velo labels its Lunar 26.2 run as Vulkan — [Velo](https://velo-client.com/). These conflict or reflect different versions.

**Other Lunar measurements, all by competitors or commercial sites**

| Source | Label | Setup | Result |
|---|---|---|---|
| [Leaf Client](https://leafclient.com/), 21-23 Sep 2026 | PROJ | 26.1.2, Ryzen 9 8945HX, RTX 5060 Laptop, 2560x1600, RD 12, one 60 s run, PresentMon | Leaf 756 / 354, Lunar 451 / 210, Dawn 440 / 61 |
| [Velo Client](https://velo-client.com/), Dec 2026 | PROJ | RTX 3060, 1080p, standing | Velo 999 FPS and 2.1 GB, Lunar 881 FPS and 4.9 GB |
| [Mako Client](https://makoclient.com/), Nov 2026 | PROJ | 1.8.9, Ryzen 5 PRO 5650U integrated graphics, 720p, RD 8 | Vanilla 594 / 245, Lunar 473 / 149 |
| [Apex Hosting](https://apexminecrafthosting.com/blog/how-our-experts-got-1000-fps-in-minecraft-with-lunar-client/) (page blocked; figures from a search excerpt) | Commercial host, version and date not confirmed | RD 16 | Vanilla 349 / 74, Lunar 456 / 166 |

- **Lunar's own claims:** Lunar's article on Turbo Entities says performance rises "considerably" and compares Lunar, Lunar with Sodium, and vanilla on MCC Island. No readable figures, hardware or date — [Lunar](https://lunarclient.com/news/how-to-boost-fps-in-modern-minecraft-with-lunar-client-and-turbo-entities)
- A review notes that Lunar advertises "more than 2x" frames without saying how it was measured — [Hone](https://hone.gg/blog/best-minecraft-clients)
- Entity work can be far faster even in Java. Patchwork 1.0.0 (Java, Fabric + Sodium) reached 531 FPS in the crowd scene against vanilla's 196, and 549 against 172 in the NPC scene [PROJ, method 0.4, 19 Dec 2026] — [Patchwork](https://patchworkclient.com/)

### Inferences
- [EST] The current Lunar setup probably already captures most of the easy terrain gain. The new client should be judged against Lunar, not vanilla.
- [EST] The 100-240 FPS seen on servers is well below Lunar's lab figures on a similar CPU (275-800). Likely reasons are real server content (players, block entities, scoreboard text, chunk packets), a GPU at 1440p that is weaker than an RTX 5060, or settings such as shaders. A capture on the actual PC is needed before setting targets.

### Gaps
- No Doki Client benchmark, independent or vendor, was found.
- No Lunar test by a party with no stake was found for 26.x with full hardware details.

## 3. Are there measured numbers for native clients or renderers?

### Takeaway
Yes. Horizon (Rust, wgpu/Vulkan, full game) averages about 1.2-1.4x vanilla on a fast PC with much better lows at 8-16 chunks, and about 40% less memory. It has also lost to Java in several tests. Bedrock averaged about the same as Java in the one same-PC test found.

### Cited Findings

**Horizon v0.2.97 vs Java 26.3**, Ryzen 7 9800X3D, RTX 5080, Windows 11, 1280x720, 12-second flights at 16 blocks/s, mean of 3 games, 29 Oct 2026 [PROJ]. Average / 1% low / 0.1% low — [Windows report](https://github.com/horizon-rust/horizon/blob/main/benchmarks/perf/windows-9800x3d-5080-2026-10-29.md), [method](https://github.com/horizon-rust/horizon/blob/main/docs/benchmark.md)

| RD | Scene | Horizon (Vulkan) | Vanilla (OpenGL) | Vanilla + Sodium, Lithium, FerriteCore, ImmediatelyFast (OpenGL) |
|---|---|---|---|---|
| 8 | Forest | 3495 / 1295 / 859 | 2457 / 625 / 252 | 2425 / 733 / 250 |
| 8 | Mountain | 3376 / 1384 / 850 | 2605 / 700 / 264 | 2538 / 760 / 241 |
| 8 | Ocean | 3346 / 1358 / 912 | 2470 / 689 / 286 | 2432 / 764 / 262 |
| 8 | Village | 2942 / 1271 / 839 | 2217 / 545 / 215 | 2104 / 577 / 196 |
| 16 | Forest | 2424 / 709 / 401 | 1912 / 402 / 149 | 1746 / 461 / 179 |
| 16 | Mountain | 1961 / 537 / 297 | 1653 / 332 / 113 | 1500 / 408 / 140 |
| 16 | Ocean | 2201 / 554 / 325 | 1861 / 446 / 165 | 1815 / 514 / 192 |
| 16 | Village | 1712 / 593 / 358 | 1218 / 318 / 127 | 1282 / 343 / 132 |
| 32 | Forest | 1389 / 504 / 330 | 1203 / 228 / 108 | 929 / 313 / 129 |
| 32 | Mountain | 1086 / 258 / 108 | 815 / 55 / 8 | 645 / 166 / 86 |
| 32 | Ocean | 1189 / 155 / 68 | 1223 / 236 / 99 | 1017 / 325 / 117 |
| 32 | Village | 1164 / 416 / 216 | 882 / 184 / 83 | 926 / 250 / 93 |

My ratios from that table (geometric mean of the four scenes) [EST arithmetic]:

| RD | Average vs vanilla | 1% low vs vanilla | Average vs modded Java | 1% low vs modded Java |
|---|---|---|---|---|
| 8 | 1.35x | 2.1x | 1.39x | 1.9x |
| 16 | 1.26x | 1.6x | 1.31x | 1.4x |
| 32 | 1.19x | 2.0x (ocean only 0.66x) | 1.39x | 1.2x (ocean only 0.48x) |

- Caveats stated in the report: Horizon used Vulkan while Java used OpenGL, some confidence intervals are wide, and at RD 32 over ocean Horizon's lows were worse than Java's — [Windows report](https://github.com/horizon-rust/horizon/blob/main/benchmarks/perf/windows-9800x3d-5080-2026-10-29.md)

**Other native results**

| Source | Label | Setup | Native | Java | Ratio |
|---|---|---|---|---|---|
| [Horizon benchmarks page](https://playhorizon.dev/benchmarks), 22 Oct-4 Nov 2026 | PROJ | 2016 ThinkPad, i7-7500U, HD 620, 720p, RD 12 | 209 FPS, 1% low 39, 242 hitches/min | 126 FPS, 1% low 29, 470 hitches/min | 1.66x |
| same | PROJ | "Gaming desktop" | 2,224 FPS | 1,824 FPS | 1.22x |
| same | PROJ | ThinkPad, loading new terrain | 59.7 s | 46.9 s | Java faster |
| [PBX Science](https://pbxscience.com/horizon-a-rust-rewrite-of-minecraft-java-edition-draws-attention-within-weeks/) repeating project figures, Oct 2026 | PROJ | RTX 4080, RD 12 | 2,993 | 2,600 | 1.15x |
| same | PROJ | RTX 4080, RD 32 (Horizon CPU-bound) | 672 | 849 | 0.79x |
| [Minecraft Blueprints](https://minecraftblueprints.org/guides/minecraft-rust-edition), 13 Nov 2026 | IND | M1 Pro, 1080p, RD 8, village | 178 / low 49 | Vanilla 151 / 72; modded 184 / 79 | 1.18x and 0.97x, worse lows |
| same | IND | forest | 159 / low 48 | Vanilla 142 / 73; modded 180 / 83 | 1.12x and 0.88x, worse lows |
| [Mako Client](https://makoclient.com/), Nov 2026 | PROJ | Rust client for 1.8.9, Ryzen 5 PRO 5650U integrated graphics, 720p, RD 8 | 1,162 / 619 | Vanilla 594 / 245; OneClient 998 / 356 | 1.96x and 1.16x |

- Real-world telemetry was weaker than the lab. From 480 installs with HD 620 graphics, Horizon's middle frame was about 16 ms (61 FPS) and 1% lows about 34 ms, against 209 FPS in the lab — [Horizon benchmarks page](https://playhorizon.dev/benchmarks)
- Native code is not automatically fast. An early Horizon build ran at 8 FPS in the RD 16 village on an RTX 4080 before optimisation, then 1,041 — [Horizon performance docs](https://playhorizon.dev/docs/performance)
- Startup to in-world at RD 16: Horizon 7.2 s, vanilla 19.9 s, modded Java 23.5 s — [Windows report](https://github.com/horizon-rust/horizon/blob/main/benchmarks/perf/windows-9800x3d-5080-2026-10-29.md)
- An article reports that no outside party has repeated the project's results. That article is itself AI-written — [The Terminal](https://theterminal.space/software/horizon-rust-minecraft-14700-stars-terrain-loading-slower). The M1 Pro test above is a partial counter-example.

**Bedrock Edition as a native comparison**

- Same PC (i5-11400F, RTX 5060 Ti), 16 chunks, no mods, 30 Oct 2026: Bedrock 329 FPS and 1.7 GB; Java 26.3 318 FPS and 2.9 GB with a 2 GB heap (4.5 GB with a 4 GB heap). The article says the two FPS figures came from different scenes [IND] — [Juansekill](https://juansekill.com/en/minecraft-java-o-bedrock)
- Other sites claim Bedrock is 80-120% faster or double, but show no test setup — found via search, for example [GamerGuru](https://gamerguru.blog/best-minecraft-version-fps-guide). Do not use.

### Inferences
- [EST] The language change alone is worth tens of percent on average FPS. Bigger wins come from renderer design (GPU-driven culling, instanced entities, parallel work), and Java mods can copy much of that.
- [EST] The most repeatable native advantages are lower memory, faster startup and, when done well, better lows.

### Gaps
- No measured FPS found for Pomme (pommemc.com was not visited) or wgpu-mc. RustxCraft publishes only a comparison of two of its own modes.
- No native client has published results at 1440p, on Zen 2, or on a busy public server.

## 4. Is "20x" or "2-5x vanilla" supported? What is achievable on this PC?

### Takeaway
20x average FPS is contradicted by everything found. 2-5x vanilla holds only in specific cases (entity crowds, or 32-64 chunks). At 12-16 chunks against current vanilla, plan for about 1.3-2x, with 3x as a stretch. Against Lunar or Sodium, plan for about 1.2-1.5x average FPS, up to about 1.7x in the best cases.

### Cited Findings
- Best full native client: 0.97-1.42x vanilla and 1.17-1.68x modded Java across RD 8-32 — ratios from the [Horizon Windows report](https://github.com/horizon-rust/horizon/blob/main/benchmarks/perf/windows-9800x3d-5080-2026-10-29.md)
- Largest measured gains over vanilla: 3.07x at RD 32 and 5.32x at RD 64, using mesh shaders on an RX 9070 XT — [Meshelium](https://modrinth.com/mod/meshelium)
- Largest client-level gains on Zen 2 at RD 32: 2.0-2.95x in terrain, 1.6x for Lunar in crowds — [ClientBench data](https://clientbench.org/data/results-v0.3.json)
- The highest multiple seen anywhere was a modpack page claiming 15.79x "better than the base game". Marketing claim, no usable method — [Nvidium modpack on Modrinth](https://modrinth.com/modpack/nvidium)
- Vanilla is CPU-limited in ordinary use. A test with a 9800X3D and three GPUs (RTX 5090, RX 9070 XT, Arc B580) on 26.2-snapshot-1 concluded the CPU was the limiter with all of them [IND, 10 Apr 2026] — [Nemez](https://nemez.net/posts/20260410-minecraft-snapshot-opengl-vs-vulkan-nvidia-amd-intel/)
- Even Horizon is mostly CPU-bound on a fast GPU at 720p. RD 16 village: median frame 0.53 ms, CPU 0.379 ms, GPU 0.104 ms. RD 32 village: 0.82 / 0.665 / 0.193 ms. RD 32 ocean: 0.73 / 0.596 / 0.315 ms — [Greenhouse, from the report JSON](https://github.com/sirrayi/greenhouse)
- Public servers limit the benefit of long render distance. The server's `view-distance` (default 10) sets how much world data it sends — [Minecraft Wiki](https://minecraft.wiki/w/Server.properties)
- Chained 1440p generation gaps (3060 +15% over 2060, 4060 +16%, 5060 +28%) make an RTX 5060 about 1.7x an RTX 2060 — my multiplication of figures from a search excerpt of [TechSpot](https://www.techspot.com/news/108635-real-stagnation-six-years-geforce-rtx-60-class.html) (page itself blocked)
- The Ryzen 5 4500 has 8 MB of L3 against 32 MB on the 3600, same architecture and core count. Aggregator sites put the 3600 about 6-22% ahead; low-quality sources — [PCGameCheck](https://pcgamecheck.com/compare-cpu/amd-ryzen-5-3600-vs-amd-ryzen-5-4500), [ChipVersus](https://chipversus.com/compare/ryzen-5-3600-vs-ryzen-5-4500)

### Inferences

**[EST] Planning ranges for the target PC, no shader pack**

| Case | vs current vanilla (26.3/26.4) | vs Sodium or Lunar | 1% lows vs Sodium or Lunar | Likely limit |
|---|---|---|---|---|
| 12-16 chunks, terrain | 1.3-2x likely, 3x stretch | 1.2-1.4x | 1.2-1.9x if chunk work stays off the main thread | CPU up to about 400-600 FPS, then GPU |
| 12-16 chunks, crowded server hub | 2-3x | 1.3-1.7x vs Lunar, about 2.5-3x vs Sodium | similar or better | CPU |
| 32 chunks (singleplayer or generous server) | 1.2-3x | 1.2-1.7x | 0.5-1.7x; can be worse | CPU while loading, GPU increasingly likely at 1440p |
| 64+ chunks or LOD | 3-5x vs full-detail vanilla | about 2x | unknown | GPU and VRAM |
| Any distance with a shader pack | about 1x | about 1x | small gain | GPU |

- **Where these come from:** Horizon vs modded Java (1.17-1.68x), Meshelium vs vanilla (1.5-1.9x at 12-16, 3x at 32, 5.3x at 64), ModHunter Sodium at RD 16 (1.17-1.31x), and Patchwork vs Lunar in crowds (467 vs 314 and 471 vs 275, both method 0.3, so 1.5-1.7x). The shader-pack row is reasoning, not data.
- **Applied to the reported 100-240 FPS:** 1.2-1.5x gives roughly 120-360 FPS at 9-16 chunks. "240 FPS in normal play with 1% lows above 120" is a sensible target. "240 FPS in every crowded hub" is not supported by evidence.
- **Verdict on "2-5x":** refine it. It overstates average gains at 12-16 chunks against current vanilla and is fair for crowds and long distances. It should never be quoted as a gain over Lunar.

**[EST] When does the RTX 2060 at 1440p become the limit?**

- **From a real 1600p test:** Leaf reached 756 FPS at 2560x1600, RD 12, on an RTX 5060 Laptop ([Leaf](https://leafclient.com/), vendor test, simple singleplayer view). Scaling by pixel count (1.11x) and assuming that GPU is 1.4-1.7x an RTX 2060 gives a ceiling of at least about 490-600 FPS at 1440p.
- **From Horizon's GPU times:** assume an RTX 5080 is 3-5x an RTX 2060, and that going from 720p to 1440p costs 1-4x. RD 16 village then has a GPU ceiling of about 480-3,200 FPS, RD 32 village about 260-1,700, and RD 32 ocean about 160-1,050. The low ends assume the worst case on both factors.
- **Conclusion:** at 9-16 chunks without shaders, the CPU is the likelier limit up to several hundred FPS. At 32+ chunks at 1440p the GPU can become the limit somewhere around 160-400 FPS. With shader packs, MSAA or heavy translucency the GPU is the limit from the start.
- **Test on the real PC:** drop the resolution to 720p. If FPS barely changes, the CPU is the limit.

### Gaps
- No measured GPU frame times for an RTX 2060 in any Minecraft client were found.
- FPS calculators disagree wildly for this exact pair (62 to 527 FPS at 1440p) and are models, not tests — for example [PC-Builds](https://pc-builds.com/fps-calculator/result/0U9137040/ryzen-5-3600/geforce-rtx-2060/minecraft-java-edition/) and [GPUCheck](https://www.gpucheck.com/game_gpu/minecraft/nvidia-geforce-rtx-2060/amd-ryzen-5-2600/high). Ignore them.

## 5. Where do vanilla and Sodium spend CPU, GPU and memory each frame?

### Takeaway
No complete published profile splitting a vanilla or Sodium frame by category was found. The scene tests still show the pattern: terrain dominates at long distance and is what Sodium fixes, while entities, particles and text are a separate CPU cost that Sodium barely touches.

### Cited Findings
- **Terrain:** Sodium lifts terrain scenes 2.0-2.95x but crowds 0.95x on the same PC — [ClientBench data](https://clientbench.org/data/results-v0.3.json)
- **Render-list building (Sodium):** the pull request that moved occlusion culling to another thread says frame rate improved "a lot" on systems limited by render-list generation and "a little" elsewhere. Its graph search costs about 225-355 ns per section, with one step adding about 0.5 ms — [Sodium PR #2887](https://github.com/CaffeineMC/sodium/pull/2887)
- **Entities:** 1,000 creepers held a 9800X3D to 174 FPS (OpenGL) and 198 (Vulkan) on an RTX 5090, so changing the graphics API gave only 14% — [Nemez](https://nemez.net/posts/20260410-minecraft-snapshot-opengl-vs-vulkan-nvidia-amd-intel/)
- **Immediate-mode drawing:** ImmediatelyFast says it speeds up entities, block entities, particles, text and GUI/HUD by batching draws and uploading more efficiently. No benchmark numbers found — [ImmediatelyFast](https://github.com/RaphiMC/ImmediatelyFast)
- **Client entity ticks:** the Sandpaper mod exists because client-side entity ticking runs on the main thread together with rendering; it moves part of that to a thread pool — [mc-sandpaper](https://github.com/danielhuang/mc-sandpaper)
- **Driver and API cost on NVIDIA:** Vulkan was 21-31% faster than OpenGL in the April snapshot with an RTX 5090 — [Nemez](https://nemez.net/posts/20260410-minecraft-snapshot-opengl-vs-vulkan-nvidia-amd-intel/). On an RTX 3070 with an i7-12700 at RD 32 the difference was +6% in one scene and -8% in another — [Vervecode](https://vervecode.dev/en/games/minecraft-vulkan/), updated 13 Dec 2026
- **Native reference profile:** in Horizon the slowest frames at RD 32 were game ticks while chunks load, not drawing — [Horizon performance docs](https://playhorizon.dev/docs/performance)
- **Horizon before optimisation:** ticking out-of-range mobs, stalls from chunk saving and per-section draw calls were the listed causes of its slow baseline — [Horizon graphics docs](https://github.com/horizon-rust/horizon/blob/main/docs/graphics.md)

### Inferences
- [EST] On public servers, priorities should be: entity and player-model instancing, HUD and name-tag text batching, and chunk-packet decoding off the main thread. Terrain drawing comes after that, because Lunar and Sodium already handle it well.
- [EST] Singleplayer adds an integrated server to the same process. Server play does not, so singleplayer results do not transfer directly.

### Gaps
- No trustworthy percentage breakdown (terrain, entities, HUD, driver, GC, packets) for vanilla, Sodium or Lunar was found. It should be measured on the target PC with a sampling profiler.

## 6. What changed in vanilla rendering recently, and does it shrink the gain?

### Takeaway
Yes, it shrinks the gain. Between 1.21.2 and 26.4 Mojang separated state extraction from drawing, batched world rendering, added indirect multi-draw for terrain and made Vulkan the default. A Rust client must beat 26.4, not 1.21.

### Cited Findings

| Version | Change | Source |
|---|---|---|
| 1.21.6-1.21.8 (Jun 2025) | Chunk, GUI and HUD rendering converted to the new separated style | [Fabric](https://fabricmc.net/2025/06/15/1216.html) |
| 1.21.9 (Sep 2025) | Almost all world rendering reworked to group similar objects; objects submitted to a queue and drawn later | [Fabric](https://fabricmc.net/2025/09/23/1219.html) |
| 26.1 (24 Mar 2026) | Chunk geometry stored and drawn differently in GPU memory; Java 25; default collector changed from G1 to ZGC on compatible PCs; default heap raised from 2 to 4 GB; AlwaysPreTouch, compact object headers and string deduplication added | [Minecraft Wiki 26.1](https://minecraft.wiki/w/Java_Edition_26.1) |
| 26.2 (Jun 2026) | Experimental Vulkan option; Mojang warned it might reduce performance on some systems | [minecraft.net 26.2](https://www.minecraft.net/en-us/article/minecraft-java-edition-26-2) (via search excerpt) |
| 26.3 | Render API split out as "Renderpearl"; `multiDrawIndirect` option for terrain; pipeline cache; more state extracted up front | [NeoForge primer](https://docs.neoforged.net/primer/docs/26.3/) |
| 26.4 (8 Dec 2026) | Vulkan is the default and no longer experimental; terrain vertices read from a texel buffer; cheaper transparency on some devices; launcher sets heap to up to 25% of system RAM, 4 GB maximum | [Minecraft Wiki 26.4](https://minecraft.wiki/w/Java_Edition_26.4) |

- Same author, same GPU, four scenes at RD 32: vanilla averaged about 213 FPS on 26.3 (Oct) and 252 on 26.4 (Dec); Sodium about 262 and 408 — [ModHunter 26.3](https://themodhunter.com/mods/sodium/), [ModHunter 26.4](https://themodhunter.com/mods/sodium-26-4/)
- The Vulkan switch helped NVIDIA in the April snapshot and hurt AMD and Intel badly — [Nemez](https://nemez.net/posts/20260410-minecraft-snapshot-opengl-vs-vulkan-nvidia-amd-intel/). Vulkan slowdowns on AMD were also reported at Mojang — [MC-308099](https://bugs.mojang.com/browse/MC/issues/MC-308099)

### Inferences
- [EST] The 26.3 to 26.4 change is about +18% for vanilla and +56% for Sodium in the ModHunter tests. They were separate sessions, so treat that as a hint, not proof.
- [EST] Horizon's published lead over Java was measured against 26.3 on OpenGL. On an NVIDIA card its lead over 26.4 on Vulkan is probably smaller.
- [EST] Players on 26.2 with Lunar can probably gain FPS just by moving to 26.4 with Sodium 0.9.4 on Vulkan. That is a zero-cost baseline to test before building anything.

### Gaps
- I could not open minecraft.net directly (timeout), so Mojang wording is from the wiki, Fabric, NeoForge and search excerpts.
- No source confirms multithreaded vanilla rendering in 26.x.

## 7. Where does Java Minecraft's RAM go, and what is realistic for a native client?

### Takeaway
Measured Java clients use about 1.9-2.9 GB of real RAM with a 2 GB heap, so roughly 0.5-0.9 GB sits outside the heap. A native client at 12-16 chunks can realistically use about 0.6-1.2 GB, and about 1.1-1.8 GB at 32.

### Cited Findings

**Measured process memory (working set or resident memory)**

| RD | Horizon | Vanilla 26.3 | Modded Java | Source |
|---|---|---|---|---|
| 8 | 1,082 MB steady / 1,172 peak | 1,913 / 2,120 | 1,904 / 2,053 | [Windows report](https://github.com/horizon-rust/horizon/blob/main/benchmarks/perf/windows-9800x3d-5080-2026-10-29.md) [PROJ] |
| 12 | 0.8 GB / 1.0 peak | 2.0 GB / 2.1 | - | [Horizon benchmarks, ThinkPad](https://playhorizon.dev/benchmarks) [PROJ] |
| 16 | 1,236 / 1,459 | 2,300 / 2,540 | 2,327 / 2,496 | Windows report |
| 32 | 1,730 / 2,045 | 2,799 / 2,892 | 2,895 / 2,965 | Windows report |
| 8 (M1 Pro) | 1,020 MiB | 1,852 MiB | 1,862 MiB (2 GiB heap limit) | [Minecraft Blueprints](https://minecraftblueprints.org/guides/minecraft-rust-edition) [IND] |

- These are singleplayer runs, so both sides include the integrated server — [Horizon method](https://github.com/horizon-rust/horizon/blob/main/docs/benchmark.md)
- Heap size drives Java's footprint: Java 26.3 used 2.9 GB with 2 GB allocated and 4.5 GB with 4 GB allocated — [Juansekill](https://juansekill.com/en/minecraft-java-o-bedrock)
- Lunar 26.2 was reported at 4.9 GB by a competitor [PROJ] — [Velo](https://velo-client.com/)
- Outside the heap sit Metaspace (class data, grows with mods), the JIT code cache, thread stacks, GC structures, and direct buffers — [JVM off-heap guide](https://lajvm.fr/en/jvm-off-heap-memory/). `-Xmx` limits only the heap — [Fumora](https://www.fumora.net/lab/minecraft-xmx-xms-settings-explained)
- The launcher arguments seen in April 2026 were `-Xms2G -Xmx4G` with ZGC and AlwaysPreTouch — [Nemez](https://nemez.net/posts/20260410-minecraft-snapshot-opengl-vs-vulkan-nvidia-amd-intel/)
- Real terrain data: 11,778 generated overworld chunks held 109,265 sections with 225.5 MiB of block indices and 131.3 MiB of light layers that actually vary — [Horizon terrain storage](https://github.com/horizon-rust/horizon/blob/main/docs/performance/terrain-storage.md)
- Horizon's chunk columns in singleplayer at view distance 32: 144.8 MiB before compression, 102.7 MiB after — same source
- Sodium's terrain vertex is 20 bytes, so 80 bytes per quad — [Sodium source](https://github.com/CaffeineMC/sodium/blob/dev/common/src/main/java/net/caffeinemc/mods/sodium/client/render/chunk/vertex/format/impl/CompactChunkVertex.java)

### Inferences

**[EST] Arithmetic for terrain data**

- Chunks loaded = (2 x RD + 1)^2.
- Block indices per chunk = 225.5 MiB / 11,778 = 19.6 KiB. Varying light per chunk = 131.3 MiB / 11,778 = 11.4 KiB. Both come from the measured dataset.
- Palettes, biomes, heightmaps and block entities: about 10 KiB per chunk. This is my assumption.
- Mesh: 3,000-6,000 quads per chunk, including caves and plants. **This is my assumption, not a measurement**, and it drives the result. Sodium format 80 bytes per quad; a compact native format could be about 16 bytes per quad.

| RD | Chunks | Blocks | Light | Other | World data total | Mesh at 80 B/quad | Mesh at 16 B/quad |
|---|---|---|---|---|---|---|---|
| 12 | 625 | 12 MiB | 7 MiB | 6 MiB | about 25 MiB | 143-286 MiB | 29-57 MiB |
| 16 | 1,089 | 21 MiB | 12 MiB | 11 MiB | about 44 MiB | 249-499 MiB | 50-100 MiB |
| 32 | 4,225 | 81 MiB | 47 MiB | 41 MiB | about 169 MiB | 967-1,934 MiB | 193-387 MiB |

- Mesh data lives mainly in VRAM. Keeping a second copy in system RAM would add the same amount again.
- 1440p colour plus depth is about 28 MiB per full-resolution pair (2560 x 1440 x 8 bytes). Shader packs need many such buffers.

**[EST] Realistic native client working set on a server (no integrated server)**

| RD | World data | Fixed base (code, assets, audio, UI, driver, allocator) | Total target |
|---|---|---|---|
| 12 | about 25 MiB | 500-800 MiB | 0.6-0.9 GB |
| 16 | about 44 MiB | 500-900 MiB | 0.7-1.2 GB |
| 32 | about 170 MiB | 700-1,200 MiB plus staging buffers | 1.1-1.8 GB |

- The fixed base is back-calculated from Horizon's measured totals, not measured directly. World data is a small part of memory, so choosing Rust or shrinking blocks matters less than controlling assets, buffers and caches.
- Built-in singleplayer adds the server's own chunk copy.
- **Lunar's "about 9 GB reserved with a 3 GB heap limit":** no source explains this. Reserved address space, committed memory and RAM in use are three different numbers, and only the last two cost anything. Measure private working set and commit size before claiming a saving. A drop from about 3.5-5 GB in use to about 1 GB is plausible.

### Gaps
- No Native Memory Tracking dump of a Minecraft client was found, so the split between Metaspace, code cache, buffers and driver is unknown.
- No reliable VRAM measurement for Sodium or vanilla 26.x at 12, 16 or 32 chunks was found.

## 8. What causes stutter, and what would remain in a native client?

### Takeaway
Removing garbage collection removes one real cause, but chunk loading, main-thread game work and pipeline compiles remain. Published native results show stutter can be as bad as or worse than Java when those are handled poorly.

### Cited Findings
- **Garbage collection (G1):** in modded 26.4 logs, 37 of 39 five-second windows with a spike contained a collection of about the same length. Pauses were 13-34 ms. Only 2 of 584 windows without a collection had a spike. The setup was unusual: 8 GB heap, Distant Horizons, thousands of distant mobs [PROJ, 20 Dec 2026] — [living-horizon issue #534](https://github.com/MC-Skin-Creator/living-horizon/issues/534)
- **ZGC:** the same issue says ZGC pauses stay under a millisecond, but calls that untested in the mod — same source. Vanilla switched its default to ZGC in 26.1 — [Minecraft Wiki 26.1](https://minecraft.wiki/w/Java_Edition_26.1)
- **Movement and chunk loading:** visible stutters per minute rise sharply when moving. Vanilla: 20 standing, 177 walking, 332 flying. Lunar: 1, 209, 673 — [ClientBench data](https://clientbench.org/data/results-v0.3.json)
- **Native clients still stutter:**
  - Horizon had 242 hitches per minute against Java's 470 on a laptop — [Horizon benchmarks](https://playhorizon.dev/benchmarks)
  - Its 1% lows were worse than Java's on an M1 Pro (49 against 72) — [Minecraft Blueprints](https://minecraftblueprints.org/guides/minecraft-rust-edition)
  - They were also worse at RD 32 over ocean (155 against 236) — [Windows report](https://github.com/horizon-rust/horizon/blob/main/benchmarks/perf/windows-9800x3d-5080-2026-10-29.md)
- **Pipeline compiles:** 26.3 added a pipeline cache — [NeoForge primer](https://docs.neoforged.net/primer/docs/26.3/)
- **Terrain uploads:** one mod caps predicted upload time at 0.5-2 ms per frame and says it could exceed 10 ms before. Unverified project claim — [Lumen](https://github.com/Enyo137/Lumen)

### Inferences

| Cause [EST unless cited above] | In Java on servers | In a native client |
|---|---|---|
| Garbage collection | Yes with G1; mostly gone with ZGC, at a memory cost | Gone, though large frees can still cost time |
| JIT warm-up | Yes, early in a session | Gone |
| Chunk packet decode, light and meshing | Yes | Remains; needs worker threads and per-frame budgets |
| GPU uploads | Yes | Remains; needs budgets and staging buffers |
| Game tick on the render thread | Yes | Remains unless separated by design |
| Pipeline or shader compiles | Yes | Remains; needs pre-warming and a disk cache |
| Network jitter, server tick lag | Yes | Remains; no client can fix it |

### Gaps
- No measured split of stutter causes for Lunar or vanilla on a public server was found.
- Which collector Lunar uses is unknown.

## 9. How to benchmark fairly, and can Lunar be included?

### Takeaway
Use PresentMon (or CapFrameX, which is built on it) for every client, at 1440p and again at 720p, with identical worlds and routes. Lunar can be measured from outside. Its terms contain no benchmark ban, but they do restrict promotional use, so keep public comparisons factual.

### Cited Findings

**Tools on Windows**

| Tool | What it does | Notes |
|---|---|---|
| PresentMon | Frame times for DirectX, OpenGL and Vulkan — [README](https://github.com/GameTechDev/PresentMon/blob/main/README.md) | OpenGL and Vulkan have less instrumentation, so some CPU and latency columns are slightly less accurate. GPU times can read about 0.5 ms high with hardware GPU scheduling. Needs "Performance Log Users" membership or admin rights |
| PresentMon console | `MsBetweenPresents`, `MsCPUBusy`, `MsGPUBusy`, `MsClickToPhotonLatency` — [console README](https://github.com/GameTechDev/PresentMon/blob/main/README-ConsoleApplication.md) | Click-to-photon estimates latency without special hardware |
| CapFrameX | Capture, analysis, sensor logging — [GitHub](https://github.com/CXWorld/CapFrameX) | Overlay hooks DirectX; Vulkan uses a layer; OpenGL is not listed for the overlay |
| NVIDIA FrameView | Frame rates, frame times, power on "all major graphics APIs" — [NVIDIA](https://www.nvidia.com/en-us/geforce/technologies/frameview/) | The page does not name OpenGL or Vulkan |
| In-game F3 counter | Rough average only | ClientBench refuses to use in-game counters — [method](https://clientbench.org/method.html) |

**Method details worth copying**

- PresentMon drops events above about 800 FPS by default; add `--set_circular_buffer_size 16384`. Target the process ID, not `javaw.exe`, because launchers and local servers are also Java — [ClientBench capture notes](https://github.com/merenotnoonereal/clientbench/blob/main/harness/CAPTURE.md)
- Reject runs where the window lost focus, VSync or a cap was active, or too few frames were captured — same source
- Warm up until FPS is stable (two 15-second stretches within 3%), then record 60 seconds, at least 5 runs, and use the median. Differences of about 5% or less are too close to call — [ClientBench method](https://clientbench.org/method.html)
- Average FPS = total frames divided by total time — same source
- "1% low" has at least three definitions:
  - 99th-percentile frame time converted to FPS — [ClientBench method](https://clientbench.org/method.html)
  - average of the slowest 1% of frames, which always reads lower — same source
  - time-based, used by MSI Afterburner and CapFrameX 1.5.3 and later — [CapFrameX](https://www.capframex.com/blog/post/Explanation%20of%20different%20performance%20metrics)
- 0.1% lows are noisy and need well over 1,000 frames — [CapFrameX](https://www.capframex.com/blog/post/Explanation%20of%20different%20performance%20metrics)
- Horizon's harness uses seed 1234, fixed 192-block flights, 2 seconds of settling, alternated games, and memory sampled 4 times a second from outside — [Horizon method](https://github.com/horizon-rust/horizon/blob/main/docs/benchmark.md)
- `nvidia-smi` gives no per-process VRAM on Windows — [Windows report](https://github.com/horizon-rust/horizon/blob/main/benchmarks/perf/windows-9800x3d-5080-2026-10-29.md)
- Private working set is private memory currently in RAM. Commit size is all private memory, including paged-out parts — [Microsoft Edge blog](https://blogs.windows.com/msedgedev/2021/01/13/investigate-microsoft-edge-memory-usage/)

**Lunar's terms (last updated 16 October 2025)** — [Lunar terms](https://www.lunarclient.com/legal/terms)

- No clause mentions benchmarks or publishing test results.
- Section 3(1) restricts using the service "commercially or for a promotional purpose".
- Section 3(2) restricts copying or publishing the service in unauthorised ways. Section 3(6) bans automated access such as bots or scrapers.
- Sections 2 and 3(3) ban reverse engineering and decompiling, except where law allows.
- Several projects already publish Lunar numbers: [ClientBench](https://clientbench.org/data/results-v0.3.json), [Leaf](https://leafclient.com/), [Velo](https://velo-client.com/), [Mako](https://makoclient.com/).

### Inferences

**[EST] Recommended test plan for this PC**

1. Clients: vanilla 26.4 (Vulkan), Fabric 26.4 with Sodium 0.9.4, Lunar on its newest version, and the Rust client. Note each graphics backend.
2. A local server with a pre-generated world, fixed seed, fixed time and weather, and the same resource pack. Use the same teleport-driven camera route for all.
3. Scenes: standing, walk, fast flight, crowd of 100 player models, HUD-heavy view with scoreboard and name tags, and chunk load after teleport.
4. RD 12, 16 and 32, at 2560x1440 and again at 1280x720 to separate CPU limits from GPU limits.
5. VSync, G-Sync, Reflex and frame caps off. Fullscreen, same window mode, fixed power plan, same driver.
6. Restart per run, discard the first run, take 5 runs, and rotate the order of clients.
7. Report average, P99 low, slowest-1% average, 0.1% low, stutters per minute, private working set, commit size, dedicated VRAM and click-to-photon.
8. Add one real public server session per client as a sanity check. It is not repeatable, so do not rank clients by it.

- PresentMon reads system events from outside the game, so using it on Lunar involves no modification of the client. This is my reading, not legal advice.
- If results are published to promote the new client, Section 3(1) is the clause to have checked. Publishing raw data and settings also reduces the risk of disputes.
- Per-process VRAM should be readable from the "Dedicated GPU memory" column in Task Manager's Details tab. General knowledge, not sourced here.

### Gaps
- No Fabric benchmark mod was verified as suitable. A mod-based tool cannot run in a Rust client anyway, so an outside tool is the only like-for-like option.
- Click-to-photon accuracy for OpenGL and Vulkan games is not documented in numbers.

## 10. Source quality and conflicts

### Takeaway
The best data comes from projects with a stake in the result. Their methods are open, but independent repeats are rare.

### Cited Findings
- ClientBench is run by the developer of Patchwork, and discloses it — [method](https://clientbench.org/method.html)
- Horizon's desktop results changed by about 10% in average and about 50% in 1% lows between its first pass and its rerun — [Windows report](https://github.com/horizon-rust/horizon/blob/main/benchmarks/perf/windows-9800x3d-5080-2026-10-29.md)
- A look-alike Horizon domain (horizonlauncher.net) was used to spread a credential stealer in November 2026, according to one article — [The Terminal](https://theterminal.space/software/horizon-rust-minecraft-14700-stars-terrain-loading-slower)

### Inferences
- **RD 32 disagreement on Horizon:** 672 vs 849 FPS (slower than Java) in the October RTX 4080 figures, against 1.19x faster in the 29 October report. Different builds and machines are the likely reason.
- **Sodium disagreement:** about 3x on a Zen 2 PC with Vulkan, but no average gain on a 9800X3D with OpenGL. Both can be true. This is why the baseline must be measured on the target PC.

### Gaps
- Pages that could not be opened: TechSpot, Apex Hosting, Mojang's garbage-collector help article, minecraft.net 26.4, and Mojang bugs MC-307330 and MC-170134. Anything attributed to TechSpot or Apex comes from search excerpts.
