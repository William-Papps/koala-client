# How the website is hosted

**https://koalaclient.net** is a set of plain files on Cloudflare Workers (static assets). Cloudflare serves them from its own network, so no computer of ours has to be on. There is no server, database, cookie or secret behind it.

| Part | Where it is set |
| --- | --- |
| Worker `koala-client-website`, the domain, its DNS record and certificate | `wrangler.jsonc` |
| Security headers and how long browsers keep files | `public/_headers` |
| The build, and the check that nothing private is in it | `scripts/build-static.mjs` |
| Putting it online | `.github/workflows/website.yml` |
| `www` to the main address | Cloudflare: Rules, Redirect Rules |
| `discord` to the Discord invite, rule **Discord invite**. It is a temporary redirect (302), so a new invite works at once: change the rule's Target URL | Cloudflare: Rules, Redirect Rules |
| The DNS records `www` and `discord` hold a placeholder address; the redirect answers before it is used | Cloudflare: DNS |
| No email comes from this domain: SPF, DKIM and DMARC records that refuse all of it. Change them before ever sending any | Cloudflare: DNS |
| No visitor tracking (Real user monitoring off), as the privacy page says | Cloudflare: Speed |
| `http` to `https` | Cloudflare: SSL/TLS, Edge Certificates, Always Use HTTPS |

Compression is automatic. HTML is checked for a newer version on every visit; files under `/_next/static` have a new name whenever they change, so browsers keep them for a year; pictures are kept for a day.

## Changing the site

1. Make the change on a branch and open a pull request. GitHub checks that it builds.
2. Merge it into `main`. GitHub builds it, puts it online and then visits every page.

Every push to `main` puts the site online again, also one that changes nothing in `website`, because the change log page lists all commits. A push to `main` also posts to the Discord change log. If a build fails, the site stays as it was.

On this computer:

    npm run build:static                              # the public site, in out
    npx wrangler dev                                  # look at it on http://localhost:8787
    npm run check:site -- http://localhost:8787       # visit every page and link
    npm run check:site                                # the same, on the live site

## Going back to an older version

- **At once:** Cloudflare dashboard, Workers & Pages, `koala-client-website`, Deployments, choose the older one, Rollback.
- **For good:** `git revert` the commit and push to `main`. Do this too after a dashboard rollback, or the next push brings the problem back.

## The two GitHub secrets

`CLOUDFLARE_ACCOUNT_ID` and `CLOUDFLARE_API_TOKEN`, in the repository's Settings, Secrets and variables, Actions. The token is made in Cloudflare from the template **Edit Cloudflare Workers**, limited to our account and to the zone `koalaclient.net`. To replace it: make a new one, save it in GitHub under the same name, run the workflow "Website" by hand, then delete the old one in Cloudflare. If it has an end date, the site stays online after it, but updates stop.

## Looking after it

- A failed run of "Website" on GitHub sends an email. Read which step failed.
- Next.js and Wrangler: `npm outdated` and `npm audit` once a month, on a branch.
- The domain renews at Cloudflare every year. Keep auto-renew on and the card there valid.

## The player service

It runs at `https://api.koalaclient.net`, apart from this site: see [api/README.md](../api/README.md). The site does not need it. No released game uses it yet, so its texts in the guide and on the privacy page are not online either.

## Addresses for later

Only `api.`, `cdn.`, `discord.`, `download.`, `status.` and `store.` exist. Make a DNS record only on the day its service starts: a record that points at nothing can be taken over by someone else. Never make a wildcard record.

| Address | Plan | Cost |
| --- | --- | --- |
| `api.` | **Running.** The player service, in a virtual machine of its own at home, behind Cloudflare Tunnel. Moving it to a Worker with one Durable Object would free it from the home connection, once tested that Mojang answers Cloudflare's servers | Free |
| `auth.` | Not needed yet: players sign in with Microsoft, and `api.` checks them with Mojang. Only for Koala accounts, if they ever come | Free |
| `cdn.` | **Running.** Small public files, from the folder `cdn/files`: see [cdn/README.md](../cdn/README.md). For files over 25 MB, or a launcher's updates: Cloudflare R2, which needs a subscription that bills what goes over its free amount | Free |
| `download.` | **Forwards to the site's Download page** for now: the Redirect Rule "Download page" (temporary, every path) and a placeholder DNS record. There is no release yet. For the launcher: GitHub Releases first, R2 when that isn't enough; signed files and published checksums. A launcher that updates itself needs real files at its address, so change the rule before one is built with `download.` in it | Free, except a code-signing certificate |
| `store.` | **Running,** as a coming-soon page of its own: see [store/README.md](../store/README.md). Later, real money only through a payment company's hosted checkout. Never card details on our own servers. Check Minecraft's usage rules first | Free; later a share of each sale |
| `discord.` | **Running.** A Redirect Rule to the invite link | Free |
| `status.` | **Running.** A Worker that checks the others every minute: see [status/README.md](../status/README.md) | Free |

### Rules for anything at home

- Only through Cloudflare Tunnel: it calls out, so no port is opened on the router and the home address stays hidden.
- `cloudflared` runs in the service's own virtual machine, on a network that can't reach the rest of the house. One tunnel for each environment, and each hostname goes to one port; everything else answers 404.
- Proxmox, SSH, router pages, databases and the owner's PC never get a public hostname, not even behind a login. Reach them over the home network or a private VPN.
- The player service has nothing to back up. A service that keeps data needs its backups on the other server.
- A rate limit in Cloudflare in front of every service. The free plan has one rule, used by `api.`.
- The website must keep working when everything at home is off.
