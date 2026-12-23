#!/usr/bin/env node
// Renders the site's logo and favicons from the SVG that brand/draw.py writes:
// node brand/render.mjs

import path from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const logo = path.join(root, 'src/assets/brand/logo.svg');
const at = (size) => sharp(logo).resize(size, size).png().toBuffer();

await sharp(await at(384)).toFile(path.join(root, 'src/assets/logo.png'));
await sharp(await at(64)).toFile(path.join(root, 'public/favicon.png'));
// Home screens need an opaque square: the disc on the kit's ground.
await sharp({ create: { width: 180, height: 180, channels: 3, background: '#0A0B0E' } })
  .composite([{ input: await at(148), gravity: 'center' }])
  .png()
  .toFile(path.join(root, 'public/apple-touch-icon.png'));
