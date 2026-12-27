# Koala Client performance work: measured results

The client's slow frames are now clearly shorter, but the 10x target was not reached and the evidence says it cannot be on this kind of hardware. In fast flight over new terrain the 1% low rose from 125 to 159 FPS (+27%). Around teleports the worst frame fell from 15.9 to 8.0 ms. In large block changes it fell from 30.1 to 12.9 ms. Average FPS rose 5 to 7% in flight and teleports and 23 to 40% in block changes, crowds and particles.

*Measured 27 to 28 December 2026 on one PC (Ryzen 5 3600, RTX 2060 6 GB, 32 GB RAM, Windows 11). "Measured" means run on this PC. "Simulated" means the game was restricted to part of this PC to imitate a weaker one, which is not the same as testing a real weaker PC. The new version was installed on 28 December at your request, after the measurements (section 11).*

## 1. The short answer

| What you do in game | Before | After | Change |
|---|---|---|---|
| Fly fast over new terrain: 1% low FPS | 125 | 159 | +27% |
| Elytra flight: 1% low FPS | 125 | 168 | +35% |
| Teleport: worst frame | 15.9 ms | 8.0 ms | half |
| Teleport: 0.1% low FPS | 95 | 152 | +59% |
| Large block changes: worst frame | 30.1 ms | 12.9 ms | less than half |
| Large block changes: average FPS | 460 | 566 | +23% |
| Crowd of 300 mobs: average FPS | 307 | 429 | +40% |
| Heavy particles: average FPS | 304 | 383 | +26% |
| Spinning the camera: average FPS | 441 | 430 | no real change |
| Chunk loading speed, RAM use | same | same | none |

All figures are at 32 chunks, in a 1920x1080 window, with the test server held at low priority to stand in for a server on another machine. Section 3 has the full tables.

**Three things you should know before anything else:**

1. **Three timing checks are not done.** The picture comparison passed: old and new look the same. But the before/after with the server on this PC, the built-in benchmark and the 10-minute session were run while you were playing, and their numbers cannot be used. You chose to leave them open (section 10).
2. **The biggest single gain depends on one setting, GPU Culling.** Section 4 explains. Your copy had it switched off. It was set to Auto when the new version was installed on 28 December.
3. **10x is not there.** A calm frame takes about 2.0 to 2.3 ms on this PC, and the graphics card needs about 2.0 to 2.2 ms of that just to draw 32 chunks. That is a ceiling near 450 to 500 FPS whatever the rest of the client does. Ten times the starting point would be about 4,000 FPS.

## 2. How it was measured

- **Before** is the client as it was before this work. **After** is the final code (build `p13`). Both were built the same way, with the quick `fast` build setting. An installed build uses the slower-to-make `release` setting and is somewhat faster in both cases, so compare the changes, not the absolute FPS.
- **Scenarios** are scripted play against a local test server: flying at 64 blocks a second, elytra flight, eight long teleports, large block fills, spinning the camera, 300 mobs, and heavy particles.
- **Two server set-ups.** With the test server at low priority, it stands in for ordinary multiplayer. With the server at its normal priority on the same PC, it stands in for singleplayer or hosting for friends, where the server competes with the game for the processor.
- **Runs.** Each figure is the median of 3 to 5 runs taken in rotating order, with the lowest and highest run in brackets. Two runs of the same build normally differ by a few percent.
- **1% low** is the frame rate of the slowest 1% of frames. It is what stutter feels like, and it mattered more here than the average.
- **Not measured:** input delay was not measured directly. Shorter slow frames reduce it, but there is no number for it.

## 3. Results in full

Server at low priority (stands in for a server on another machine). The middle column is the final code with GPU culling held off, to show what the rest of the work does without it.

**Flying fast over new terrain (64 blocks a second)**

