// The administrator's tool for Leaves, cosmetics, the beta reward and the store.
//
//   koala-admin --env development player inspect <player>
//   koala-admin --env development leaves grant <player> 500 --reason "a prize"
//
// `koala-admin help` lists all of it, and api/koala-admin.md is the guide. It has no key or password
// in it, and nothing of it is in the game: it works where the service's data is. For `development` that
// is a folder of this computer. For `production` it goes over SSH to the service's machine, with the
// key that only an administrator has, and there KOALA_ADMINS must name them too.
//
// Whatever changes something is first tried on a copy of the data and shown, with the account it means;
// then it asks, and only then does it, for that account and no other.
import { spawnSync } from "node:child_process";
import { randomUUID } from "node:crypto";
import { existsSync, mkdtempSync, readFileSync, rmSync } from "node:fs";
import { hostname, tmpdir, userInfo } from "node:os";
import { dirname, join, resolve } from "node:path";
import { createInterface } from "node:readline/promises";
import { DatabaseSync } from "node:sqlite";
import { Content } from "./content.ts";
import { Cosmetics } from "./cosmetics.ts";
import { Database, ENVIRONMENTS, type Environment, FILE, type Row } from "./database.ts";
import { NAME, Names } from "./names.ts";
import { Refused } from "./ownership.ts";
import { REWARDS } from "./rewards.ts";
import { Shop } from "./shop.ts";
import type { Line } from "./wallet.ts";

export const HELP = `koala-admin --env development|production <command>

Look:
  player list                        everyone the service knows, the newest first
  player inspect <player>            who it is, their Leaves, cosmetics and rewards
  leaves balance <player>
  inventory <player>                 what they own, why, and what they wear
  transactions <player>              every change of their Leaves
  transaction <id>                   one of them, with its order
  store list                         what is for sale
  beta list                          who may have the beta reward, and who took it
  beta check <player or Discord id>  whether they had it, when, from whom and for which ticket
  audit                              what administrators did lately
  reconcile                          checks that every balance, order and cosmetic adds up

Change (each needs --reason "why"):
  leaves grant <player> <amount>
  leaves remove <player> <amount>
  cosmetic grant <player> <item>     a product's name gives all of its parts
  cosmetic revoke <player> <item>    a grant or reward; for a purchase, reverse its transaction
  beta award <player> --discord <user id> --ticket <name> --code <claim code>
                                     gives Koala Buddy now, once for each Minecraft and Discord account
  beta undo <player>                 takes a mistaken award back; both accounts may have it again
  beta grant <player>                they may take it themselves (test data only)
  beta revoke <player>               while they haven't taken it
  beta import <file>                 one player a line; # starts a remark (test data only)
  store enable <item>
  store disable <item>
  reverse <transaction>              gives Leaves back or takes a grant back, once

<player>: a Minecraft name, or a UUID.
  --dry-run   shows what would happen, and stops there
  --yes       doesn't ask (for scripts)
  --json      answers for programs
  --again     the same grant once more within ten minutes, on purpose
  --key NAME  a name for this change: with the same one it happens once`;

const LOOKS = ["player list", "player inspect", "leaves balance", "inventory", "transactions", "transaction", "store list", "beta list", "beta check", "audit", "reconcile"];
const CHANGES = ["leaves grant", "leaves remove", "cosmetic grant", "cosmetic revoke", "beta award", "beta undo", "beta grant", "beta revoke", "beta import", "store enable", "store disable", "reverse"];
const FLAGS = ["dry-run", "yes", "json", "again"];
const VALUES = ["env", "reason", "key", "expect", "operator", "discord", "ticket", "code"];
const TWICE_MS = 10 * 60_000;

type Asked = { command: string; args: string[]; flags: Set<string>; values: Record<string, string> };
/** `text` for people, `data` for programs. `expect`: the accounts it means, so that what was shown is what is done. */
export type Answer = { text: string; data: object; expect?: string; nothing?: boolean };
export class Wrong extends Error {}

