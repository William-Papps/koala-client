/**
 * What our own machines say about themselves: how full their disks are, and whether the backup went
 * well. Each signs with a key of its own that never leaves it, so nobody else can say "all is well".
 * Only alerts come of it. The public page shows none of this.
 */

/** public: the machine's Ed25519 key, base64. quiet: after how many minutes silence is news. backup: hours a good one may be old. */
export const HOSTS = {
  // "koala-api": { public: "...", quiet: 60 },
  // "koala-vault": { public: "...", quiet: 60, backup: 26 },
};
const STEPS = [70, 80, 90];
/** A disk has to fall this far below a step before that step is over: no message each time it goes to and fro. */
const BACK = 3;
const MARK = ["🟢", "🟡", "🟠", "🔴"];
const bytes = (text) => Uint8Array.from(atob(text), (c) => c.charCodeAt(0));
/** Text of a machine, made harmless for a message. */
const plain = (text) => String(text ?? "").replace(/[^\w .,:;/%()'-]/g, " ").slice(0, 200);

/** The report in `request`, or null when it isn't right in every way. */
export async function accept(request, hosts, now) {
  try {
    const text = await request.text();
    if (text.length > 4000) return null;
    const said = JSON.parse(text);
    const host = Object.hasOwn(hosts, said.host) ? hosts[said.host] : null;
    if (!host || !Number.isSafeInteger(said.at) || Math.abs(now - said.at) > 10 * 60_000) return null;
    const key = await crypto.subtle.importKey("raw", bytes(host.public), "Ed25519", false, ["verify"]);
    if (!(await crypto.subtle.verify("Ed25519", key, bytes(request.headers.get("x-koala-signature") ?? ""), new TextEncoder().encode(text)))) return null;
    const disks = said.disks;
    if (!Array.isArray(disks) || disks.length > 8 || !disks.every((d) => typeof d.name === "string" && d.used >= 0 && d.used <= 100)) return null;
    return said;
  } catch {
    return null;
  }
}

/** False for one that was sent before: somebody repeats an old "all is well". */
export function keep(sql, said, now) {
  const last = sql("SELECT body FROM report WHERE host = ?", said.host)[0];
  if (last && JSON.parse(last.body).at >= said.at) return false;
  sql("INSERT OR REPLACE INTO report VALUES (?, ?, ?)", said.host, now, JSON.stringify(said));
  return true;
}

/** What changed since the channel last heard, in the form that `told` takes. */
export function trouble(sql, hosts, now) {
  const news = [];
  const told = (id) => sql("SELECT down FROM told WHERE service = ?", id)[0]?.down ?? 0;
  const say = (id, level, text) => {
    if (level !== told(id)) news.push({ id, down: level, text });
  };
  for (const [name, host] of Object.entries(hosts)) {
    const row = sql("SELECT at, body FROM report WHERE host = ?", name)[0];
    // Not set up yet.
    if (!row) continue;
    const silent = now - row.at > host.quiet * 60_000;
    say(`silent ${name}`, silent ? 1 : 0, silent ? `🔴 **${name} has gone quiet.** Its last report was <t:${Math.floor(row.at / 1000)}:R>.` : `🟢 **${name} reports again.**`);
    const said = JSON.parse(row.body);
    for (const disk of said.disks) {
      const id = `disk ${name} ${plain(disk.name)}`;
      const before = told(id);
      let level = STEPS.filter((s) => disk.used >= s).length;
      if (level < before && disk.used > STEPS[before - 1] - BACK) level = before;
      const full = `${plain(disk.name)} on ${name} is ${Math.floor(disk.used)}% full`;
      say(id, level, level > before ? `${MARK[level]} **${full}.**${level === 3 ? " It needs space now." : ""}` : `${MARK[level]} ${full}: less than before.`);
    }
    if (host.backup) {
      const { good = 0, problem = "" } = said.backup ?? {};
      const old = now - good > host.backup * 3600_000;
      const bad = old || Boolean(problem);
      const when = good ? `The last good one was <t:${Math.floor(good / 1000)}:R>.` : "There was no good one yet.";
      say(`backup ${name}`, bad ? 1 : 0, bad ? `🔴 **The backup needs a look.** ${problem ? `${plain(problem)}. ` : ""}${when}` : "🟢 **Backups are in order again.**");
    }
  }
  return news;
}