| | Before | After, GPU culling held off | After | Change |
|---|---|---|---|---|
| Average FPS | 397 (394–413) | 402 (398–407) | 423 (420–434) | +7% |
| 1% low FPS | 125 (120–126) | 129 (127–131) | 159 (154–166) | +27% |
| 0.1% low FPS | 107 (102–110) | 112 (104–117) | 130 (121–146) | +21% |
| 99% of frames within (ms) | 7.4 (7.3–7.6) | 7.1 (7.1–7.2) | 5.6 (5.5–5.7) | -25% |
| Worst frame (ms) | 10.3 (9.7–10.6) | 9.5 (9.0–13.1) | 8.8 (7.7–14.8) | -14% |
| Chunk sections built during the flight | 187,414 | 187,190 | 187,303 | none |

**Elytra flight**

| | Before | After, GPU culling held off | After | Change |
|---|---|---|---|---|
| Average FPS | 426 (406–440) | 435 (422–437) | 450 (444–455) | +6% |
| 1% low FPS | 125 (120–126) | 129 (128–130) | 168 (167–170) | +35% |
| 0.1% low FPS | 109 (101–111) | 112 (109–115) | 144 (142–145) | +31% |
| Worst frame (ms) | 10.8 (9.3–11.9) | 10.1 (9.6–12.3) | 9.0 (8.9–9.8) | -17% |

**Eight long teleports**

| | Before | After, GPU culling held off | After | Change |
|---|---|---|---|---|
| Average FPS | 489 (466–491) | 493 (484–503) | 515 (509–521) | +5% |
| 1% low FPS | 138 (136–138) | 160 (156–160) | 190 (188–193) | +38% |
| 0.1% low FPS | 95 (95–100) | 138 (131–140) | 152 (149–154) | +59% |
| Worst frame (ms) | 15.9 (14.5–17.0) | 8.0 (7.5–8.6) | 8.0 (7.9–8.2) | -50% |
| Time to load after a teleport (s) | 10.21 | 10.21 | 10.21 | none |

The load time is set by how fast the test server sends chunks, so it could not improve here.

**Large block changes (big fills)**

| | Before | After, GPU culling held off | After | Change |
|---|---|---|---|---|
| Average FPS | 460 (454–479) | 460 (452–466) | 566 (563–571) | +23% |
| 1% low FPS | 132 (126–134) | 146 (142–148) | 191 (186–192) | +45% |
| 0.1% low FPS | 49 (39–54) | 71 (67–77) | 96 (84–96) | +97% |
| Worst frame (ms) | 30.1 (21.9–86.4) | 18.4 (17.1–19.8) | 12.9 (12.5–19.6) | -57% |

**Spinning the camera on the spot**

| | Before | After, GPU culling held off | After | Change |
|---|---|---|---|---|
| Average FPS | 441 (424–476) | 437 (431–440) | 430 (423–435) | -3% |
| 1% low FPS | 254 (245–259) | 248 (242–252) | 265 (258–266) | +5% |
| Worst frame (ms) | 4.8 (4.7–5.7) | 4.6 (4.5–4.7) | 4.4 (4.2–4.6) | -8% |

The 3% drop in the average is inside the spread between runs.

**A crowd of 300 mobs**

| | Before | After, GPU culling held off | After | Change |
|---|---|---|---|---|
| Average FPS | 307 (296–316) | 306 (297–320) | 429 (424–434) | +40% |
| 1% low FPS | 106 (103–125) | 112 (109–117) | 126 (121–127) | +19% |
| Worst frame (ms) | 11.2 (9.4–12.1) | 10.8 (10.1–11.2) | 9.5 (9.3–10.9) | -15% |

**Heavy particles**

| | Before | After, GPU culling held off | After | Change |
|---|---|---|---|---|
| Average FPS | 304 (294–310) | 306 (282–312) | 383 (378–388) | +26% |
| 1% low FPS | 97 (94–104) | 93 (86–102) | 103 (103–107) | +6% |
| Worst frame (ms) | 12.6 (11.8–13.0) | 12.6 (11.5–14.0) | 11.2 (10.4–12.1) | -11% |

