// The colour presets, read from the mod's source so the HUD and the menus never drift apart.
const fs = require("fs"), path = require("path");
const source = fs.readFileSync(path.join(__dirname, "../mods/rc_hud/src/theme.rs"), "utf8");
const rgb = (hex) => [16, 8, 0].map((shift) => (parseInt(hex, 16) >> shift) & 255);
exports.themes = [...source.matchAll(
  /key: "(\w+)",\s+panel: 0x(\w{6}),\s+accent: 0x(\w{6}),\s+text: 0x(\w{6}),\s+muted: 0x(\w{6})/g,
)].map(([, key, panel, accent, text, muted]) => ({
  key,
  name: key.split("_").map((w) => w[0].toUpperCase() + w.slice(1)).join(" "),
  panel: rgb(panel), accent: rgb(accent), text: rgb(text), muted: rgb(muted),
}));
if (exports.themes.length !== 5) throw Error(`expected 5 presets, read ${exports.themes.length}`);
