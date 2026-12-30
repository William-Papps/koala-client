// The page of Koala Admin. Everything it shows of a player goes in as text, never as HTML.
const word = location.hash.slice(1) || sessionStorage.getItem("word") || "";
sessionStorage.setItem("word", word);
history.replaceState(null, "", "/");

const main = document.querySelector("main");
const dialog = document.querySelector("dialog");
const told = document.querySelector("#told");
/** Whose data: the real players', or the test store's on this computer. */
let env = localStorage.getItem("env") === "development" ? "development" : "production";
const real = () => env === "production";
let page = "players";
let who = null;
let turn = 0;

/** An element: h("p.soft", { onclick }, "text", child). */
function h(kind, more, ...inside) {
  const [tag, ...classes] = kind.split(".");
  const e = document.createElement(tag);
  if (classes.length) e.className = classes.join(" ");
  if (more instanceof Node || Array.isArray(more) || typeof more !== "object" || more === null) inside.unshift(more);
  else for (const [k, v] of Object.entries(more)) k.startsWith("on") ? e.addEventListener(k.slice(2), v) : k in e && k !== "list" ? (e[k] = v) : v !== null && e.setAttribute(k, v);
  e.append(...inside.flat().filter((i) => i !== null && i !== undefined && i !== false));
  return e;
}

async function ask(what, body = {}) {
  let res;
  try {
    res = await fetch(`/do/${what}`, { method: "POST", headers: { "X-Koala-Admin": word, "Content-Type": "application/json" }, body: JSON.stringify({ env, ...body }) });
  } catch {
    throw new Error("Koala Admin has ended. Close this window and open it again.");
  }
  const said = await res.json();
  if (!res.ok) throw Object.assign(new Error(said.error), said);
  return said;
}