**Memory.** RAM peaked at 1.18 GB before and 1.16 to 1.20 GB after. Graphics memory at the end of a run was 1.34 GB before and 1.22 to 1.42 GB after.

**Runs used.** "Before" and the middle column are 5 runs each, "After" is 3. A third round was thrown away because your game was running during it. Six further short flight runs of the final build gave a 1% low of 159 to 166 FPS, which agrees with the table.

## 4. What changed, and what each change was worth

**GPU culling switched on automatically (the biggest gain).** The engine already had a way to let the graphics card decide which chunk sections to draw, instead of the processor doing it every frame. It was off by default. I made "Auto" the default for new installs and rewrote how Auto decides. On this PC it is worth everything in the last column that the middle column does not have: flight 1% low 129 to 159 FPS, and average FPS +23% in block changes, +40% with crowds and +26% with particles. It makes a calm frame's graphics card time about 10% longer (2.0 to 2.2 ms) and cuts the processor time per frame by about a third (1.5 to 1.0 ms).

Getting Auto right took three attempts, and the mistake is worth knowing about. The first two versions judged by a calm, standing frame, where this PC's graphics card is the busier side either way. So Auto saw nothing to gain and switched itself off in 67 of 87 earlier runs. The gain is in frames that also have to catch up on new terrain, which Auto never looked at. The final rule weighs both kinds of frame. It kept GPU culling on in 9 of 9 runs.

**The game's main thread no longer waits for helper threads.** It used to stop and wait when a helper thread held a shared list. Now it carries on and hands the work over next frame. Together with the three changes below, this is the middle column: teleport worst frame 15.9 to 8.0 ms and 0.1% low 95 to 138 FPS.

**Graphics memory is kept and freed more carefully.** After a teleport the old terrain's memory was handed back to the graphics driver and immediately asked for again, which froze a frame each time. It is now kept for a few seconds, and old memory is freed on a helper thread. In one measured run each, graphics memory used to fall from 961 MB to 169 MB at a teleport and climb back, and now stays flat at about 1,130 MB. If the graphics card is out of memory, nothing is kept.

**Large block changes are spread over frames.** A server changing thousands of blocks at once used to be handled in one frame. It is now done a piece at a time within a time limit per frame. Worst frame 30.1 to 18.4 ms before GPU culling is counted.

**The main thread gets top priority on Windows.** This only matters when something else wants the processor. With the server on the same PC (intermediate build, 3 runs each), the worst teleport frame went from 23 to 9 ms and the frames held up for 4 ms or more went from 26 to 0. With the server out of the way on this 12-thread processor it changes nothing measurable.

## 5. Tried and dropped

| Idea | Result | Decision |
|---|---|---|
| Limit catch-up work to half a screen refresh on fast monitors | No gain in teleports (1% low 185 vs 186) or flight (159 vs 159). A small, inconsistent gain in block changes | Removed |
| Stop Windows boosting other threads' priority | No gain | Removed |
| A separate thread to submit drawing commands | No gain | Not kept |
| Fewer worker threads, and a memory-release delay | No gain | Not kept |
| A time limit per frame for relighting after edits | No measured gain | Still in the code as a safety limit. I would remove it rather than defend it |

## 6. Why there is no 10x here

The hypothesis was that the client follows old design decisions and leaves a 10x gain unclaimed. On this PC the measurements do not support that.

- This engine already uses most of the techniques in your brief: drawing chunks in large batches, culling on the graphics card, culling hidden caves, simplified far terrain, and big shared memory blocks for terrain.
- A calm frame is limited by the graphics card, not by anything the client's design wastes. At 32 chunks it needs about 2 ms per frame to draw the scene.
- What was left to win was the slow frames, and that is where the gains above are.