export const leaves = (n: number) => `${n.toLocaleString("en-US")} ${Math.abs(n) === 1 ? "Leaf" : "Leaves"}`;
const when = (at: unknown) => new Date(Number(at)).toISOString().slice(0, 16).replace("T", " ");

export function parse(list: string[]): Asked {
  const [flags, values, rest] = [new Set<string>(), {} as Record<string, string>, [] as string[]];
  for (let i = 0; i < list.length; i++) {
    const [, name, , value] = /^--([a-z-]+)(=([\s\S]*))?$/.exec(list[i]) ?? [];
    if (!name) rest.push(list[i]);
    else if (FLAGS.includes(name)) flags.add(name);
    else if (VALUES.includes(name)) {
      const v = value ?? list[++i];
      if (v === undefined) throw new Wrong(`--${name} needs a value.`);
      values[name] = v;
    } else throw new Wrong(`There is no --${name}.`);
  }
  const all = [...LOOKS, ...CHANGES];
  const command = all.find((c) => c === rest.slice(0, 2).join(" ")) ?? all.find((c) => c === rest[0]);
  if (!command) throw new Wrong(HELP);
  return { command, args: rest.slice(command.split(" ").length), flags, values };
}

/** Does what `list` says to the data of `env`. With --dry-run to a copy of it, which is then thrown away. */
export async function koalaAdmin(list: string[], env: NodeJS.ProcessEnv, input = ""): Promise<Answer> {
  const asked = parse(list);
  const { flags, values } = asked;
  const environment = values.env as Environment;
  if (!ENVIRONMENTS.includes(environment)) throw new Wrong(`Say which data: --env ${ENVIRONMENTS.join(" or --env ")}.`);
  const { KOALA_CONTENT, KOALA_CONTENT_KEY, KOALA_CONTENT_CHANNEL, KOALA_API_DATA: data, KOALA_DEV_PLAYERS, KOALA_ADMINS } = env;
  if (!data || !KOALA_CONTENT || !KOALA_CONTENT_KEY) throw new Wrong("KOALA_API_DATA, KOALA_CONTENT and KOALA_CONTENT_KEY are needed.");
  if (!existsSync(join(data, FILE))) throw new Wrong("The service has no data yet: start it once.");
  const operator = values.operator ?? userInfo().username;
  if (!/^[\w.@ -]{1,60}$/.test(operator)) throw new Wrong("Who are you? --operator");
  const changes = CHANGES.includes(asked.command);
  if (environment === "production" && !(KOALA_ADMINS ?? "").split(",").includes(operator)) throw new Wrong(`${operator} is no administrator of the production data (KOALA_ADMINS).`);
  if (environment === "production" && ["beta grant", "beta import"].includes(asked.command)) throw new Wrong('Real players get it for a Discord ticket: "beta award".');
  if (asked.command === "beta award") values.reason ??= `ticket ${values.ticket}`;
  if (changes && (values.reason ?? "").trim().length < 3) throw new Wrong('A change needs a reason: --reason "why".');

  const dry = flags.has("dry-run");
  let place = data;
  if (dry && changes) {
    place = mkdtempSync(join(tmpdir(), "koala-dry-"));
    const from = new DatabaseSync(join(data, FILE), { readOnly: true });
    from.prepare("VACUUM INTO ?").run(join(place, FILE));
    from.close();
  }
  let db: Database | undefined;
  try {
    db = new Database(place, environment);
    const content = new Content(KOALA_CONTENT, KOALA_CONTENT_KEY, KOALA_CONTENT_CHANNEL);
    content.quiet = true;
    await content.look();
    const cosmetics = new Cosmetics(content, db);
    const shop = new Shop(db, cosmetics, new Names(environment === "development" ? KOALA_DEV_PLAYERS?.split(",") : []));
    const answer = await new Tool(db, content, cosmetics, shop, asked, `admin ${operator}`, input).run();
    if (!content.revision) answer.text += `\nThe released content can't be read (${content.problem}), so names of products are missing.`;
    return answer;
  } finally {
    db?.close();
    if (place !== data) rmSync(place, { recursive: true, force: true });
  }
}

