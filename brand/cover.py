"""Draws the garden of bits, ones and zeros that grow as plants in the
projects' colors around the logo in full bloom, as the cover of Bitanon's social
media profiles and as this repository's social image.

python brand/cover.py <agent-skills>/plugins/brand/skills/brand-assets/scripts <fonts folder>

The fonts folder holds Geist-Medium and Geist-SemiBold. Writes
brand/social/cover.svg, 3000 by 1000, and brand/social/github.svg, 2560 by
1280. Then `node brand/render.mjs` makes the images.

Sites crop the cover: Bluesky shows the middle 4:1 on a computer and cuts the sides
on a phone, and lays the profile picture over the bottom left corner. The
words stay clear of all three.
"""
import random
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
import logo  # noqa: E402  (puts the kit's scripts on the path)
from glyphs import Font, text_path  # noqa: E402
from shapes import f  # noqa: E402

def leaf(x, y, angle, length, width, bend, uid):
    """A leaf from (x, y): two halves either side of a midrib that [bend]s."""
    L, W = length, width
    back = f"C{f(L * .68)} {f(bend)} {f(L * .3)} {f(bend * .75)} 0 0Z"
    over = f"M0 0C{f(L * .06)} {f(-W * .52 + bend * .4)} {f(L * .52)} {f(-W * .74 + bend)} {f(L)} 0"
    under = f"M0 0C{f(L * .2)} {f(W * .5 + bend * .4)} {f(L * .66)} {f(W * .52 + bend)} {f(L)} 0"
    return (f'<g transform="translate({f(x)} {f(y)}) rotate({f(angle)})"><path d="{over}{back}" fill="url(#{uid}-lit)"/>'
            f'<path d="{under}{back}" fill="url(#{uid}-shade)"/></g>')


# Light and deep color of each project, then Bitanon's gold.
COLORS = {
    "amber": ("#FFE3AE", "#F5A524"), "green": ("#A6F4C5", "#17C964"), "violet": ("#CFC8FF", "#7C6CFF"),
    "rose": ("#FFC2D3", "#FF5C8A"), "cyan": ("#B5F3FD", "#22D3EE"), "blue": ("#B9D6FF", "#3B82F6"), "gray": ("#FFFFFF", "#AEB4C2"),
}


def gradients():
    s = ""
    for name, (light, deep) in COLORS.items():
        for i, (a, b) in {"lit": (deep, light), "shade": (deep, deep)}.items():
            s += f'<linearGradient id="{name}-{i}"><stop offset="0" stop-color="{a}"/><stop offset="1" stop-color="{b}"/></linearGradient>'
        s += f'<linearGradient id="{name}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="{light}"/><stop offset="1" stop-color="{deep}"/></linearGradient>'
        # Stems are plain lines, whose box has no width: they need user space.
        s += (f'<linearGradient id="{name}-stem" gradientUnits="userSpaceOnUse" x1="0" y1="-700" x2="0" y2="0"><stop offset="0" stop-color="{deep}"/>'
              f'<stop offset="1" stop-color="{deep}" stop-opacity=".25"/></linearGradient>')
    return s + ('<linearGradient id="logo-stem" gradientUnits="userSpaceOnUse" x1="0" y1="-300" x2="0" y2="0"><stop offset="0" stop-color="#DB8808"/>'
                '<stop offset="1" stop-color="#DB8808" stop-opacity=".45"/></linearGradient>')


def flower(x, height, size, color, lean, bit, opacity=1.0, ground=10):
    """A plant [height] tall whose flower is a 0, or a 1 when [bit] is 1."""
    w = size * .3
    stem = f"M0 0C{f(-lean * .4)} {f(-height * .4)} {f(lean)} {f(-height * .6)} {f(lean)} {f(-height)}"
    s = f'<path d="{stem}" fill="none" stroke="url(#{color}-stem)" stroke-width="{f(w * .62)}" stroke-linecap="round"/>'
    # Leaves sit where the curve is: the cubic at t.
    for t, angle, scale in ((.52, -32, 1.0), (.66, -150, .82)):
        u = 1 - t
        lx = 3 * u * u * t * (-lean * .4) + 3 * u * t * t * lean + t ** 3 * lean
        ly = 3 * u * u * t * (-height * .4) + 3 * u * t * t * (-height * .6) + t ** 3 * -height
        s += leaf(lx, ly, angle, size * 1.35 * scale, size * .8 * scale, size * (-.12 if angle > -90 else .12), color)
    if bit:
        a = size * .95
        s += (f'<path d="M{f(lean - a * .5)} {f(-height - a * .95)}L{f(lean)} {f(-height - a * 1.35)}V{f(-height)}" fill="none" '
              f'stroke="url(#{color})" stroke-width="{f(w)}" stroke-linecap="round" stroke-linejoin="round"/>')
    else:
        s += (f'<circle cx="{f(lean)}" cy="{f(-height - size * .5)}" r="{f(size * .56)}" fill="none" stroke="url(#{color})" stroke-width="{f(w)}"/>'
              f'<circle cx="{f(lean)}" cy="{f(-height - size * .5)}" r="{f(size * .2)}" fill="#F59E0B"/>')
    return f'<g transform="translate({x} {ground})" opacity="{opacity}">{s}</g>'


