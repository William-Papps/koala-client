// Builds the three saved setups the Horizon launcher can import:
//   node rust-client/tools/make_setups.js
// Needs the packs (make_theme.js) and the built mod (rust-client/build/rc_hud.hmod).
const fs = require("fs"), path = require("path");
const { zip } = require("./files"), { themes } = require("./themes");
const root = path.join(__dirname, ".."), out = path.join(root, "setups");
const lines = (all) => Object.entries(all).map(([k, v]) => `${k}:${v}\n`).join("");

const options = {
  version: 5141, // 26.4.1's. Without it the game treats the file as a very old one and rewrites it.
  renderDistance: 12,
  guiScale: 3,
  enableVsync: false,
  maxFps: 260, // the slider's "Unlimited"
  toggleSprint: true,
  toggleCrouch: true,
  resourcePacks: '["vanilla","file/rc_theme_ember.zip"]',
};
const extras = {
  // Which boxes show. Top left: FPS, ping, clicks, position. Keys sit on the left, armour by the hotbar.
  hudFps: true, hudPing: true, hudCps: true, hudCoords: true, hudKeys: true, hudArmour: true, hudEffects: true,
  hudOpacity: 80,
  // Two "hudPlace" lines, so they are written apart from the rest.
  crosshair: true, crosshairShape: "cross", crosshairColour: "white", crosshairOutline: true,
  lowFire: 40,
  titleBannerMode: "both",
  // Other Horizon players don't see that you use Horizon.
  horizonListed: false,
};
const places = "hudPlace:keys,0.0000,0.5500,100\nhudPlace:armour,0.7500,1.0000,100\n";

const setups = {
  Public: { about: "For public servers. Nothing here is on the lists of features servers ban that we checked." , extras: {} },
  Everything: {
    about: "Adds fullbright, the combo counter and the hit distance. Some servers ban these: use it where they are allowed.",
    extras: { fullbright: true, hudCombo: true, hudReach: true },
  },
  Shaders: { about: "The same as Public. Add a shader pack to it: expect far lower FPS.", extras: {} },
};

const mod = path.join(root, "build/rc_hud.hmod");
if (!fs.existsSync(mod)) throw Error(`${mod} is missing: build the mod first.`);
fs.mkdirSync(out, { recursive: true });
for (const [name, setup] of Object.entries(setups)) {
  const files = {
    "modrinth.index.json": JSON.stringify({
      formatVersion: 1, game: "minecraft", versionId: "0.1.0", name: `Rust ${name}`, summary: setup.about,
      files: [], dependencies: { minecraft: "26.4.1" },
    }, null, 2),
    "overrides/options.txt": lines(options),
    "overrides/horizon-extras.txt": lines({ ...extras, ...setup.extras }) + places,
    "overrides/horizon-mods.txt": lines({ "mod.rc_hud": true }),
    "overrides/horizon-mods/rc_hud.hmod": fs.readFileSync(mod),
  };
  for (const { key } of themes) {
    const pack = `rc_theme_${key}.zip`;
    files[`overrides/resourcepacks/${pack}`] = fs.readFileSync(path.join(root, "packs", pack));
  }
  const file = `Rust ${name}.mrpack`, data = zip(files);
  fs.writeFileSync(path.join(out, file), data);
  console.log(file, (data.length / 1048576).toFixed(1), "MB");
}
