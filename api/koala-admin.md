# koala-admin: Leaves, cosmetics, the beta reward and the store

## The easy way: the window

Double-click **Koala Admin** on the desktop. It has everything most days need:

- **Players**: type a Minecraft name, or click someone. Give or take Leaves, give or take back a cosmetic, make
  someone a beta player, and undo a line of the history.
- **Store**: start or stop selling something.
- **Activity**: what was changed, when and why, and whether all balances add up.

Every change is shown first (who, before, after) and happens at "Yes, do it", once. The window is for this
computer only: it listens on 127.0.0.1, needs a word that is new at each start, and ends when it is closed. It
works on the test store; the real one isn't online yet. The test store needn't be running.

To put it on the desktop (again): `powershell -ExecutionPolicy Bypass -File api\koala-admin-shortcut.ps1`

If it doesn't open, `node api\koala-admin-app.ts` in a terminal says why. The commands below do the same and more.

The administrator's tool. Nothing of it is in the game, the launcher or the website, and it holds no key and no password.

In PowerShell, in the folder `koala-leaves`:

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
| `beta grant <player>`, `beta revoke <player>`, `beta list` | who may take the free Koala Buddy |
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

Leave that window open. In another one, in `koala-leaves`, open the store and load an account:

```powershell
.\api\koala-admin.cmd --env development store enable koala_buddy --reason "testing"
```

```powershell
.\api\koala-admin.cmd --env development leaves grant NAME 100000 --reason "testing the store"
```

## For the real service, later

Nothing of this is switched on there. It needs, in this order and each with the owner's yes: the content key and the first content
release (`docs/content.md` of the game), this version of the service, `KOALA_ADMINS=<your name on that machine>` in
`/etc/koala-api.env`, and `store enable`. The way over SSH has been written but never run against the real machine.