type Player = { uuid: string; name: string | null; made: boolean; skin: string | null };

class Tool {
  readonly db: Database;
  readonly content: Content;
  readonly cosmetics: Cosmetics;
  readonly shop: Shop;
  readonly asked: Asked;
  readonly who: string;
  readonly input: string;

  constructor(db: Database, content: Content, cosmetics: Cosmetics, shop: Shop, asked: Asked, who: string, input: string) {
    [this.db, this.content, this.cosmetics, this.shop, this.asked, this.who, this.input] = [db, content, cosmetics, shop, asked, who, input];
  }

  get reason() {
    return this.asked.values.reason.trim();
  }

  /** The account behind a name or UUID. Of a change, only one that Mojang or the test players know. */
  async player(said = this.asked.args[0]): Promise<Player> {
    if (!said) throw new Wrong("Which player?");
    const uuid = said.replaceAll("-", "").toLowerCase();
    const isUuid = /^[0-9a-f]{32}$/.test(uuid);
    if (!isUuid && !NAME.test(said)) throw new Wrong(`${said} is no Minecraft name and no UUID.`);
    const [here] = isUuid ? this.db.all("SELECT name FROM players WHERE uuid = ?", uuid) : [];
    let found: { uuid: string; name: string; skin: string | null } | null = null;
    try {
      found = await (isUuid ? this.shop.names.account(uuid) : this.shop.names.find(said));
    } catch (error) {
      // Mojang is away: what is known here is enough, for an account that is known here.
      if (!here) throw new Wrong(`Mojang doesn't answer now, so ${said} can't be checked. Nothing was done.`);
    }
    if (!found && !here) throw new Wrong(`There is no Minecraft account ${said}.`);
    const player = { uuid: found?.uuid ?? uuid, name: found?.name ?? (here?.name as string | null) ?? null, made: (found?.uuid ?? uuid)[12] === "3", skin: found?.skin ?? null };
    const { expect } = this.asked.values;
    if (expect && !expect.split(",").includes(player.uuid)) throw new Wrong(`${said} is another account than the one that was shown. Nothing was done.`);
    return player;
  }

  is(p: Player) {
    const uuid = p.uuid.replace(/^(.{8})(.{4})(.{4})(.{4})(.{12})$/, "$1-$2-$3-$4-$5");
    return `${p.name ?? "(name unknown)"}  ${uuid}${p.made ? "  (made up, for tests)" : ""}`;
  }

  amount() {
    const text = (this.asked.args[1] ?? "").replaceAll(",", "").replaceAll("_", "");
    if (!/^[1-9]\d{0,9}$/.test(text)) throw new Wrong("How many Leaves? A whole number above 0.");
    return Number(text);
  }

  item() {
    const id = this.asked.args[this.asked.command.startsWith("store") ? 0 : 1];
    if (!id) throw new Wrong("Which item?");
    return id;
  }

  /** A product stands for everything in it: one for each shoulder, say. */
  parts(id: string) {
    return [...new Set(this.content.products.get(id)?.cosmetics ?? [id])];
  }

