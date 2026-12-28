# Koala Client website

A Next.js site. It started from Horizon's website (MIT, see `LICENSE-HORIZON-SITE.txt`), with Horizon's name, pictures, services, benchmarks and shop taken out.

    npm install
    npm run dev      # http://localhost:3000
    npm run build

- Text for the guide: `content/docs`
- Home page: `app/page.tsx`
- Colours: the top of `app/globals.css`
- Pictures in `public` come from the client's art tool (`tools/koala-art`)

## The player service

`app/v1` tells the game which players use Koala Client, for the koala in the player list. The code is in `lib/presence.ts`, and `npm test` checks it. It keeps its list in memory, so it needs one running copy of the site (`next start`), not a static export or several copies.

The game only accepts an `https://` address. Build the game with `KOALA_PLAYERS_API=https://your-address` to connect it.

Before it goes online: set `SITE_URL`, and remove `robots` from `app/layout.tsx` if search engines should list it.
