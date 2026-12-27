# Koala Client Discord: server content (draft)

Draft written on 28 December 2026 from the project files. Every piece needs the owner's approval before it is published.

**Posted on 28 December 2026, with the owner's approval:** 1 Welcome (`#welcome`), 2 Server rules (`#rules`), 3 FAQ (`#faq`, two messages), 5 Download instructions (`#downloads`), 7 Performance benchmark template (`#performance-showcase`, two messages) and 9 Support instructions (`#support`). They went up as written here, with channel names turned into real channel links. In the posted rules, each number is written `1\.` so Discord does not turn the rule titles into a numbered list. The support instructions and both benchmark messages are pinned in their channels. Sections 4, 6, 8, 10 and 11 have not been posted.

Still in the posted text and waiting to be filled in: `[website link]` in the FAQ, and the `[download link goes here when a public build exists]` line in `#downloads`.

- The text inside each code block is one Discord message, ready to copy. Each is under 1,900 characters.
- Channels are written as plain `#name`. Swap them for real channel links when posting.
- Square brackets mark placeholders to fill in.
- Status labels used throughout: **Available** means in a public build. **Experimental** means built but still in testing or not fully checked. **Planned** means not released.
- There is no public build today, so nothing is labelled Available.

## 1. Welcome message

For `#welcome`. One message. Discord's Community onboarding is switched on, so the Channels & Roles screen that the Notifications paragraph points to exists. A shorter version of this welcome is already set as the Server Guide's welcome sign.

```
# 🐨 Welcome to Koala Client

Koala Client is a client for Minecraft: Java Edition 26.3, written in Rust. It draws the game itself instead of adding mods to the normal one.

**Why it exists**
Frame rate and smoothness come first. The HUD, zoom and themes are built in, so there are no mods to install and nothing on your screen that you did not ask for. There are no cheats, and none will be added.

**Where things stand**
Koala Client is in development and still being tested. There is no public download yet. This server is where progress is posted.

**Where to go next**
- #rules: read these before you post.
- #faq: short answers to common questions.
- #downloads: current availability. A public build will be linked there when one exists.
- #announcements and #changelog: releases and what changed in them.
- #dev-updates and #roadmap: what is being worked on and what comes next.
- #bug-reports: report a problem using the template.
- #support: help with installing and running the client.
- #suggestions: ideas for the client.

**Notifications**
Choose your roles in Channels & Roles: Development Updates, Release Notifications and Beta Notifications. Pick only the ones you want to be pinged for.

**Beta programme**
Beta testing runs in private channels. No beta build has been released yet, and how to join is not decided yet. It will be announced in #announcements.

> Koala Client is not an official Minecraft product. It is not approved by or associated with Mojang or Microsoft.
```

## 2. Server rules

For `#rules`. One message.

```
# Server rules

These rules apply in every text and voice channel.

**1. Be respectful.**
No harassment, hate speech, threats or personal attacks. Disagree with the idea, not the person.

**2. No cheats or exploits.**
Do not ask for, share or link cheats, hacked clients, anti-cheat bypasses or exploits. Koala Client has none and none will be added.

**3. No piracy or account sharing.**
No cracked launchers, no shared, sold or stolen accounts, and no copies of the game's files. Koala Client needs your own Minecraft: Java Edition account.

**4. No spam or advertising.**
No repeated messages, unwanted pings, invite links, self-promotion, or buying and selling of any kind.

**5. Use the right channel.**
Bugs go in #bug-reports, help requests in #support and ideas in #suggestions. Anything unrelated goes in #off-topic.

**6. Keep personal information private.**
Do not post anyone's real name, address, account details or private messages. Never post passwords or login tokens, including your own.

**7. English in public channels.**
This lets staff read and moderate every conversation.

**8. Keep content safe.**
No NSFW, graphic or illegal content, and no malware or suspicious links or files.

**9. Follow Discord's rules.**
Discord's Terms of Service and Community Guidelines apply here at all times.

**10. Staff decisions stand.**
If you think a decision was wrong, raise it privately with a moderator, not in public channels.

Staff may remove content and may warn, time out or remove members who break these rules.
```

## 3. Frequently asked questions

For `#faq`. Two messages, posted in order.

**Message 1**