  async run(): Promise<Answer> {
    const { command } = this.asked;
    switch (command) {
      case "player list": {
        const list = this.db.all("SELECT p.uuid, p.name, coalesce(w.balance, 0) AS balance, (SELECT count(*) FROM owned o WHERE o.uuid = p.uuid) AS owned FROM players p LEFT JOIN wallets w USING (uuid) ORDER BY p.rowid DESC LIMIT 500");
        return { text: list.map((p) => `  ${String(p.name ?? "?").padEnd(16)}  ${p.uuid}  ${leaves(Number(p.balance)).padStart(16)}  owns ${p.owned}`).join("\n") || "Nobody yet.", data: { players: list } };
      }
      case "player inspect": return this.inspect();
      case "leaves balance": {
        const p = await this.player();
        const balance = this.shop.wallet.balance(p.uuid);
        return { text: `${this.is(p)}\n${leaves(balance)}`, data: { ...p, balance } };
      }
      case "inventory": {
        const p = await this.player();
        const owned = this.owned(p.uuid);
        return { text: `${this.is(p)}\n${owned.map((o) => `  ${o.cosmetic}${o.worn ? "  (worn)" : ""}  ${o.why}`).join("\n") || "  owns nothing"}`, data: { ...p, owned } };
      }
      case "transactions": {
        const p = await this.player();
        const lines = this.shop.wallet.lines(p.uuid, 1000);
        return { text: `${this.is(p)}\n${lines.map(row).join("\n") || "  no transactions"}`, data: { ...p, balance: this.shop.wallet.balance(p.uuid), transactions: lines } };
      }
      case "transaction": return this.transaction();
      case "leaves grant":
      case "leaves remove": return this.change(command === "leaves grant" ? 1 : -1);
      case "cosmetic grant": {
        const [p, id] = [await this.player(), this.item()];
        const parts = this.parts(id);
        for (const part of parts) if (!(await this.content.ready(part))) throw new Wrong(`${part} isn't in the released content, or its file isn't right.`);
        const had = parts.every((part) => this.cosmetics.ownership.owns(p.uuid, part));
        const done = this.db.whole(() => {
          const given = parts.map((part) => this.cosmetics.ownership.grant(p.uuid, part, this.who, p.name ?? undefined)).includes(true);
          if (given) this.log("cosmetic grant", p.uuid, id);
          if (given && !had) this.shop.notify(p.uuid, "grant", id);
          return given;
        });
        return this.said(p, done, done ? `Given: ${id}${had ? " (they owned it already; now also by this grant)" : ""}` : `They have a grant of ${id} already`, { cosmetic: id });
      }
      case "cosmetic revoke": {
        const [p, id] = [await this.player(), this.item()];
        const { ownership } = this.cosmetics;
        const parts = this.parts(id);
        const done = this.db.whole(() => {
          const gone = parts.map((part) => ownership.revoke(p.uuid, part, this.who)).includes(true);
          if (gone) this.log("cosmetic revoke", p.uuid, id);
          return gone;
        });
        const left = [...new Set(parts.flatMap((part) => ownership.reasons(p.uuid, part)).map((r) => r.ref || r.source))];
        return this.said(p, done, `${done ? `Taken back: ${id}` : `There is no grant of ${id} to take back`}${left.length ? `. They still own it by ${left.join(", ")}: reverse that transaction to take it` : ""}`, { cosmetic: id });
      }
      case "beta grant":
      case "beta revoke": {
        const p = await this.player();
        const { rewards } = this.shop;
        const done = command === "beta grant" ? rewards.allow("beta", p.uuid, this.who, this.reason, p.name ?? undefined) : rewards.disallow("beta", p.uuid, this.who, this.reason);
        const state = rewards.state("beta", p.uuid);
        const item = REWARDS.beta.cosmetic;
        const says = command === "beta grant"
          ? done ? `May take the beta reward (${item})${this.cosmetics.ownership.owns(p.uuid, item) ? ". They own it already: that stays, and the reward will only count as had" : ""}` : `Nothing to do: the reward is "${state}"`
          : done ? "May not take the beta reward any more" : state === "delivered" || state === "owned" ? `They took it already. "cosmetic revoke" takes ${item} back` : "They weren't allowed it";
        return this.said(p, done, says, { reward: "beta", state });
      }
      case "beta award": {
        const { discord, ticket, code } = this.asked.values;
        if (!discord || !ticket || !code) throw new Wrong("It needs --discord (the user ID), --ticket (the ticket's name) and --code (from the player's launcher).");
        const p = await this.player();
        const id = REWARDS.beta.cosmetic;
        const had = this.cosmetics.ownership.owned(p.uuid);
        const done = await this.shop.rewards.award("beta", { uuid: p.uuid, name: p.name ?? undefined, discord, ticket, code }, this.who);
        const parts = this.parts(id);
        // Read again from the data: this is the confirmation, not a hope.
        const owns = parts.every((part) => this.cosmetics.ownership.owns(p.uuid, part));
        if (!owns) throw new Wrong(`${this.is(p)}\nThe award is written down, but they don't own all of ${id}. Look at "inventory".`);
        if (done && !parts.every((part) => had.includes(part))) this.shop.notify(p.uuid, "grant", id);
        const claim = this.shop.rewards.claimed("beta", "uuid", p.uuid);
        return this.said(p, done, `${done ? "Given" : "Given before, nothing to do"}: ${id}. Owned now: ${parts.join(", ")}. Discord user ${discord}, ticket ${claim?.ticket}, ${when(claim?.at)} UTC`, { cosmetic: id, claim });
      }
      case "beta undo": {
        const p = await this.player();
        const id = REWARDS.beta.cosmetic;
        const done = this.shop.rewards.unaward("beta", p.uuid, this.who, this.reason);
        const stays = this.parts(id).some((part) => this.cosmetics.ownership.owns(p.uuid, part));
        return this.said(p, done, done ? `Taken back: the beta reward${stays ? `. They keep ${id}, which they own for another reason too` : ""}. Both accounts may have it again` : "They have no award to take back", { cosmetic: id });
      }
      case "beta check": {
        const said = this.asked.args[0] ?? "";
        const byDiscord = /^\d{17,20}$/.test(said);
        const p = byDiscord ? null : await this.player();
        const claims = this.shop.rewards.claims("beta").filter((c) => (p ? c.uuid === p.uuid : c.discord === said));
        const state = p ? this.shop.rewards.state("beta", p.uuid) : claims.some((c) => !c.undone) ? "delivered" : "none";
        const free = state !== "delivered" && state !== "owned";
        return {
          text: [p ? this.is(p) : `Discord user ${said}`, free ? "Has not had the beta reward." : "HAD the beta reward already.", ...claims.map(claimed)].join("\n"),
          data: { ...p, state, claims },
        };
      }
      case "beta import": return this.import();
      case "beta list": {
        const list = this.db.all("SELECT r.uuid, p.name, r.eligible, r.outcome, r.who, r.reason, r.at FROM rewards r JOIN players p USING (uuid) WHERE reward = 'beta' ORDER BY r.at");
        const claims = this.shop.rewards.claims("beta");
        return { text: [...list.map((r) => `  ${r.uuid}  ${String(r.name ?? "?").padEnd(16)}  ${r.outcome ?? (r.eligible ? "waiting" : "taken back")}  ${r.reason}`), ...(claims.length ? ["Awards:", ...claims.map(claimed)] : [])].join("\n") || "Nobody yet.", data: { players: list, claims } };
      }
      case "store list": {
        const offers = this.shop.offers();
        return { text: offers.map((o) => `  ${o.product.padEnd(20)} ${o.onSale ? "FOR SALE" : "not sold"}  ${o.price ? leaves(o.price) : "no price in Leaves"}  catalogue: ${o.state}`).join("\n") || "The catalogue has no products.", data: { products: offers } };
      }
      case "store enable":
      case "store disable": {
        const [id, open] = [this.item(), command === "store enable"];
        const done = await this.shop.setOpen(id, open, this.who, this.reason);
        return { text: `${id} ${done ? "is" : "was"} ${open ? "for sale" : "taken down"}${done ? "" : " already"}.`, data: { product: id, open, changed: done }, nothing: !done };
      }
      case "reverse": return this.reverse();
      case "audit": {
        const list = this.db.all("SELECT at, who, what, uuid, about FROM log WHERE who LIKE 'admin %' ORDER BY rowid DESC LIMIT 50");
        return { text: list.map((l) => `  ${when(l.at)}  ${l.who}  ${l.what}  ${l.uuid || "-"}  ${l.about}`).join("\n") || "Nothing yet.", data: { log: list } };
      }
      default: {
        const wrong = this.shop.wallet.reconcile();
        const [{ n, total }] = this.db.all("SELECT count(*) AS n, coalesce(sum(balance), 0) AS total FROM wallets");
        if (wrong.length) throw new Wrong(`THE BOOKS DON'T ADD UP:\n  ${wrong.join("\n  ")}`);
        return { text: `All adds up: ${n} wallets with ${leaves(Number(total))}.`, data: { wallets: n, leaves: total, wrong } };
      }
    }
  }

