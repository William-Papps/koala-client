/** Tells a Discord channel when a service goes down or comes back. The webhook is a secret at Cloudflare, never in here. */
import { SERVICES } from "./services.js";

const PAGE = "https://status.koalaclient.net";
const nameOf = (id) => SERVICES.find((s) => s.id === id)?.name ?? id;
/** Discord shows it in each reader's own time. */
const clock = (time) => `<t:${Math.floor(time / 1000)}:t>`;

export function length(ms) {
  const min = Math.max(1, Math.round(ms / 60_000));
  if (min < 60) return `${min} min`;
  const h = Math.floor(min / 60);
  return h < 24 ? `${h} h ${min % 60} min` : `${Math.floor(h / 24)} d ${h % 24} h`;
}

/** `news` comes from history.js. */
export function message(news) {
  const lines = news.map((n) => {
    if (n.id === "hello") return "✅ **Alerts are on.** This channel hears when a Koala Client service goes down or comes back.";
    if (n.text) return n.text;
    if (n.down) return `🔴 **${nameOf(n.id)} is down** since ${clock(n.start)}.`;
    return `🟢 **${nameOf(n.id)} works again.** It was down for ${length(n.end - n.start)}.`;
  });
  return [...lines, PAGE].join("\n");
}

/** True only when Discord took the message. Never logs the webhook: whoever has it can post. */
export async function send(webhook, news, post = fetch) {
  if (!/^https:\/\/discord\.com\/api\/webhooks\/\d+\/[\w-]+$/.test(webhook)) {
    console.error("DISCORD_WEBHOOK isn't a Discord webhook address.");
    return false;
  }
  try {
    const res = await post(`${webhook}?wait=true`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      // 4: no preview of the link. No mentions, whatever the text says.
      body: JSON.stringify({ content: message(news), flags: 4, allowed_mentions: { parse: [] } }),
      signal: AbortSignal.timeout(10_000),
    });
    await res.body?.cancel();
    if (!res.ok) console.error(`Discord refused the alert: ${res.status}`);
    return res.ok;
  } catch {
    console.error("Discord didn't answer.");
    return false;
  }
}
