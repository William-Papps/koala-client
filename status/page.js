import { DAYS, dayOf } from "./history.js";
import { SERVICES } from "./services.js";

/** Without a check for this long, the page says so and calls nothing "working". */
const STALE = 5 * 60_000;

const when = (time) => new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "long", hour: "2-digit", minute: "2-digit", timeZone: "UTC" }).format(time);
function length(ms) {
  const minutes = Math.max(1, Math.round(ms / 60_000));
  if (minutes < 60) return `${minutes} min`;
  if (minutes < 1440) return `${Math.floor(minutes / 60)} h ${minutes % 60} min`;
  return `${Math.floor(minutes / 1440)} d ${Math.floor((minutes % 1440) / 60)} h`;
}
/** Rounded down, so that 100% only stands where nothing failed. */
const percent = (checks, fails) => `${Math.floor((1 - fails / checks) * 10_000) / 100}%`;

function headline(data, now) {
  const checked = Math.max(0, ...data.services.map((s) => s.checked));
  if (!checked) return ["wait", "The first check is on its way", "Look again in a minute."];
  if (now - checked > STALE) return ["wait", "The checks have stopped", `The last one was on ${when(checked)} UTC, so this page can't say what works now.`];
  const down = SERVICES.filter((s) => data.services.find((r) => r.id === s.id)?.down).map((s) => s.name);
  const last = `Last checked on ${when(checked)} UTC. Checked every minute.`;
  return down.length ? ["down", down.length === 1 ? `${down[0]} is down` : `${down.length} services are down`, last] : ["up", "Everything is working", last];
}

function serviceRow(service, data, now, stale) {
  const row = data.services.find((r) => r.id === service.id);
  const mine = new Map(data.days.filter((d) => d.service === service.id).map((d) => [d.day, d]));
  const state = !row || stale ? ["wait", "Unknown"] : row.down ? ["down", "Down"] : ["up", "Working"];
  let checks = 0;
  let fails = 0;
  const bars = Array.from({ length: DAYS }, (_, i) => {
    const day = dayOf(now - (DAYS - 1 - i) * 86_400_000);
    const d = mine.get(day);
    if (!d) return `<i title="${day}: not checked"></i>`;
    checks += d.checks;
    fails += d.fails;
    const kind = !d.fails ? "up" : d.fails / d.checks < 0.05 ? "part" : "down";
    return `<i class="${kind}" title="${day}: ${percent(d.checks, d.fails)} of checks passed"></i>`;
  }).join("");
  const sum = checks ? `${percent(checks, fails)} working` : "No checks yet";
  return `<li><div class="top"><h2>${service.name}</h2><span class="state ${state[0]}">${state[1]}</span></div><p>${service.about}</p><div class="bars" role="img" aria-label="The last ${DAYS} days: ${sum}">${bars}</div><div class="top small"><span>${DAYS} days ago</span><span>${sum}</span><span>Today</span></div></li>`;
}

export function page(data, now, logo) {
  const [kind, title, text] = headline(data, now);
  const names = new Map(SERVICES.map((s) => [s.id, s.name]));
  const outages = data.outages
    .filter((o) => names.has(o.service))
    .map((o) => `<li><strong>${names.get(o.service)}</strong> ${o.end ? `was down for ${length(o.end - o.start)}` : `has been down for ${length(now - o.start)}`}<br><span class="small">From ${when(o.start)} UTC</span></li>`)
    .join("");
  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta http-equiv="refresh" content="60">
<meta name="robots" content="noindex">
<meta name="theme-color" content="#141218">
<title>${title} | Koala Client status</title>
<link rel="icon" href="/mark.svg" type="image/svg+xml">
<style>
@font-face{font-family:Geist;src:url(/Geist-Regular.ttf);font-weight:400;font-display:swap}
@font-face{font-family:Geist;src:url(/Geist-SemiBold.ttf);font-weight:600;font-display:swap}
*{box-sizing:border-box;margin:0;padding:0}
body{background:#141218;color:#f8f4fa;font:16px/1.6 Geist,system-ui,sans-serif;color-scheme:dark}
main,header,footer{max-width:46rem;margin:auto;padding:0 1.5rem}
header{padding-top:1.25rem}header svg{height:28px;width:auto;display:block}
h1{font-size:clamp(1.9rem,6vw,2.75rem);line-height:1.15;letter-spacing:-.03em;font-weight:600;margin:3.5rem 0 .5rem}
h1::before{content:"";display:inline-block;width:.45em;height:.45em;border-radius:50%;background:var(--c);margin-right:.4em;vertical-align:.12em}
.up{--c:#8fd6a8}.part{--c:#f0c674}.down{--c:#ff8a80}.wait{--c:#b3a9c2}
p,.small,footer{color:#b3a9c2}.small,footer{font-size:.8125rem}
ul{list-style:none;margin-top:2.5rem}
.services li{background:#211b2b;border-radius:14px;padding:1.25rem;margin-top:.75rem}
.top{display:flex;justify-content:space-between;gap:1rem;align-items:baseline}
h2{font-size:1.0625rem;font-weight:600}.state{color:var(--c);font-weight:600;font-size:.9375rem}
.services p{font-size:.9375rem}
.bars{display:flex;gap:2px;height:30px;margin:1rem 0 .5rem}
.bars i{flex:1;border-radius:2px;background:#352c45}.bars i[class]{background:var(--c)}
.past{margin-top:3rem;font-size:1.25rem}.past+ul{margin-top:.5rem}.past+ul li{padding:.9rem 0;border-bottom:1px solid #352c45}
.past+p{margin-top:.5rem}
footer{padding-top:3rem;padding-bottom:3rem}a{color:#f5a9cb;text-underline-offset:3px}
:focus-visible{outline:2px solid #f5a9cb;outline-offset:3px;border-radius:6px}
</style>
</head>
<body>
<header><a href="https://koalaclient.net" aria-label="Koala Client, website">${logo}</a></header>
<main>
<h1 class="${kind}">${title}</h1>
<p>${text}</p>
<ul class="services">${SERVICES.map((s) => serviceRow(s, data, now, kind === "wait")).join("")}</ul>
<h2 class="past">Outages in the last ${DAYS} days</h2>
${outages ? `<ul>${outages}</ul>` : "<p>None recorded.</p>"}
</main>
<footer>NOT AN OFFICIAL MINECRAFT PRODUCT. NOT APPROVED BY OR ASSOCIATED WITH MOJANG OR MICROSOFT.</footer>
</body>
</html>`;
}
