// Converts product and brand images to WebP: a full image (longest side <= 1600 px) and a
// 640 px "-640.webp" version for grids and phones. Updates data/store/products.json to match.
// Originals are kept in ../pearlreserves_media_original (and pearl_catalog/).
// Usage: node scripts/optimize_images.mjs
import fs from "node:fs";
import path from "node:path";
import sharp from "sharp";

const root = process.cwd();
const FULL = 1600, THUMB = 640, Q = 80;
sharp.concurrency(4);

function walk(dir) {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) =>
    e.isDirectory() ? walk(path.join(dir, e.name)) : [path.join(dir, e.name)]);
}

async function convert(file) {
  const out = file.replace(/\.(jpe?g|png)$/i, ".webp");
  const thumb = out.replace(/\.webp$/, "-640.webp");
  const img = sharp(file, { failOn: "none" }).rotate();
  const full = await img.clone().resize(FULL, FULL, { fit: "inside", withoutEnlargement: true })
    .webp({ quality: Q, effort: 5 }).toFile(out);
  await img.clone().resize(THUMB, THUMB, { fit: "inside", withoutEnlargement: true })
    .webp({ quality: 76, effort: 5 }).toFile(thumb);
  fs.unlinkSync(file);
  return { out, w: full.width, h: full.height };
}

const files = [...walk(path.join(root, "public/media")), ...walk(path.join(root, "public/brand"))]
  .filter((f) => /\.(jpe?g|png)$/i.test(f));
const dims = new Map();
let done = 0;
const queue = [...files];
await Promise.all(Array.from({ length: 6 }, async () => {
  while (queue.length) {
    const f = queue.shift();
    try {
      const r = await convert(f);
      dims.set("/" + path.relative(path.join(root, "public"), f), r);
    } catch (e) { console.error("FAILED", f, e.message); }
    if (++done % 100 === 0) console.log(`${done}/${files.length}`);
  }
}));

const pPath = path.join(root, "data/store/products.json");
const products = JSON.parse(fs.readFileSync(pPath, "utf-8"));
let updated = 0, missing = 0;
for (const p of products) {
  for (const im of p.images) {
    const d = dims.get(im.src);
    if (d) { im.src = im.src.replace(/\.(jpe?g|png)$/i, ".webp"); im.w = d.w; im.h = d.h; updated++; }
    else if (!im.src.endsWith(".webp")) missing++;
  }
}
fs.writeFileSync(pPath, JSON.stringify(products, null, 2));
console.log(`converted ${dims.size}/${files.length} files; product image refs updated ${updated}, unmatched ${missing}`);
