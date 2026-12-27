# Rules and legal position for an independent Rust client for Minecraft: Java Edition

Checked 27 December 2026. **This is information gathering, not legal advice.** Mojang itself says it does not advise on specific projects and tells unsure people to "speak to an attorney" ([Usage Guidelines](https://www.minecraft.net/en-us/usage-guidelines)).

Labels: **[Fact]** = read in the linked source. **[Claim]** = what a project or a third party says about itself or others. **[Estimate]** = my own reading or judgement.

How sources were read: minecraft.net, help.minecraft.net, rustfoundation.org, MCC Island and ManaCube pages were read in full in a browser. Most others were read through a page-extraction tool, so quotes from those are as extracted. **Hypixel, CubeCraft, Minehut forum and mcchampionship.com refused automated reading (HTTP 403).** For those I only have search-engine excerpts, marked "excerpt only". Recheck them by hand.

## 1. What do the Minecraft EULA and Usage Guidelines say, and is an independent client addressed?

### Takeaway
No Mojang text I read names or clearly covers a from-scratch client with no Mojang code. It is neither expressly allowed nor expressly banned. Mojang does act against projects it believes contain its code or assets, including one in October 2026 that called itself "clean-room".

### Cited Findings

**EULA (no "last updated" date is shown on the page)**
- [Fact] The EULA applies together with the Microsoft Services Agreement to all Minecraft services — [EULA](https://www.minecraft.net/en-us/eula)
- [Fact] The summary allows people to "develop tools, plug-ins and services" if they do not seem official — [EULA](https://www.minecraft.net/en-us/eula)
- [Fact] Core ban: "you must not distribute anything we've made" without agreement. This covers giving copies away, commercial use, and making money from it. It includes updates, modified versions and "part of those things" — [EULA](https://www.minecraft.net/en-us/eula)
- [Fact] "Mods" covers modifications, tools or plugins. A Mod is something original without "a substantial part of our copyrightable code or content". Mojang has "the final say" on what counts — [EULA](https://www.minecraft.net/en-us/eula)
- [Fact] Mods may be distributed. "Modded Versions" and hacked versions of the client or server may not — [EULA](https://www.minecraft.net/en-us/eula)
- [Fact] From-scratch Mods belong to their author, provided they "don't sell them for money / try to make money from them" — [EULA](https://www.minecraft.net/en-us/eula)
- [Fact] Mojang wants all game downloads to come "from a source that we authorize", and may take down "Mods or other software" that break the Usage Guidelines — [EULA](https://www.minecraft.net/en-us/eula)
- [Fact] Mojang can suspend or permanently ban people who violate the EULA — [EULA](https://www.minecraft.net/en-us/eula)
- [Fact] The full EULA text contains no clause using the words "reverse engineer", "decompile" or "third-party client" — [EULA](https://www.minecraft.net/en-us/eula)

**EULA dates**
- [Claim] A third-party tracker logged small text changes on 19 April, 25 April and 12 June 2026. It also says the text is unchanged since 25 April, which conflicts with its own June entry — [ConductAtlas](https://conductatlas.com/platform/minecraft/minecraft-end-user-license-agreement/). Search excerpts describe these as removed links, one revised sentence, and moderation wording, not mod or client rules.

**Microsoft Services Agreement (published 30 July 2026, effective 30 September 2026)**
- [Fact] Section 8.b bans attempts to "disassemble, decompile, decrypt, hack, emulate, exploit, or reverse engineer any software" in or accessible through the Services, subject to what copyright law permits — [Microsoft Services Agreement](https://www.microsoft.com/en-us/servicesagreement)
- [Fact] Section 8.b also bans bypassing technical protection measures, and using unauthorized third-party applications to "enable access to the Services" — [Microsoft Services Agreement](https://www.microsoft.com/en-us/servicesagreement)

**Usage Guidelines (no date shown on the page)**
- [Fact] They cover uses of Mojang's name, brand and assets, and are extra permissions that can be withdrawn at any time — [Usage Guidelines](https://www.minecraft.net/en-us/usage-guidelines)
- [Fact] "Assets" means code, software, graphics, textures, images, models, sounds, other audio, and screenshots or videos. "Brand" includes logos, fonts and textures — [Usage Guidelines](https://www.minecraft.net/en-us/usage-guidelines)
- [Fact] "Do not redistribute our games or any alterations of our games or game files" — [Usage Guidelines](https://www.minecraft.net/en-us/usage-guidelines)
- [Fact] Here a mod is "an original plug-in that extends the functionality of Minecraft". That is narrower than the EULA wording — [Usage Guidelines](https://www.minecraft.net/en-us/usage-guidelines)
- [Fact] Personal use: "Pretty much anything goes there". Sharing with others counts as commercial use even when free — [Usage Guidelines](https://www.minecraft.net/en-us/usage-guidelines)
- [Fact] Catch-all: if something isn't covered, "that probably means we don't want you to do it". Mojang asks for written permission in that case — [Usage Guidelines](https://www.minecraft.net/en-us/usage-guidelines)

**What Mojang and Microsoft have done**
- [Fact] 14 Oct 2026: a DMCA notice targeted `OptiJuegos/OptiCraftHeritageEdition` and its forks. The project called itself a "clean-room C++ implementation". Mojang's agent alleged over 2,000 core game files, "byte identical assets" and copied code. The notice shows no file comparison — [GitHub DMCA archive](https://github.com/github/dmca/blob/master/2026/10/2026-10-14-minecraft-5.md)
- [Fact] 14 Oct 2026: another notice covered a 111-repository Eaglercraft network, relying on the EULA ban on giving copies away — [GitHub DMCA archive](https://github.com/github/dmca/blob/master/2026/10/2026-10-14-minecraft.md)
- [Fact] Feb 2023: Mojang had 92 Eaglercraft repositories removed. It alleged the developer had "decompiled and reverse engineered portions of our code" — [TorrentFreak, 24 Feb 2023](https://torrentfreak.com/mojang-targets-repositories-of-browser-based-minecraft-copy-eaglercraft-230224/)
- [Fact] Feb 2026: the voxel game Allumeria was removed from Steam over one screenshot, through the automated service Tracer.AI. Microsoft withdrew the claim about 12 hours later — [Kotaku](https://kotaku.com/minecraft-allumeria-steam-dmca-mojang-microsoft-2000667696)
- [Claim] Aug–Sept 2026: Luanti's Android app was removed from Google Play after a similar notice. Microsoft later withdrew it. Luanti says it contains no Minecraft code or assets — [Luanti blog](https://blog.luanti.org/2026/08/27/luanti-dmca-tracer-ai/)
- [Fact] Mojang's own help page treats third-party launchers as existing, accepted API users (section 4) — [Minecraft Help](https://help.minecraft.net/hc/en-us/articles/16254801392141)
- [Fact] Comparable clients were publicly available on GitHub when checked: [Pomme](https://github.com/Purdze/ferrite), [Horizon](https://github.com/ludovic111/horizon), [Leafish](https://github.com/Lea-fish/Leafish), [Minosoft](https://github.com/Bixilon/Minosoft)

### Inferences
- [Estimate] Personal use with a purchased account and no redistribution carries low copyright risk. Public release is the step where the real risk starts.
- [Estimate] The best argument for permission is that the client is an original "tool". The weak point is that Mojang decides what counts as a Mod, and the catch-all line leans towards "ask first".
- [Estimate] Calling a project "clean-room" gives no protection by itself. What matters is whether the code and files really are original and whether you can show it. Porting code line by line from decompiled sources is the riskiest method, because the result could be treated as a derivative of Mojang's code.
- [Estimate] This matters for an AI coding agent too. Do not feed it decompiled game code and ask for a Rust translation. Work from public protocol documentation and observed behaviour, and keep dated notes of the source used for each system.
- [Estimate] Automated notices have hit projects that say they had no Mojang content. Avoid default-Minecraft-looking screenshots on store pages, and keep an off-site backup of the repository.
- [Estimate] Existing clients staying online shows tolerance so far, not permission.

### Gaps
- No Mojang statement for or against from-scratch third-party clients was found.
- Could not verify whether GitHub removed OptiCraft, or whether the claims in that notice are accurate.
- Local law may allow some reverse engineering for compatibility. The user's country is unknown and I did not research it.

## 2. Can the client use assets from the user's own copy or from Mojang's servers, and what must never be bundled?

### Takeaway
Existing projects either read files from the user's installed game or download them from Mojang's servers at run time. That fits the "source that we authorize" wording, but no Mojang page I found expressly approves it for a third-party client. Ship none of Mojang's files.

### Cited Findings
- [Fact] Version data comes from `piston-meta.mojang.com`, and asset files from `resources.download.minecraft.net` — [Minecraft Wiki (Fandom)](https://minecraft.fandom.com/wiki/Version_manifest.json), [wiki.vg mirror](https://wikivg.booky.dev/Game_files) (both excerpt only)
- [Fact] Open-source launchers such as rmcl fetch the manifest, then the version data, the asset index and the client jar — [rmcl source](https://docs.rs/crate/rmcl/0.3.2/source/src/net/mojang.rs) (excerpt only)
- [Claim] Horizon ships no Minecraft files and "builds them from the game you bought". The user must own Java Edition 26.4.1 and start it once — [Horizon](https://github.com/ludovic111/horizon)
- [Claim] Pomme says it "contains no Mojang code" and requires owning the game. It also says behaviour is "ported line by line from the decompiled game", and its page does not explain how assets are obtained — [Pomme repository](https://github.com/Purdze/ferrite)
- [Claim] Hematite, an older Rust client project, has users supply their own files and warns: "Never distribute copyrighted content from Minecraft" — [Hematite README](https://docs.rs/crate/hematite/0.0.22/source/README.md)
- [Claim] Minosoft lists about 300 MiB of assets per version as extra disk space beyond the program — [Minosoft](https://github.com/Bixilon/Minosoft)

**Never bundle in a release**

| Item | Basis |
|---|---|
| Client or server jar, or any part of its code | [Fact] Named as assets ("code, software") — [Usage Guidelines](https://www.minecraft.net/en-us/usage-guidelines) |
| Textures, images, models | [Fact] Named as assets — same source |
| Sounds and music | [Fact] Named as assets ("sounds and other audio") — same source |
| Fonts, Minecraft logo, icon | [Fact] Named as brand — same source |
| Default skins, block "look and feel" | [Fact] Mojang says it owns these — [EULA](https://www.minecraft.net/en-us/eula) |
| Language files | [Estimate] Not named, but "anything we've made" and "part of those things" plausibly covers them |
| Vanilla shaders, loot tables, recipes, registries, world-generation data and other extracted JSON | [Estimate] Same reasoning. Pure facts, such as a block ID number, are less clear |

### Inferences
- [Estimate] Safest pattern: ship your own placeholder font, icons and sounds. On first run, find the user's installed copy, or fetch from Mojang's own servers after a successful ownership check. Verify hashes, store files locally, and never re-host them.
- [Estimate] Generate extracted data on the user's PC from their own files. Do not commit it to the public repository, including test fixtures and screenshots of raw textures.
- [Estimate] Server resource packs should be downloaded only when the server offers them, as in the normal game, and never re-shared.

### Gaps
- No official rule was found on third-party use of the download servers, such as rate limits or terms.
- Whether extracted factual data tables are protected could not be settled.

## 3. What is the status of the unobfuscated jar and the official mappings licence?

### Takeaway
Java Edition has shipped readable since 26.1. The licence did not change: the EULA still applies, and readable does not mean open source. The mappings licence now only matters for older versions.

### Cited Findings
- [Fact] 29 Oct 2025: Mojang announced it would "no longer obfuscate" Java Edition from the first snapshot after Mounts of Mayhem — [Minecraft.net](https://www.minecraft.net/en-us/article/removing-obfuscation-in-java-edition)
- [Fact] The EULA and Usage Guidelines "still apply". Each jar now has a LICENSE file that links to the EULA, and version files no longer include mappings — [Minecraft.net](https://www.minecraft.net/en-us/article/removing-obfuscation-in-java-edition)
- [Fact] Fabric confirms 26.1 is the first unobfuscated release and needs no mappings — [Fabric, 14 Mar 2026](https://fabricmc.net/2026/03/14/261.html) (excerpt only)
- [Fact] Minecraft.net listed Java Edition 26.4.1 as the latest release when checked — [Minecraft.net news list](https://www.minecraft.net/en-us/article/removing-obfuscation-in-java-edition)
- [Fact] The stated purpose is to make mods easier to create, update and debug — [Minecraft.net](https://www.minecraft.net/en-us/article/removing-obfuscation-in-java-edition)
- [Claim] Mappings licence, 2019 text: use for "internal, reference purposes". August 2020 text: use "for development purposes", with no redistribution of the mappings "complete and unmodified" — [cpw's copy](https://cpw.github.io/MinecraftMappingData). This is a third-party reproduction. I did not see the text on an official page.

**What each permits**

| Material | Permitted | Not permitted, or not granted |
|---|---|---|
| Unobfuscated jar (26.1 and later) | [Fact] Use under the EULA, including making Mods | [Fact] Redistribution. [Estimate] No right to copy or translate the code is granted |
| Official mappings (older versions) | [Claim] Copying and use for development | [Claim] Redistributing them complete and unmodified. [Estimate] They grant nothing over the game's code |

### Inferences
- [Estimate] There is tension between Mojang inviting modders to read the code and the Services Agreement's reverse-engineering ban. Mojang's invitation is aimed at mods, not at replacement clients.

### Gaps
- I did not open a jar to read the LICENSE file, because downloads were out of scope.

## 4. What are the access conditions for the Minecraft services login API?

### Takeaway
A new app must be manually reviewed and put on Mojang's allow list before it can use the Minecraft login service. Apply early, because this is outside the developer's control.

### Cited Findings
- [Fact] Official policy: Mojang is "reviewing and manually adding all future API integration requests to an allow list". New apps "must request access via this form". Existing launchers and websites keep access. The page shows no date — [Minecraft Help](https://help.minecraft.net/hc/en-us/articles/16254801392141)
- [Fact] The stated reason is apps that exploit users, for example through phishing — [Minecraft Help](https://help.minecraft.net/hc/en-us/articles/16254801392141)
- [Claim] The community wiki says apps created after May 2023 need this approval, and gives the form as `aka.ms/mce-reviewappid`. That link redirects to a Microsoft Forms page — [Minecraft Wiki](https://minecraft.wiki/w/Minecraft_Wiki:Projects/wiki.vg_merge/Microsoft_Authentication_Scheme)
- [Claim] The login needs a Microsoft Entra app ID, personal accounts (`consumers`) and the `XboxLive.signin` scope. No client secret is needed — [Minecraft Wiki](https://minecraft.wiki/w/Minecraft_Wiki:Projects/wiki.vg_merge/Microsoft_Authentication_Scheme)
- [Claim] In February 2026 a hobby launcher developer got `403` "Invalid app registration" without approval. A volunteer told them to join an Xbox developer programme, which conflicts with the official Minecraft form above — [Microsoft Q&A](https://learn.microsoft.com/en-gb/answers/questions/5768276/how-to-get-xboxlive-signin-permission-for-azure-ap)

### Inferences
- [Estimate] The official Minecraft form is the right route. The volunteer answer is less reliable.
- [Estimate] Do not borrow another launcher's app ID. It misidentifies the app and could count as unauthorized access under the Services Agreement.
- [Estimate] The user must submit this form themselves. Until it is approved, offline play and local test servers in offline mode are the realistic test path.
- [Estimate] Keep login in the system browser, never ask for a password, and store tokens in the operating system's secure storage.

### Gaps
- The form's questions did not load, so requirements, approval time and approval rate could not be verified.
- An alternative article address in search results (38994884924941) now shows "page not found". The address above works.

## 5. Naming and branding: how risky is "Rust Client", and what are the alternatives?

### Takeaway
"Rust Client" is a poor name for a public release. Facepunch owns RUST for games software and its game's own program file is called `RustClient.exe`. The Rust Foundation also requires permission to use its mark inside another trademark. As a private working name it is low risk.

### Cited Findings

**Mojang's naming rules** (all [Usage Guidelines](https://www.minecraft.net/en-us/usage-guidelines))
- [Fact] "Minecraft" may be used only in a secondary title or description, when needed to describe the product honestly. It may not be the "primary or dominant name or title".
- [Fact] No Minecraft logo, artwork or other brand element may be used as part of your branding.
- [Fact] A disclaimer similar to this must be prominent on the product, website and listings: "NOT AN OFFICIAL MINECRAFT [PRODUCT/SERVICE/EVENT/etc.]. NOT APPROVED BY OR ASSOCIATED WITH MOJANG OR MICROSOFT".
- [Fact] You must state who is responsible and give a contact method. Chat and forum links are not accepted.
- [Fact] A domain containing the name is allowed only if it does not look official and is not mainly for making money.

**Rust Foundation** ([trademark policy](https://rustfoundation.org/policy/rust-trademark-policy/), no date shown)
- [Fact] Saying truthfully that software is written in Rust is allowed.
- [Fact] "Rust" in crate or repository names is allowed when it refers to use with, or compatibility with, the language.
- [Fact] "Using the Rust trademarks within another trademark requires written permission", possibly with a fee.
- [Fact] Nothing may look official, affiliated or endorsed. The logos are also covered by the policy.

**Facepunch's game Rust**
- [Fact] Facepunch Studios Ltd owns the word mark RUST in Australia for computer games software (class 9). It was registered 14 Oct 2025 and is due for renewal in 2033. It is based on international registration 1752340 — [IP Australia](https://search.ipaustralia.gov.au/trademarks/search/view/2392187/details)
- [Claim] A US RUST registration, no. 4806819 from September 2015, is listed as live and includes class 9 — [Markinton](https://markinton.com/trademark/rust-86363349) (excerpt only, not the US office itself)
- [Fact] Facepunch's support page calls `RustClient.exe` its game program without the anti-cheat wrapper — [Facepunch support](https://support.facepunchstudios.com/hc/en-us/articles/15041503601437/comments/19119624742941) (excerpt only)
- [Fact] Facepunch's fan and modding pages do not cover using the name for an unrelated product. The modding page lists the game name among things Facepunch owns — [Fan content, 15 July 2025](https://facepunch.com/legal/ugc), [Modding, 28 Aug 2019](https://facepunch.com/legal/modding)

**Alternative names: quick public check only. No name below is legally cleared.**

| Name | Conflicts found | [Estimate] |
|---|---|---|
| Ferrite | A direct rival used it: [`Purdze/ferrite`](https://github.com/Purdze/ferrite) now shows Pomme, a Rust Minecraft client. Also a Rust-powered [Ferrite mod](https://modrinth.com/mod/ferrite) | Avoid |
| Oxide | Confirmed: Oxide (now uMod) is a [modding framework for the game Rust](https://wiki.facepunch.com/rust/Oxide). Also an [Oxide mod](https://modrinth.com/mod/oxide) and [oxide-mc](https://github.com/S3fflexDev/oxide-mc), a launcher library | Avoid |
| Patina | [PatinaMC](https://relatedrepos.com/gh/PatinaMC/Patina) server software and a [Patina mod](https://www.curseforge.com/minecraft/mc-mods/patina/install) | Avoid |
| Hematite | An older [Rust Minecraft client](https://docs.rs/crate/hematite/0.0.22/source/README.md) | Avoid |
| Oxidized | A [Rust Minecraft server](https://github.com/oxidized-mc/server) | Avoid |
| Rusty | [Rusty Minecraft Launcher](https://gh.r-mj.com/VisualSource/rusty-mc-launcher) and [rmcl](https://github.com/objz/rmcl) | Avoid |
| Verdigris | A small copper-themed [modpack](https://www.curseforge.com/minecraft/modpacks/verdigris) | Possible, some overlap |
| Corrode | No Minecraft project found. Small games on [itch.io](https://bowermanart.itch.io/corrode) and [IndieDB](https://www.indiedb.com/games/corrode) | Possible, some overlap |
| Tarnish, Ochre | No Minecraft project found in one combined search | Worth a proper check |
| Burnish, Corten | No Minecraft project or game found in quick searches | Worth a proper check |

### Inferences
- [Estimate] Facepunch is the bigger concern than the Rust Foundation: same word, same broad product type (multiplayer survival games), and nearly the same file name. A complaint or store takedown is plausible.
- [Estimate] "Rust Client" is also bad for users. Searches would return Facepunch's game, and fake downloads would be easier to pass off.
- [Estimate] A safer form is an original name plus a description, for example "Burnish, a client for Minecraft: Java Edition, written in Rust". The rusty look can stay. Avoid the gear-shaped Rust language logo and Facepunch's logo style.
- [Estimate] Before release, search the US, EU and UK trademark databases, plus Steam, GitHub, Modrinth, CurseForge and domains.

### Gaps
- No search found a Minecraft project named exactly "Rust Client".
- EU and US registry entries were not checked directly.
- From memory and not checked: FerriteCore is a well-known memory mod, and COR-TEN is a steel brand name. Both would add conflicts.

## 6. What do LGPL-3.0-or-later and GPL-3.0-or-later require?

### Takeaway
Forking a GPL client makes the distributed client GPL, with source code provided. LGPL code leaves more freedom, but its parts must stay replaceable. Both allow charging money. Mojang's rules are the tighter limit on monetization.

### Cited Findings
- [Fact] Private changes need not be released: "The GPL does not require you to release your modified version" — [GPL FAQ](https://www.gnu.org/licenses/gpl-faq.en.html)
- [Fact] When you publish binaries, users must be able to get the exact matching source with clear instructions — [GPL FAQ](https://www.gnu.org/licenses/gpl-faq.en.html)
- [Fact] "You cannot incorporate GPL-covered software in a proprietary system." — [GPL FAQ](https://www.gnu.org/licenses/gpl-faq.en.html)
- [Fact] Plugins that are dynamically linked and share data structures are seen as "a single combined program" with the main one — [GPL FAQ](https://www.gnu.org/licenses/gpl-faq.en.html)
- [Fact] Pipes, sockets and command-line arguments are normally used "between two separate programs", unless the exchange is very intimate — [GPL FAQ](https://www.gnu.org/licenses/gpl-faq.en.html)
- [Fact] Selling GPL software is allowed — [GPL FAQ](https://www.gnu.org/licenses/gpl-faq.en.html)
- [Fact] LGPL section 4 lets you ship a combined work under your own terms if you do not restrict modification of the library part. You must give notice, include the GPL and LGPL texts, and either provide the "Minimal Corresponding Source" or use a shared-library mechanism — [LGPL-3.0](https://www.gnu.org/licenses/lgpl-3.0.en.html)
- [Fact] Installation Information applies to "User Products", such as music players and home security systems — [GPL FAQ](https://www.gnu.org/licenses/gpl-faq.en.html)

**Licences of candidate projects**

| Project | Licence |
|---|---|
| Pomme | [Claim] GPL-3.0-or-later. Its singleplayer part is AGPL-3.0-or-later because it links SteelMC — [repository](https://github.com/Purdze/ferrite) |
| Horizon | [Claim] LGPL-3.0-or-later. Code from before the switch stays MIT — [repository](https://github.com/ludovic111/horizon) |
| Leafish | [Claim] MIT or Apache-2.0 — [repository](https://github.com/Lea-fish/Leafish) |
| Minosoft | [Claim] GPL-3.0 — [repository](https://github.com/Bixilon/Minosoft) |

**Duties by route**

| Question | GPL-3.0-or-later fork | LGPL-3.0-or-later library |
|---|---|---|
| Publish source | [Fact] Whole combined program | [Fact] The library and changes to it, plus material to relink |
| Closed-source parts in the same program | [Estimate] No | [Estimate] Possible if relinking works |
| Closed-source add-ons | [Estimate] Risky if loaded in-process with shared data. Safer as separate processes | [Estimate] Generally possible |
| Separate cosmetics server | [Estimate] Can stay closed. AGPL parts are different: remote users must be offered source | [Estimate] Can stay closed |
| Selling | [Fact] Allowed | [Estimate] Allowed |

**Monetizing cosmetics under Mojang's rules**
- [Fact] For servers, selling cosmetics is allowed "except for capes" or anything acting like a Minecraft cape. That permission sits in the server section only — [Usage Guidelines](https://www.minecraft.net/en-us/usage-guidelines)
- [Fact] Mods may not be sold or used to make money — [EULA](https://www.minecraft.net/en-us/eula)
- [Fact] A mod may not check ownership of out-of-game products to unlock in-game features — [Usage Guidelines](https://www.minecraft.net/en-us/usage-guidelines)

### Inferences
- [Estimate] Rust programs normally link libraries statically. With LGPL code, publishing the full client source is by far the simplest way to comply.
- [Estimate] A downloaded desktop program is probably not a "User Product", so the installation rule should rarely matter. Still, do not block modified builds.
- [Estimate] A sandboxed add-on system with a narrow, documented interface is easier to defend as separate than in-process native plugins, but the FAQ does not settle that case. Original authors can add a written plugin exception. A fork cannot add one for other people's code.
- [Estimate] Paid cosmetics in the client are not clearly allowed by Mojang. Paid capes are the worst choice. Keep the first public release free, make any custom capes free, and ask Mojang in writing before selling anything.
- [Estimate] Forking the project does not carry over its login approval. A fork needs its own app ID and review.

### Gaps
- Other large clients sell cosmetics. I found no Mojang statement on whether they have a special agreement.
- I did not check the licences of each project's dependencies.

## 7. What do public servers' client rules say?

### Takeaway
No page I could read bans from-scratch clients by name. None approves them either, and several say anything unlisted should be assumed disallowed. DonutSMP bans "modified Minecraft clients" in a sentence that can be read two ways.

### Cited Findings

**Rules on clients**

| Server | Source and date | Position on clients |
|---|---|---|
| DonutSMP | [Official rules](https://rules.donutsmp.net/), updated 26 Nov 2026 | [Fact] Bans "hacked clients, modified Minecraft clients, or mods that give unfair advantages". Staff will not pre-approve clients and have final discretion |
| Hypixel, incl. SkyBlock | [Allowed Modifications](https://support.hypixel.net/hc/en-us/articles/6472550754962/) (excerpt only, date not seen) | [Fact] Clients are judged feature by feature. Anything not clearly in an allowed category is assumed disallowed. No approvals on request |
| 2b2t | [Mods page](https://www.2b2t.org/mods/), footer 2025; [Terms](https://www.2b2t.org/terms) | [Fact] "Players are allowed to use cheats and modifications", but some are blocked, mainly movement cheats |
| Wynncraft | [Rules](https://forums.wynncraft.com/threads/game-forum-rules.111874/), edited 25 Jan 2026; mod list edited 20 May 2026 | [Fact] "Any modified client that gives you a gameplay advantage is hacking." Hacked clients are banned even with features off |
| PvP Legacy | [Mod policy](https://pvplegacy.net/mods), footer 2026 | [Fact] Lunar, Feather, Alpine, Badlion and LabyMod are approved. Other clients are allowed if they follow the guidelines |
| MCC Island | [Approved mods](https://support.mccisland.net/Approved-Minecraft-Mods-ce2abc6a9c47488ca9a8c5cb4fd9fcfd), undated | [Fact] Lunar and Badlion are fine with banned features off. Anything outside the categories is not allowed. Features "may interact weirdly with custom clients" |
| Complex Gaming | [Allowed modifications](https://www.mc-complex.com/forums/vanilla/threads/%E2%AD%90-allowed-game-modifications.9/), posted 20 Jan 2020, no edit date seen | [Fact] Unlisted mods are illegal unless staff approve. Custom clients not named |
| ManaCube | [Allowed mods](https://wiki.manacube.com/in-game/allowed-mods), updated 4 Mar 2026 | [Fact] Named clients allowed. Text-only "Console Clients", which are not the normal game, are also allowed |
| PikaNetwork | [Modifications](https://support.pika-network.net/articles/modifications), undated | [Fact] Hacked and ghost clients banned. Unlisted mods at your own risk |
| CubeCraft | Official rules page refused access | **Could not verify.** Only [old forum threads](https://www.cubecraft.net/threads/official-list-of-allowed-mods.122155/) found |
| Minehut | Official rules topic refused access | **Could not verify.** [Forum replies](https://forums.minehut.com/topic/29675-can-you-allow-the-use-of-hack-clients-on-your-own-server/) suggest each server sets its own rules |
| Aternos-hosted | No player-client policy found | **Could not verify.** Server owners appear to set their own rules |

[Claim] DonutSMP averaged about 25,600 players and Hypixel about 24,600 in 19–25 October 2026, per a search summary of MCSrvList figures — [article](https://www.positioniseverything.net/the-best-minecraft-servers-in-2026-java-bedrock-survival-mmo-and-modded-picks/) (excerpt only; the figures came from a combined search summary, so recheck the link). [Estimate] They are the two most important to satisfy.

**Rules by feature** (sources as above; "not named" means the text I could read did not mention it, so recheck before relying on it)

| Feature | DonutSMP | Hypixel (excerpts) | Wynncraft | PvP Legacy | MCC Island | Complex | ManaCube | PikaNetwork |
|---|---|---|---|---|---|---|---|---|
| Macros | Banned for economy, farming, PvP | Gameplay automation banned | One spell at a time, limited melee | Banned | Not named | Not named | Banned, except some chat macros | Only chat macros |
| Freelook | Not named (freecam banned) | Not permitted if it shows around blocks | Not named (freecam banned) | Not named | Banned (perspective mods) | Not named (freecam banned) | Not named | Allowed |
| Minimap | Terrain only, no caves | Not allowed, per older forum quotes | Allowed, no caves or mobs | Must not reveal players | Banned | Terrain only | Without players | Blocks only |
| Entity radar | Banned | Not allowed, per older quotes | Banned. Players only if friends, party or guild | Banned | Banned | Banned | Banned | Banned |
| Fullbright | Not named | Not found | Not named | Not named | Allowed | Allowed | Allowed | Not named |
| Light level overlay | Not named | Not found | Not named | Not named | Not named | Not named | Not named | Not named |
| Schematic overlay | Visual guide only | Not found | Blueprint overlay only | Auto-place banned | Not named | Allowed, incl. Easy Place. No printer | Printer / Easy Place banned | Printer banned (OP Factions excepted) |
| Hitboxes | Not named | Not found | Not named | Not named | F3+B allowed | F3+B allowed. Enlarged or ESP banned | Not named | Not named |
| Text hotkeys | Not named | Unclear | Not named | Not named | Not named | Not named | Allowed with limits | Allowed |

**Other points that affect this feature list**
- [Fact] DonutSMP bans anything showing "another player's or mob's health" — [rules](https://rules.donutsmp.net/). MCC Island bans showing other players' status — [mods page](https://support.mccisland.net/Approved-Minecraft-Mods-ce2abc6a9c47488ca9a8c5cb4fd9fcfd)
- [Claim] Hypixel excerpts list "auto-sprint" among automation examples, and older forum quotes disallow player distance or range displays — [Hypixel forum search results](https://hypixel.net/threads/what-mods-are-you-allowed-and-not-allowed-to-use.4415548/) (excerpt only). Check Toggle Sprint and hit-distance display by hand.
- [Fact] PvP Legacy bans multi-version support such as ViaFabric, and controller support — [mod policy](https://pvplegacy.net/mods). One search excerpt said the opposite, so recheck it.
- [Fact] 2b2t says "Do not automate any messages in the chat" — [Terms](https://www.2b2t.org/terms)

### Inferences
- [Estimate] DonutSMP's sentence most likely targets clients that give unfair advantages. Read literally, "modified Minecraft clients" could cover any non-standard client. Since staff will not pre-approve, this cannot be cleared up in advance.
- [Estimate] Suggested defaults on public servers: **off** for freelook, minimap, hit-distance display, hitbox display, text hotkeys, light overlay, schematic overlay and other players' low-health alerts. **Never build** entity radar, x-ray, freecam, auto-place, auto-clicking or reach changes.
- [Estimate] Per-server profiles that switch features off automatically would fit well, and the rules file can be updated without a new release.
- [Estimate] Lower-risk items: FPS, ping, CPS, keystrokes, coordinates, own armor and potion displays, crosshair and colour themes. Few pages name every one of them.

### Gaps
- Hypixel's current full article, CubeCraft and Minehut official rules, and Aternos policy need a manual check.
- No page read mentions light level overlays, shulker previews or inventory search.

## 8. What is the real ban risk of a from-scratch client compared with a Fabric mod client?

### Takeaway
On paper the two are treated almost the same: servers judge features and advantage. In practice a from-scratch client is riskier, because anti-cheat compares movement and packets with the normal game. I found no measured ban rates for either.

### Cited Findings

**Written policy**
- [Fact] Rules mostly judge features and advantage, not the programming language or code base — [Hypixel](https://support.hypixel.net/hc/en-us/articles/6472550754962/) (excerpt), [PvP Legacy](https://pvplegacy.net/mods), [Wynncraft](https://forums.wynncraft.com/threads/game-forum-rules.111874/)
- [Fact] Fabric is named as an allowed platform on ManaCube "without illegal mods" — [ManaCube](https://wiki.manacube.com/in-game/allowed-mods)
- [Fact] Several servers say even allowed mods are used at your own risk — [MCC Island](https://support.mccisland.net/Approved-Minecraft-Mods-ce2abc6a9c47488ca9a8c5cb4fd9fcfd), [ManaCube](https://wiki.manacube.com/in-game/allowed-mods)

**Anti-cheat false positives**
- [Claim] Grim, an open-source anti-cheat, uses "a 1:1 replication of the player's possible movements" — [Grim README](https://raw.githubusercontent.com/GrimAnticheat/Grim/2.0/README.md)
- [Claim] Grim fully exempts players joining through Geyser "to prevent false positives" — [Grim README](https://raw.githubusercontent.com/GrimAnticheat/Grim/2.0/README.md)
- [Claim] Minosoft, a from-scratch client, says it is "not responsible for anti cheat banned accounts" — [Minosoft](https://github.com/Bixilon/Minosoft)
- [Claim] Some server plugins look for clients that misreport their brand — [AntiSpoof](https://modrinth.com/plugin/antispoof) (excerpt only)

### Inferences

| | Fabric-based client | From-scratch Rust client |
|---|---|---|
| Written policy | [Estimate] Low risk if features comply | [Estimate] Low to medium. Often unlisted, wording ambiguous |
| Anti-cheat false flags | [Estimate] Low. It keeps the game's own movement and network code | [Estimate] High early on. Falls only with exact physics, timing and packet order |
| Appeals | [Estimate] Easier. Staff know the client | [Estimate] Harder. Staff may see an unknown client as a hacked one |

- [Estimate] Careful order of testing: unit tests against recorded normal-game movement, then a local server, then a local server with Grim, then small servers with permission, then large servers.
- [Estimate] Send an honest client name to servers. Posing as the normal game or as Lunar looks like evasion and could break rules on its own.
- [Estimate] Do not use a valued main account on Hypixel or DonutSMP until the client is proven. A second account must follow each server's alt rules. DonutSMP limits players to 5 — [rules](https://rules.donutsmp.net/)

### Gaps
- No data was found on ban rates or on confirmed bans caused only by a from-scratch client.
- Large networks' private anti-cheat behaviour is not public.

## 9. What privacy and consumer duties apply to a small public release?

### Takeaway
A client with no accounts, no telemetry and no cosmetics server has few privacy duties. Accounts, friends lists or crash uploads bring GDPR-type duties, and many players are children. The user's country is unknown, so exact duties could not be fixed.

### Cited Findings
- [Fact] Where processing relies on consent for an online service offered to a child, the child must be at least 16. Countries may lower this, but not below 13. Below that age a parent must consent — [GDPR Article 8](https://gdpr-info.eu/art-8-gdpr/)
- [Fact] The US COPPA rule covers commercial online services aimed at under-13s, and general services that know they collect children's data. It requires "verifiable parental consent" before collection, with limited exceptions — [FTC](https://www.ftc.gov/business-guidance/resources/complying-coppa-frequently-asked-questions)
- [Fact] COPPA counts persistent identifiers, such as IP addresses, as personal information. The rule was amended on 22 April 2025 — [FTC](https://www.ftc.gov/business-guidance/resources/complying-coppa-frequently-asked-questions)
- [Fact] The UK Children's Code covers online services "likely to be accessed by children", including games, and treats under-18s as children — [ICO](https://ico.org.uk/about-the-ico/what-we-do/background-to-the-children-s-code/) (excerpt only)
- [Fact] For servers, Mojang also requires purchase history, clear pricing and responsibility for user data — [Usage Guidelines](https://www.minecraft.net/en-us/usage-guidelines)

### Inferences
- [Estimate] First public release: no own accounts, no telemetry, crash reports only when the user clicks send, and login tokens kept on the PC.
- [Estimate] Friends lists, "which server friends are on" and custom capes need a server that stores children's data. Delay them until there is a privacy notice, a delete-my-data option, short retention and an age approach.
- [Estimate] Custom cape uploads also need moderation. Taking payments adds refund and consumer-law duties, so avoid them at first.

### Gaps
- COPPA compliance dates after the 2025 amendment, UK online safety duties and EU consumer law were not researched.

## 10. What should a careful hobby developer do?

### Takeaway
Build privately first, keep all Mojang material out of the repository, apply for login access early, rename before release, and treat large servers as the last test stage. All items are [Estimate], based on the findings above.

### Cited Findings
- [Fact] Mojang asks for written permission for anything its guidelines do not cover — [Usage Guidelines](https://www.minecraft.net/en-us/usage-guidelines)
- [Fact] New apps need manual login approval — [Minecraft Help](https://help.minecraft.net/hc/en-us/articles/16254801392141)

### Inferences
1. **Now:** use "Rust Client" only privately. Do not translate decompiled code. Log the source of each system.
2. **Now:** choose the base project by licence before writing code. GPL means the whole client stays open. LGPL, MIT or Apache leaves more choices.
3. **Early:** the user submits the login access form.
4. **Before any public repository:** scan the full history for Mojang files, extracted data and default textures.
5. **Before release:** pick a new name, do proper trademark searches, and add the Mojang disclaimer, owner name and email contact.
6. **Before release:** ask Mojang in writing about an independent client. It may not answer, because it says it does not advise on specific projects.
7. **At release:** free, open source, no paid cosmetics, no accounts, no telemetry.
8. **Servers:** risky features off by default, honest client name, clear ban-risk warning for users.
9. **Before money or a large audience:** get advice from a lawyer in the user's country.

### Gaps
- Legal advice for the user's own country is needed before a commercial or large release.
