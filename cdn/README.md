# cdn.koalaclient.net

Public files for the game and other programs: pictures, cosmetics, small data files. Whatever is in `files` is served under the same path: `files/brand/logo.svg` is `https://cdn.koalaclient.net/brand/logo.svg`. Cloudflare hosts it (Worker `koala-client-cdn`, only files, no code), so it needs none of our own servers. The bare address goes to the website.

## Adding a file

Put it in `files` and push to `main`. `.github/workflows/cdn.yml` checks the folder and puts it online.

- **Everything here is public,** and stays in Git's history after it is deleted.
- **Only our own work,** or work whose licence allows it. Never anything made from Minecraft's own files.
- **Give a changed file a new name,** such as `cape-2.png`. Copies are kept for an hour in browsers and may be kept longer in programs.
- `check.mjs` allows a few file types. Programs, archives and web pages are left out on purpose.

## Cosmetics, news and switches

`files/content/` is what `koala content release` wrote in its `public/` folder: a signed list and the files it names. Copy the whole folder over the old one (nothing in it needs deleting), and push. Games find it within minutes; how it works is in `docs/content.md` of the game's source. It holds nothing secret: the key that signs it never comes here.

## Limits

25 MB for one file and 20,000 files. A stopped download starts again from the beginning: this hosting doesn't send part of a file. So **the launcher and its updates don't belong here**. They need GitHub Releases or Cloudflare R2, which needs a subscription that can cost money when its free amount is used up.

## Going back

Cloudflare dashboard, Workers & Pages, `koala-client-cdn`, Deployments, Rollback. Then `git revert` too, or the next push brings the change back.

## Cost

Free. Requests to files and their storage have no charge.
