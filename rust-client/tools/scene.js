// The title background: a dark rust-lit valley, made from noise. Nothing here comes from Minecraft.
const hash = (x, y, z) => {
  let h = Math.imul(x, 374761393) ^ Math.imul(y, 668265263) ^ Math.imul(z, 2147483647 - 1274126177);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
};
const ease = (t) => t * t * (3 - 2 * t);
const mix = (a, b, t) => a + (b - a) * t;
const noise = (x, y, z) => {
  const X = Math.floor(x), Y = Math.floor(y), Z = Math.floor(z);
  const u = ease(x - X), v = ease(y - Y), w = ease(z - Z);
  const row = (j, k) => mix(hash(X, Y + j, Z + k), hash(X + 1, Y + j, Z + k), u);
  return mix(mix(row(0, 0), row(1, 0), v), mix(row(0, 1), row(1, 1), v), w);
};
const layers = (x, y, z, octaves) => {
  let sum = 0, size = 0.5, total = 0;
  for (let i = 0; i < octaves; i++) {
    sum += size * noise(x, y, z);
    total += size;
    x = x * 2.03 + 17; y = y * 2.03 + 5; z = z * 2.03 + 11;
    size /= 2;
  }
  return sum / total;
};
// Far to near: how high each ridge stands, how rough it is, and how much haze is in front of it.
const RIDGES = [[0.12, 0.13, 2.6, 0.42], [0.04, 0.12, 3.4, 0.2], [-0.07, 0.1, 5, 0.06]];

/** Looking along `x`, `up`, `z`: how much accent and how much dark there is, before colouring. */
exports.look = (x, up, z) => {
  const flat = Math.hypot(x, z), height = Math.atan2(up, flat), turn = Math.atan2(x, z);
  const [cx, cz] = flat > 1e-6 ? [x / flat, z / flat] : [0, 1];
  const toward = Math.exp(-((turn / 0.75) ** 2)) + 0.16;
  for (let i = RIDGES.length - 1; i >= 0; i--) {
    const [base, rough, scale, haze] = RIDGES[i];
    const top = base + rough * 2 * (layers(cx * scale + i * 31, i * 7, cz * scale, 5) - 0.5);
    if (height < top) {
      const depth = Math.max(0, 1 - (top - height) * 2.2);
      return { accent: haze * toward * depth, dark: 0.32 + 0.1 * i, light: 0 };
    }
  }
  const low = Math.exp(-Math.max(0, height) / 0.24);
  const cloud = Math.max(0, layers(x * 2.2, up * 7, z * 2.2, 5) - 0.46) * 2.2;
  const fade = Math.min(1, flat * 1.4);
  let accent = toward * low * 0.95 + cloud * fade * (0.1 + 0.5 * toward * Math.exp(-Math.max(0, height) / 0.5));
  // Sparks in the dark part of the sky.
  let light = 0;
  const G = 90, gx = x * G, gy = up * G, gz = z * G;
  const cell = [Math.floor(gx), Math.floor(gy), Math.floor(gz)];
  if (hash(cell[0] + 900, cell[1] + 40, cell[2] + 77) > 0.9965) {
    const far = Math.hypot(gx - cell[0] - 0.5, gy - cell[1] - 0.5, gz - cell[2] - 0.5);
    light = Math.max(0, 1 - far * 2.6) * (1 - Math.min(1, accent * 1.6));
  }
  return { accent, dark: 0.62, light };
};
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
/** The colour of `look`'s answer in a theme, dithered so the dark sky shows no bands. */
exports.paint = ({ panel, accent, text }, seen, x, y) => {
  const step = BAYER[(y & 3) * 4 + (x & 3)] / 16 - 0.47;
  const glow = 1 - Math.exp(-seen.accent * 1.5);
  return [0, 1, 2]
    .map((i) => panel[i] * seen.dark * (1 - glow) + accent[i] * glow + (text[i] - panel[i]) * seen.light * 0.75)
    .map((v) => Math.floor(v + 0.5 + step))
    .concat(255);
};
