"""Draws Bitanon's logo, the sprouting b: a 1 and a 0 grown together as a b,
with two leaves opening at the top of the 1. The garden of bits.

python brand/logo.py <agent-skills>/plugins/brand/skills/brand-assets/scripts <Geist-SemiBold.ttf>

Writes brand/logo/*.svg. Then `node brand/render.mjs` makes the images.
"""
import math
import sys
from pathlib import Path

sys.path.insert(0, sys.argv[1])
from glyphs import Font, text_path  # noqa: E402
from shapes import f  # noqa: E402

GOLD = ("#FFE9B8", "#FBBF4A", "#F59E0B", "#D98206")
DEEP = ("#D98A0B", "#B96A05", "#A15C07", "#7C4503")  # on light pages
STEM, X, Y, R = 88, 418, 660, 166  # stem width; stem and bowl centre; bowl radius


def leaf(x, y, angle, length, width, bend, uid, vein):
    """A leaf from (x, y): two halves either side of a midrib that [bend]s."""
    L, W = length, width
    rib = f"C{f(L * .3)} {f(bend * .75)} {f(L * .68)} {f(bend)} {f(L)} 0"
    back = f"C{f(L * .68)} {f(bend)} {f(L * .3)} {f(bend * .75)} 0 0Z"
    over = f"M0 0C{f(L * .06)} {f(-W * .52 + bend * .4)} {f(L * .52)} {f(-W * .74 + bend)} {f(L)} 0"
    under = f"M0 0C{f(L * .2)} {f(W * .5 + bend * .4)} {f(L * .66)} {f(W * .52 + bend)} {f(L)} 0"
    t = f'transform="translate({f(x)} {f(y)}) rotate({f(angle)})"'
    s = f'<g {t}><path d="{over}{back}" fill="url(#{uid}-lit)"/><path d="{under}{back}" fill="url(#{uid}-shade)"/>'
    if vein:
        s += f'<path d="M{f(L * .1)} {f(bend * .22)}C{f(L * .34)} {f(bend * .78)} {f(L * .6)} {f(bend * .9)} {f(L * .84)} {f(bend * .42)}" fill="none" stroke="{vein}" stroke-width="{f(W * .045)}" stroke-linecap="round"/>'
    return s + "</g>"


def plant(vein="#0A0B0E", w=STEM, dot=62):
    ring = f'<circle cx="{X + R}" cy="{Y}" r="{R}" fill="none" stroke="url(#body)" stroke-width="{w}"/>'
    stem = f'<path d="M{X} {Y + R}V340" fill="none" stroke="url(#body)" stroke-width="{w}" stroke-linecap="round"/>'
    # The stem opens into the two leaves.
    top = f'<path d="M{f(X - w / 2)} 420C{f(X - w / 2)} 372 {X - 54} 350 {X - 62} 332L{X + 56} 306C{X + 50} 340 {f(X + w / 2)} 370 {f(X + w / 2)} 420Z" fill="url(#body)"/>'
    return (ring + stem + leaf(X + 16, 356, -199, 262, 200, 24, "small", vein) + leaf(X - 22, 364, -45, 386, 272, -34, "big", vein)
            + f'<circle cx="{X + R}" cy="{Y}" r="{dot}" fill="url(#dot)"/>')


def defs(c):
    a, b, m, d = c
    def lin(i, x1, y1, x2, y2, *stops):
        return (f'<linearGradient id="{i}" gradientUnits="userSpaceOnUse" x1="{x1}" y1="{y1}" x2="{x2}" y2="{y2}">'
                + "".join(f'<stop offset="{o}" stop-color="{s}"/>' for o, s in stops) + "</linearGradient>")
    return (lin("body", 380, 400, 740, 860, (0, b), (.55, m), (1, d))
            + lin("dot", 0, Y - 62, 0, Y + 62, (0, a), (1, b))
            + lin("big-lit", 0, 0, 400, 0, (0, b), (1, a)) + lin("big-shade", 0, 0, 400, 0, (0, m), (1, b))
            + lin("small-lit", 0, 0, 262, 0, (0, m), (1, b)) + lin("small-shade", 0, 0, 262, 0, (0, b), (1, a))
            + lin("rim", 160, 100, 860, 930, (0, a), (.4, b), (1, d))
            + '<radialGradient id="face"><stop offset="0" stop-color="#211D15"/><stop offset="1" stop-color="#0A0B0E"/></radialGradient>')


def doc(body, c=GOLD, w=1024, h=1024, label="Bitanon"):
    return (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {w} {h}" width="{w}" height="{h}" role="img" aria-label="{label}">\n'
            f"<defs>{defs(c)}</defs>\n{body}\n</svg>\n")


# The plant spans x 180 to 628 and y 90 to 870: centre it by its box.
def place(body, scale, cx=512, cy=512, ox=446, oy=478):
    return f'<g transform="translate({cx} {cy}) scale({scale}) translate({-ox} {-oy})">{body}</g>'


DISC = '<circle cx="512" cy="512" r="512" fill="url(#face)"/><circle cx="512" cy="512" r="499" fill="none" stroke="url(#rim)" stroke-width="22"/>'
if __name__ == "__main__":
    out = Path(__file__).resolve().parent / "logo"
    out.mkdir(exist_ok=True)

    def save(name, svg):
        (out / f"{name}.svg").write_text(svg)

    save("logo", doc(DISC + place(plant(), .9)))

    save("avatar", doc('<rect width="1024" height="1024" fill="url(#face)"/>' + place(plant(), 1.0)))
    save("favicon", doc(place(plant(None, 100, 58), 1.24)))
    save("mark", doc(place(plant(), 1.22)))
    save("mark-light", doc(place(plant("#FFFFFF"), 1.22), DEEP))
    font = Font(sys.argv[2])
    for n, ink, c, v in (("lockup-dark", "#F4F4F2", GOLD, "#0A0B0E"), ("lockup-light", "#16181D", DEEP, "#FFFFFF")):
        d, width = text_path(font, "Bitanon", 300, 424, 372, -6)
        save(n, doc(place(plant(v), .62, 190, 256) + f'<path d="{d}" fill="{ink}"/>', c, round(424 + width + 40), 512))
