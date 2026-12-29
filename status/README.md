# status.koalaclient.net

Shows whether the website, the player service and the Discord link work. A small Worker at Cloudflare (`koala-client-status`) checks each one every minute, the way a visitor reaches it, and keeps 90 days of results. It doesn't use our own servers, so it stays up when they are down. It does need Cloudflare, as the website does.

- One failed check counts in the percentage. Two in a row are an outage, dated from the first.
- If the checks themselves stop for 5 minutes, the page says so and calls nothing "working".
- It keeps nothing about visitors.
- What is checked is in `services.js`. A new service is one line there.
- A Discord channel hears when a service goes down (after two failed checks) and when it is back. If Discord doesn't take a message, it is tried again every minute. If the checks themselves stop, nothing is sent.

## Discord alerts

The channel's webhook address is a secret named `DISCORD_WEBHOOK` in the Worker's settings at Cloudflare (Settings, Variables and Secrets, type **Secret**). Whoever has it can post in the channel, so it never goes in this repository or a chat. Without it, nothing is sent. The first message, "Alerts are on", comes within about two minutes of saving it, once only.

To stop the alerts, delete the secret. If the address leaks, delete the webhook in Discord, make a new one and replace the secret.

## Changing it

A push to `main` that changes this folder puts it online (`.github/workflows/status.yml`). On this computer, from `website`:

    node --test ../status/status.test.js
    npx wrangler dev --test-scheduled --config ../status/wrangler.jsonc

Opening `/__scheduled?cron=*+*+*+*+*` there runs one check.

To go back: Cloudflare dashboard, Workers & Pages, `koala-client-status`, Deployments, Rollback. The history stays.

## Making it again from nothing

Cloudflare refuses a Worker with a schedule until the account has a `workers.dev` name. Opening Workers & Pages in the dashboard once makes it; nothing is published there. The first check can take 15 minutes to come after the first publishing.

## Cost

Free. The free plan's daily limits are far above what it uses. If one is reached, checks or the page fail until midnight UTC; nothing is charged. Deleting the Worker deletes the history.
