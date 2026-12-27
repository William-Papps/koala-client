# The client

Open **Koala Client** from the Start menu. That opens the launcher: press **Play**, or go straight into a world. Singleplayer works. Normal servers need a Microsoft sign-in, which needs Mojang's approval first (see below).

| Where | What |
| --- | --- |
| `%LOCALAPPDATA%\Programs\Koala Client` | The launcher, the game and its game files |
| `%APPDATA%\koala-client` | Your worlds, settings and screenshots |
| `koala-client-source.zip` | All the source code |
| `install.ps1`, `uninstall.ps1` | What the install did, and how to undo it |

## The launcher

- **Play** starts the game. **Continue** opens your last world.
- **Worlds** lists your worlds. You can play one, back it up or open its folder. Backups go to `%APPDATA%\koala-client\backups`.
- **Mods** lists your mods. **Add mod (.jar)** carries over a Java mod's blocks, items and recipes where it can, and says what is left out. Java code doesn't run. Removed mods are moved to `%APPDATA%\koala-client\removed-mods`.
- **Settings** has the colour theme, your folders and whether the launcher closes when the game opens.
- It has no updater, news, shop or tracking. It only goes online to sign you in, once sign-in is set up.

To remove everything, use Windows **Settings > Apps > Installed apps**. Your worlds and settings stay.

## Good to know

- On from the start: FPS, CPS, keystrokes, ping, coordinates, armour, potion timers and zoom. FPS isn't capped, and VSync is off for less input delay.
- It joins Minecraft 26.3 worlds only.

## Signing in with Microsoft

Under **Settings**, press **Sign in**. Your browser opens Microsoft's page, you choose the account that owns Minecraft: Java Edition, and Koala carries on by itself. If the browser can't get back to Koala, use **Use a code instead**.

**Mojang has to approve the app first.** Until they do, sign-in stops at the last step and says so. Ask at https://aka.ms/mce-reviewappid with Koala's application (client) ID, `63a2a2e6-8c41-49a3-81b1-cd1e4d776a21`. That ID isn't a secret.

The app in Microsoft's Azure portal needs these two settings, and has both now. Leave them as they are:

- **Allow public client flows** is **Yes**
- `http://localhost` is one of its redirect addresses

Never use another launcher's ID, including Horizon's.

## If you share it

- Wait until sign-in works. The launcher on this PC was built with `KOALA_OWN_PC`, which lets you play singleplayer without checking who owns Minecraft. A launcher built without it won't start the game until someone signs in with an account that owns Minecraft, so share only that kind. The game itself can still be opened directly without the check, which has to change before you share it.
- Never share the `resources` folder. It is made from Mojang's files.
- Keep `LICENSE` and `THIRD_PARTY_NOTICES.md` with every copy.
- Give it away for free, or get Mojang's written permission before you charge for it.
