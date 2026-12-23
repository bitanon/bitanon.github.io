"""Draws Bitanon's logo, the routed bloom: a chip on a gold disc, whose circuit
traces run out in straight lines and 45 degree bends and close into eight
petals. The garden of bits. The 24 holes in the rim spell "bit" in binary,
clockwise from the top: a large hole is a 0, a small one is a 1.

python brand/logo.py <agent-skills>/plugins/brand/skills/brand-assets/scripts <Geist-SemiBold.ttf>

Writes brand/logo/*.svg. Then `node brand/render.mjs` makes the images.
"""
import math
import sys
from pathlib import Path

sys.path.insert(0, sys.argv[1])
from glyphs import Font, text_path  # noqa: E402
from shapes import f  # noqa: E402

INK = "#14100A"  # the engraving, warmer than the site's near black
C = 500  # the centre: the logo is drawn in a 1000 by 1000 box

DEFS = (
    '<linearGradient id="gold" x1=".15" y1=".05" x2=".85" y2=".95"><stop offset="0" stop-color="#FFE3A3"/><stop offset=".4" stop-color="#F8B53A"/><stop offset="1" stop-color="#DB8808"/></linearGradient>'
    # One light across the whole mark.
    '<linearGradient id="light" gradientUnits="userSpaceOnUse" x1="200" y1="120" x2="800" y2="880"><stop offset="0" stop-color="#FFD98A"/><stop offset=".45" stop-color="#F8B53A"/><stop offset="1" stop-color="#DB8808"/></linearGradient>'
    '<linearGradient id="pad" x1=".1" y1="0" x2=".9" y2="1"><stop offset="0" stop-color="#FFEFC6"/><stop offset="1" stop-color="#F6AE33"/></linearGradient>'
    '<linearGradient id="chip" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#B3B8FF"/><stop offset="1" stop-color="#5B5BE6"/></linearGradient>'
)


def dot(x, y, r, fill=INK):
    return f'<circle cx="{f(x)}" cy="{f(y)}" r="{f(r)}" fill="{fill}"/>'


def turned(x, y, degrees):
    """The point [x] to the right of the centre and [y] above it, turned clockwise."""
    a = math.radians(degrees)
    return C + x * math.cos(a) + y * math.sin(a), C + x * math.sin(a) - y * math.cos(a)


def path(points, degrees):
    return "M" + "L".join("{} {}".format(*map(f, turned(x, y, degrees))) for x, y in points)


def trace(points, degrees, width=15):
    return (f'<path d="{path(points, degrees)}" fill="none" stroke="{INK}" stroke-width="{width}" '
            'stroke-linecap="round" stroke-linejoin="round"/>')


def rim(word="bit", radius=437, zero=24, one=11):
    bits = "".join(f"{ord(ch):08b}" for ch in word)
    return "".join(dot(*turned(0, radius, i * 360 / len(bits)), one if b == "1" else zero) for i, b in enumerate(bits))


def chip(size, radius, edge=14):
    def square(s, r, fill):
        return f'<rect x="{f(C - s / 2)}" y="{f(C - s / 2)}" width="{f(s)}" height="{f(s)}" rx="{r}" fill="{fill}"/>'
    return square(size + edge * 2, radius + 8, INK) + square(size, radius, "url(#chip)")


def bloom():
    """Two traces leave the chip, part, and meet again at a pad: a petal."""
    s = ""
    for i in range(8):
        turn, start = i * 45, 88 if i % 2 else 60  # the corners of the chip reach further
        for side in (-1, 1):
            s += trace([(side * 11, start), (side * 11, 125), (side * 56, 170), (side * 56, 262), (0, 318)], turn)
        s += trace([(0, 185), (0, 235)], turn) + dot(*turned(0, 250, turn), 21)
        s += dot(*turned(0, 322, turn), 27) + ("" if i % 2 else dot(*turned(0, 322, turn), 12, "url(#pad)"))
    return s + chip(124, 16)


def keyholes(ink=INK, inner=186, outer=350, width=40, head=64, core=168):
    """The circle and line from inside each petal, a keyhole, around the chip."""
    s = ""
    for i in range(8):
        s += (f'<path d="{path([(0, inner), (0, outer)], i * 45)}" stroke="{ink}" stroke-width="{width}" stroke-linecap="round"/>'
              + dot(*turned(0, outer, i * 45), head, ink))
    return s + chip(core, 24)


def ringed():
    ring = f'<circle cx="{C}" cy="{C}" r="432" fill="none" stroke="{INK}" stroke-width="24"/>'
    return ring + keyholes(inner=175, outer=320, width=36, head=56, core=160)


def engraving():
    return rim() + f'<circle cx="{C}" cy="{C}" r="384" fill="none" stroke="{INK}" stroke-width="9"/>' + bloom()


def disc():
    return dot(C, C, 490, "url(#gold)") + engraving()


def small():
    """The logo around 32 px."""
    return dot(C, C, 496, "url(#gold)") + ringed()


def tiny():
    """The logo at 24 px and below, where the ring would blur."""
    return dot(C, C, 496, "url(#gold)") + keyholes()


def doc(body, w=1000, h=1000, label="Bitanon"):
    return (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {w} {h}" width="{w}" height="{h}" role="img" aria-label="{label}">\n'
            f"<defs>{DEFS}</defs>\n{body}\n</svg>\n")


def place(body, scale, x=C, y=C):
    """[body] scaled around the logo's centre, which lands on ([x], [y])."""
    return f'<g transform="translate({f(x)} {f(y)}) scale({scale}) translate({-C} {-C})">{body}</g>'


if __name__ == "__main__":
    out = Path(__file__).resolve().parent / "logo"
    out.mkdir(exist_ok=True)

    def save(name, svg):
        (out / f"{name}.svg").write_text(svg)

    square = '<rect width="1000" height="1000" fill="url(#gold)"/>'
    save("logo", doc(disc()))
    save("small", doc(small()))
    save("tiny", doc(tiny()))
    save("avatar", doc(square + place(engraving(), .97)))
    save("icon", doc(square + ringed()))
    save("mark", doc(place(keyholes("url(#light)"), 1.15)))
    font = Font(sys.argv[2])
    for name, ink in (("lockup-dark", "#F4F4F2"), ("lockup-light", "#16181D")):
        d, width = text_path(font, "Bitanon", 300, 512, 362, -6)
        save(name, doc(place(disc(), .43, 256, 256) + f'<path d="{d}" fill="{ink}"/>', round(512 + width + 40), 512))