def stars(w, h, clear):
    rng, out = random.Random("garden"), []
    while len(out) < 230:
        x, y = rng.uniform(0, w), rng.uniform(0, h)
        if any(a < x < c and b < y < d for a, b, c, d in clear) or rng.random() < y / h * .7:
            continue
        big = rng.random() ** 5
        out.append(f'<circle cx="{f(x)}" cy="{f(y)}" r="{1.5 + big * 2.6:.2f}" fill="#fff" fill-opacity="{.16 + rng.random() * .28 + big * .4:.2f}"/>')
    return "".join(out)


def words(font, text, size, x, y, fill, tracking=0.0):
    return f'<path d="{text_path(font, text, size, x, y, tracking)[0]}" fill="{fill}"/>'


# x, height, size, color, lean and bit of each plant, faint ones behind.
BACK = [(1010, 150, 44, "gray", 10, 0), (1212, 230, 48, "cyan", -14, 1), (1402, 170, 44, "violet", 12, 0), (1592, 380, 52, "green", 16, 0),
        (1795, 290, 50, "rose", -12, 1), (1970, 510, 56, "blue", -16, 0), (2590, 560, 56, "amber", 18, 1), (2745, 400, 52, "cyan", -10, 0), (2915, 500, 54, "green", 14, 1)]
FRONT = [(1112, 195, 74, "green", -12, 0), (1305, 270, 80, "amber", 16, 1), (1500, 225, 76, "blue", -14, 0), (1700, 420, 92, "violet", 20, 0),
         (1890, 320, 82, "gray", -12, 1), (2675, 470, 92, "rose", 18, 0), (2845, 300, 82, "violet", -14, 1)]


def logo_flower(x, height, radius):
    """The logo on a stem, its centre [height] above the ground."""
    stem = f'<path d="M{x} 20V{f(-height)}" stroke="url(#logo-stem)" stroke-width="40"/>'
    leaves = leaf(x, -20, -38, 260, 150, -26, "amber") + leaf(x, -60, -146, 225, 130, 24, "amber")
    return stem + leaves + logo.place(logo.disc(), radius / 490, x, -height)


def garden(x):
    """The plants, shifted by [x], on the ground at y 0. The logo is the
    tallest of them, a flower in the middle."""
    plants = "".join(flower(*p, opacity=.38) for p in BACK) + "".join(flower(*p) for p in FRONT)
    return f'<g transform="translate({x} 0)">{plants}{logo_flower(2290, 440, 228)}</g>'


def picture(fonts, w, h, shift, x, y, size, clear):
    """The garden, [shift]ed sideways, under the site's headline at [x], [y]."""
    body = f'<rect width="{w}" height="{h}" fill="#0A0B0E"/><rect width="{w}" height="{h}" fill="url(#dawn)"/>{stars(w, h, clear)}'
    body += f'<g transform="translate(0 {h})">{garden(shift)}</g>'
    body += words(fonts["SemiBold"], "BITANON.DEV", size * .345, x, y, "#F59E0B", size * .069)
    for i, line in enumerate(("Software that’s correct,", "fast, and built to last.")):
        body += words(fonts["Medium"], line, size, x - size * .05, y + size * (1.19 + i * 1.138), "#F4F4F2", -size * .022)
    dawn = (f'<radialGradient id="dawn" gradientUnits="userSpaceOnUse" cx="0" cy="0" r="1" gradientTransform="translate({2250 + shift} {h + 50}) scale(1500 760)">'
            '<stop offset="0" stop-color="#F59E0B" stop-opacity=".16"/><stop offset="1" stop-color="#F59E0B" stop-opacity="0"/></radialGradient>')
    return logo.doc(body, w, h).replace("</defs>", gradients() + dawn + "</defs>", 1)


if __name__ == "__main__":
    out = Path(__file__).resolve().parent / "social"
    out.mkdir(exist_ok=True)
    fonts = {w: Font(f"{sys.argv[2]}/Geist-{w}.ttf") for w in ("Medium", "SemiBold")}
    # Stars stay clear of the words and of the plants.
    (out / "cover.svg").write_text(picture(fonts, 3000, 1000, 0, 300, 306, 116, [(260, 230, 1640, 660), (960, 560, 3000, 1000)]))
    (out / "github.svg").write_text(picture(fonts, 2560, 1280, -460, 180, 330, 138, [(140, 240, 1760, 740), (500, 780, 2560, 1280)]))
