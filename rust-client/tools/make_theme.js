// Draws the menu theme: node rust-client/tools/make_theme.js
// One resource pack per colour preset goes to rust-client/packs/, all of it drawn below.
const fs = require("fs"), path = require("path");
const { Worker, isMainThread, workerData } = require("worker_threads");
const { png, zip } = require("./files"), { look, paint } = require("./scene"), { themes } = require("./themes");
const out = path.join(__dirname, "../packs");
const FACE = 1024;
const K = 4; // pixels per GUI pixel, so edges stay sharp at every GUI scale

const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
const WHITE = [255, 255, 255], BLACK = [0, 0, 0];

/** A picture `w` x `h` GUI pixels of rounded boxes, the first at the bottom. */
const draw = (w, h, shapes) => png(w * K, h * K, (px, py) => {
  const x = (px + 0.5) / K, y = (py + 0.5) / K;
  let c = [0, 0, 0, 0];
  for (const { box: [x0, y0, x1, y1], r = 0, fill, a = 1, edge, line = 1 } of shapes) {
    const dx = Math.max(x0 + r - x, x - (x1 - r)), dy = Math.max(y0 + r - y, y - (y1 - r));
    const far = Math.hypot(Math.max(dx, 0), Math.max(dy, 0)) + Math.min(Math.max(dx, dy), 0) - r;
    const cover = Math.max(0, Math.min(1, 0.5 - far * K));
    if (!cover) continue;
    const onEdge = edge ? Math.max(0, Math.min(1, 0.5 + (far + line) * K)) : 0;
    const colour = fill ? (edge ? mix(fill, edge, onEdge) : fill) : edge;
    const alpha = cover * (fill ? a + (1 - a) * onEdge : onEdge);
    const all = alpha + c[3] * (1 - alpha);
    if (all) c = [0, 1, 2].map((i) => (colour[i] * alpha + c[i] * c[3] * (1 - alpha)) / all).concat(all);
  }
  return [c[0], c[1], c[2], c[3] * 255];
});
const sliced = (width, height, border, stretch_inner = false) =>
  JSON.stringify({ gui: { scaling: { type: "nine_slice", width, height, border, ...(stretch_inner && { stretch_inner }) } } });