  log(what: string, uuid: string, about: string) {
    this.cosmetics.ownership.note(this.who, what, uuid, `${about}: ${this.reason}`);
  }

  said(p: Player, changed: boolean, text: string, more: object = {}): Answer {
    return { text: `${this.is(p)}\n${text}.`, data: { ...p, changed, ...more }, expect: p.uuid, nothing: !changed };
  }

  owned(uuid: string) {
    const { equipped } = this.cosmetics.me(uuid);
    const worn = Object.values(equipped);
    return this.cosmetics.ownership.owned(uuid).map((cosmetic) => ({
      cosmetic,
      worn: worn.includes(cosmetic),
      why: this.cosmetics.ownership.reasons(uuid, cosmetic).map((r) => `${r.source === "leaves" ? "bought or given" : r.source}${r.ref ? ` ${r.ref}` : ""} ${when(r.at)}`).join(", "),
    }));
  }

  async inspect(): Promise<Answer> {
    const p = await this.player();
    const known = this.db.all("SELECT 1 FROM players WHERE uuid = ?", p.uuid).length > 0;
    const [balance, owned, beta, onHold, lines] = [this.shop.wallet.balance(p.uuid), this.owned(p.uuid), this.shop.rewards.state("beta", p.uuid), this.shop.disputes.onHold(p.uuid), this.shop.wallet.lines(p.uuid, 5)];
    const text = [
      this.is(p),
      known ? "" : "  Koala Client has nothing of this account yet.",
      `  ${leaves(balance)}`,
      `  owns: ${owned.map((o) => o.cosmetic + (o.worn ? " (worn)" : "")).join(", ") || "nothing"}`,
      `  beta reward: ${beta}`,
      onHold ? "  ON HOLD: can't buy (see admin.ts case)" : "",
      ...(lines.length ? ["  last transactions:", ...lines.map(row)] : []),
    ];
    return { text: text.filter(Boolean).join("\n"), data: { ...p, known, balance, owned, beta, onHold, transactions: lines } };
  }

