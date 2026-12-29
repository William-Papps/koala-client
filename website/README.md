# Koala Client website

A Next.js site. It started from Horizon's website (MIT, see `LICENSE-HORIZON-SITE.txt`), with Horizon's name, pictures, services, benchmarks and shop taken out.

    npm install
    npm run dev      # http://localhost:3000
    npm run build

- Text for the guide: `content/docs`
- Home page: `app/page.tsx`
- Colours: the top of `app/globals.css`
- Pictures in `public` come from the client's art tool (`tools/koala-art`)

The site is online at https://koalaclient.net. How it is hosted, updated and rolled back is in [HOSTING.md](HOSTING.md). Remove `robots` from `app/layout.tsx` when search engines should list it.
