# Brand images

Bitanon's logo and the project marks, drawn in code with the shapes, colors
and rules of the
[Bitanon brand kit](https://github.com/bitanon/agent-skills/tree/main/plugins/brand/skills/brand-assets).

| Path | Holds |
| --- | --- |
| `logo.py` | Draws `logo/*.svg`. Change it, never the SVGs. |
| `cover.py` | Draws `social/*.svg`. Change it, never the SVGs. |
| `render.mjs` | Renders the site's logo, favicon and home screen icon, `logo/avatar.png`, and the images in `social/`. |
| `draw.py` | Draws the project marks. Change it, never the SVGs. |
| `marks/<slug>.svg` | The mark of each project that has no logo in its own repository. |
| `../src/assets/brand/toolbox.svg` | The Toolbox mark. |

## The logo

The routed bloom. A chip sits on a gold disc, and its circuit traces close into
eight petals: Bitanon, the garden of bits. The 24 holes in the rim spell "bit"
in binary, clockwise from the top. A large hole is a 0, a small one is a 1.

| File in `logo/` | Use |
| --- | --- |
| `logo.svg` | The logo, above 32 px |
| `small.svg` | 25 to 32 px, as in the site header. The circle and line from inside each petal, a keyhole, around the chip in a ring |
| `tiny.svg` | 24 px and below, as in browser tabs. The same without the ring |
| `avatar.svg`, `avatar.png` | Profile pictures, which sites crop to a circle |
| `icon.svg` | `small.svg` for home screens, which phones crop to their own shape |
| `mark.svg` | `tiny.svg` in gold, without the disc |
| `lockup-dark.svg`, `lockup-light.svg` | With the name, for dark and for light pages |

## Covers and social image

The garden of bits: ones and zeros that grow as plants in the projects' colors,
around the logo, which stands as the tallest flower.

| File in `social/` | Use |
| --- | --- |
| `bluesky-cover.jpg` | The Bluesky cover, 3000 by 1000 |
| `mastodon-cover.png` | The Mastodon header, 1500 by 500 |
| `github.png` | The preview picture of links to this repository, 1280 by 640 |

## The marks

One family with the Cipherglass logo: a letter or sign drawn as a thick rounded
line in the project's color, around an engraved ring and an amber dot.

| Project | Mark |
| --- | --- |
| convertlib | A 1 and a 0, side by side |
| hashlib | A hash sign, woven over and under |
| cipherlib | Two halves that close around a secret |
| openzl | A Z pressed down to a single dot |
| microbench | A micro sign that holds the measured moment |
| Toolbox | Three tools, and the one you picked |

`scripts/sync.mjs` turns a mark into `public/marks/<slug>.png`. A project whose
entry in `projects.config.mjs` names an `icon` in its own repository uses that
image instead.

## Rebuild

With [agent-skills](https://github.com/bitanon/agent-skills) checked out beside
this repository:

```sh
python brand/logo.py ../agent-skills/plugins/brand/skills/brand-assets/scripts Geist-SemiBold.ttf
python brand/cover.py ../agent-skills/plugins/brand/skills/brand-assets/scripts <folder with Geist-Medium.ttf and Geist-SemiBold.ttf>
node brand/render.mjs
python brand/draw.py ../agent-skills/plugins/brand/skills/brand-assets/scripts
```
