# api.koalaclient.net

The player service, and how it gets on the internet:

- which of the players near you use Koala Client: `website/lib/presence.ts`
- who owns and wears which cosmetics: `cosmetics.ts`. Which cosmetics there are, it reads from the signed list on the content server: `content.ts`

`server.ts` answers the game, `admin.ts` gives and takes cosmetics by hand.

    game -> Cloudflare (HTTPS, request limit) -> tunnel -> cloudflared -> 127.0.0.1:8788

It runs in a virtual machine of its own, `koala-api`, on the Proxmox server at home (1 core, 1 GB, 10 GB, Debian 13). The machine calls Cloudflare, never the other way round, so no port is open on the router. Its firewall lets in SSH from the home network only, and lets nothing out to the home network except questions to its name server.

Who is playing is kept in memory only: a restart forgets it, and games sign in again by themselves. Names, ids and addresses are not logged.

Who owns and wears what is in `/var/lib/koala-api` (SQLite), with a copy of each of the last 14 days in `backup/` beside it. Those copies are on the same disk: copy one to somewhere else now and then, always once something has been sold.

## Cosmetics

They are off until the machine is told where the content is. In `/etc/koala-api.env`:

    KOALA_CONTENT=https://cdn.koalaclient.net/content
    KOALA_CONTENT_KEY=<the public key it is signed with>

then `sudo systemctl restart koala-api`. `https://api.koalaclient.net/v1/health` then says the number of the newest release it knows. It looks for a new one every minute, and tells the games that are running.

By hand, on the machine:

    sh /srv/koala-api/release.sh admin show <player's UUID>
    sh /srv/koala-api/release.sh admin grant <player's UUID> <cosmetic>
    sh /srv/koala-api/release.sh admin revoke <player's UUID> <cosmetic>
    sh /srv/koala-api/release.sh admin backup

Everything given or taken is kept with its time and where it came from (`show` lists it). Nothing can be bought: `fulfil` and `undo` in `cosmetics.ts` are ready for a payment provider's orders, and nothing calls them.

### On your own computer

    KOALA_CONTENT=<a content folder's public> KOALA_CONTENT_KEY=<public key> KOALA_CONTENT_CHANNEL=test KOALA_API_DATA=<empty folder> KOALA_DEV_KEY=<any word> node api/server.ts 8788 --dev

`--dev` lets anyone who knows the word be any made-up player, and serves the content folder under `/content/`. It refuses to run as a service. The game takes it with `KOALA_API` and `KOALA_CONTENT_URL`; `docs/content.md` of the game's source says how.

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
