# api.koalaclient.net

The player service: which of the players near you use Koala Client. What it does is in `website/lib/presence.ts`; this folder runs it and puts it on the internet.

    game -> Cloudflare (HTTPS, request limit) -> tunnel -> cloudflared -> 127.0.0.1:8788

It runs in a virtual machine of its own, `koala-api`, on the Proxmox server at home (1 core, 1 GB, 10 GB, Debian 13). The machine calls Cloudflare, never the other way round, so no port is open on the router. Its firewall lets in SSH from the home network only, and lets nothing out to the home network except questions to its name server.

Everything is kept in memory. A restart forgets who is playing; games sign in again by themselves. There is nothing to back up, and names, ids and addresses are not logged.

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