```
# Frequently asked questions

**What is Koala Client?**
A client for Minecraft: Java Edition 26.3, written in Rust. It draws the game itself instead of adding mods to the normal one. Frame rate and smoothness come first.

**What works today?**
- **Available:** nothing yet. There is no public build.
- **Experimental:** the development build runs singleplayer worlds, with the HUD, zoom and themes built in. It is still being tested.
- **Planned:** a public Windows download, and online play once sign-in is approved.

**When can I download it?**
There is no date. Testing has to finish first. Online play also depends on Microsoft sign-in, which is built but waiting on Mojang's review of the app. When a public build exists, #downloads will link to it.

**Is it free?**
Nothing is for sale. There is no shop, no paid tier and nothing to buy in the launcher. Release terms are not decided yet.

**What do I need to run it?**
A 64-bit Windows 11 PC, your own copy of Minecraft: Java Edition and the Microsoft account that owns it. You sign in yourself, and the client checks that the account owns the game. The client contains no game files, and there is no offline or cracked mode.

**Which Minecraft versions does it support?**
26.3 only. A server on a newer version has to accept 26.3 players. Other versions and other operating systems are not decided yet.
```

**Message 2**

```
**Is it allowed on servers?**
Each server decides which clients it allows, and Koala Client is not the normal game. Ask the server's staff before you join with it. Some extras, such as the minimap and fullbright, are banned on some servers. Leave them off until staff say they are fine.

**Does it have cheats, or run Fabric and Forge mods?**
Neither. There is no kill aura, reach, x-ray or anti-cheat bypass, and none will be added. Fabric, Forge and other Java mods are written for the normal game and cannot load in Koala Client.

**How fast is it?**
We have not published any figures. Performance work on development builds is measured before and after, so far on one PC. That is not enough to make a claim about other hardware, and no comparison with other clients has been made. When figures are published, they will state the machine and the method.

**Does it collect data?**
The launcher has no tracking, news feed or shop. The client contacts Microsoft and Mojang to sign you in, and the servers you choose to join. It has no player counting, friends list, Discord status or performance sharing.

**Is it open source?**
Koala Client is built on open-source work. The credits and licences are on the website: [website link]. There is no public source repository at present, and whether there will be one is not decided yet.

**How can I help?**
Pick your notification roles so you hear about builds. When builds exist, report problems in #bug-reports, post benchmark results in #performance-showcase and send ideas to #suggestions. Results from different hardware are what the developers need most.

> Koala Client is not an official Minecraft product. It is not approved by or associated with Mojang or Microsoft.
```

## 4. Client introduction

For a pinned message in `#general`, or the Server Guide. One message.

```
**About Koala Client**

Koala Client is a client for Minecraft: Java Edition 26.3, written in Rust. It draws the game itself instead of adding mods to the normal one, and it puts frame rate and smoothness first. Smoothness while you move matters more to us than peak FPS standing still.

The HUD, zoom and themes are built in. The development build has an FPS and ping display, keystrokes and CPS, coordinates, armour durability, potion timers, a custom crosshair and six themes, with a HUD editor to drag and resize each piece. There are no cheats, and none will be added.

Koala Client is in development and still being tested. There is no public download yet, and no performance figures have been published. Progress is posted in #dev-updates, releases in #announcements, and current availability in #downloads.
```

## 5. Download instructions

For `#downloads`. One message. Replace the placeholder line and the status line when a public build exists. Install steps are not written yet because the project has none.

```
# Downloads

**Status: no public build yet.**
Koala Client is in development and still being tested. There is nothing to download today.

[download link goes here when a public build exists]

**When a build is released**
- The Windows download will be on the official website's download page and nowhere else. This channel will link to that page.
- The release will be announced in #announcements, with notes in #changelog.
- Pick the Release Notifications role to be pinged when that happens.
- Install steps will be added here with the first public build.

**What you will need**
- Your own copy of Minecraft: Java Edition, on a Microsoft account you sign in to yourself. The client contains no game files.
- A 64-bit Windows 11 PC.
- For online play, a server that accepts Minecraft 26.3.

**Stay safe**
- Do not download anything called Koala Client from another site, a video description, a file host or a direct message. It is not from us.
- Builds are never sent by direct message.
- Do not share or ask for builds in other channels.
```

## 6. Bug reporting guidelines