/** Every menu sprite of a theme: path under textures/gui to its picture or its .mcmeta. */
const sprites = ({ panel, accent, muted }) => {
  const files = {};
  const add = (name, w, h, shapes, meta) => {
    files[`${name}.png`] = draw(w, h, shapes);
    if (meta) files[`${name}.png.mcmeta`] = meta;
  };
  const raised = mix(panel, WHITE, 0.07), sunk = mix(panel, BLACK, 0.45);
  const rim = mix(panel, muted, 0.38), lit = mix(panel, accent, 0.3), bright = mix(accent, WHITE, 0.25);
  const wide = [0, 0, 200, 20];
  const w = "sprites/widget/";
  add(`${w}button`, 200, 20, [{ box: wide, r: 2, fill: raised, a: 0.94, edge: rim }], sliced(200, 20, 3));
  add(`${w}button_highlighted`, 200, 20, [{ box: wide, r: 2, fill: lit, a: 0.97, edge: accent }], sliced(200, 20, 3));
  add(`${w}button_disabled`, 200, 20, [{ box: wide, r: 2, fill: sunk, a: 0.8, edge: mix(sunk, muted, 0.15) }], sliced(200, 20, 3));
  add(`${w}slider`, 200, 20, [{ box: wide, r: 2, fill: sunk, a: 0.92, edge: rim }], sliced(200, 20, 3));
  add(`${w}slider_highlighted`, 200, 20, [{ box: wide, r: 2, fill: sunk, a: 0.95, edge: accent }], sliced(200, 20, 3));
  const dim = mix(accent, panel, 0.35);
  add(`${w}slider_handle`, 8, 20, [{ box: [0, 0, 8, 20], r: 2, fill: dim, edge: accent }], sliced(8, 20, 3));
  add(`${w}slider_handle_highlighted`, 8, 20, [{ box: [0, 0, 8, 20], r: 2, fill: accent, edge: bright }], sliced(8, 20, 3));
  add(`${w}text_field`, 200, 20, [{ box: wide, r: 1, fill: sunk, a: 0.95, edge: rim }], sliced(200, 20, 2));
  add(`${w}text_field_highlighted`, 200, 20, [{ box: wide, r: 1, fill: sunk, a: 0.97, edge: accent }], sliced(200, 20, 2));
  for (const [state, edge] of [["", rim], ["_highlighted", accent]]) {
    const box = { box: [0, 0, 17, 17], r: 2, fill: sunk, a: 0.95, edge };
    add(`${w}checkbox${state}`, 17, 17, [box]);
    add(`${w}checkbox_selected${state}`, 17, 17, [box, { box: [4, 4, 13, 13], r: 1.5, fill: state ? bright : accent }]);
    const tab = { box: [0, 0, 130, 27], r: 2, fill: panel, a: 0.8, edge: mix(panel, edge, state ? 0.8 : 0.6) };
    add(`${w}tab${state}`, 130, 24, [tab], sliced(130, 24, 3));
    add(`${w}tab_selected${state}`, 130, 24,
      [{ ...tab, fill: raised, a: 0.95 }, { box: [2, 0, 128, 2], fill: state ? bright : accent }], sliced(130, 24, 3));
  }
  add(`${w}scroller`, 6, 32, [{ box: [1, 0, 5, 32], r: 2, fill: dim }], sliced(6, 32, 3));
  add(`${w}scroller_background`, 6, 32, [{ box: [1, 0, 5, 32], r: 2, fill: sunk, a: 0.7 }], sliced(6, 32, 3));
  add("sprites/popup/background", 236, 34, [{ box: [0, 0, 236, 34], r: 3, fill: panel, a: 0.97, edge: rim }], sliced(236, 34, 6));
  // Tooltips are drawn 12 past their text on every side; the box itself keeps to the inner 4.
  const tip = [8, 8, 92, 92];
  add("sprites/tooltip/background", 100, 100, [{ box: tip, r: 2, fill: panel, a: 0.95 }], sliced(100, 100, 12, true));
  add("sprites/tooltip/frame", 100, 100, [{ box: tip, r: 2, edge: dim }], sliced(100, 100, 12, true));
  const cells = Array.from({ length: 8 }, (_, i) => ({ box: [20 * i + 20.5, 4, 20 * i + 21.5, 18], fill: muted, a: 0.18 }));
  add("sprites/hud/hotbar", 182, 22, [{ box: [0, 0, 182, 22], r: 2, fill: panel, a: 0.72, edge: rim }, ...cells]);
  add("sprites/hud/hotbar_selection", 24, 23, [{ box: [0.5, 0, 23.5, 23], r: 2.5, edge: accent, line: 1.5 }]);
  add("sprites/hud/hotbar_offhand_left", 29, 24, [{ box: [0, 1, 22, 23], r: 2, fill: panel, a: 0.72, edge: rim }]);
  add("sprites/hud/hotbar_offhand_right", 29, 24, [{ box: [7, 1, 29, 23], r: 2, fill: panel, a: 0.72, edge: rim }]);
  add("sprites/hud/effect_background", 24, 24, [{ box: [0, 0, 24, 24], r: 2, fill: panel, a: 0.75, edge: rim }]);
  add("sprites/hud/effect_background_ambient", 24, 24, [{ box: [0, 0, 24, 24], r: 2, fill: panel, a: 0.75, edge: dim }]);
  for (const [prefix, menu, list] of [["", 0.5, 0.42], ["inworld_", 0.66, 0.4]]) {
    const all = [-1, -1, 17, 17];
    add(`${prefix}menu_background`, 16, 16, [{ box: all, fill: mix(panel, BLACK, 0.2), a: menu }]);
    add(`${prefix}menu_list_background`, 16, 16, [{ box: all, fill: mix(panel, BLACK, 0.6), a: list }]);
    for (const [name, line] of [["header", 1], ["footer", 0]]) {
      const thin = { box: [-1, line, 33, line + 1], fill: accent, a: 0.55 };
      add(`${prefix}${name}_separator`, 32, 2, [{ box: [-1, -1, 33, 3], fill: BLACK, a: 0.35 }, thin]);
    }
  }
  return files;
};

