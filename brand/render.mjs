#!/usr/bin/env node
// Renders the site's logo and icons from brand/logo/, which brand/logo.py
// draws, and the covers and the social image from brand/social/, which
// brand/cover.py draws: node brand/render.mjs

import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

const here = path.dirname(fileURLToPath(import.meta.url));
const render = (name, size, to) =>
  sharp(path.join(here, 'logo', `${name}.svg`))
    .resize(size, size)
    .png()
    .toFile(path.join(here, '..', to));

// An .ico holds one image for each size, so browsers show the drawing made for
// the size they need: a 6 byte header, a 16 byte entry per image, the PNGs.
async function favicon(drawings, to) {
  const images = await Promise.all(
    Object.entries(drawings).map(async ([size, name]) => ({
      size: Number(size),
      png: await sharp(path.join(here, 'logo', `${name}.svg`)).resize(Number(size)).png().toBuffer(),
    })),
  );
  const head = Buffer.alloc(6 + 16 * images.length);
  head.writeUInt16LE(1, 2); // an icon
  head.writeUInt16LE(images.length, 4);
  let offset = head.length;
  images.forEach(({ size, png }, i) => {
    const at = 6 + 16 * i;
    head.writeUInt8(size, at);
    head.writeUInt8(size, at + 1);
    head.writeUInt16LE(1, at + 4); // color planes
    head.writeUInt16LE(32, at + 6); // bits per pixel
    head.writeUInt32LE(png.length, at + 8);
    head.writeUInt32LE(offset, at + 12);
    offset += png.length;
  });
  await fs.writeFile(path.join(here, '..', to), Buffer.concat([head, ...images.map((image) => image.png)]));
}

await render('logo', 512, 'src/assets/logo.png');
await render('small', 128, 'src/assets/logo-small.png');
await favicon({ 16: 'tiny', 24: 'tiny', 32: 'small', 48: 'small' }, 'public/favicon.ico');
await render('icon', 180, 'public/apple-touch-icon.png');
await render('avatar', 1024, 'brand/logo/avatar.png');

const social = (name, width) => sharp(path.join(here, 'social', `${name}.svg`)).resize(width);
await social('cover', 3000).jpeg({ quality: 94 }).toFile(path.join(here, 'social/bluesky-cover.jpg'));
await social('cover', 1500).png().toFile(path.join(here, 'social/mastodon-cover.png'));
await social('github', 1280).png().toFile(path.join(here, 'social/github.png'));