For a pinned post in the `#bug-reports` forum. One message. A shorter, plain-text version of this template is already set as the forum's post guidelines, which Discord shows above the post box, so this longer one is optional. It becomes useful with the first build that members can run.

```
# Reporting a bug

One bug per post. Search first and check #known-issues. If it is already reported, add your details to that post.

**Title:** what goes wrong and where. Example: "Crash when opening the HUD editor in a singleplayer world".

**Copy this template into your post and fill in every line**

**Koala Client version:**
**Minecraft version:**
**Operating system:**
**CPU:**
**GPU and driver version:**
**Available RAM:**
**Render distance:**
**Expected behaviour:**
**Actual behaviour:**
**Steps to reproduce:**
1.
2.
3.
**How often it happens:** always / sometimes / once
**Logs or screenshots:** attach a log file, a screenshot or a short clip

**What makes a good report**
- Exact steps that make the bug happen again. Without them we usually cannot fix it.
- Version and build numbers, not "latest".
- Where it happened: singleplayer or a server. For a server, give its name and say whether other servers do the same.
- Anything you changed from the defaults: graphics settings, resource packs, theme.

Remove usernames, tokens and other personal details from logs before you attach them. Being kicked or moved back by a server is worth reporting too. Setup questions go in #support.
```

## 7. Performance benchmark submission template

For `#performance-showcase`, which is a normal text channel that members can post in. Two messages: pin both, Message 1 first, and members copy Message 2 as their template.

**Message 1**

```
# Performance showcase

Post benchmark results from your own PC here. A result is only useful if it can be compared with others, so use the template and say exactly how you measured.

**What matters most**
1% and 0.1% lows while moving matter more than peak FPS. Stutter is felt in the slowest frames, and standing still hides it. If you only post one result, make it a moving one: walking, flying or elytra flight over new terrain.

**How to get a comparable result**
- Turn off VSync and any FPS cap. Close recording software, overlays and other games.
- Do one warm-up run, then record at least three runs and post the middle one.
- Keep the world, route, resolution and settings the same between runs. If anything differs, say so.
- Two runs of the same build normally differ by a few percent. Treat small differences as a tie.

**What to post**
- Post what you measured, including bad results. Slow or uneven results on a particular setup are the most useful.
- If you compare with another client, measure both the same way on the same PC and say how.
- Results here are members' own measurements. They are not official figures.
```

**Message 2**

```
**Benchmark template: copy this and fill in every line**

**Koala Client version:**
**Minecraft version:**
**CPU:**
**GPU and driver version:**
**RAM:**
**Operating system:**
**Resolution:** and windowed or fullscreen
**Render distance:**
**Graphics settings:** preset, or what you changed. Say whether VSync, an FPS cap, shaders and resource packs were on or off
**What was measured:** world or scene, singleplayer or server, and standing still or moving
**Runs:** length of each run and how many
**Average FPS:**
**1% low:**
**0.1% low:**
**How it was measured:** tool and version
**Consent:** I agree that the Koala Client developers may use this result and the hardware details above to improve the client. Yes / No
```

## 8. Beta testing guidelines

For a pinned message in `#beta-announcements`. One message. Remove the status line when the first beta build is posted.

```
# Beta testing guidelines

Beta builds exist to find problems before a public release, so expect to meet some.

**Status:** no beta build has been released yet. The first one will be announced in this channel and posted in #beta-downloads.

**What we ask of you**
- Install each new build when it is announced and play the way you normally play.
- Report every bug, crash and slow-down, including small ones.
- Give the build number in every report, and retest on the newest build before you report.
- Tell us your hardware. So far the client has been measured on one PC, so results from other hardware are what we need most.

**What to expect**
- Builds may crash, run badly or lose settings. Back up any world you care about and test on a copy.
- Features marked Experimental may change or be removed.
- Ask a server's staff before you join it with a beta build. Each server decides which clients it allows.

**Keep builds inside the programme**
- Do not share beta builds, download links or files from them with anyone outside the programme.
- Keep screenshots, clips and details of unreleased features in the beta channels unless an announcement says otherwise.
- Only download builds from #beta-downloads. Builds are never sent by direct message.
- Sharing a build can end your place in the programme.

**Where feedback goes**
- #beta-feedback: bugs and structured feedback on a build. For bugs, use the template from #bug-reports.
- #beta-discussion: questions and conversation with other testers and the developers.
```

## 9. Support instructions