const number = (n) => Number(n).toLocaleString("en-US");
const leaves = (n) => `${number(n)} ${Math.abs(n) === 1 ? "Leaf" : "Leaves"}`;
const day = (at) => new Date(Number(at)).toLocaleString("en-GB", { day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" });
/** The tool's words as a sentence, with the products' names for their ids. */
const names = new Map();
const plain = (words) => {
  let t = words === "not enough Leaves" ? "They don't have that many Leaves." : words;
  for (const [id, name] of names) t = t.replaceAll(id, name);
  return t.charAt(0).toUpperCase() + t.slice(1);
};
const nice = (id) => names.get(id) ?? id.replaceAll("_", " ").replace(/\b\w/g, (c) => c.toUpperCase());

function leaf() {
  const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  svg.setAttribute("viewBox", "0 0 24 24");
  svg.setAttribute("class", "leaf");
  const line = document.createElementNS("http://www.w3.org/2000/svg", "path");
  line.setAttribute("d", "M6.2 18C3.8 11 8 5 20.2 4c.4 9-4 15.6-14 14M3.4 20.8 14.6 9.6");
  svg.append(line);
  return svg;
}

function tell(words) {
  told.textContent = words;
  told.classList.add("shown");
  clearTimeout(tell.timer);
  tell.timer = setTimeout(() => told.classList.remove("shown"), 4000);
}

/** The face of a skin: the head's front and the layer over it. */
function face(player) {
  const box = h("div.face", h("img", { src: "/mark.svg", alt: "" }));
  if (!/^[0-9a-f]+$/.test(player.skin ?? "")) return box;
  const skin = new Image();
  skin.onload = () => {
    const c = h("canvas", { width: 8, height: 8 });
    const g = c.getContext("2d");
    g.drawImage(skin, 8, 8, 8, 8, 0, 0, 8, 8);
    // Old skins often have a solid colour over the head, which Minecraft doesn't draw either.
    const over = h("canvas", { width: 8, height: 8 }).getContext("2d");
    over.drawImage(skin, 40, 8, 8, 8, 0, 0, 8, 8);
    const clear = over.getImageData(0, 0, 8, 8).data.some((v, i) => i % 4 === 3 && v < 128);
    if (clear || skin.height === 64) g.drawImage(over.canvas, 0, 0);
    box.replaceChildren(c);
  };
  skin.crossOrigin = "anonymous";
  skin.src = `https://textures.minecraft.net/texture/${player.skin}`;
  return box;
}

// ----- Changing something: shown first, then done -----

async function change(about, body) {
  const close = () => dialog.close();
  let tried;
  try {
    tried = await ask("try", body);
  } catch (error) {
    dialog.replaceChildren(
      h("h2", error.again ? "Again?" : "That can't be done"),
      h("p.soft", error.again ? `You did exactly this for ${about.player.name} less than ten minutes ago. Do it once more?` : plain(error.message)),
      h("div.row", h("button", { onclick: close }, error.again ? "No" : "Close"), error.again && h("button.main", { onclick: () => (close(), change(about, { ...body, again: true })) }, "Yes, once more")),
    );
    return dialog.open || dialog.showModal();
  }
  // The tool's own words, without the line that says who.
  const lines = tried.text.split("\n");
  const says = plain((about.player ? lines.slice(1) : lines).join(" ").trim());
  if (tried.nothing) return tell(says || "There is nothing to do.");
  const rows = [];
  const row = (k, v) => rows.push(h("dt", k), h("dd", v));
  if (about.player) row("Player", tried.data.name ?? about.player.name ?? "?");
  const line = tried.data.transaction;
  if (line) {
    row("Leaves now", number(line.balance - line.delta));
    row("Leaves after", number(line.balance));
  } else row("What happens", says);
  if (tried.data.took?.length) row("Taken back", tried.data.took.map(nice).join(", "));
  row("Reason", body.reason);
  const yes = h("button.main", { onclick: async () => {
    yes.disabled = true;
    try {
      await ask("do", { ticket: tried.ticket });
      tell(`Done: ${about.title}.`);
    } catch (error) {
      tell(plain(error.message));
    }
    close();
    show();
  } }, "Yes, do it");
  dialog.replaceChildren(h("h2", about.title), h("dl", rows), h("div.row", h("button", { onclick: close }, "Cancel"), yes));
  if (!dialog.open) dialog.showModal();
}

// ----- Pages -----

async function goods() {
  const store = await ask("store");
  for (const x of store.products) names.set(x.product, x.name);
  return store;
}

function people(list) {
  const name = h("input", { placeholder: "Minecraft name", autocomplete: "off", spellcheck: false, maxLength: 36, "aria-label": "Minecraft name" });
  const find = h("form", { onsubmit: (e) => (e.preventDefault(), name.value.trim() && ((who = name.value.trim()), show())) }, name, h("button.main", "Find player"));
  return h("section.card", find, h("div.people", list.map((p) =>
    h("button.person", { onclick: () => ((who = p.uuid), show()), "aria-current": p.uuid === who ? "true" : null }, h("b", p.name ?? "Name unknown"), h("span.soft.small-text", real() ? (p.owned ? `Owns ${p.owned}` : "") : leaves(p.balance))))));
}

/** The free Koala Buddy of the beta: one for each Minecraft account and each Discord account. */
function award(p, title) {
  const claim = p.claims.find((c) => !c.undone);
  const before = p.claims.filter((c) => c.undone).map((c) => h("p.soft.small-text", `Given on ${day(c.at)} for ticket ${c.ticket}, taken back on ${day(c.undone)}: ${c.undone_reason}`));
  if (claim) {
    const why = h("input", { placeholder: "What went wrong?", maxLength: 200, "aria-label": "Why it is taken back" });
    return h("div.card", h("h3", "Free Koala Buddy for beta players"),
      h("p.good", `Given on ${day(claim.at)} by ${claim.who.replace(/^admin /, "")}.`), h("p.soft.small-text", `Discord user ${claim.discord}, ticket ${claim.ticket}`), before,
      h("form", { onsubmit: (e) => (e.preventDefault(), why.value.trim().length < 3 ? (tell("Say why first."), why.focus()) : change(title("Take the beta reward back"), { what: "unaward", player: p.uuid, reason: why.value.trim() })) }, h("div.pair", why, h("button", "It was a mistake: take it back"))));
  }
  if (p.beta === "delivered" || p.beta === "owned") return h("div.card", h("h3", "Free Koala Buddy for beta players"), h("p.good", "This player had it already."));
  const field = (label, more) => {
    const input = h("input", { autocomplete: "off", spellcheck: false, ...more });
    return [input, h("label", label, input)];
  };
  const [discord, l1] = field("Discord user ID", { placeholder: "17 to 20 digits", maxLength: 20, inputMode: "numeric" });
  const [ticket, l2] = field("Ticket", { placeholder: "ticket-0012-buddy", maxLength: 80 });
  const [code, l3] = field("Claim code from their launcher", { placeholder: "KOALA-XXXX-XXXX", maxLength: 20 });
  return h("div.card", h("h3", "Free Koala Buddy for beta players"), before,
    h("form", { onsubmit: (e) => {
      e.preventDefault();
      if (!/^\d{17,20}$/.test(discord.value.trim())) return tell("The Discord user ID is 17 to 20 digits. It is in the ticket's first message."), discord.focus();
      if (!ticket.value.trim()) return tell("Which ticket?"), ticket.focus();
      if (!code.value.trim()) return tell("The claim code is on the Wardrobe page of the player's launcher."), code.focus();
      change(title("Give Koala Buddy"), { what: "award", player: p.uuid, discord: discord.value.trim(), ticket: ticket.value.trim(), code: code.value.trim(), reason: `Ticket ${ticket.value.trim()}` });
    } }, h("div.pair", l1, l2), h("div.pair", l3, h("button.main", "Give Koala Buddy"))));
}

const REASONS = ["Prize", "Testing", "Thank you", "Fixing a mistake", "Event"];

function player(p, products) {
  const title = (what) => ({ title: what, player: p });
  const amount = h("input", { inputMode: "numeric", placeholder: "Amount", autocomplete: "off", maxLength: 14, "aria-label": "Amount of Leaves" });
  const reason = h("input", { value: "Prize", maxLength: 200 });
  reason.setAttribute("list", "reasons");
  const why = () => (reason.value.trim().length >= 3 ? reason.value.trim() : "Changed in Koala Admin");
  const act = (what, words) => (e) => {
    e.preventDefault();
    const n = amount.value.replace(/[\s,.]/g, "");
    if (!/^[1-9]\d*$/.test(n)) return tell("Type how many Leaves first."), amount.focus();
    change(title(`${words} ${leaves(n)}`), { what, player: p.uuid, amount: n, reason: why() });
  };
  const owns = new Set(p.owned.map((o) => o.cosmetic));
  const items = products.filter((x) => x.cosmetics.length).map((x) => {
    const all = x.cosmetics.every((c) => owns.has(c));
    const some = x.cosmetics.some((c) => owns.has(c));
    const worn = p.owned.some((o) => o.worn && x.cosmetics.includes(o.cosmetic));
    return h("div.row", h("div.grow", x.name, h("div.soft.small-text", all ? (worn ? "Owns it, wears it now" : "Owns it") : some ? "Owns a part of it" : "Doesn't own it")),
      !all && h("button.small", { onclick: () => change(title(`Give ${x.name}`), { what: "giveItem", player: p.uuid, item: x.product, reason: why() }) }, "Give for free"),
      some && h("button.small", { onclick: () => change(title(`Take back ${x.name}`), { what: "takeItem", player: p.uuid, item: x.product, reason: why() }) }, "Take back"));
  });
  const beta = { none: "Not a beta player", "taken back": "Not a beta player", waiting: "Beta player: can claim it in the store", delivered: "Beta player: claimed it", owned: "Beta player: owned it already" }[p.beta] ?? p.beta;
  const undone = new Set(p.transactions.map((t) => t.reverses).filter(Boolean));
  const kinds = { grant: "Given by you", deduction: "Taken by you", purchase: "Bought", gift: "Gift to someone", reversal: "Undone", refund: "Refunded" };
  return h("section",
    h("div.card", h("div.row", face(p), h("div.grow", h("h2", p.name ?? "Name unknown"), h("p.soft.uuid", p.uuid), p.made && h("p.soft.small-text", "A made-up player for tests")), !real() && h("div.balance", leaf(), " ", number(p.balance))),
      p.onHold && h("p.bad", "This player can't buy at the moment.")),
    award(p, title),
    !real() && h("div.card", h("h3", "Leaves"), h("form", { onsubmit: act("give", "Give") },
      h("div.pair", h("label", "How many", amount), h("label", "Why (only you see this)", reason, h("datalist", { id: "reasons" }, REASONS.map((r) => h("option", { value: r }))))),
      h("div.quick", [100, 1000, 10000, 100000].map((n) => h("button.small", { type: "button", onclick: () => ((amount.value = number(n)), amount.focus()) }, number(n)))),
      h("div.pair", h("button.main", "Give Leaves"), h("button", { type: "button", onclick: act("take", "Take") }, "Take Leaves")))),
    h("div.card", h("h3", "Cosmetics"), h("div.list", items.length ? items : h("p.soft", "There are no cosmetics yet."),
      h("div.row", h("div.grow", "Free beta reward", h("div.soft.small-text", beta)),
        real() || p.claims.length ? null : p.beta === "waiting" ? h("button.small", { onclick: () => change(title("Stop the beta reward"), { what: "stopBeta", player: p.uuid, reason: why() }) }, "Stop")
          : (p.beta === "none" || p.beta === "taken back") && h("button.small", { onclick: () => change(title("Make a beta player"), { what: "allowBeta", player: p.uuid, reason: why() }) }, "Make a beta player")))),
    !(real() && !p.transactions.length) && h("div.card", h("h3", "History"), h("div.list", p.transactions.length ? p.transactions.map((t) =>
      h("div.row", h("div.grow", kinds[t.kind] ?? nice(t.kind), h("div.soft.small-text", `${day(t.at)}${t.reason ? ` · ${["purchase", "gift"].includes(t.kind) ? nice(t.reason) : t.reason}` : ""}`)),
        h(`span.number${t.delta > 0 ? ".good" : ""}`, `${t.delta > 0 ? "+" : ""}${number(t.delta)}`),
        undone.has(t.id) ? h("span.soft.small-text", "undone") : ["grant", "purchase", "gift"].includes(t.kind) && h("button.small", { onclick: () => change(title("Undo this"), { what: "undo", id: t.id, reason: "Undone in Koala Admin" }) }, "Undo"))) : h("p.soft", "Nothing happened yet."))),
  );
}

const DID = { "leaves grant": "Gave Leaves", "leaves remove": "Took Leaves", "cosmetic grant": "Gave a cosmetic", "cosmetic revoke": "Took a cosmetic back", "beta award": "Gave the beta's Koala Buddy", "beta undo": "Took a beta reward back", "beta allowed": "Made a beta player", "beta taken back": "Stopped the beta reward", reverse: "Undid a change", "store enable": "Started selling", "store disable": "Stopped selling" };

const pages = {
  async players() {
    const [{ players }, { products }] = await Promise.all([ask("players"), goods()]);
    let right = h("section.card.empty", h("img", { src: "/mark.svg", alt: "" }), h("h2", "Find a player"), h("p.soft", "Type a Minecraft name on the left, or click someone. They needn't have played Koala Client yet."));
    if (who) {
      try {
        const p = await ask("player", { player: who });
        who = p.uuid;
        right = player(p, products);
      } catch (error) {
        right = h("section.card.empty", h("h2", "Not found"), h("p.soft", plain(error.message)));
      }
    }
    return h("div.two", people(players), right);
  },
  async store() {
    const { products } = await goods();
    return h("section", h("h2", "Store"), h("p.soft", "What players can buy. Prices come with the released cosmetics."), h("br"), h("div.card", h("div.list", products.map((x) =>
      h("div.row", h("div.grow", x.name, h("div.soft.small-text", `${x.price ? leaves(x.price) : "No price"} · ${x.giftable ? "can be a gift" : "no gifts"}`)), h(`span${x.onSale ? ".good" : ".soft"}`, x.onSale ? "For sale" : "Not for sale"),
        h("button.small", { onclick: () => change({ title: x.onSale ? `Stop selling ${x.name}` : `Sell ${x.name}` }, { what: x.onSale ? "stopSelling" : "sell", item: x.product, reason: "Changed in Koala Admin" }) }, x.onSale ? "Stop selling" : "Start selling"))))));
  },
  async activity() {
    const [{ log }, { players }, books] = await Promise.all([ask("activity"), ask("players"), ask("books").catch((e) => ({ wrong: true, text: e.message })), goods()]);
    const called = new Map(players.map((p) => [p.uuid, p.name]));
    // Giving a cosmetic writes a second, shorter line beside the one with the reason.
    const lines = log.filter((l) => !(l.who.startsWith("admin ") && ["grant", "revoke", "reward"].includes(l.what)));
    return h("section", h("h2", "Activity"), h(`p${books.wrong ? ".bad" : ".soft"}`, books.text), h("br"), h("div.card", h("div.list", lines.length ? lines.map((l) =>
      h("div.row", h("div.grow", `${DID[l.what] ?? nice(l.what)}${l.uuid ? ` · ${called.get(l.uuid) ?? l.uuid}` : ""}`, h("div.soft.small-text", plain(l.about.replace(/(by )?\blt_[0-9a-f]{24}/g, "").replace(/ +:/, ":").replace(/^[: ]+/, "").replace(/^\d+/, (n) => leaves(n))))), h("span.soft.small-text", day(l.at)))) : h("p.soft", "You haven't changed anything yet."))));
  },
};

const where = document.querySelector("#where");
where.addEventListener("click", () => {
  env = real() ? "development" : "production";
  localStorage.setItem("env", env);
  who = null;
  page = "players";
  names.clear();
  show();
});

async function show() {
  const mine = ++turn;
  where.textContent = real() ? "Real players" : "Test store";
  where.title = real() ? "What you change here reaches real players. Click for the test store." : "Nothing here reaches real players. Click for the real ones.";
  document.body.classList.toggle("real", real());
  for (const b of document.querySelectorAll("nav button")) b.dataset.page === page ? b.setAttribute("aria-current", "page") : b.removeAttribute("aria-current");
  let made;
  try {
    made = await pages[page]();
  } catch (error) {
    made = h("section.card.empty", h("img", { src: "/mark.svg", alt: "" }), h("h2", "That didn't work"), h("p.soft", error.message));
  }
  // A slower answer for what was clicked before isn't shown any more.
  if (mine === turn) main.replaceChildren(made);
}

for (const b of document.querySelectorAll("nav button")) b.addEventListener("click", () => ((page = b.dataset.page), show()));
// As long as this answer goes on, the app knows that its window is there.
fetch("/do/open", { method: "POST", headers: { "X-Koala-Admin": word } }).then(async (res) => {
  const reader = res.body.getReader();
  while (!(await reader.read()).done);
}).catch(() => {});
show();
