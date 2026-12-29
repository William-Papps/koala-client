# store.koalaclient.net

The store's own small site, at Cloudflare (Worker `koala-client-store`). Today it is one coming-soon page: only files, no scripts, no forms, no accounts, nothing for sale. It is published apart from the main site, so neither can break the other.

- `site/`: the page. The logo, the koala and the fonts come from `../website/public`, so there is one copy of each.
- `build.mjs`: puts it together in `out/` and checks it.

## Changing it

A push to `main` that changes this folder puts it online (`.github/workflows/store.yml`). On this computer:

    node store/build.mjs
    cd website && npx wrangler dev --config ../store/wrangler.jsonc

To go back: Cloudflare dashboard, Workers & Pages, `koala-client-store`, Deployments, Rollback, then `git revert`.

## Rules for what comes later

- **No card or bank details, ever.** Real money goes only through a merchant of record's own hosted checkout. No payment form, card field or payment key belongs in this folder.
- **This site only shows things.** Balances, ownership and prices are decided by the backend that the website, the launcher and the game share, never by a page.
- **Nothing made up:** no invented items, prices or dates on a public page.
- Looks only, no random boxes: the page promises it.

## Cost

Free. Nothing here can charge anything.
