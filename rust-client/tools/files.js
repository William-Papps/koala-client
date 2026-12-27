// PNG and zip writing with Node's own zlib, so the project needs no packages.
const zlib = require("zlib");

const chunk = (type, data) => {
  const body = Buffer.concat([Buffer.from(type, "latin1"), data]);
  const out = Buffer.alloc(body.length + 8);
  out.writeUInt32BE(data.length, 0);
  body.copy(out, 4);
  out.writeUInt32BE(zlib.crc32(body) >>> 0, body.length + 4);
  return out;
};

/** A PNG `w` x `h` whose pixel at (x, y) is `at(x, y)`: [r, g, b, a], each 0 to 255. */
exports.png = (w, h, at) => {
  const rows = Buffer.alloc((w * 4 + 1) * h);
  for (let y = 0; y < h; y++) {
    let p = y * (w * 4 + 1) + 1;
    for (let x = 0; x < w; x++) {
      for (const v of at(x, y)) rows[p++] = Math.max(0, Math.min(255, Math.round(v)));
    }
    // The "up" filter: smooth pictures pack far smaller as differences between rows.
    rows[y * (w * 4 + 1)] = 2;
  }
  for (let y = h - 1; y > 0; y--) {
    const row = y * (w * 4 + 1), above = row - (w * 4 + 1);
    for (let i = 1; i <= w * 4; i++) rows[row + i] = (rows[row + i] - rows[above + i]) & 255;
  }
  const head = Buffer.alloc(13);
  head.writeUInt32BE(w, 0);
  head.writeUInt32BE(h, 4);
  head.set([8, 6, 0, 0, 0], 8);
  return Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    chunk("IHDR", head),
    chunk("IDAT", zlib.deflateSync(rows, { level: 9 })),
    chunk("IEND", Buffer.alloc(0)),
  ]);
};

/** A zip of `files`: { "path/in/zip": Buffer or string }. The same files give the same bytes. */
exports.zip = (files) => {
  const parts = [], index = [];
  let at = 0;
  for (const name of Object.keys(files).sort()) {
    const data = Buffer.from(files[name]);
    const packed = zlib.deflateRawSync(data, { level: 9 });
    const path = Buffer.from(name, "utf8");
    const info = Buffer.alloc(26);
    info.writeUInt16LE(20, 0);
    info.writeUInt16LE(0x0800, 2);
    info.writeUInt16LE(8, 4);
    info.writeUInt16LE(0, 6);
    info.writeUInt16LE(0x21, 8); // 1 January 1980
    info.writeUInt32LE(zlib.crc32(data) >>> 0, 10);
    info.writeUInt32LE(packed.length, 14);
    info.writeUInt32LE(data.length, 18);
    info.writeUInt16LE(path.length, 22);
    parts.push(Buffer.from("PK\x03\x04", "latin1"), info, path, packed);
    const tail = Buffer.alloc(14);
    tail.writeUInt32LE(at, 10);
    index.push(Buffer.from("PK\x01\x02\x14\x00", "latin1"), info, tail, path);
    at += 30 + path.length + packed.length;
  }
  const central = Buffer.concat(index);
  const end = Buffer.alloc(22);
  end.write("PK\x05\x06", "latin1");
  end.writeUInt16LE(Object.keys(files).length, 8);
  end.writeUInt16LE(Object.keys(files).length, 10);
  end.writeUInt32LE(central.length, 12);
  end.writeUInt32LE(at, 16);
  return Buffer.concat([...parts, central, end]);
};