Larger rewrites I looked at and did not build: a faster chunk mesher (it would speed chunk building, which the server's sending speed limits here, not FPS), swapping resource pack textures without rebuilding the renderer, and separate handling for processors with fast and slow cores. None of these has a measurement behind it, so I am not claiming they would help. 64 and 128 chunk distances were not tested.

## 7. Other hardware

This is the weakest part of the evidence, and you asked for a client that works for everyone.

- **Only this PC was measured.** No laptop, no integrated graphics, no AMD or Intel graphics card, and no low-memory machine.
- **Simulated small processor** (the game restricted to 4 of this PC's 12 processor threads, intermediate build): the top-priority change raised the flight 1% low from 77 to 78 FPS up to 144 to 147, and frames held up went from 110 to 0. This suggests weaker processors gain more than this PC did. It is a simulation, not a test of a real 4-thread processor.
- **Graphics-card-limited PCs** (for example integrated graphics): Auto is designed to leave GPU culling off there, because it would only cost them. That is covered by automated tests of the rule's logic, not by a real machine.
- **A benchmark others can run** exists: the game's own `--benchmark gameplay` and `--benchmark soak` write a report file with hardware details. The code can send such a report only with the player's consent, but no server exists to receive them and nothing is sent anywhere.

## 8. Resource packs

The first row is from the final comparison. The others were measured earlier in this work, with intermediate builds.

| | Before | After |
|---|---|---|
| Start to title screen, no extra pack | 4.5 to 4.7 s | 2.1 s |
| Second start with a large test pack | 5.0 to 5.1 s | 2.7 s |
| First start with a large test pack | 10.8 s | 9.1 s |
| Reload (F3+T) when nothing changed | 2.4 to 2.9 s, with a frozen frame of 455 to 810 ms | 0.25 s, no freeze |
| Reload when something changed: frozen frame | 454 to 810 ms | 199 to 248 ms |

A pack that has not changed is now recognised by its contents and not processed again. A changed pack still freezes one frame for about a fifth of a second, so "loads in the background without freezing" is only partly done.

## 9. Checks for mistakes

- **Automated tests, run on the final code on 28 December:**

| Part of the code | Passed | Failed | Not run |
|---|---|---|---|
| Renderer | 2,252 | 4 | 68 |
| Game | 1,420 | 0 | 636 |
| Threads and memory | 38 | 1 | 0 |
| Benchmark tools | 14 | 0 | 0 |
| Pack file cache | 9 | 0 | 0 |

- **One failure was mine, and is fixed.** I had reworded the description of GPU Culling's Auto setting, and the new sentence had no translations, so 86 languages would have shown it in English. I put the original sentence back, and the 78 tests of that screen and of the Auto rule pass again. I did not repeat the whole renderer run after this one-sentence change.
- **The other four failures are not from this work.** The threads-and-memory failure happens the same way on the original code, which I checked by running it there. The three renderer failures are in code this work did not touch, and reading them shows why they fail here: two expect debug information that this build setting leaves out, and one expects a result that is wrong for Windows.
- **The 636 game tests not run** need the game's own data files and a separate scratch game folder. I did not set that up while you were playing, so they are still open.
- **A flaky test:** in an earlier run, the tests that use the real graphics card hung about one time in four when 12 ran at once. Run two at a time, as the final run was, they have never hung. The game itself has not hung in about 200 benchmark runs.
- **Picture comparison:** the old and new build took five screenshots each of the same scene, before and after large stone, glass and glowstone fills. All five pairs match: no pixel differs by more than 1 step out of 255. The same build photographed twice matches itself to the same degree. Clouds were switched off for these pictures because they drift and never sit in the same place twice. This covers one scene at 32 chunks. It does not cover every block, mob, menu or resource pack.
- **A stray key press:** in one earlier set of pictures the new build showed the player list. The likely cause is a Tab key press from your keyboard reaching the test window while you were playing. The repeat set did not show it.

## 10. What is not done

**Three timing checks could not be done while you were playing.** You asked me to run them anyway on 28 December, and I did, from 08:52 to 09:48. The numbers are not usable:

- Other programs were using 6 to 7 processor cores during every run. On an idle PC that figure is about 0.8.
- The old build's fast-flight average came out at 609, 586 and 182 FPS in three runs of the same test. Nothing can be compared against a spread like that.
- Three runs did not finish. One built-in benchmark run drew no frames at all. One same-PC run stopped before its last test, with no crash in the game's log. The 10-minute session gave up after waiting 600 seconds for the world to load, and its log shows mouse and keyboard input from a person reaching the test window, so your play was steering it.

So these are not done. On 28 December you decided to leave them open and stop here. If you want them later, they need about an hour with no game running:

1. **Before and after with the server on the same PC**, using the final build. The 23 to 9 ms figure in section 4 is from an intermediate build.
2. **The built-in singleplayer benchmark**, with the main thread at the new and the old priority.
3. **The 10-minute session**, to check for slow-downs or memory growth over time. It has never completed a clean run, so I cannot yet say whether its failure was your game or a fault in the test itself.
4. **The 636 game tests** that need the game's data files (section 9).

One thing from those runs is worth knowing, though it is an observation and not a result. With your game taking most of the processor and graphics card, Auto left GPU culling off at the end of 4 of the 5 new-build runs that finished. That may be the right choice when another program is using the graphics card, but I have not tested it.

Separately, one thing I did not measure: **Medal**. Its overlay loads itself into the game on this PC. I am only pointing it out.

## 11. What is installed now

On 28 December 2026 you asked for the new version to be built and installed. This is what was done:

| | |
|---|---|
| Build | Full `release` setting, from the final code. It took 48 minutes |
| Checked before installing | It starts, joins the test server and draws the same five pictures as the old build. The only differences were two small animals that had wandered into view (37 pixels at most) |
| Replaced | One file: the game, `koala-client.exe`, in `%LOCALAPPDATA%\Programs\Koala Client` |
| Changed in your settings | One line: GPU Culling from Off to Auto |
| Not touched | The launcher, the game files, your worlds, accounts, resource packs, server list and every other setting. Three settings files were compared with their backups afterwards and are identical |
| Backup of the old game, its source zip and your settings files | `C:\Users\willi\Projects\koala-dev\installed-backups\2026-12-28` |

**Not measured:** the installed `release` build itself was not benchmarked, because you asked for no more benchmarks. Every figure in this report comes from `fast` builds of the old and new code. A `release` build is normally somewhat faster than a `fast` one, for old and new alike.

**To go back to the old version,** close the game and run this in PowerShell. It puts the old game back and sets GPU Culling to Off again:

```powershell
powershell -NoProfile -ExecutionPolicy Bypass -File "C:\Users\willi\Projects\koala-dev\installed-backups\2026-12-28\restore-previous-build.ps1"
```

**Two things to know when you play:**

- Auto decides while you play. It tries GPU culling after a few seconds in a world and keeps it if frames get faster. With another game open at the same time it mostly left it off in my disturbed runs, so close other games to see the full effect.
- The first start rebuilds the resource pack cache once, because its layout changed.

**The project folder matches what is installed.** At your request the same day, `client\test-build\koala-client.exe` was replaced with the installed game, and `client\koala-client-source.zip` was rewritten from the final code. The new zip differs from the old one in the 30 files this work changed and one new file, and in nothing else. The old copy of each is in the backup folder above.

## 12. Where everything is

| What | Where |
|---|---|
| Source code with all changes | `C:\Users\willi\Projects\koala-dev\src`, branch `perf/gameplay`. Saved locally in 11 steps, not uploaded anywhere. The benchmarked state is tag `p13`. Two later steps add the launcher's Mods tab from your other session and the one-sentence wording fix |
| Every build tested, for going back | `C:\Users\willi\Projects\koala-dev\bench\builds` (see its `README.md`). The installed one is `p14-release` |
| Benchmark scripts and raw results | `C:\Users\willi\Projects\koala-dev\bench` (`kbench.py`, `results`) |
| How to run the benchmarks | `C:\Users\willi\Projects\koala-dev\src\docs\benchmark.md` |
