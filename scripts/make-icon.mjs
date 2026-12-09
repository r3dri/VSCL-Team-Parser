import fs from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';

const SRC = 'resources/icon.svg';
if (!fs.existsSync(SRC)) {
  console.error(`Не найден ${SRC}`);
  process.exit(1);
}
const svg = fs.readFileSync(SRC);
const render = (s) => sharp(svg, { density: 384 }).resize(s, s, { fit: 'contain', background: { r: 0, g: 0, b: 0, alpha: 0 } }).png().toBuffer();

const ICO_SIZES = [16, 24, 32, 48, 64, 128, 256];
const frames = [];
for (const s of ICO_SIZES) frames.push({ s, buf: await render(s) });

const header = Buffer.alloc(6);
header.writeUInt16LE(0, 0);
header.writeUInt16LE(1, 2);
header.writeUInt16LE(frames.length, 4);

const dir = Buffer.alloc(16 * frames.length);
let offset = 6 + dir.length;
frames.forEach(({ s, buf }, i) => {
  const o = i * 16;
  dir.writeUInt8(s === 256 ? 0 : s, o);
  dir.writeUInt8(s === 256 ? 0 : s, o + 1);
  dir.writeUInt8(0, o + 2);
  dir.writeUInt8(0, o + 3);
  dir.writeUInt16LE(1, o + 4);
  dir.writeUInt16LE(32, o + 6);
  dir.writeUInt32LE(buf.length, o + 8);
  dir.writeUInt32LE(offset, o + 12);
  offset += buf.length;
});

fs.writeFileSync('resources/icon.ico', Buffer.concat([header, dir, ...frames.map((f) => f.buf)]));
fs.writeFileSync('resources/icon.png', await render(512));
fs.writeFileSync('resources/tray.png', await render(32));
fs.mkdirSync(path.join('src', 'assets'), { recursive: true });
fs.writeFileSync('src/assets/icon.png', await render(128));

const kb = (p) => (fs.statSync(p).size / 1024).toFixed(1) + ' КБ';
console.log('icon.ico   ', ICO_SIZES.join('/'), kb('resources/icon.ico'));
console.log('icon.png    512×512', kb('resources/icon.png'));
console.log('tray.png    32×32  ', kb('resources/tray.png'));
console.log('src/assets/icon.png 128×128', kb('src/assets/icon.png'));