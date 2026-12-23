#!/usr/bin/env node
// Renders the site's logo and icons from brand/logo/, which brand/logo.py
// draws, and the covers and the social image from brand/social/, which
// brand/cover.py draws: node brand/render.mjs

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

const social = (name, width) => sharp(path.join(here, 'social', `${name}.svg`)).resize(width);
await social('cover', 3000).jpeg({ quality: 94 }).toFile(path.join(here, 'social/bluesky-cover.jpg'));
await social('cover', 1500).png().toFile(path.join(here, 'social/mastodon-cover.png'));
await social('github', 1280).png().toFile(path.join(here, 'social/github.png'));