  async change(sign: 1 | -1): Promise<Answer> {
    const [p, amount] = [await this.player(), this.amount()];
    const { wallet } = this.shop;
    const { key } = this.asked.values;
    const [kind, delta] = [sign > 0 ? "grant" : "deduction", sign * amount] as const;
    const before = wallet.balance(p.uuid);
    const request = `${kind} ${amount}`;
    const twin = key ? wallet.made(p.uuid, `admin:${key}`, request) : null;
    if (twin) return this.said(p, false, `That was done already, as ${twin.id}. ${leaves(before)}`, { transaction: twin, balance: before });
    const [same] = this.db.all("SELECT id, at FROM ledger WHERE uuid = ? AND kind = ? AND delta = ? AND at > ? AND id NOT IN (SELECT reverses FROM ledger WHERE reverses IS NOT NULL)", p.uuid, kind, delta, Date.now() - TWICE_MS);
    if (same && !this.asked.flags.has("again")) throw new Wrong(`${this.is(p)}\nThe same was done at ${when(same.at)} UTC (${same.id}). If you mean it once more, add --again. Nothing was done.`);
    const line = this.db.whole(() => {
      this.cosmetics.ownership.known(p.uuid, p.name ?? undefined);
      const made = wallet.add({ uuid: p.uuid, delta, kind, who: this.who, reason: this.reason, key: key && `admin:${key}`, request });
      this.log(`leaves ${kind}`, p.uuid, `${amount} ${made.id}`);
      return made;
    });
    return this.said(p, true, `${sign > 0 ? "Given" : "Taken"}: ${leaves(amount)}. Before: ${leaves(before)}. Now: ${leaves(line.balance)}`, { transaction: line, balance: line.balance });
  }

