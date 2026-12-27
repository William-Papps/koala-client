# Networking and Microsoft login for a new native Minecraft: Java Edition client

All pages were read on 27 December 2026.

Labels used below:
- **[Fact]** = stated by an official or primary source (Mojang, Microsoft, a package registry, or the project's own files about itself).
- **[Community doc]** = Minecraft Wiki or another community reference. Usually accurate, but not official.
- **[Project claim]** = a project or developer describing its own work or experience. Not independently checked.
- **[Estimate]** = my own inference.

Nothing was downloaded, installed, run or submitted. pommemc.com was not visited. Most pages were read through a summarising fetch tool; the Mojang help article, the AppID form, the 26.4 and 26.4.1 changelogs, the obfuscation and version-numbering articles, the EULA and the Usage Guidelines were read directly in a browser.

## 1. Current versions, protocol numbers and which version to build on

### Takeaway
The latest stable release is **26.4.1 (17 December 2026, protocol 779)**, not 26.2. 26.4 replaced the login encryption handshake, so a new client should be built natively on **26.4.1**, not on 26.2. Expect a protocol change about every 12 weeks.

### Cited Findings

Release table. Dates are from the [Wiki version history](https://minecraft.wiki/w/Java_Edition_version_history); protocol numbers are from the [Wiki protocol version list](https://minecraft.wiki/w/Protocol_version). [Community doc]

| Version | Released | Protocol |
|---|---|---|
| 1.21.11 (last of the old numbering) | date not checked | 774 |
| 26.1 (Tiny Takeover) | 24 Mar 2026 | 775 |
| 26.1.1 | 1 Apr 2026 | 775 |
| 26.1.2 | 9 Apr 2026 | 775 |
| 26.2 (Chaos Cubed) | 16 Jun 2026 | 776 |
| 26.3 (Wilderness Bound) | 15 Sep 2026 | 777 |
| 26.4 (Deep Freeze) | 8 Dec 2026 | 778 |
| 26.4.1 | 17 Dec 2026 | 779 |

- [Fact] Mojang published 26.4.1 on 17 December 2026 as a bug-fix release (graphics crashes, Realms issues, rain in caves). The changelog does not mention a protocol change — [minecraft.net 26.4.1](https://www.minecraft.net/en-us/article/minecraft-java-edition-26-4-1)
- [Project claim] ViaBackwards 5.13.2 (16 Dec 2026) mentions a protocol change made in 26.4.1 release candidate 4, consistent with the new number 779 — [ViaBackwards releases](https://api.github.com/repos/ViaVersion/ViaBackwards/releases?per_page=5)
- [Fact] New numbering: year, then release number within the year, then patch or hotfix number. Snapshots carry the target version, for example "25.4-snapshot-1" in Mojang's illustration. Announced 2 December 2025 — [minecraft.net version numbering](https://www.minecraft.net/en-us/article/minecraft-new-version-numbering-system)
- [Community doc] 26.4 has data version 5136, resource pack format 104.0, data pack format 129.0 and needs Java 25 — [Wiki 26.4](https://minecraft.wiki/w/Java_Edition_26.4)
- [Project claim] The next release is 27.1, in 2027, with no date. As of 19 November 2026 there was no 27.1 snapshot — [BisectHosting blog](https://www.bisecthosting.com/blog/minecraft-27-1-update-release-date-new-features-patch-notes-snapshots-how-to-play)

Server version share. This is raw bStats data for Bukkit-family servers (Paper, Spigot, Purpur and similar), read 27 December 2026. Percentages are my arithmetic over about 191,300 servers, with Bedrock and malformed entries removed — [bStats version data](https://bstats.org/api/v1/plugins/1/charts/minecraftVersion/data)

| Server version | Servers | Share |
|---|---|---|
| 26.3 | 68,207 | 35.7% |
| 1.21.11 | 36,450 | 19.1% |
| 26.2 | 23,881 | 12.5% |
| 26.4.1 | 9,255 | 4.8% |
| 26.1.x | 9,263 | 4.8% |
| 26.4 | 5,455 | 2.9% |
| All other 1.21.x | 20,338 | 10.6% |
| Older than 1.21 | about 18,400 | 9.6% |

- [Fact] Same source, online mode: 87,938 online and 103,792 offline — [bStats online mode](https://bstats.org/api/v1/plugins/1/charts/onlineMode/data). Backends behind a proxy normally report "offline", so this does not mean most servers skip login ([Estimate] for that explanation).

Via plugins (installed by the server owner, not by the player):
- [Project claim] ViaVersion 5.13.0 added 26.4 client support on 11 Dec 2026, three days after release; 5.13.1 and 5.13.2 added 26.4.1 on 16 Dec. 26.3 support came on 18 Sep, also three days after release — [ViaVersion releases](https://api.github.com/repos/ViaVersion/ViaVersion/releases?per_page=8)
- [Project claim] ViaBackwards "Allows the connection of older clients to newer server versions", needs ViaVersion, runs on servers 1.10 to latest, and is normally released a few days after a Minecraft update — [ViaBackwards README](https://github.com/ViaVersion/ViaBackwards)
- [Project claim] ViaFabricPlus now gives features and fixes to 26.4.1, bug fixes only to 26.3, and no support to 26.2 and older — [ViaFabricPlus](https://github.com/ViaVersion/ViaFabricPlus)
- [Project claim] Velocity 4.4.0 (13 Dec) supports 26.4 and 4.4.1 (15 Dec) supports 26.4.1 — [Velocity releases](https://github.com/PaperMC/Velocity/releases)

### Inferences
- [Estimate] Cadence: the four 2026 drops were 84, 91 and 84 days apart, and each raised the protocol number. Hotfixes 26.1.1 and 26.1.2 did not; 26.4.1 did. Plan for about four or five protocol changes a year. If the pattern holds, 27.1 lands around March 2027.
- [Estimate] One client version is enough for many public servers, but only because those servers run Via plugins:
  - A client **newer** than the server needs **ViaVersion** on that server.
  - A client **older** than the server needs **ViaVersion and ViaBackwards** on that server.
  - A server with neither accepts only its exact protocol number. There is no grace period: a client can be one release behind and already be refused.
- [Estimate] Recommendation: base on **26.4.1**. Reasons:
  1. The login handshake was replaced in 26.4 (section 3). Starting on 26.2 means building the old one first and then rewriting it.
  2. Tools are dropping 26.2 (ViaFabricPlus), while Azalea's main branch is already on 26.4.1.
  3. By the time the client is playable, servers will probably have moved on from 26.2.
- [Estimate] The cost of that choice is that only about 8% of the bStats sample runs 26.4.x today. The best second native version is **26.3** (35.7%), which uses the older RSA login.
- [Estimate] The user can keep playing 26.2 in the normal launcher. Installed versions sit side by side.

### Gaps
- Could not verify what share of public servers has ViaVersion or ViaBackwards installed.
- bStats covers Bukkit-family servers of every size. It does not weight by players and misses large networks with custom software.
- Could not verify whether a 27.1 snapshot appeared between 19 November and 27 December 2026. The Mojang news lists I saw on 27 December showed none.
- ViaRewind (support for very old clients) was not checked. It does not matter for a new client.

## 2. Microsoft login, Mojang approval and token storage

### Takeaway
A new app needs **both** its own Entra app registration **and** manual approval of that app ID by Mojang. This is the biggest non-technical risk in the project. Mojang will not approve apps that allow play without verified ownership, and recent applicants report template rejections with no reasons, although at least two were approved in November 2026.

### Cited Findings

**The chain** ([Community doc], [Wiki: Microsoft authentication](https://minecraft.wiki/w/Microsoft_authentication))

| Step | Call | Result |
|---|---|---|
| 1. Microsoft OAuth | `consumers` tenant, scope `XboxLive.signin` (add `offline_access` for a refresh token), no client secret | Microsoft access and refresh token |
| 2. Xbox Live | POST `https://user.auth.xboxlive.com/user/authenticate`, `RpsTicket` = `d=<token>` | Xbox token and user hash |
| 3. XSTS | POST `https://xsts.auth.xboxlive.com/xsts/authorize`, relying party `rp://api.minecraftservices.com/` | XSTS token |
| 4. Minecraft | POST `https://api.minecraftservices.com/authentication/login_with_xbox`, identity token `XBL3.0 x=<hash>;<xsts>` | Minecraft token, valid 86,400 s (24 h) |
| 5. Ownership | GET `https://api.minecraftservices.com/entitlements/mcstore` | Signed list of owned products; empty if not owned |
| 6. Profile | GET `https://api.minecraftservices.com/minecraft/profile` | UUID, name, skins, capes; `NOT_FOUND` if no profile |

- XSTS error codes to handle: 2148916227 (banned from Xbox), 2148916233 (no Xbox account), 2148916235 (country not supported), 2148916236 (adult verification), 2148916238 (child account must join a family) — same Wiki page. [Community doc]
- Game Pass users must open the official launcher once to create a profile — same Wiki page. [Community doc]

**Approval requirement**
- [Fact] Mojang: "we will be reviewing and manually adding all future API integration requests to an allow list … new applications must request access via this form." The article links to `https://aka.ms/mce-reviewappid`. No review time or criteria are given in the article, and no date is shown — [Mojang help article](https://help.minecraft.net/hc/en-us/articles/16254801392141)
- [Community doc] It applies to Entra apps created after May 2023 — [Wiki](https://minecraft.wiki/w/Microsoft_authentication)
- [Fact] The form itself ([AppID Review](https://aka.ms/mce-reviewappid)) states:
  - "Applications must verify the user's game ownership and require authentication before enabling gameplay or access to servers or sites."
  - "Applications that bypass or disable authentication, ownership or license checks, or other safety features will not be approved. This requirement applies regardless of server configuration."
  - New app names must not include Mojang, Minecraft, Microsoft, Live, Xbox, Discord or Hypixel.
  - "Submissions are reviewed weekly." Sending several does not speed it up.
- [Fact] Fields the form asks for: EULA and Usage Guidelines confirmation, contact email (cross-checked against the Azure portal), request type, application name, application (client) ID, **directory (tenant) ID**, website or domain, justification, other information — same form.
- [Project claim] One applicant posted the standards quoted in their 16 December 2026 rejection reply. They include: offline profiles "must not provide an alternative path for users who have not verified ownership"; "Labeling a feature as development or testing does not replace this requirement"; no "borrowed application IDs"; "no unauthorized copies of Minecraft code or assets, **no third-party capes**"; clear independent identity; an accurate website or repository — [MineGo issue 91](https://github.com/SamuelChung2010/MineGo-Launcher/issues/91). I found this text nowhere else, so treat it as reported, not official.

**Error without approval**
- [Project claim] HTTP 403 with "Invalid app registration, see https://aka.ms/AppRegInfo", at step 4 — [Microsoft Q&A, 9 Feb 2026](https://learn.microsoft.com/en-us/answers/questions/5768276/how-to-get-xboxlive-signin-permission-for-azure-ap). Steps 1 to 3 can succeed while step 4 still fails — [Gangs launcher README](https://github.com/Thegangsmoddedadventure/gangs-launcher)
- That Q&A's accepted answer says to join the Xbox developer programme (ID@Xbox). This **conflicts** with Mojang's own article, which points to the form. Mojang's article is the better source.

**Reported outcomes** (all [Project claim])

| Project | Outcome | Source |
|---|---|---|
| WTF/Komorebi Launcher | Rejected 4 times (22–31 Oct 2026, replies in 1 to 3 days), then approved 6 Nov 2026 under a new name and new app registration, 6 days after applying | [Issue 5](https://github.com/WTFLauncher/WTFLauncher/issues/5) |
| Krovex Client | Approved 23 Nov 2026 by email from Minecraft Enforcement | [krovexclient.com](https://krovexclient.com/) |
| WZBC-Launcher | Declined 3 times; app ID confirmed blocked 30 Oct 2026; no specific reason, no known appeal route | [Microsoft Q&A](https://learn.microsoft.com/en-us/answers/questions/6056639/minecraft-services-appid-confirmed-blocked-is-ther) |
| mc-modpack-manager | Rejected 10 Dec 2026; had offline accounts and a development shortcut that skipped the ownership check | [Pull request 1](https://github.com/GSaucedoA/mc-modpack-manager/pull/1) |
| MineGo | Rejected 16 Dec 2026 with a template reply; offline accounts could play without verified ownership | [Issue 91](https://github.com/SamuelChung2010/MineGo-Launcher/issues/91) |
| Horizon (Rust client) | Documents "days to weeks" for approval | [Horizon docs](https://github.com/horizon-rust/horizon/blob/main/docs/microsoft-account.md) |

**What existing projects do about the client ID**
- [Fact] **Prism Launcher** ships its own ID in its build file. Comments say to change the keys if you rebrand the software, and warn that misused keys may be revoked — [Prism CMakeLists](https://raw.githubusercontent.com/PrismLauncher/PrismLauncher/develop/CMakeLists.txt)
- [Fact] **Azalea** defaults to `00000000441cc96b`, commented in the code as a Nintendo Switch client ID, with device-code login through `login.live.com`. `AuthOpts::client_id` and `scope` let you replace it, and your own app may need the `d=` prefix — [azalea-auth source](https://raw.githubusercontent.com/azalea-rs/azalea/main/azalea-auth/src/auth.rs)
- [Fact] **Horizon** uses its own ID set at build time, device code on the `consumers` tenant, and scopes `XboxLive.signin offline_access`. It says other launchers' IDs must never be used and forks cannot reuse its own — [Horizon docs](https://github.com/horizon-rust/horizon/blob/main/docs/microsoft-account.md)
- [Project claim] **Pomme** signs in with Microsoft and stores tokens in the OS keyring. Its client ID and approval status are not documented in the pages I read — [Pomme README](https://github.com/PommeMC/Client)

**Cost of an Entra registration**
- [Fact] Microsoft's guide lists as prerequisites an Azure account with an active subscription (it links to a free sign-up) and a tenant; "Default Directory" is fine. "Personal accounts only" is one of the account-type choices — [Microsoft Learn, updated 5 Dec 2026](https://learn.microsoft.com/en-us/entra/identity-platform/quickstart-register-app)
- [Project claim] VoidMiner describes it as a free Azure app — [VoidMiner README](https://github.com/VoidMinerZ/voidminer)
- [Project claim] Registering an app outside any directory is deprecated, so a personal account needs a directory — [Microsoft Q&A](https://learn.microsoft.com/en-us/answers/questions/1663127/question-regarding-notification-about-being-requir)

**Which sign-in flow**
- [Fact] Microsoft recommends authorization code with PKCE for desktop apps, with `http://localhost` as the redirect for apps that use the system browser. Native apps must not use a client secret — [Auth code flow](https://learn.microsoft.com/en-us/entra/identity-platform/v2-oauth2-auth-code-flow)
- [Fact] Microsoft describes device code as being for "input-constrained devices such as a smart TV". The code lasts 15 minutes, and personal accounts must sign in again in the browser — [Device code flow](https://learn.microsoft.com/en-us/entra/identity-platform/v2-oauth2-device-code)

**Token storage on Windows**
- [Fact] Credential Manager limits one entry to 5×512 = 2,560 bytes — [CREDENTIALW](https://learn.microsoft.com/en-us/windows/win32/api/wincred/ns-wincred-credentialw)
- [Fact] DPAPI (`CryptProtectData`) normally lets only the same Windows user on the same PC decrypt, and adds an integrity check. The `LOCAL_MACHINE` flag lets any user on the PC decrypt, so do not set it — [CryptProtectData](https://learn.microsoft.com/en-us/windows/win32/api/dpapi/nf-dpapi-cryptprotectdata)
- [Project claim] Horizon stores secrets in the OS keychain, splits long ones because of the 2,560-byte limit, and keeps only public data in `accounts.json` — [Horizon docs](https://github.com/horizon-rust/horizon/blob/main/docs/microsoft-account.md)
- [Fact] The Rust `keyring` crate is at 4.2.0 stable (5.0.0-alpha.1 on 24 Dec 2026), MIT or Apache-2.0, with a native Windows store — [crates.io](https://crates.io/api/v1/crates/keyring)

### Inferences
- [Estimate] **Apply early, but not with an empty project.** The form asks for a website or repository and a justification, and rejections give no reasons. A sensible order: register the app, publish a public repository with a README that describes the login flow and a "not an official Minecraft product" notice, build the ownership check, then apply. Allow several weeks and a possible rejection.
- [Estimate] **Design rules that follow from the form:** no offline or username-only play in any build given to users; check ownership before play; avoid the banned words in the name. "Rust Client" contains none of them.
- [Estimate] **Custom capes are a risk.** They are on the nice-to-have list, and one reported rejection text says "no third-party capes". Leave them out until approval is secure, and ask Mojang before adding them.
- [Estimate] **Why borrowing another launcher's ID is a bad idea:** the consent screen names the wrong app; Mojang can block the ID and break login for that launcher's users; it is the behaviour the review programme targets; and it could count against a later application. This includes Azalea's default Switch ID, so replace it before any real sign-in.
- [Estimate] **Flow choice:** authorization code + PKCE in the system browser as the default, with device code as a fallback. Device code is simpler to build and is what Horizon uses, so it is an acceptable first version.
- [Estimate] **Storage choice:** keep only the Microsoft refresh token long-term, in Credential Manager through `keyring`, split if over 2,560 bytes, or in a DPAPI-encrypted file. Keep Xbox, XSTS and Minecraft tokens in memory, or cache the 24-hour one encrypted. Never log tokens. Neither method protects against malware running as the same user, which matters once add-ons exist: add-ons must not be able to reach tokens.

### Gaps
- Mojang publishes no official approval time, success rate or appeal process.
- Could not verify whether the free Azure sign-up needs a payment card in the user's country.
- Could not verify Pomme's client ID or whether Mojang approved it.
- Could not confirm which sign-in flow Prism uses today.
- Approvals and rejections above are self-reported by a handful of projects, not a representative sample.

## 3. Protocol connection flow

### Takeaway
The structure is stable: handshake, login, configuration, play. The encryption part is not. **From 26.4 the RSA exchange is gone**, replaced by X25519 with HKDF-SHA256, and encryption and compression are switched on by explicit packets. Older tutorials, including the Wiki's encryption page, describe only the pre-26.4 method.

### Cited Findings

**Sequence** ([Community doc], [Wiki protocol FAQ](https://minecraft.wiki/w/Java_Edition_protocol/FAQ), written for 1.21.x)
1. **Handshake** (`intention`): protocol number, host, port, and intent 1 = status, 2 = login, 3 = transfer.
2. **Login:** Login Start (name and UUID) → optional encryption → optional compression → Login Success → Login Acknowledged.
3. **Configuration:** brand messages both ways, Client Information, feature flags, known packs, registry data, tags, optional resource packs and code of conduct, then Finish Configuration and its acknowledgement.
4. **Play:** Login (play), position sync and Confirm Teleportation, Game Event 13 ("start waiting for chunks"), centre chunk, chunk batches, then Player Loaded from the client.

**Encryption up to 26.3** ([Community doc], [Wiki: Encryption](https://minecraft.wiki/w/Java_Edition_protocol/Encryption))
- The server sends a 1024-bit RSA public key and a verify token.
- The client makes a random 16-byte secret and returns both encrypted with RSA PKCS#1 v1.5.
- All later traffic uses AES-128 in CFB8 mode, with the secret as both key and IV. The cipher state runs on across packets.
- Session join: POST `https://sessionserver.mojang.com/session/minecraft/join` with the access token, UUID without dashes, and a SHA-1 hash of server ID + secret + public key printed as a signed hexadecimal number. Success is 204.
- 403 `InsufficientPrivilegesException` means multiplayer is disabled in Xbox settings; `UserBannedException` means a ban.
- Joins are limited to 6 per 30 seconds per account — [Wiki: Mojang API](https://minecraft.wiki/w/Mojang_API)

**What changed in 26.4**
- [Fact] "Encryption and compression must now be explicitly applied by the server by sending one of two packets that carry connection options." The pairs are `login_finished`/`login_acknowledged` and `apply_options`/`options_applied`. "Every packet sent and received by the client after the acknowledgement will use the new settings." Also: "Changed the encryption key establishment procedure", with no details — [minecraft.net 26.4](https://www.minecraft.net/en-us/article/minecraft-java-edition-26-4)
- [Project claim] The new procedure is X25519 + HKDF-SHA256. The server's request carries a salt and an X25519 key with no verify token; the client's reply carries its key and a 32-byte HMAC; each direction has its own AES/CFB8 key and IV. Encryption starts only after the session check. Several independent projects agree — [Velocity PR 1913](https://github.com/PaperMC/Velocity/pull/1913), [Gate issue 1401](https://github.com/minekube/gate/issues/1401), [Void PR 1838](https://github.com/void-community/Void/pull/1838), [login-core PR 65](https://github.com/kub0san/login-core/pull/65)
- [Fact, about Azalea's code] Details in Azalea's MIT-licensed implementation — [key_exchange.rs](https://raw.githubusercontent.com/azalea-rs/azalea/main/azalea-crypto/src/key_exchange.rs):
  - HKDF salt = 8-byte session salt + a fixed 24-byte constant.
  - Info strings: `a_to_b;…` and `b_to_a;…` (16-byte keys), `authenticate;…` and `verify;…` (32-byte keys). The first two include server name, client name and protocol number.
  - The session-server value is now the first 25 bytes of an HMAC-SHA256 over both public keys, in base32hex (40 characters), not the SHA-1 hash.
  - IVs come from a Java-style random generator seeded from a hash.
- [Project claim] New login packet IDs: `key` 0x01 both ways, `options_applied` 0x05, `apply_options` 0x06. `Set Compression` now only announces the threshold; an options byte in Login Success turns it on — [Void PR 1838](https://github.com/void-community/Void/pull/1838)
- [Fact] The host field can carry `?key=value` parameters, up to 1,024 characters; keys starting with `_` are reserved for vanilla. `<id>@<host>` becomes `<host>?_id=<id>`. When an SRV record redirects, the host is `<resolved domain>?_o=<original domain>:<original port>`. Servers can require an `_id` through `allowed-connection-ids` — [minecraft.net 26.4](https://www.minecraft.net/en-us/article/minecraft-java-edition-26-4)
- [Fact] A new `minecraft:mod_list` payload tells servers about client mods. Vanilla sends it empty at the start of configuration. Transfer packets gained a `properties` map — same page.
- [Fact] "The server now more consistently disconnects clients when a packet they sent causes an error" — same page.

**Configuration and play details** ([Community doc], [Wiki: Packets](https://minecraft.wiki/w/Java_Edition_protocol/Packets), which documents 26.3 / protocol 777)
- **Known packs:** the client replies with the packs it also has; vanilla waits for the answer. If both have a pack, the server may leave out that pack's registry contents, but still sends the entry list.
- **Registry data:** entry order defines the numeric IDs, starting at 0. An unknown ID causes a disconnect.
- **Tags:** built-in and server-sent lists per registry; new registry data clears earlier tags.
- **Feature flags:** list of identifiers; `minecraft:vanilla` is the normal one.
- **Cookies:** up to 5,120 bytes each, kept across transfers. **Transfer:** disconnect, connect to the new host, handshake with intent 3.
- **Keepalive:** echo the ID. The server kicks after 15 seconds without a reply; the client gives up after 20 seconds of silence.
- **Ping/Pong:** reply to every Ping with the same ID. Vanilla does not send Ping.
- **Chunk batches:** the client must acknowledge each batch and state its desired rate, or the server stops sending.
- **Client Tick End:** required before each new position packet, otherwise "Invalid move player packet received".
- **Code of conduct:** the server waits for acceptance.
- Use TCP_NODELAY and handle partial packets — [Wiki protocol FAQ](https://minecraft.wiki/w/Java_Edition_protocol/FAQ)

### Inferences
- [Estimate] Do not hand-write the key exchange. Use Azalea's crates and test against published vectors. The login-core project says it has golden vectors generated from vanilla 26.4 ([PR 65](https://github.com/kub0san/login-core/pull/65)).
- [Estimate] A 26.4.1 client that also joins 26.3 servers natively must keep both login methods, chosen by protocol number.
- [Estimate] If the client replies with an empty known-packs list, the server has to send full registry contents. That is a useful first step: slower to join, but no vanilla registry data is needed at login.
- [Estimate] Because 26.4 disconnects on bad packets more often, automated join tests against a real local server should start in week one.

### Gaps
- Mojang has not published the new key exchange in detail; the description comes from projects that read the unobfuscated code.
- The Wiki packet page still covers 26.3. I found no complete public packet reference for protocol 779. The game's own `packets.json` report gives exact IDs.
- The seed used for the IVs and the exact options-byte layout were not visible in what I read. Take them from Azalea's source.
- Could not verify what changed on the wire between 778 and 779.

## 4. Signed chat

### Takeaway
A client can join without signing, but it needs signing to talk on servers that enforce secure profiles, which is the default setting. Build it for the first public-server version, not as an extra.

### Cited Findings
- [Community doc] The client gets an RSA key pair and Mojang's signature on the public key from POST `https://api.minecraftservices.com/player/certificates`. The answer includes `expiresAt` and `refreshedAfter` — [Wiki: Mojang API](https://minecraft.wiki/w/Mojang_API)
- [Community doc] The client then sends **Player Session** (session UUID, expiry, public key, Mojang's signature). Each message carries a timestamp, salt and a 256-byte RSA-SHA256 signature over the UUIDs, session ID, message index, salt, timestamp, text and last-seen signatures, plus an acknowledgement of recent messages (20-bit set, count and checksum). Messages over 256 characters get the client kicked — [Wiki: Packets](https://minecraft.wiki/w/Java_Edition_protocol/Packets)
- [Community doc] Servers "enforce secure profiles for clients to send chat messages" by default. Since 1.19.3, "Profile keys are no longer required to join" — [kennytv's explanation](https://gist.github.com/kennytv/ed783dd244ca0321bbd882c347892874)
- **Conflict:** the Wiki's server.properties page says `enforce-secure-profile` decides "Whether to only allow players with a Mojang-signed public key to join the server" — [Wiki](https://minecraft.wiki/w/Server.properties). kennytv's text is specific to the 1.19.3 change and is probably the more accurate one. Test it on a local server.
- [Fact] Velocity has `force-key-authentication`, on by default — [PaperMC docs](https://docs.papermc.io/velocity/configuration/)
- [Community doc] Commands with signed arguments use a separate Signed Chat Command packet with up to 8 argument signatures — [Wiki: Packets](https://minecraft.wiki/w/Java_Edition_protocol/Packets)
- [Fact] Chat can also be limited by Xbox privacy settings and, in the United Kingdom, by age verification — [Mojang help](https://help.minecraft.net/hc/en-us/articles/43413776295437-Troubleshoot-Minecraft-Java-Edition-Chat-Access)
- [Community doc] GET `/player/attributes` returns the chat, multiplayer and ban state to respect — [Wiki: Mojang API](https://minecraft.wiki/w/Mojang_API)

### Inferences
- [Estimate] With enforcement off, unsigned chat works. With it on, unsigned messages are refused, and the player can still move, build and usually run simple commands.
- [Estimate] Getting signing keys needs the Minecraft token, so signed chat **cannot be tested for real before Mojang approves the app ID**.
- [Estimate] The acknowledgement bookkeeping is the usual source of chat kicks. Copy the logic from Azalea instead of inventing it.
- [Estimate] A public client should respect the chat restrictions and block list. The AppID form says apps must not bypass safety features.

### Gaps
- Did not find an official Mojang description of the signing format.
- Could not verify the exact disconnect messages in 26.4.1.

## 5. Required server resource packs

### Takeaway
Declining a required pack gets the player kicked, and the client must report each stage honestly. The download is untrusted input, so size, path and decompression limits are needed from the start.

### Cited Findings
- [Community doc] **Add Resource Pack:** UUID, URL, SHA-1 hash, forced flag, optional prompt text. If the hash is not 40 hex characters, vanilla skips the check. Several packs can be active, each with its own UUID; **Remove Resource Pack** removes one, or all if no UUID is given — [Wiki: Packets](https://minecraft.wiki/w/Java_Edition_protocol/Packets)
- [Community doc] **Response codes:** 0 loaded, 1 declined, 2 download failed, 3 accepted, 4 downloaded, 5 invalid URL, 6 reload failed, 7 discarded — same page.
- [Community doc] Declining a required pack disconnects the player — [Wiki: Resource pack](https://minecraft.wiki/w/Resource_pack)
- [Community doc] "The resource pack may not be larger than 250 MiB" — [Wiki: server.properties](https://minecraft.wiki/w/Server.properties). Some hosts still quote 50 or 100 MB for older versions, for example [Nodecraft](https://nodecraft.com/support/games/minecraft/setup/adding-a-resource-pack-to-a-minecraft-server).
- [Community doc] Since 26.4, resource packs cannot replace text keys beginning with `menu.custom_options` or `menu.custom_screen_info` — [Wiki 26.4](https://minecraft.wiki/w/Java_Edition_26.4)
- [Project claim] Pomme 0.2.14 (7 Dec 2026) prompts for server packs and caches them as zips — [Pomme releases](https://api.github.com/repos/PommeMC/Client/releases?per_page=5)

### Inferences
All [Estimate]:
- **Flow:** prompt → send 3 → download → check hash → send 4 → load → send 0. Send 2, 5 or 6 on failure. Never report "loaded" for a pack that was not loaded.
- **Download:** http and https only; stop at 250 MiB while streaming, not only by the declared length; time limit; limited redirects; refuse local and private addresses unless the server itself is local, so that a server cannot make the client probe the home network.
- **Zip bombs:** cap total unpacked size, per-file size, file count and compression ratio. Cap image dimensions before decoding.
- **Path traversal:** never unpack to disk. Read entries from the zip in memory, accept only `pack.mcmeta`, `pack.png` and `assets/<namespace>/…`, and reject `..`, absolute paths, drive letters and backslashes.
- **Cache:** name files by hash, not by anything the server sends, with a total size limit.
- **Order:** server packs go above the user's own packs, and unload on leaving the server.
- SHA-1 here catches corruption. It does not prove a pack is safe.
- Treat fonts, shaders, JSON and OGG files in packs as hostile input. Fuzz those parsers.

### Gaps
- The 250 MiB figure is from the Wiki, not from a Mojang page I could read.
- Did not verify vanilla's own unpack limits.

## 6. Data the client needs that is not sent over the network, and the licence position

### Takeaway
Nearly everything can be built on the user's PC from their own copy of the game. The jar has been unobfuscated since 26.1, which makes this much easier, but the EULA is unchanged: do not ship Mojang's code or assets.

### Cited Findings

**Obfuscation and licence**
- [Fact] Mojang announced on 29 October 2025 that builds after Mounts of Mayhem are no longer obfuscated and include original names. Mapping files are no longer published, and each jar has a LICENSE file pointing to the EULA. "these changes don't affect our Minecraft End User License Agreement and Minecraft Usage Guidelines" — [minecraft.net](https://www.minecraft.net/en-us/article/removing-obfuscation-in-java-edition)
- [Fact] EULA: "You may develop tools, plug-ins and services as long as they do not seem official or approved by us." "you must not distribute anything we've made unless we specifically agree to it." — [EULA](https://www.minecraft.net/en-us/eula)
- [Fact] The Usage Guidelines count "code, software, graphics, textures, images, models, sounds" as Mojang assets, forbid redistributing the games or alterations of them, and ask for a "NOT AN OFFICIAL MINECRAFT [PRODUCT/SERVICE/EVENT/etc.]…" disclaimer — [Usage Guidelines](https://www.minecraft.net/en-us/usage-guidelines)
- The words "launcher" and "decompil…" do not appear in the Usage Guidelines page I read, and "decompil…" does not appear in the EULA page. Neither page directly addresses a from-scratch client.

**Where each kind of data comes from**

| Data | Source on the user's PC | Evidence |
|---|---|---|
| Block state IDs | Data generator `reports/blocks.json` | [Wiki: Data generators](https://minecraft.wiki/w/Minecraft_Wiki:Projects/wiki.vg_merge/Data_Generators) |
| Block, item and other registry IDs | Registries report | same |
| Packet names and IDs | `reports/packets.json` | same |
| Item default components | Generator reports (mcmeta builds its `item_components` from them) | [misode/mcmeta](https://github.com/misode/mcmeta) |
| Recipes, tags, biomes, loot | Generator `--server` output | [Wiki tutorial](https://minecraft.wiki/w/Tutorial:Running_the_data_generator) |
| Block and item models, textures, English text | Client jar `assets/` | [misode/mcmeta](https://github.com/misode/mcmeta) (jar-only set has no sounds or non-English languages) |
| Sounds, other languages | Downloaded asset files (asset index and objects) | same; [Pomme BUILDING](https://raw.githubusercontent.com/PommeMC/Client/master/BUILDING.md) |
| Collision shapes, hardness and similar | Not in the listed reports; needs an extractor or an existing crate | see Inferences |

- [Community doc] Generator command: `java -DbundlerMainClass=net.minecraft.data.Main -jar server.jar --reports` (or `--all`) — [Wiki](https://minecraft.wiki/w/Minecraft_Wiki:Projects/wiki.vg_merge/Data_Generators). 26.4 needs Java 25.

**Freshness of community sources**

| Source | Latest version seen | Note |
|---|---|---|
| Azalea crates | 26.4 published, 26.4.1 on main | MIT — [crates.io](https://crates.io/api/v1/crates/azalea-protocol), [Cargo.toml](https://raw.githubusercontent.com/azalea-rs/azalea/main/Cargo.toml) |
| PrismarineJS minecraft-data | **26.1 only** among 26.x | Three releases behind — [data folder](https://api.github.com/repos/PrismarineJS/minecraft-data/contents/data/pc) |
| misode/mcmeta | Says "updated to the latest snapshot"; exact version not confirmed | [mcmeta](https://github.com/misode/mcmeta) |
| Pomme data tables | 26.4 added 20 Dec 2026, client still native 26.3 | GPL-3.0 — [releases](https://api.github.com/repos/PommeMC/Client/releases?per_page=5) |

**How comparable clients do it**
- [Project claim] Horizon ships no Minecraft files and "builds them from the game you bought"; the user must install 26.4.1 and start it once — [Horizon README](https://gitlab.com/horizon-rust/horizon/-/raw/main/README.md)
- [Project claim] Pomme downloads assets on first start. Its `stategen` tool runs vanilla's own code with JDK 25 to extract block data — [Pomme BUILDING](https://raw.githubusercontent.com/PommeMC/Client/master/BUILDING.md)

### Inferences
- [Estimate] Best fit: ask the user to install 26.4.1 in the official launcher, then read the client jar and asset folder locally on first start and cache a compact version. Ship no textures, sounds, models or language files.
- [Estimate] Collision shapes: use Azalea's MIT crates (`azalea-block`, `azalea-physics-collision`) first. The alternative is a small developer-only extractor that runs the unobfuscated server code and writes a table.
- [Estimate] Number tables (state IDs, packet IDs, shapes) are widely published by open projects, but their legal status is not settled by any Mojang text I found. Generating them locally is the most careful option. This is not legal advice.
- [Estimate] Readable code makes copying easy to do by accident. Writing Rust that is a line-by-line translation of Mojang's Java is riskier than implementing from behaviour, tests and protocol documents. An AI coding agent should be told this explicitly.
- [Estimate] GPL code from Pomme or ViaProxy cannot be pasted into a closed or MIT-only client. Horizon is LGPL-3.0-or-later. Azalea is MIT.

### Gaps
- "Burger" was not checked for 26.x support.
- No Mojang statement was found that explicitly allows or forbids from-scratch clients.
- The Wiki pages I read did not confirm every 26.4.1 report file name. Run the generator once to list them.

## 7. Supporting several versions later

### Takeaway
Cheapest option: speak 26.4.1 natively and offer **ViaProxy as an optional separate program** for servers without Via plugins. Add 26.3 natively only if testing shows many wanted servers refuse 26.4.1.

### Cited Findings

| Approach | Used by | How it works |
|---|---|---|
| Translate inside the client | Pomme | Tables generated per version from decompiled code; everything is translated to 26.3. Claims servers 1.20 to 26.3 — [README](https://github.com/PommeMC/Client) |
| One version, proxy for the rest | Azalea | Multi-version is a stated non-goal; the `azalea-viaversion` plugin downloads and starts ViaProxy in the background — [Azalea README](https://raw.githubusercontent.com/azalea-rs/azalea/main/README.md), [azalea-viaversion](https://github.com/azalea-rs/azalea-viaversion) |
| Mod inside Java Minecraft | ViaFabricPlus | Uses ViaVersion plus client-side movement and interaction fixes. Fabric only — [ViaFabricPlus](https://github.com/ViaVersion/ViaFabricPlus) |
| Latest version only | Horizon | 26.4.1, with some 26.3 server support — [README](https://gitlab.com/horizon-rust/horizon/-/raw/main/README.md), [issue 21373](https://gitlab.com/horizon-rust/horizon/-/issues/21373) |

- [Project claim] ViaProxy accepts clients 1.7.2 to 26.4.1 and servers from Classic to 26.4.1, joins online-mode servers, supports chat signing, and is GPL-3.0 — [ViaProxy](https://github.com/ViaVersion/ViaProxy)
- [Project claim] `azalea-viaversion` implements OpenAuthMod, so the client keeps doing its own login while ViaProxy talks to the server — [azalea-viaversion](https://github.com/azalea-rs/azalea-viaversion)

### Inferences
Downsides of a local ViaProxy, all [Estimate]:
- Needs a Java runtime and extra memory, which works against the "light and fast" goal. Start it only when needed.
- Adds one more program to update for every Minecraft release.
- Adds a small local hop. Likely tiny next to internet delay, but not measured.
- Cannot fix rules the client itself applies, such as movement and hitboxes on older versions. That is why ViaFabricPlus exists, and strict anti-cheats may notice.
- GPL-3.0: keep it a separate process and do not link its code into a differently licensed client.
- Login must stay in the client. Do not hand account tokens to the proxy.

### Gaps
- Could not verify ViaProxy's required Java version or memory use.
- Pomme's 1.20 to 26.3 claim was not tested.

## 8. Servers, proxies and plugins that affect non-vanilla clients

### Takeaway
Mainstream server software does not block a client that follows the protocol. The real risks are brand allowlists, anti-bot gates that test physics, and anti-cheats that expect exact vanilla movement and replies. Send an honest brand and never claim to be "vanilla".

### Cited Findings
- [Project claim] Unmodified clients always send the brand "vanilla". Brand-blocking plugins read `minecraft:brand` during configuration and can kick with a message — [BrandBlock](https://modrinth.com/mod/brandblock)
- [Project claim] ClientCatcher for Velocity can block chosen mods and clients — [ClientCatcher](https://hangar.papermc.io/4drian3d/ClientCatcher)
- [Project claim] AntiSpoof flags players who claim "vanilla" but register plugin channels — [AntiSpoof](https://modrinth.com/plugin/antispoof)
- [Project claim] Sonar puts first-time players on a small fake server and checks gravity, block collision, vehicle packets and protocol correctness — [Sonar](https://github.com/jonesdevelopment/sonar)
- [Project claim] Azalea added cookie packets because they are "required by a certain anticheat" — [Azalea changelog](https://raw.githubusercontent.com/azalea-rs/azalea/main/CHANGELOG.md)
- [Community doc] Vanilla never sends the play-state Ping packet, but the client must answer it — [Wiki: Packets](https://minecraft.wiki/w/Java_Edition_protocol/Packets)
- [Fact] `prevent-proxy-connections` (vanilla) and `prevent-client-proxy-connections` (Velocity) kick when the login IP and connection IP differ — [Wiki](https://minecraft.wiki/w/Server.properties), [Velocity docs](https://docs.papermc.io/velocity/configuration/)
- [Project claim] The Velocity change that added 26.4 support stores `mod_list` and forwards it to every backend server — [Velocity PR 1913](https://github.com/PaperMC/Velocity/pull/1913)
- [Fact] `mod_list` is "intended to inform the servers about the client mods to simplify debugging" — [minecraft.net 26.4](https://www.minecraft.net/en-us/article/minecraft-java-edition-26-4)

### Inferences
All [Estimate]:
- **Brand:** send a fixed, honest name such as `rust-client`. Mention the version in `mod_list` or on the project website. Do not add an option to change the brand.
- Some servers with strict allowlists will kick it. The right answer is to ask the server to allow it, not to hide.
- **Ping/Pong and keepalive** must be answered in order and on the game tick, never dropped or delayed. Plugins that measure delay send Ping and expect the matching Pong before trusting later movement.
- **Movement must match vanilla exactly** (gravity, step height, collision, sprint and sneak rules, one Client Tick End per tick). This is the largest compatibility job after login. Test against Paper with a common anti-cheat before joining public servers.
- **Rendering must not change game speed.** Movement and packets run at 20 ticks per second whatever the FPS.
- Bedrock detection should not matter: it applies to players joining through Geyser, and this client speaks the Java protocol.
- Freelook, hitbox display, minimap, hit distance and the light overlay are restricted on some servers. Honest `mod_list` reporting and a per-server off switch would help.

### Gaps
- Could not find documentation from Grim or similar anti-cheats on Ping/Pong handling. The advice above is general knowledge, not sourced.
- No server list was given, so no server's own client rules were checked. Each public server needs checking before joining.
- Could not find what brand Pomme or Horizon sends.

## 9. Rust crates

### Takeaway
Azalea is the only maintained Rust library set I found that covers the 26.4 protocol, login and data. It is MIT-licensed, follows new versions within days, and **needs nightly Rust**.

### Cited Findings

| Crate | Published version | Minecraft | Use |
|---|---|---|---|
| azalea-protocol | 0.17.0+mc26.4 (13 Dec 2026) | 26.4 | Packets and connections |
| azalea-auth | 0.17.0+mc26.4 | 26.4 | Microsoft login, session join, chat certificates |
| azalea-crypto | 0.17.0+mc26.4 | 26.4 | New key exchange, AES/CFB8 |
| azalea-chat | 0.17.0+mc26.4 | 26.4 | Text components |
| azalea-registry, azalea-block, azalea-inventory | 0.17.0+mc26.4 | 26.4 | IDs, block states, items |
| azalea-physics, azalea-physics-collision | 0.17.0+mc26.4 | 26.4 | Movement and collision |
| azalea-language, azalea-brigadier, azalea-world, azalea-core, azalea-buf, azalea-codec, azalea-entity, azalea-client | 0.17.0+mc26.4 | 26.4 | Supporting parts |

Versions from [crates.io search](https://crates.io/api/v1/crates?q=azalea&per_page=30). The "Use" column combines crate descriptions with my own summary.

- [Fact] `azalea-protocol` is MIT, last published 13 December 2026. Earlier releases: 0.16.0 for 26.1 (28 Mar 2026), 0.15.1 for 1.21.11 (3 Feb 2026) — [crates.io](https://crates.io/api/v1/crates/azalea-protocol)
- [Fact] **Main branch is 0.18.0+mc26.4.1, not yet on crates.io.** Licence MIT, edition 2024 — [Cargo.toml](https://raw.githubusercontent.com/azalea-rs/azalea/main/Cargo.toml)
- [Fact] `rust-toolchain.toml` says `channel = "nightly"` — [toolchain file](https://raw.githubusercontent.com/azalea-rs/azalea/main/rust-toolchain.toml)
- [Fact] There were no crates.io releases for 26.2 or 26.3 — same version list.
- [Project claim] Azalea says many parts are unfinished and may break. Physics lacks entity pushing and sprint swimming, and block placement is not predicted — [README](https://raw.githubusercontent.com/azalea-rs/azalea/main/README.md)
- [Project claim] 0.17.0 fixed "Several DoS vectors related to parsing and handling packets" — [changelog](https://raw.githubusercontent.com/azalea-rs/azalea/main/CHANGELOG.md)
- [Project claim] The `online-mode` cargo feature lets you build without the Microsoft login parts — same changelog, 0.15.0.
- [Fact] Pomme pins `nightly-2026-11-17` — [toolchain file](https://raw.githubusercontent.com/PommeMC/Client/master/rust-toolchain.toml). It removed Azalea from its workspace in 0.2.13 (29 Nov 2026) — [releases](https://api.github.com/repos/PommeMC/Client/releases?per_page=5)
- [Fact] Login-only alternatives: `minecraft-msa-auth` 0.5.0 (13 Aug 2026), `mc-authkit` 2.0.0 (20 Dec 2026, 9 downloads, device code and PKCE) — [crates.io search](https://crates.io/api/v1/crates?q=minecraft%20auth&per_page=20)

### Inferences
All [Estimate]:
- Use `azalea-protocol`, `azalea-crypto`, `azalea-chat`, `azalea-registry`, `azalea-block`, `azalea-inventory` and `azalea-buf`. Pin one exact git commit for 26.4.1 until 0.18.0 is published.
- Skip `azalea-client` and the bot framework. They are built for headless bots, and a rendered client needs its own game loop.
- Use `azalea-physics` as a reference and starting point, not as finished movement code, because of the gaps it lists.
- For login, either configure `azalea-auth` with the project's own ID and scope, or write the six calls directly. Avoid `mc-authkit` until it has real use.
- Nightly is manageable if one dated nightly is pinned, as Pomme does, and changed only on purpose.
- Put Azalea behind the project's own small interface. It has frequent breaking changes, and Pomme eventually replaced it.

### Gaps
- Did not verify whether each separate Azalea crate would build on stable Rust. The project's own setting is nightly.
- Licences for the non-Azalea login crates were not checked.

## 10. Testing offline before any approval

### Takeaway
Mojang's official server on the same PC with `online-mode=false` lets most of the client be built and tested with no Microsoft login. Keep that mode in a separate developer-only test program and out of every build given to users, because Mojang's review rejects offline access even when it is labelled as testing.

### Cited Findings
- [Fact] The EULA lets you install the Java server and host play — [EULA](https://www.minecraft.net/en-us/eula). The 26.4.1 server jar is linked from [the changelog](https://www.minecraft.net/en-us/article/minecraft-java-edition-26-4-1).
- [Community doc] `online-mode` controls account checks; the Wiki advises against turning it off on an internet-connected server — [Wiki](https://minecraft.wiki/w/Server.properties)
- [Community doc] In offline mode the server sends no encryption request, so there is no encryption or Mojang check. Vanilla cannot be set to encrypt in offline mode — [Wiki protocol FAQ](https://minecraft.wiki/w/Java_Edition_protocol/FAQ) (written for 1.21; not re-confirmed for 26.4)
- [Project claim] Horizon runs an online-mode test against a local mock with no account — [Horizon docs](https://github.com/horizon-rust/horizon/blob/main/docs/microsoft-account.md)
- [Fact] Mojang's form: apps that bypass authentication or ownership checks "will not be approved. This requirement applies regardless of server configuration." — [AppID Review form](https://aka.ms/mce-reviewappid)

### Inferences
All [Estimate].

| Can be tested without approval | Needs approval first |
|---|---|
| Server list ping, handshake, offline login, compression | Joining online-mode servers |
| Configuration: registries, tags, known packs, code of conduct | Real session-server join |
| Chunks, entities, movement, combat, inventory | Signed chat with Mojang keys |
| Unsigned chat (with `enforce-secure-profile=false`) | The account's own profile, skin and cape changes |
| Resource packs, using a small local web server | Ownership check |
| Cookies and transfer between two local servers | |
| Paper with common plugins, anti-cheat and Velocity | |
| Key exchange, using known test vectors or a local mock | |

- **Safe local setup:** `server-ip=127.0.0.1`, `online-mode=false`, `enforce-secure-profile=false`, no router port forwarding, a throwaway world. The user must accept the server's EULA themselves.
- Microsoft and Xbox steps 1 to 3 can also be tested as soon as the Entra app exists. Only step 4 returns 403.
- **Keep offline mode out of the product:** put it in a separate test binary behind a build flag that release builds never set, and say so in the repository. The reported rejection text says that labelling something as testing is not enough, so a hidden switch in the real client is a risk.
- Suggested order: status ping → offline login → configuration → empty world → chunks → movement → inventory → resource packs → key-exchange vectors → apply for approval → online login → signed chat.

### Gaps
- Did not confirm on 26.4.1 that an offline server still skips encryption. A quick local test will show it.
- Unclear whether Mojang objects to a public source repository that contains a developer-only offline test tool. Horizon keeps such paths and documents them, but I could not confirm that Mojang reviewed them.
