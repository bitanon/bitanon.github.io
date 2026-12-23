#!/usr/bin/env node
// Renders the site's logo and icons from brand/logo/, which brand/logo.py
// draws: node brand/render.mjs

import path from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

const here = path.dirname(fileURLToPath(import.meta.url));
const render = (name, size, to) =>
  sharp(path.join(here, 'logo', `${name}.svg`))
    .resize(size, size)
    .png()
    .toFile(path.join(here, '..', to));

await render('logo', 512, 'src/assets/logo.png');
await render('favicon', 64, 'public/favicon.png');
await render('avatar', 180, 'public/apple-touch-icon.png');
await render('avatar', 1024, 'brand/logo/avatar.png');