const SPLASHES = [
  "Fresh out of the forge!", "Oxidised to perfection!", "Now with extra patina!", "No garbage collector!",
  "Borrow checked!", "Tetanus free!", "Memory safe, lava not included!", "Five shades of rust!",
  "Do not polish!", "Slightly crunchy!", "Aged like fine copper!", "Fearless concurrency!",
];

// Each cube face's direction at (u, v), -1 to 1 from its top left. The cube's y points down.
const FACES = {
  0: (u, v) => [u, v, 1], 1: (u, v) => [1, v, -u], 2: (u, v) => [-u, v, -1],
  3: (u, v) => [-1, v, u], 4: (u, v) => [u, -1, v], 5: (u, v) => [u, 1, -v],
};
/** What each face sees, three numbers a pixel, in memory every worker shares. */
const drawFace = (face, views) => {
  const view = new Float32Array(views, face * FACE * FACE * 12, FACE * FACE * 3);
  for (let y = 0; y < FACE; y++) for (let x = 0; x < FACE; x++) {
    const d = FACES[face](((x + 0.5) / FACE) * 2 - 1, ((y + 0.5) / FACE) * 2 - 1), n = Math.hypot(...d);
    const { accent, dark, light } = look(d[0] / n, -d[1] / n, d[2] / n);
    view.set([accent, dark, light], (y * FACE + x) * 3);
  }
};

const drawTheme = (theme, views) => {
  const files = {
    "pack.mcmeta": JSON.stringify({ pack: {
      description: `Rust Client menus: ${theme.name}`, pack_format: 104, min_format: [104, 0], max_format: [104, 0],
    } }, null, 2),
    "assets/minecraft/texts/splashes.txt": SPLASHES.join("\n") + "\n",
  };
  const gui = "assets/minecraft/textures/gui/";
  for (const [name, data] of Object.entries(sprites(theme))) files[gui + name] = data;
  const colour = (face, x, y, px, py) => {
    const [accent, dark, light] = new Float32Array(views, (face * FACE * FACE + y * FACE + x) * 12, 3);
    return paint(theme, { accent, dark, light }, px, py);
  };
  for (const face of Object.keys(FACES)) {
    files[`${gui}title/background/panorama_${face}.png`] = png(FACE, FACE, (x, y) => colour(+face, x, y, x, y));
  }
  files["pack.png"] = png(128, 128, (x, y) => colour(0, x * 6 + 128, y * 6 + 130, x, y));
  const name = `rc_theme_${theme.key}.zip`, data = zip(files);
  fs.writeFileSync(path.join(out, name), data);
  console.log(name, (data.length / 1048576).toFixed(1), "MB,", Object.keys(files).length, "files");
};

const run = (job) => new Promise((done, fail) => {
  new Worker(__filename, { workerData: job }).on("error", fail).on("exit", (code) => (code ? fail(Error(`stopped with ${code}`)) : done()));
});
if (isMainThread) {
  (async () => {
    fs.mkdirSync(out, { recursive: true });
    const views = new SharedArrayBuffer(6 * FACE * FACE * 12);
    await Promise.all(Object.keys(FACES).map((face) => run({ face: +face, views })));
    await Promise.all(themes.map((theme) => run({ theme, views })));
  })();
} else if (workerData.theme) {
  drawTheme(workerData.theme, workerData.views);
} else {
  drawFace(workerData.face, workerData.views);
}
