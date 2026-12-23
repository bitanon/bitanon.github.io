# Brand images

The site's logo, the project marks and the engraving, drawn in code with the
shapes, colors and rules of the
[Bitanon brand kit](https://github.com/bitanon/agent-skills/tree/main/plugins/brand/skills/brand-assets).

| Path | Holds |
| --- | --- |
| `draw.py` | Draws every SVG below. Change it, never the SVGs. |
| `render.mjs` | Renders the logo PNG and the favicons from `logo.svg`. |
| `marks/<slug>.svg` | The mark of each project that has no logo in its own repository. |
| `../src/assets/brand/` | The Toolbox mark, the logo, and the rings and bands the landing page is engraved with. |

## The marks

One family with the Cipherglass logo: a letter or sign drawn as a thick rounded
line in the project's color, around an engraved ring and an amber dot.

| Project | Mark |
| --- | --- |
| convertlib | A 1 and a 0, the two halves of the Bitanon b |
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
python brand/draw.py ../agent-skills/plugins/brand/skills/brand-assets/scripts
node brand/render.mjs
```
