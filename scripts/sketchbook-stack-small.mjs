// Smaller stack images for the sketchbook cube (phones, tablets, 1x screens).
// On the largest phone (430 px wide, 3x) a sheet's drawing is ~650 device px
// on its long side, so 720 px covers every phone; 2x desktops keep the
// 1320 px -stack.webp. Source: the existing -stack.webp (what the cube shows).
// The page picks the file in decodeSheet() (public/sketchbook/sketchbook.js).
// usage: node scripts/sketchbook-stack-small.mjs   (skips files that exist)
import sharp from 'sharp'
import { readdirSync, existsSync } from 'node:fs'
const dir = new URL('../public/sketchbook/', import.meta.url).pathname
for (const f of readdirSync(dir).filter(f => f.endsWith('-stack.webp'))) {
  const out = dir + f.replace('-stack.webp', '-stack-720.webp')
  if (existsSync(out)) continue
  const info = await sharp(dir + f).resize(720, 720, { fit: 'inside' }).webp({ quality: 82, effort: 6 }).toFile(out)
  console.log(f, '->', info.width + 'x' + info.height, Math.round(info.size / 1024) + ' KB')
}
