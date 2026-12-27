# Koala Client website

A Next.js site. It started from Horizon's website (MIT, see `LICENSE-HORIZON-SITE.txt`), with Horizon's name, pictures, services, benchmarks and shop taken out.

    npm install
    npm run dev      # http://localhost:3000
    npm run build

- Text for the guide: `content/docs`
- Home page: `app/page.tsx`
- Colours: the top of `app/globals.css`
- Pictures in `public` come from the client's art tool (`tools/koala-art`)

Before it goes online: set `SITE_URL`, and remove `robots` from `app/layout.tsx` if search engines should list it.