  transaction(): Answer {
    const line = this.shop.wallet.line(this.asked.args[0] ?? "");
    const undoneBy = this.shop.wallet.undoneBy(line.id);
    const [order] = this.db.all("SELECT product, uuid, giver, amount, currency, state FROM orders WHERE source = 'leaves' AND ref = ?", line.id);
    const text = [
      row(line), `  account: ${line.uuid}`, `  by: ${line.who}`, `  reason: ${line.reason || "-"}`,
      order ? `  order: ${order.product}, ${order.state}${order.giver ? `, given to ${order.uuid}` : ""}` : "",
      line.reverses ? `  undoes: ${line.reverses}` : "", undoneBy ? `  undone by: ${undoneBy}` : "",
    ];
    return { text: text.filter(Boolean).join("\n"), data: { ...line, undoneBy, order: order ?? null } };
  }

  async reverse(): Promise<Answer> {
    const line = this.shop.wallet.line(this.asked.args[0] ?? "");
    const p = await this.player(line.uuid);
    const { line: back, took, stays } = this.db.whole(() => {
      const done = this.shop.reverse(line.id, this.who, this.reason);
      this.log("reverse", line.uuid, `${line.id} by ${done.line.id}`);
      return done;
    });
    const says = `Undone: ${line.kind} of ${leaves(Math.abs(line.delta))}. Now: ${leaves(back.balance)}${took.length ? `. Taken back: ${took.join(", ")}` : ""}${stays ? ". Who got the gift keeps it" : ""}`;
    return this.said(p, true, says, { transaction: back, undone: line.id, took });
  }

