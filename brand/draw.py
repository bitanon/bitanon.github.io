"""Draws the site's brand images with the shapes of the Bitanon brand kit.

python brand/draw.py <agent-skills>/plugins/brand/skills/brand-assets/scripts

The kit is https://github.com/bitanon/agent-skills. This writes the marks of
the projects that hold no logo of their own (brand/marks/<slug>.svg, turned
into images by scripts/sync.mjs), the Toolbox mark, the site's logo and the
engraving behind the landing page.

Every mark is one family: a letter or sign drawn as a thick rounded line in
the project's color, on the kit's ground, around an engraved ring and an amber
dot, the bit at the heart of each project.
"""

import math
import sys
from pathlib import Path

sys.path.insert(0, sys.argv[1])
from kit import document  # noqa: E402
from shapes import GROUND, bit_b, f, guilloche, point  # noqa: E402

HERE = Path(__file__).resolve().parent
ASSETS = HERE.parent / "src" / "assets" / "brand"
WIDTH = 76


def gradient(light, deep):
    """The project's color, from [light] at the top left to [deep]."""
    return (
        '<linearGradient id="ink" gradientUnits="userSpaceOnUse" x1="170" y1="170" x2="850" y2="850">'
        f'<stop offset="0" stop-color="{light}"/><stop offset="1" stop-color="{deep}"/></linearGradient>'
        '<clipPath id="tile"><rect width="1024" height="1024" rx="230"/></clipPath>'
    )


def line(d, width=WIDTH, stroke="url(#ink)"):
    return (
        f'<path d="{d}" fill="none" stroke="{stroke}" stroke-width="{f(width)}" '
        'stroke-linecap="round" stroke-linejoin="round"/>'
    )


def heart(x, y, dot, ring, color, amp=17, waves=22):
    """The amber dot in its engraved ring, centred on (x, y)."""
    return guilloche(ring, amp, waves, 12, 2.6, 0.85, x, y, color=color) + (
        f'<circle cx="{f(x)}" cy="{f(y)}" r="{f(dot)}" fill="url(#amber)"/>'
    )


def convertlib(color):
    """A 1 and a 0: the two halves of the Bitanon b, side by side."""
    x, y, r = 610, 512, 250
    zero = f'<circle cx="{x}" cy="{y}" r="{r}" fill="none" stroke="url(#ink)" stroke-width="{WIDTH}"/>'
    return heart(x, y, 82, 156, color, 15, 18) + zero + line("M154 372L244 262V762")


def hashlib(color):
    """A hash sign, woven over and under like the engraving."""
    a, reach, slant = 160, 338, 20
    left, right = 512 - a, 512 + a

    def up(x, y0, y1):
        return f"M{f(x + slant * (512 - y0) / reach)} {f(y0)}L{f(x + slant * (512 - y1) / reach)} {f(y1)}"

    def across(y, x0, x1):
        return f"M{f(x0)} {f(y)}H{f(x1)}"

    top, low, gap = 512 - a, 512 + a, WIDTH + 44
    body = line(up(left, 512 - reach, 512 + reach)) + line(up(right, 512 - reach, 512 + reach))
    # The top bar passes over the left upright and under the right one; the
    # low bar the other way round. A ground-colored edge cuts the gaps.
    cut = lambda d: f'<path d="{d}" fill="none" stroke="url(#ground)" stroke-width="{gap}"/>'  # noqa: E731
    body += cut(across(top, left - 60, left + 96)) + line(across(top, 512 - reach, 512 + reach))
    body += cut(across(low, right - 96, right + 60)) + line(across(low, 512 - reach, 512 + reach))
    body += cut(up(right, top - 62, top + 62)) + line(up(right, 512 - reach, 512 + 40))
    body += cut(up(left, low - 62, low + 62)) + line(up(left, 512 - 40, 512 + reach))
    return body + heart(512, 512, 54, 88, color, 8, 16)


