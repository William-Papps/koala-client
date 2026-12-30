# koala-admin: Leaves, cosmetics, the beta reward and the store

## The easy way: the window

Double-click **Koala Admin** on the desktop. It has everything most days need:

- **Players**: type a Minecraft name, or click someone. Give the beta's Koala Buddy, give or take back a cosmetic.
- **Store**: what there is, and whether it is for sale.
- **Activity**: what was changed, when and why, and whether all balances add up.

The button at the top right says whose data it is: **Real players** (green), or **Test store** (pink), which also has Leaves to play with and
reaches nobody. Every change is shown first and happens at "Yes, do it", once. The window listens on 127.0.0.1 only, needs a word that is
new at each start, and ends when it is closed.

To put it on the desktop (again): `powershell -ExecutionPolicy Bypass -File api\koala-admin-shortcut.ps1`

If it doesn't open, `node api\koala-admin-app.ts` in a terminal says why. The commands below do the same and more.

## Koala Buddy for a beta player

One for each Minecraft account and one for each Discord account, for good. The service keeps count, not Discord.

1. The player's ticket has their Minecraft name, and the **claim code** from their launcher (Wardrobe, "Beta claim code"). Only somebody who has started
   Koala Client and is signed in with that very account can see it. Never ask for a password, a sign-in code or a file.
2. In Discord, right-click the player, **Copy User ID** (Settings, Advanced, Developer Mode makes that appear).
3. Koala Admin, **Real players**, find the Minecraft name. "This player had it already" or a date means: no second one.
4. Fill in the Discord user ID, the ticket's name and the code, press **Give Koala Buddy**, look at what is shown, **Yes, do it**.
5. The page now says when and for which ticket. The player sees it within a minute in the launcher's Wardrobe, without a restart.

| It says | Do |
| --- | --- |
| The claim code isn't this Minecraft account's | Ask which account is signed in in the launcher, and for the code again |
| This Discord user, or this Minecraft account, had it already | Explain it kindly; the ticket it names has the details |
| You don't know whether it worked | Do it again: the same claim twice is one |
| It went to the wrong player | Their page, "It was a mistake: take it back", with a reason. Then both accounts may have one again. The history keeps it |

The same in PowerShell:

```powershell
.\api\koala-admin.cmd --env production beta award NAME --discord 123456789012345678 --ticket ticket-0012-buddy --code KOALA-XXXX-XXXX
```

```powershell
.\api\koala-admin.cmd --env production beta check NAME
```

```powershell
.\api\koala-admin.cmd --env production beta undo NAME --reason "the wrong player"
```

`beta check` also takes a Discord user ID, and `beta list` shows all of them.

## The commands

The administrator's tool. Nothing of it is in the game, the launcher or the website, and it holds no key and no password.

In PowerShell, in this repository's folder:

```powershell
.\api\koala-admin.cmd help
```

Every command names which data it means:

| | What it is | Who can |
| --- | --- | --- |
| `--env development` | the private test store on this computer (`koala-dev\staging`). Its Leaves are worth nothing and reach no player | whoever uses this Windows account |
| `--env production` | the real service. It goes over SSH to its machine | who has the machine's key **and** is named in `KOALA_ADMINS` there |

The two can't be mixed up: the data itself carries a mark, and a tool or service for one refuses the other's.

## What a change looks like

```powershell
.\api\koala-admin.cmd --env development leaves grant NAME 500 --reason "a prize"
```

1. It asks Mojang who has that name now, and tries the change on a copy of the data.
2. It shows the account (name **and** UUID) and what would happen.
3. It asks. Type `yes` (for the real data: `production`). Anything else stops, and nothing was done.
4. It does it for the account it showed, and no other, even if the name moved in between.

Every change needs a `--reason`. Who did it, when and why goes in a record that can't be changed or deleted.

## Commands

| | |
| --- | --- |
| `player inspect <player>` | who it is, their Leaves, cosmetics, rewards and last transactions |
| `leaves balance <player>` | |
| `leaves grant <player> <amount>`, `leaves remove <player> <amount>` | a wallet never goes below 0 |
| `inventory <player>` | what they own, why, and what they wear |
| `cosmetic grant <player> <item>`, `cosmetic revoke <player> <item>` | |
| `transactions <player>`, `transaction <id>` | |
| `reverse <id>` | gives a purchase's Leaves back and takes the item, or takes a grant back. Once each. A gift stays with who got it |
| `beta award <player>`, `beta check <player or Discord ID>`, `beta undo <player>`, `beta list` | the free Koala Buddy, for a Discord ticket (above) |
| `beta grant <player>`, `beta revoke <player>` | they may take it themselves; for test data |
| `beta import <file>` | a reviewed list, one name or UUID a line; `#` starts a remark. One wrong line and nobody is added |
| `store list`, `store enable <item>`, `store disable <item>` | nothing is for sale before it is enabled, and only an item whose model is really there can be |
| `audit` | what administrators did lately |
| `reconcile` | checks that every balance, order and cosmetic adds up. The service does this each day too |

`<player>` is a Minecraft name or a UUID.

| Option | |
| --- | --- |
| `--dry-run` | shows what would happen and stops there |
| `--again` | the same grant to the same player within ten minutes is refused as a slip; this says it is meant |
| `--key NAME` | a name for this change: sent again with the same one, it is done once |
| `--json` | answers for programs |
| `--yes` | doesn't ask, for scripts |

## The test store

It has to run once before the tool has data to work on. From `koala-dev`:

```powershell
.\staging\staging.cmd start
```

Leave that window open. In another one, in this repository's folder, open the store and load an account:

```powershell
.\api\koala-admin.cmd --env development store enable koala_buddy --reason "testing"
```

```powershell
.\api\koala-admin.cmd --env development leaves grant NAME 100000 --reason "testing the store"
```

## The real service

It takes `koala-admin` over SSH, with the key named in `api/deploy/target.local`, from whoever `KOALA_ADMINS` in `/etc/koala-api.env` on the machine names
(`<Windows user>@<computer>`). The store stays closed there: no product has a price, so `store enable` refuses.
