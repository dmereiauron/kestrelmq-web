import { mkdir, writeFile } from "node:fs/promises";
import sharp from "sharp";
import { BRAND_AMBER, BRAND_BACKGROUND, DIVING_WING_PATH } from "../packages/ui/src/config/brand.ts";

const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="32" height="32" viewBox="0 0 32 32"><rect width="32" height="32" rx="6" fill="${BRAND_BACKGROUND}"/><path d="${DIVING_WING_PATH}" fill="${BRAND_AMBER}"/></svg>\n`;
const png = (size) => sharp(Buffer.from(svg), { density: 576 }).resize(size, size).png().toBuffer();
const sizes = [32, 48];
const frames = await Promise.all(sizes.map(png));
const header = Buffer.alloc(6 + frames.length * 16);
header.writeUInt16LE(1, 2);
header.writeUInt16LE(frames.length, 4);
let offset = header.length;
frames.forEach((frame, i) => {
  const entry = 6 + i * 16;
  header[entry] = sizes[i];
  header[entry + 1] = sizes[i];
  header.writeUInt16LE(1, entry + 4);
  header.writeUInt16LE(32, entry + 6);
  header.writeUInt32LE(frame.length, entry + 8);
  header.writeUInt32LE(offset, entry + 12);
  offset += frame.length;
});
const assets = { "icon.svg": svg, "favicon.ico": Buffer.concat([header, ...frames]), "favicon-96.png": await png(96), "apple-touch-icon.png": await png(180) };
for (const app of ["web", "dashboard"]) {
  const dir = new URL(`../apps/${app}/public/`, import.meta.url);
  await mkdir(dir, { recursive: true });
  for (const [name, data] of Object.entries(assets)) await writeFile(new URL(name, dir), data);
}
