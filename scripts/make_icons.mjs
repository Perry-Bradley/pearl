// Builds favicon.ico, apple-icon.png, PWA icons and the 1200x630 social share image.
// Usage: node scripts/make_icons.mjs
import fs from "node:fs";
import sharp from "sharp";

const svg = fs.readFileSync("src/app/icon.svg");
const png = (size) => sharp(svg, { density: 72 * size / 64 * 4 }).resize(size, size).png().toBuffer();

// ICO with embedded PNGs (16, 32, 48)
const sizes = [16, 32, 48];
const imgs = await Promise.all(sizes.map(png));
const header = Buffer.alloc(6 + 16 * sizes.length);
header.writeUInt16LE(0, 0); header.writeUInt16LE(1, 2); header.writeUInt16LE(sizes.length, 4);
let offset = header.length;
sizes.forEach((s, i) => {
  const o = 6 + 16 * i;
  header.writeUInt8(s, o); header.writeUInt8(s, o + 1); header.writeUInt8(0, o + 2); header.writeUInt8(0, o + 3);
  header.writeUInt16LE(1, o + 4); header.writeUInt16LE(32, o + 6);
  header.writeUInt32LE(imgs[i].length, o + 8); header.writeUInt32LE(offset, o + 12);
  offset += imgs[i].length;
});
fs.writeFileSync("src/app/favicon.ico", Buffer.concat([header, ...imgs]));

// Apple touch icon: full-bleed square (iOS rounds the corners itself)
const appleSvg = svg.toString().replace('rx="14"', 'rx="0"');
await sharp(Buffer.from(appleSvg), { density: 72 * 180 / 64 * 4 }).resize(180, 180).png().toFile("src/app/apple-icon.png");
fs.writeFileSync("public/icon-192.png", await png(192));
fs.writeFileSync("public/icon-512.png", await png(512));

// Social share image, 1200 x 630
const src = process.argv[2];
if (src) {
  await sharp(src).resize(1200, 630, { fit: "cover", position: sharp.strategy.attention })
    .jpeg({ quality: 84, mozjpeg: true }).toFile("public/og-cover.jpg");
}
console.log("icons done");