  async import(): Promise<Answer> {
    const players: Player[] = [];
    const wrong: string[] = [];
    const names = this.input.split(/\r?\n/).map((l) => l.replace(/#.*/, "").trim()).filter(Boolean);
    if (!names.length) throw new Wrong("There is nobody in that list.");
    if (names.length > 2000) throw new Wrong("At most 2,000 players at once.");
    for (const name of names) {
      try {
        const p = await this.player(name);
        if (!players.some((o) => o.uuid === p.uuid)) players.push(p);
      } catch (error) {
        wrong.push(error instanceof Error ? error.message : name);
      }
    }
    if (wrong.length) throw new Wrong(`Nothing was done. Mend these lines first:\n  ${wrong.join("\n  ")}`);
    const done = this.db.whole(() => players.map((p) => ({ ...p, changed: this.shop.rewards.allow("beta", p.uuid, this.who, this.reason, p.name ?? undefined), state: this.shop.rewards.state("beta", p.uuid) })));
    const fresh = done.filter((d) => d.changed).length;
    return {
      text: `${done.map((d) => `  ${d.changed ? "new " : "was "} ${this.is(d)}  ${d.state}`).join("\n")}\n${fresh} may take the beta reward now, ${done.length - fresh} could already or did.`,
      data: { players: done }, expect: players.map((p) => p.uuid).join(","), nothing: !fresh,
    };
  }
}

const row = (l: Line) => `  ${when(l.at)}  ${`${l.delta > 0 ? "+" : ""}${l.delta.toLocaleString("en-US")}`.padStart(12)}  ${l.balance.toLocaleString("en-US").padStart(12)} left  ${l.kind.padEnd(9)}  ${l.id}  ${l.reason}`;

const claimed = (c: Row) => `  ${when(c.at)}  ${c.name ?? "?"} (${c.uuid})  Discord ${c.discord}  ticket ${c.ticket}  by ${c.who}${c.undone ? `  UNDONE ${when(c.undone)} by ${c.undone_who}: ${c.undone_reason}` : ""}`;

// ----- At the keyboard -----

const read = (file: string) => Object.fromEntries((existsSync(file) ? readFileSync(file, "utf8") : "").split(/\r?\n/).map((l) => /^\s*(\w+)\s*=\s*(.*?)\s*$/.exec(l)).filter((m) => m !== null).map((m) => [m[1], m[2]]));

/** Runs it for `environment`: here, or on the service's machine. */
export async function where(environment: string, list: string[], input: string): Promise<Answer> {
  const here = import.meta.dirname;
  if (process.env.KOALA_API_DATA) return koalaAdmin(list, process.env, input);
  if (environment === "development") {
    const { development } = read(join(here, "deploy", "admin.local"));
    if (!development) throw new Wrong("Write development=<the staging service's service.env> into api/deploy/admin.local first.");
    const file = resolve(here, development);
    const set = read(file);
    if (set.KOALA_API_DATA) set.KOALA_API_DATA = resolve(dirname(file), set.KOALA_API_DATA);
    if (set.KOALA_CONTENT && !/^https?:/.test(set.KOALA_CONTENT)) set.KOALA_CONTENT = resolve(dirname(file), set.KOALA_CONTENT);
    return koalaAdmin(list, set, input);
  }
  const { server, key } = read(join(here, "deploy", "target.local"));
  if (!server || !key) throw new Wrong("api/deploy/target.local doesn't name the server.");
  const quoted = [...list, "--json"].map((a) => `'${a.replaceAll("'", `'\\''`)}'`).join(" ");
  const ssh = spawnSync("ssh", ["-i", key, "-o", "BatchMode=yes", "-o", "ConnectTimeout=10", `koala@${server}`, `sh /srv/koala-api/app/api/deploy/release.sh economy ${quoted}`], { input, encoding: "utf8" });
  if (ssh.status !== 0) throw new Wrong(ssh.stderr.trim() || "The service's machine doesn't answer.");
  const { text, expect, nothing, ...data } = JSON.parse(ssh.stdout);
  return { text, expect, nothing, data };
}

/** Who sits here, for the record. */
export const whoami = () => `${userInfo().username}@${hostname()}`.replace(/[^\w.@ -]/g, "").slice(0, 60);

async function main() {
  const list = process.argv.slice(2);
  if (!list.length || list[0] === "help" || list.includes("--help")) return console.log(HELP);
  const { command, args, flags, values } = parse(list);
  const environment = values.env;
  if (!ENVIRONMENTS.includes(environment as Environment)) throw new Wrong(`Say which data: --env ${ENVIRONMENTS.join(" or --env ")}.`);
  let input = "";
  if (command === "beta import") {
    if (!args[0]) throw new Wrong("Which file?");
    input = readFileSync(args[0] === "-" ? 0 : args[0], "utf8");
  }
  const operator = values.operator ? [] : ["--operator", whoami()];
  const show = (a: Answer) => console.log(flags.has("json") ? JSON.stringify({ environment, ...a.data, text: a.text, expect: a.expect, nothing: a.nothing }) : a.text);
  const plain = [...list, ...operator];
  if (!CHANGES.includes(command) || flags.has("dry-run") || flags.has("yes")) {
    const answer = await where(environment, plain, input);
    if (flags.has("dry-run") && !flags.has("json")) console.log("Only tried, nothing was changed:");
    return show(answer);
  }
  if (!process.stdin.isTTY) throw new Wrong("Nobody is there to ask. Look with --dry-run, then add --yes.");
  const tried = await where(environment, [...plain, "--dry-run"], input);
  console.log(`${environment.toUpperCase()} data. This is what would happen:\n\n${tried.text}\n`);
  if (tried.nothing) return console.log("So there is nothing to do.");
  const ask = createInterface({ input: process.stdin, output: process.stdout });
  const word = environment === "production" ? "production" : "yes";
  const said = await ask.question(`Reason: ${values.reason ?? `ticket ${values.ticket}`}\nType ${word} to do it: `);
  ask.close();
  if (said.trim().toLowerCase() !== word) return console.log("Nothing was done.");
  const key = values.key ?? randomUUID();
  try {
    show(await where(environment, [...plain, "--yes", "--key", key, ...(tried.expect ? ["--expect", tried.expect] : [])], input));
  } catch (error) {
    console.error(`If you don't know whether it was done, repeat it with --key ${key}: it then happens once at most.`);
    throw error;
  }
}

if (import.meta.main) {
  main().catch((error) => {
    console.error(error instanceof Wrong || error instanceof Refused ? error.message : error);
    process.exitCode = 1;
  });
}