For a pinned message in `#support`, which is a normal text channel. One message. Until a build exists, most questions are answered by `#faq`.

```
# Getting support

Use this channel for help with installing, signing in, settings and running Koala Client. If something is broken rather than unclear, post it in #bug-reports.

**Before you post**
- Check #faq, #known-issues and #downloads.
- Search this channel. Your question may already be answered.

**Include in your post**
- What you are trying to do and what happens instead.
- Koala Client version and Minecraft version.
- Operating system, CPU, GPU and RAM.
- The exact text of any error message, or a screenshot of it.
- What you have already tried.

**Staff will never ask for**
- Your Microsoft or Minecraft password.
- Login tokens, sign-in codes or recovery codes.
- Payment details. Nothing is for sale.
- Remote access to your PC.
Never enter a sign-in code that someone else gives you. If anyone asks for any of these, including someone who says they are staff, do not reply and report the message to a moderator.

**What to expect**
- Help comes from staff and community members when they are available. There are no guaranteed response times.
- Keep each problem to one conversation. Do not ping staff or repost to get a faster answer.
- Help is given in this channel, not in direct messages.
- Say what fixed it, so the next person can find the answer.

We cannot help with cheats, cracked accounts or bans from Minecraft servers.
```

## 10. Announcement template

For staff, posted in `#announcements` or `#beta-announcements`. Fill in the brackets and delete any section that does not apply.

```
# [Title: what happened, in plain words]

**Status:** [Available / Experimental / Planned]
**Applies to:** [version or build number], [everyone / beta testers]

[One or two sentences: what is new or changing, and from when.]

**What this means for you**
- [What members can do now, or need to do]
- [What is not included or not ready yet]

**Details**
- [Fact]
- [Fact]

**Known limits**
- [Anything unfinished, untested or likely to change]

**Links**
- Changelog: #changelog
- Download: #downloads [only if a build can actually be downloaded]
- Report problems: #bug-reports

[One role mention: Release Notifications / Development Updates / Beta Notifications]
```

Check before posting:

- Every feature named has a status label, and nothing unreleased is described as available.
- No performance figure unless it was measured before and after under the same conditions, with the machine, the tool and "measured" or "simulated" stated. No comparison with another client unless both were measured the same way.
- No date unless it is certain.
- No prices, buy links or "premium".
- Under 1,900 characters, with one role mention at most.

## 11. Changelog template

For staff, posted in `#changelog`. One message per version. Delete empty sections.

```
# Koala Client [version]

**Released:** [day month year]
**Channel:** [Public / Beta]
**Minecraft version:** [26.3]
**Platform:** [Windows 11, 64-bit]

[One sentence on what this release is for.]

## Added
- [New feature]
- **[Experimental]** [New feature that is unfinished or not fully tested]

## Changed
- [Change to existing behaviour, and what members will notice]
- **[Experimental]** [Change that is still being tested]

## Fixed
- [Bug fixed, with its #bug-reports post if there is one]

## Known issues
- [Problem still open, and a workaround if there is one]

## Performance
- [What was measured, before and after, on which machine and with which tool. Say "measured" or "simulated". Leave this section out if nothing was measured.]

**Download:** #downloads
**Report problems:** #bug-reports
```

## Facts used