def cipherlib(color):
    """Two halves that close around the secret."""
    d, g = 322, 62
    over = f"M{512 - d} {512 - g}L512 {512 - d - g + 20}L{512 + d} {512 - g}"
    under = f"M{512 - d} {512 + g}L512 {512 + d + g - 20}L{512 + d} {512 + g}"
    return heart(512, 512, 84, 152, color, 15, 18) + line(over) + line(under)


def openzl(color):
    """A Z whose stroke is pressed down to a single dot."""
    e, r = 292, 246
    x, y = point(r, -math.pi / 4)
    top = f"M{512 - e} {512 - e}H{512 + e}L{f(x)} {f(y)}"
    low = f"M{512 + e} {512 + e}H{512 - e}L{f(1024 - x)} {f(1024 - y)}"
    return heart(512, 512, 84, 150, color, 15, 18) + line(top) + line(low)


def microbench(color):
    """A micro sign that holds the measured moment."""
    r, y = 224, 474
    left, right = 512 - r, 512 + r
    cup = f"M{left} 232V{y}A{r} {r} 0 0 0 {right} {y}V232"
    return heart(512, y - 14, 74, 132, color, 13, 18) + line(cup) + line(f"M{left} {y}V836")


def toolbox(color):
    """Three tools, and the one you picked."""
    c, s = 158, 218
    cells = "".join(
        f'<rect x="{f(512 + dx * c - s / 2)}" y="{f(512 + dy * c - s / 2)}" width="{s}" height="{s}" rx="62" '
        f'fill="none" stroke="url(#ink)" stroke-width="{WIDTH}"/>'
        for dx, dy in ((-1, -1), (1, -1), (-1, 1))
    )
    return cells + heart(512 + c, 512 + c, 74, 126, color, 13, 18)


MARKS = {
    "convertlib": (convertlib, "#FFE3AE", "#F5A524"),
    "hashlib": (hashlib, "#A6F4C5", "#17C964"),
    "cipherlib": (cipherlib, "#CFC8FF", "#7C6CFF"),
    "openzl": (openzl, "#FFC2D3", "#FF5C8A"),
    "microbench": (microbench, "#B5F3FD", "#22D3EE"),
    "toolbox": (toolbox, "#FFFFFF", "#AEB4C2"),
}


def tile(draw, light, deep, label):
    body = f'<g clip-path="url(#tile)"><rect width="1024" height="1024" fill="url(#ground)"/>{draw(light)}</g>'
    return document(1024, 1024, body, f"{label} logo", gradient(light, deep))


def logo():
    """The kit's small icon: the b on its amber disc."""
    body = '<circle cx="512" cy="512" r="512" fill="url(#amber)"/>'
    body += guilloche(452, 18, 40, 10, 3, 0.3, color="#B45309", uid="rim")
    return document(1024, 1024, body + bit_b(512, 512, 600, GROUND), "Bitanon")


def rosette():
    """The woven ring that the projects orbit on, in white: the page colors it."""
    bands = (
        guilloche(470, 26, 48, 14, 1.6, 0.9, color="#fff", uid="a")
        + guilloche(300, 20, 36, 12, 1.6, 0.8, color="#fff", uid="b")
    )
    return document(1024, 1024, bands, "")


def engraving():
    """Bands of engraving around the centre, in white, for CSS masks."""
    bands, r, i = [], 170, 0
    while r < 1000:
        waves = max(16, round(2 * math.pi * r / 60))
        bands.append(guilloche(r, 17, waves, 9, 1.4, 1, 1000, 1000, color="#fff", uid=f"e{i}"))
        r, i = r + 76, i + 1
    return document(2000, 2000, "".join(bands), "")


def save(path, svg):
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(svg)
    print(f"{path.relative_to(HERE.parent)}  {len(svg) / 1024:.0f} KB")


for name, (draw, light, deep) in MARKS.items():
    folder = ASSETS if name == "toolbox" else HERE / "marks"
    save(folder / f"{name}.svg", tile(draw, light, deep, name))
save(ASSETS / "logo.svg", logo())
save(ASSETS / "rosette.svg", rosette())
save(ASSETS / "engraving.svg", engraving())
