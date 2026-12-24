#!/usr/bin/env node
/**
 * Rebuilds public/avatars/mpfb.glb from the original CC0 MPFB avatar (TalkingHead repo, avatars/mpfb.glb) with a
 * professional Indian look: espresso-black hair, a warm Indian skin tone, a plain navy top and charcoal trousers.
 * Only base-colour textures change; the mesh, skeleton, blend shapes (visemes, blinks, expressions) stay as they are.
 *
 * One-off asset step, not part of the site build. Recolour, then compress exactly as the original was (about 3 MB):
 *   npm i --no-save @gltf-transform/core@4 @gltf-transform/extensions@4 @gltf-transform/cli@4 sharp
 *   node scripts/avatar/restyle-mpfb.mjs path/to/original-mpfb.glb /tmp/mpfb-restyled.glb
 *   npx gltf-transform optimize /tmp/mpfb-restyled.glb public/avatars/mpfb.glb --compress meshopt \
 *     --texture-compress webp --texture-size 1024 --simplify false --join false --instance false --flatten false
 */
import { NodeIO } from "@gltf-transform/core";
import { ALL_EXTENSIONS } from "@gltf-transform/extensions";
import sharp from "sharp";

const [src, out] = process.argv.slice(2);
if (!src || !out) { console.error("Usage: node restyle-mpfb.mjs <original-mpfb.glb> <output.glb>"); process.exit(1); }

const clamp = (v) => (v < 0 ? 0 : v > 255 ? 255 : v);
const lum = (r, g, b) => 0.299 * r + 0.587 * g + 0.114 * b;

async function recolor(image, fn) {
  const { data, info } = await sharp(image).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  fn(data, info.width, info.height);
  return sharp(data, { raw: { width: info.width, height: info.height, channels: 4 } }).png().toBuffer();
}

// Hair: keep the strand detail (brightness), recolour from near-black to espresso brown highlights.
function hair(d) {
  for (let i = 0; i < d.length; i += 4) {
    const l = lum(d[i], d[i + 1], d[i + 2]) / 255;
    const t = Math.pow(l, 1.25);
    d[i] = clamp(14 + t * 70); d[i + 1] = clamp(10 + t * 48); d[i + 2] = clamp(9 + t * 36);
  }
}

// Skin: warm medium-brown tone. Multiplying keeps pores, shading and lip colour, only deeper and warmer.
function skin(d) {
  const tint = [0.63, 0.47, 0.36];
  for (let i = 0; i < d.length; i += 4) {
    for (let c = 0; c < 3; c++) d[i + c] = clamp(255 * Math.pow((d[i + c] * tint[c]) / 255, 1.04));
  }
}

// Clothes: the texture holds the T-shirt (top half and the two sleeve pieces at bottom right) and jeans (bottom left)
// on a light grey background. Fabric shading comes from the blue cloth only; the logo and orange trim are painted over.
function clothes(d, w, h) {
  const isBg = (r, g, b) => Math.abs(r - g) < 14 && Math.abs(g - b) < 14 && r > 165;
  const isBlue = (r, g, b) => b > r + 25 && b > g;
  let sum = 0, n = 0;
  for (let i = 0; i < d.length; i += 4) if (isBlue(d[i], d[i + 1], d[i + 2])) { sum += lum(d[i], d[i + 1], d[i + 2]); n++; }
  const mean = sum / n;
  const navy = [26, 39, 68], charcoal = [52, 55, 61];
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const i = (y * w + x) * 4, r = d[i], g = d[i + 1], b = d[i + 2];
    if (isBg(r, g, b) && !(y < h * 0.45 && x > w * 0.08 && x < w * 0.92 && lum(r, g, b) < 200)) continue;
    const jeans = y > h * 0.44 && x < w * 0.58;
    const base = jeans ? charcoal : navy;
    // Shade from the cloth's own brightness, but flatten print and trim so they disappear.
    const s = isBlue(r, g, b) ? Math.min(1.12, Math.max(0.86, lum(r, g, b) / mean)) : 1;
    d[i] = clamp(base[0] * s); d[i + 1] = clamp(base[1] * s); d[i + 2] = clamp(base[2] * s);
  }
}

const io = new NodeIO().registerExtensions(ALL_EXTENSIONS);
const doc = await io.read(src);
const steps = { body: skin, casualsuit: clothes, ponytail: hair };
for (const m of doc.getRoot().listMaterials()) {
  const key = Object.keys(steps).find((k) => m.getName().toLowerCase().includes(k));
  const tex = m.getBaseColorTexture();
  if (!key || !tex) continue;
  tex.setImage(new Uint8Array(await recolor(Buffer.from(tex.getImage()), steps[key]))).setMimeType("image/png");
  console.log(`recoloured ${m.getName()} (${key})`);
}
// The top's surface-detail (normal) map still carries the old logo, so drop it for a clean plain top.
for (const m of doc.getRoot().listMaterials()) if (/casualsuit/i.test(m.getName())) m.setNormalTexture(null);
// Eyebrows and lashes are plain colours; make them a soft black.
for (const m of doc.getRoot().listMaterials()) if (/eyebrow|eyelash/i.test(m.getName())) m.setBaseColorFactor([0.03, 0.02, 0.02, 1]);

await io.write(out, doc);
console.log(`wrote ${out}`);