- Koala Client is a Minecraft: Java Edition 26.3 client written in Rust that draws the game itself instead of adding mods to the normal one: `website/content/docs/index.md`, `website/components/site.ts` (`MC_VERSION = "26.3"`), `Folder guide.md`.
- Frame rate and smoothness come first: `README.md`.
- In development, still being tested, no public download: `README.md`, `website/content/docs/index.md`, `website/app/page.tsx`, `website/app/download/page.tsx`.
- The download will be for Windows, on the website's download page "and nowhere else": `website/app/download/page.tsx`.
- Requirements are your own copy of Minecraft: Java Edition, a 64-bit Windows 11 PC and a server that accepts 26.3. The client contains no game files: `website/content/docs/index.md`, `website/app/download/page.tsx`.
- Sign-in uses the player's own Microsoft account, the client checks the account owns the game, and there is no offline or cracked mode: `README.md`.
- Sign-in is built but waiting on Mojang's approval, normal servers need it, and singleplayer works in the development build: `client/README.md`.
- No cheats (no kill aura, reach, x-ray or anti-cheat bypass, none will be added): `README.md`, `website/content/docs/index.md`.
- Fabric, Forge and Java mods cannot load: `website/content/docs/index.md`.
- HUD, zoom and themes are built in, with no mods to install: `website/app/page.tsx`.
- The development build has FPS and ping, keystrokes and CPS, coordinates, armour durability, potion timers, a custom crosshair, six themes and a HUD editor: `website/app/page.tsx`, `website/content/docs/settings.md`, `client/README.md`.
- Each server decides which clients it allows, players should ask staff first, minimap and fullbright are banned on some servers, and a server may kick or move back a player: `website/content/docs/servers.md`, `website/app/page.tsx`.
- The launcher has no updater, news, shop or tracking and only goes online to sign in: `client/README.md`.
- The client contacts Microsoft, Mojang and the servers you join. Player counts, friends list, Discord status and performance sharing are not part of it: `website/content/docs/privacy.md`.
- Performance has been measured on one PC only, and no comparison with other clients exists: `reports/Performance work - measured results.md` (section 7), `website/app/page.tsx` ("How fast is it? We don't know yet").
- 1% lows are what stutter feels like and mattered more than the average. Figures were medians of 3 to 5 runs, and two runs of one build differ by a few percent: `reports/Performance work - measured results.md` (section 2).
- The performance work is not fully checked and is not in an installed build, so it is treated as Experimental and no figure from it is quoted: `reports/Performance work - measured results.md` (sections 1 and 10).
- Built on open-source work, with credits and licences on the website: `website/content/docs/credits.md`.
- No public source repository: no file names one. The source is kept as a local archive and the performance branch is "not uploaded anywhere": `client/README.md`, `reports/Performance work - measured results.md` (section 11).
- Nothing is sold: the launcher has no shop and the website's shop was removed: `client/README.md`, `website/README.md`.
- The launcher can back up worlds, which is why the beta text says to back up first: `client/README.md`.
- Sign-in has a "Use a code instead" option, which is why the support text warns about sign-in codes: `client/README.md`.
- Not an official Minecraft product, and not approved by or associated with Mojang or Microsoft: `README.md`, `website/content/docs/credits.md`.

## Not found

Not stated in the files:

- A release date or any timeline.
- Whether the public release will be free of charge. The files only say nothing is sold now. The FAQ says "Release terms are not decided yet".
- Whether the source code will be published.
- The website's public address, and whether the site is online yet. `website/components/site.ts` still defaults to localhost. The FAQ and `#downloads` text assume it will be online when they are posted.
- Operating systems other than 64-bit Windows 11, and any minimum hardware.
- Minecraft versions other than 26.3.
- Koala Client's version numbering, and where a member reads the version or build number.
- Where the client writes its log files and crash reports. The bug template asks for logs but cannot say where they are.
- Install steps. The guide says an install page will be added later.
- How updates will reach members. The launcher has no updater.
- Anything about a beta programme: whether builds exist, how testers are chosen, and the rules for sharing screenshots. The beta text uses cautious defaults.
- Where members pick notification roles. The welcome text assumes Discord's Channels & Roles screen.
- A moderation or appeals process. The rules use one general line.
- A language policy. English is assumed because every file is in English.
- A brand voice. `brand/README.md` covers logo, colour, type and motion only. Its colours are charcoal, plum, sakura pink, lavender and warm white.

The files disagree on:

- Whether extras start switched on. `website/content/docs/settings.md` and the home page say every extra starts off. `client/README.md` lists FPS, CPS, keystrokes, ping, coordinates, armour, potion timers and zoom as on from the start. The Discord text says neither.
- Whether the before-and-after picture comparison is done. Section 9 of the performance report says five pairs match. Sections 1 and 10 say it is still owed. The Discord text makes no claim about it.
- Java mods. The website says they cannot load. `client/README.md` says the launcher can carry over a Java mod's blocks, items and recipes while Java code does not run. The Discord text only says Fabric and Forge mods do not work.
- Which extras some servers ban. `website/content/docs/servers.md` lists minimap, fullbright and reach display. The home page lists minimap, fullbright and dynamic lights. The Discord text names only minimap and fullbright.

Worth a decision before posting:

- The FAQ says in public that online play is waiting on Mojang's review of the sign-in app. It is true according to `client/README.md`, but the owner may prefer not to say it.
