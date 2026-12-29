# api.koalaclient.net

The player service: which of the players near you use Koala Client, and who owns and wears which cosmetics. This folder runs it and puts it on the internet.

    game -> Cloudflare (HTTPS, request limit) -> tunnel -> cloudflared -> 127.0.0.1:8788

It runs in a virtual machine of its own, `koala-api`, on the Proxmox server at home (1 core, 1 GB, 10 GB, Debian 13). The machine calls Cloudflare, never the other way round, so no port is open on the router. Its firewall lets in SSH from the home network only, and lets nothing out to the home network except questions to its name server.

A restart forgets who is playing; games sign in again by themselves. Names, ids and addresses are not logged.

## Its parts

| File | What it does | Keeps |
| --- | --- | --- |
| `website/lib/presence.ts` | sign-in through Mojang, and who plays Koala now | memory only |
| `disputes.ts` | what happens to an order later: refunds, chargebacks, fraud, and putting mistakes right | `koala.db` |
| `ownership.ts` | which account owns which cosmetic; grants, orders, presents, refunds | `koala.db` |
| `cosmetics.ts` | what each player wears, and telling games of a change | `koala.db` |
| `content.ts` | the released catalogue and files, from a signed list | nothing |
| `database.ts`, `backup.ts` | the data file, its copies, putting one back | |
| `server.ts`, `admin.ts` | the internet's side, the administrator's side | |

Without `KOALA_CONTENT` and `KOALA_CONTENT_KEY` (in `/etc/koala-api.env` on the machine) only presence runs.

## Who owns what

- **An account is its Minecraft UUID, as Mojang confirmed it.** Names are only shown. A new name, computer or installation changes nothing; another account is another inventory.
- **One record for each account and cosmetic.** The database refuses a second one, and refuses to move one.
- **No request of a player gives, takes or moves anything.** Only `admin.ts` does today:

      sh /srv/koala-api/app/api/deploy/release.sh admin grant <UUID> <cosmetic>

- **The same order twice gives once.** An order for what is owned already is kept as `duplicate`: the shop owes that money back. A shop asks `missing` before it sells.
- **A refund takes back what that order gave,** unless it was also granted or bought otherwise. **A present stays with who got it,** also when its giver has their money back. Whoever sells presents has to settle that with the giver.
- **A refund is not fraud.** `disputes.ts` keeps them apart: a refund in good faith has no consequences, an open chargeback only stops the payer from buying more, and only an administrator can call something fraud, with a reason. Nothing is ever held against who got a present. Every step stays in a history that can't be changed. `admin.ts case SHOP ORDER` shows it whole, with the payer's other orders and presents.

For later: a payment provider's checked message calls `fulfil`, and `settle` for what comes after. A wallet puts its own table beside these and takes its Credits and calls `fulfil` inside one `Database.whole`, so both happen or neither. Nothing here handles money, and no shop is connected.

## Switching accounts in the game

Each account signs in for itself and gets a session of its own, bound to its UUID. `/v1/auth/finish` also says the `uuid` and `name` that Mojang confirmed, so that a game can check it got the account it asked for. Before a switch the game says `{"listed": false}` to `/v1/presence` with the old session; without that the old account is shown as playing for up to 12 minutes.

## Copies

The service makes a checked copy each day and keeps 7, on its own machine (`/var/lib/koala-api/backup`). That doesn't help when the machine or the server is lost, so fetch one onto another computer:

    powershell -File api\deploy\deploy.ps1 -Backup             # to "Koala backups" in your user folder, the last 60
    powershell -File api\deploy\deploy.ps1 -Restore <file>     # puts one back

They hold UUIDs, names and orders: keep them private. Restoring reads the file from end to end first, stops the service for a moment, and keeps what was there as `before-restore-...db` in the data folder.

## Everyday

    powershell -File api\deploy\deploy.ps1              # test, upload, switch; goes back by itself if it doesn't answer
    powershell -File api\deploy\deploy.ps1 -Status      # what runs, and its last log lines
    powershell -File api\deploy\deploy.ps1 -Rollback    # the release before

`https://api.koalaclient.net/healthz` answers `{"ok":true}` when all of it works. https://status.koalaclient.net checks it every minute, but tells nobody by itself.

The machine updates Debian, Node.js and cloudflared by itself and restarts at 04:30 UTC when an update needs it.

## When it is down

The website goes on working, and so does the game, without the marks beside names.

1. `-Status`. Both services should say `active`.
2. No answer at all: is the server on, and the home internet? Start `koala-api` in Proxmox.
3. To take it off the internet at once: `sudo systemctl disable --now koala-tunnel` on the machine.

## Making it again from nothing

1. In the Proxmox host's shell: `sh proxmox-create-vm.sh "<SSH public key>"`. It prints the address.
2. Write `api/deploy/target.local` (not in git): `server=<address>` and `key=<path of the SSH private key>`.
3. `deploy.ps1 -Setup`, then `deploy.ps1`.
4. In Cloudflare, delete the old tunnel `koala-api` and the DNS record `api`, if they are there.
5. On the machine: `sh connect-tunnel.sh`. The owner opens the address it prints and allows it. That broad permission is deleted from the machine right after; what stays runs this one tunnel only.

## Set by hand in Cloudflare

Security, Security rules: **Player service: 50 requests per 10 seconds**. Paths that start with `/v1/`, for each internet address, then blocked for 10 seconds. The free plan has this one rule and no other periods.
