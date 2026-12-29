// Gives and takes cosmetics by hand. Run where the service's data is, also while it runs: games hear
// of it within a second.
//
//   node api/admin.ts show <player>
//   node api/admin.ts grant <player> <cosmetic>
//   node api/admin.ts revoke <player> <cosmetic>       what was granted; an order's is `undo`'s
//   node api/admin.ts undo <source> <order>            after a refund
//   node api/admin.ts backup
//
// <player>: a UUID; with --dev also a made-up player's name. It reads the same variables as server.ts.
import { Content } from "./content.ts";
import { Cosmetics } from "./cosmetics.ts";
import { offlineUuid } from "./server.ts";

const HELP = "show <player> | grant <player> <cosmetic> | revoke <player> <cosmetic> | undo <source> <order> | backup";

export async function admin(args: string[], env = process.env): Promise<string> {
  const dev = args.includes("--dev");
  const [what, who = "", about = ""] = args.filter((a) => a !== "--dev");
  const { KOALA_CONTENT, KOALA_CONTENT_KEY, KOALA_CONTENT_CHANNEL, KOALA_API_DATA } = env;
  if (!KOALA_CONTENT || !KOALA_CONTENT_KEY || !KOALA_API_DATA) throw new Error("KOALA_CONTENT, KOALA_CONTENT_KEY and KOALA_API_DATA are needed.");
  const content = new Content(KOALA_CONTENT, KOALA_CONTENT_KEY, KOALA_CONTENT_CHANNEL);
  const cosmetics = new Cosmetics(content, KOALA_API_DATA);
  try {
    if (what === "backup") return `Kept in ${cosmetics.backUp()}`;
    if (what === "undo") return cosmetics.undo(who, about) ? "Taken back." : "There is no such paid order.";
    const plain = who.replaceAll("-", "").toLowerCase();
    const name = dev && /^\w{1,16}$/.test(who) ? who : undefined;
    const uuid = /^[0-9a-f]{32}$/.test(plain) ? plain : name ? offlineUuid(name) : null;
    if (!uuid) throw new Error(`${who} is no UUID.`);
    if (what === "show") return JSON.stringify({ ...cosmetics.me(uuid), history: cosmetics.history(uuid) }, null, 2);
    if (what === "revoke") return cosmetics.revoke(uuid, about) ? "Taken back." : "Nothing to take back.";
    if (what !== "grant") throw new Error(HELP);
    await content.look();
    if (!content.revision) throw new Error(`The released content can't be read: ${content.problem}`);
    return cosmetics.grant(uuid, about, "admin", name) ? "Given." : "They had it already.";
  } finally {
    cosmetics.close();
  }
}

if (import.meta.main) {
  admin(process.argv.slice(2)).then(console.log, (error) => {
    console.error(error instanceof Error ? error.message : error);
    process.exitCode = 1;
  });
}
