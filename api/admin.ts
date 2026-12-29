// Gives and takes cosmetics by hand, and looks after the data. Run where the service's data is, also
// while it runs: games hear of a change within a second.
//
//   node api/admin.ts show <account>
//   node api/admin.ts grant <account> <cosmetic>
//   node api/admin.ts revoke <account> <cosmetic>      what was granted; an order's is `undo`'s
//   node api/admin.ts undo <shop> <order>              after a refund; a present stays
//   node api/admin.ts orders <account>                 what they paid for, and what was given to them
//   node api/admin.ts case <shop> <order>              one order's whole story, and the payer's others
//   node api/admin.ts settle <shop> <order> <what> <why>   what: refund | dispute | won | lost | fraud | clear | reinstate
//                                                      --take-present with fraud: also from who got it
//   node api/admin.ts backup                           makes a checked copy now
//   node api/admin.ts check [file]                     reads a copy (the newest) from end to end
//   node api/admin.ts send > file                      makes a copy and writes it out
//   node api/admin.ts restore <file>, or - to read it  the service must be stopped
//
// <account>: a UUID, as names change hands; with --dev also a made-up player's name. It reads the same
// variables as server.ts; only `grant` needs the content, and `check <file>` needs none.
import { createWriteStream, readFileSync, rmSync } from "node:fs";
import { join } from "node:path";
import { pipeline } from "node:stream/promises";
import { backUp, check, copies, restore } from "./backup.ts";
import { Content } from "./content.ts";
import { Cosmetics } from "./cosmetics.ts";
import { Database } from "./database.ts";
import { Disputes, type Event } from "./disputes.ts";
import { offlineUuid } from "./server.ts";

const HELP = "show <account> | grant <account> <cosmetic> | revoke <account> <cosmetic> | undo <shop> <order> | orders <account> | case <shop> <order> | settle <shop> <order> <what> <why> | backup | check [file] | send | restore <file>";
const says = (n: { players: number; owned: number; orders: number }) => `${n.players} players, ${n.owned} owned cosmetics, ${n.orders} orders`;

export async function admin(args: string[], env = process.env): Promise<string | Buffer> {
  const dev = args.includes("--dev");
  const takePresent = args.includes("--take-present");
  const [what, who = "", about = "", event = "", ...why] = args.filter((a) => a !== "--dev" && a !== "--take-present");
  const { KOALA_CONTENT, KOALA_CONTENT_KEY, KOALA_CONTENT_CHANNEL, KOALA_API_DATA: data } = env;
  if (what === "check" && who) return `In order: ${says(check(who))}`;
  if (!data) throw new Error("KOALA_API_DATA is needed.");
  if (what === "check") {
    const newest = copies(data).at(-1);
    if (!newest) throw new Error("There is no copy yet.");
    return `${newest} is in order: ${says(check(newest))}`;
  }
  if (what === "backup") return `Kept in ${backUp(data)}`;
  if (what === "send") return readFileSync(backUp(data));
  if (what === "restore") {
    if (!who) throw new Error(HELP);
    const incoming = join(data, "incoming.db");
    try {
      if (who === "-") await pipeline(process.stdin, createWriteStream(incoming, { mode: 0o600 }));
      const done = restore(who === "-" ? incoming : who, data);
      return `Restored: ${says(done)}. ${done.before ? `What was there: ${done.before}` : "There was nothing before."}`;
    } finally {
      if (who === "-") rmSync(incoming, { force: true });
    }
  }
  if (!["show", "grant", "revoke", "undo", "orders", "case", "settle"].includes(what)) throw new Error(HELP);

  if (!KOALA_CONTENT || !KOALA_CONTENT_KEY) throw new Error("KOALA_CONTENT and KOALA_CONTENT_KEY are needed.");
  const content = new Content(KOALA_CONTENT, KOALA_CONTENT_KEY, KOALA_CONTENT_CHANNEL);
  const db = new Database(data);
  try {
    // With it, what is taken back also comes off.
    const cosmetics = new Cosmetics(content, db);
    const { ownership } = cosmetics;
    const disputes = new Disputes(db, ownership);
    if (what === "case") return JSON.stringify(disputes.story(who, about), null, 2);
    if (what === "settle") return disputes.settle(who, about, event as Event, { who: "admin", note: why.join(" "), takePresent }) ? "Written down." : "Nothing changed: that was so already.";
    if (what === "undo") return disputes.settle(who, about, "refund") ? "Taken back, or left with who got it as a present." : "There is no such paid order.";
    const plain = who.replaceAll("-", "").toLowerCase();
    const name = dev && /^\w{1,16}$/.test(who) ? who : undefined;
    const uuid = /^[0-9a-f]{32}$/.test(plain) ? plain : name ? offlineUuid(name) : null;
    if (!uuid) throw new Error(`${who} is no UUID.`);
    if (what === "show") return JSON.stringify({ ...cosmetics.me(uuid), history: ownership.history(uuid) }, null, 2);
    if (what === "orders") return JSON.stringify({ onHold: disputes.onHold(uuid), ...disputes.orders(uuid) }, null, 2);
    if (what === "revoke") return ownership.revoke(uuid, about) ? "Taken back." : "Nothing to take back.";
    await content.look();
    if (!content.revision) throw new Error(`The released content can't be read: ${content.problem}`);
    return ownership.grant(uuid, about, "admin", name) ? "Given." : "They had it already.";
  } finally {
    db.close();
  }
}

if (import.meta.main) {
  admin(process.argv.slice(2)).then(
    (said) => (typeof said === "string" ? console.log(said) : process.stdout.write(said)),
    (error) => {
      console.error(error instanceof Error ? error.message : error);
      process.exitCode = 1;
    },
  );
}
