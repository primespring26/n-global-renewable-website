"""Generate the illustrative SVG artwork used across the website.

These are stylised, company-branded illustrations (not photographs) and must
not be presented as evidence of completed projects. Replace them with real
site photography as it becomes available (see README.md).

Usage:  python scripts/generate_illustrations.py
Output: assets/images/*.svg
"""
import math
import os
import random

NAVY = "#0B254B"
NAVY_2 = "#14305c"
GREEN = "#009C3B"
GREEN_D = "#007a2e"
STEEL = "#8f9aa3"
STEEL_D = "#6b7680"
HIVIS = "#d7ef3b"
HIVIS_O = "#ff8a1f"
SKIN = ["#f1c7a5", "#c68b5e", "#8d5a3b", "#e0ac84", "#a8714a"]
OUT = os.path.join(os.path.dirname(__file__), "..", "assets", "images")


def f(v):
    return f"{v:.1f}".rstrip("0").rstrip(".")


class Scene:
    def __init__(self, w, h, title):
        self.w, self.h, self.title = w, h, title
        self.els = []
        self.flip = False

    def add(self, s):
        self.els.append(s)

    def rect(self, x, y, w, h, fill, rx=0, extra=""):
        r = f' rx="{f(rx)}"' if rx else ""
        self.add(f'<rect x="{f(x)}" y="{f(y)}" width="{f(w)}" height="{f(h)}"{r} fill="{fill}"{extra}/>')

    def poly(self, pts, fill, extra=""):
        p = " ".join(f"{f(a)},{f(b)}" for a, b in pts)
        self.add(f'<polygon points="{p}" fill="{fill}"{extra}/>')

    def line(self, x1, y1, x2, y2, stroke, w, extra=""):
        self.add(f'<line x1="{f(x1)}" y1="{f(y1)}" x2="{f(x2)}" y2="{f(y2)}" stroke="{stroke}" stroke-width="{f(w)}"{extra}/>')

    def circle(self, cx, cy, r, fill, extra=""):
        self.add(f'<circle cx="{f(cx)}" cy="{f(cy)}" r="{f(r)}" fill="{fill}"{extra}/>')

    def ellipse(self, cx, cy, rx, ry, fill, extra=""):
        self.add(f'<ellipse cx="{f(cx)}" cy="{f(cy)}" rx="{f(rx)}" ry="{f(ry)}" fill="{fill}"{extra}/>')

    def text(self, x, y, s, size, fill, weight="700", anchor="start", extra=""):
        if self.flip:  # keep lettering readable inside mirrored groups
            x = -x
            anchor = {"start": "end", "end": "start"}.get(anchor, anchor)
            extra += ' transform="scale(-1 1)"'
        self.add(f'<text x="{f(x)}" y="{f(y)}" font-family="Arial, Helvetica, sans-serif" font-size="{f(size)}" '
                 f'font-weight="{weight}" fill="{fill}" text-anchor="{anchor}"{extra}>{s}</text>')

    def group(self, transform, flip=False):
        self.flip = flip
        self.add(f'<g transform="{transform}">')

    def end(self):
        self.flip = False
        self.add("</g>")

    def svg(self):
        defs = f"""<defs>
<linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#bcd3e8"/><stop offset="1" stop-color="#eef3f7"/></linearGradient>
<linearGradient id="pv" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2c4f80"/><stop offset=".55" stop-color="#1a355e"/><stop offset="1" stop-color="#132a4b"/></linearGradient>
<linearGradient id="steel" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#7c8892"/><stop offset=".45" stop-color="#c3cbd2"/><stop offset="1" stop-color="#76828c"/></linearGradient>
<linearGradient id="soil" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#b59a74"/><stop offset="1" stop-color="#9c7f5a"/></linearGradient>
<linearGradient id="grass" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#a8bd8a"/><stop offset="1" stop-color="#8eaa6c"/></linearGradient>
</defs>"""
        body = "\n".join(self.els)
        return (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {self.w} {self.h}" '
                f'width="{self.w}" height="{self.h}" role="img"><title>{self.title}</title>{defs}\n{body}\n</svg>\n')


# ---------------------------------------------------------------- landscape

def sky_and_land(sc, horizon, ground="url(#grass)", seed=1):
    rnd = random.Random(seed)
    W, H = sc.w, sc.h
    sc.rect(0, 0, W, horizon + 4, "url(#sky)")
    for _ in range(5):
        cx, cy = rnd.uniform(0, W), rnd.uniform(horizon * 0.15, horizon * 0.6)
        for k in range(3):
            sc.ellipse(cx + k * 60 - 60, cy + rnd.uniform(-8, 8), rnd.uniform(70, 130), rnd.uniform(16, 26), "#ffffff", ' opacity=".55"')
    # distant hills
    pts = [(0, horizon)]
    for i in range(0, 13):
        x = W * i / 12
        pts.append((x, horizon - 40 - 28 * math.sin(i * 1.3 + seed) - 14 * math.sin(i * 2.7)))
    pts.append((W, horizon))
    sc.poly(pts, "#b4c4b4")
    pts = [(0, horizon)]
    for i in range(0, 17):
        x = W * i / 16
        pts.append((x, horizon - 16 - 14 * math.sin(i * 0.9 + seed * 2)))
    pts.append((W, horizon))
    sc.poly(pts, "#9fb497")
    # tree line
    x = -20
    while x < W + 20:
        r = rnd.uniform(7, 15)
        sc.circle(x, horizon - r * 0.6, r, rnd.choice(["#5f7f59", "#6b8a63", "#55744f"]))
        x += r * rnd.uniform(1.1, 2.4) + (rnd.random() < 0.08) * 140
    sc.rect(0, horizon, W, H - horizon, ground)


def soil_zone(sc, pts):
    sc.poly(pts, "url(#soil)", ' opacity=".9"')


def solar_row(sc, x0, x1, y, s, kind="complete"):
    ph, h, o = 26 * s, 46 * s, 16 * s
    gap = 72 * s
    xs = []
    x = x0 + 12 * s
    while x < x1 - 4 * s and gap >= 5:
        xs.append(x)
        x += gap
    if kind == "complete":
        sc.poly([(x0 + o, y - 2 * s), (x1 + o, y - 2 * s), (x1 + o * 3, y + 5 * s), (x0 + o * 3, y + 5 * s)], "#3f5a2e", ' opacity=".28"')
        for x in xs:
            sc.rect(x, y - ph, max(3.2 * s, .8), ph, STEEL_D)
        sc.poly([(x0 + o, y - ph - h), (x1 + o, y - ph - h), (x1, y - ph), (x0, y - ph)], "url(#pv)")
        if s > 0.22:
            step = 23 * s
            x = x0 + step
            d = []
            while x < x1:
                d.append(f"M{f(x + o)} {f(y - ph - h)}L{f(x)} {f(y - ph)}")
                x += step
            d.append(f"M{f(x0 + o / 2)} {f(y - ph - h / 2)}L{f(x1 + o / 2)} {f(y - ph - h / 2)}")
            sc.add(f'<path d="{"".join(d)}" stroke="#6d8fbf" stroke-width="{f(max(.8 * s, .5))}" opacity=".55"/>')
        sc.line(x0 + o, y - ph - h, x1 + o, y - ph - h, "#d4e0ee", max(1.4 * s, .6))
    elif kind in ("posts", "tube"):
        ht = ph + h * 0.55
        for x in xs:
            sc.rect(x, y - ht, max(4 * s, .9), ht, "url(#steel)")
            sc.rect(x - 1.2 * s, y - ht - 2.5 * s, max(6.4 * s, 1), max(3 * s, .6), STEEL_D)
        if kind == "tube":
            sc.line(x0, y - ht - 1 * s, x1, y - ht - 1 * s, "#a8b2ba", max(4.5 * s, .8))
    elif kind == "flags":
        for i, x in enumerate(xs):
            flag(sc, x, y, s * 1.1, "#ff4fa3" if i % 2 else "#ff7a00")


def field(sc, horizon, near_y, n, decay, x0f, x1f, kindf, base=1.0):
    for i in range(n - 1, -1, -1):
        t = decay ** i
        y = horizon + (near_y - horizon) * t
        solar_row(sc, x0f(t, i), x1f(t, i), y, base * t, kindf(i))


def flag(sc, x, y, s, color):
    sc.line(x, y, x, y - 36 * s, "#c49a6c", max(2.6 * s, .7))
    sc.poly([(x, y - 36 * s), (x + 17 * s, y - 31 * s), (x, y - 25 * s)], color)


def pile_bundle(sc, x, y, s, n=7, length=260):
    for row in range(3):
        for k in range(n - row):
            xx = x + row * 9 * s + k * 2 * s
            yy = y - row * 11 * s - k * 0.6 * s
            sc.rect(xx, yy - 10 * s, length * s, 10 * s, "url(#steel)", 1.5 * s)
    sc.rect(x + 20 * s, y, 18 * s, 6 * s, "#7a5a3a")
    sc.rect(x + (length - 40) * s, y, 18 * s, 6 * s, "#7a5a3a")


# ---------------------------------------------------------------- people

def worker(sc, x, y, s=1.0, pose="stand", vest=HIVIS, hat="#ffffff", skin=0, back=False, flip=False, sleeve=None):
    sk = SKIN[skin % len(SKIN)]
    sleeve = sleeve or vest
    sx = -s if flip else s
    sc.group(f"translate({f(x)} {f(y)}) scale({f(sx)} {f(s)})", flip)
    sc.ellipse(0, 0, 28, 5, "#000", ' opacity=".18"')
    if pose == "kneel":
        sc.rect(-16, -40, 13, 34, "#1f2d3d", 3)
        sc.rect(-3, -40, 26, 11, "#1f2d3d", 3)
        sc.rect(13, -30, 11, 30, "#1f2d3d", 3)
        sc.rect(-20, -8, 16, 8, "#222", 2)
        sc.rect(12, -8, 16, 8, "#222", 2)
        top = -40
    else:
        sc.rect(-14, -64, 12, 58, "#1f2d3d", 3)
        sc.rect(2, -64, 12, 58, "#1f2d3d", 3)
        sc.rect(-14, -32, 12, 4, "#cfd6dc")
        sc.rect(2, -32, 12, 4, "#cfd6dc")
        sc.rect(-16, -8, 15, 8, "#222", 2)
        sc.rect(1, -8, 15, 8, "#222", 2)
        top = -64
    t = top - 50
    arms = {
        "stand": [(-17, t + 6, -23, t + 44), (17, t + 6, 23, t + 44)],
        "point": [(-17, t + 6, -23, t + 44), (17, t + 6, 50, t - 14)],
        "clip": [(-15, t + 8, -6, t + 30), (15, t + 8, 6, t + 30)],
        "pole": [(-17, t + 6, -23, t + 44), (16, t + 8, 27, t + 22)],
        "lift": [(-15, t + 6, -24, t - 34), (15, t + 6, 24, t - 34)],
        "carry": [(-15, t + 8, -34, t + 24), (15, t + 8, 34, t + 24)],
        "kneel": [(-15, t + 8, 18, t + 34), (15, t + 8, 34, t + 30)],
    }[pose]
    for a in arms:
        sc.line(a[0], a[1], a[2], a[3], sleeve, 10, ' stroke-linecap="round"')
    sc.rect(-18, t, 36, 54, vest, 8)
    sc.rect(-18, t + 18, 36, 5, "#e8ecef")
    sc.rect(-18, t + 34, 36, 5, "#e8ecef")
    sc.rect(-11, t, 4, 18, "#e8ecef")
    sc.rect(7, t, 4, 18, "#e8ecef")
    if back:
        sc.text(0, t + 31, "N GLOBAL", 7.2, NAVY, "800", "middle")
        sc.text(0, t + 47, "RENEWABLE", 5.6, GREEN_D, "800", "middle")
    else:
        sc.circle(-9, t + 11, 3.2, GREEN)
    for a in arms:
        sc.circle(a[2], a[3], 5, "#36434f")
    if pose == "clip":
        sc.rect(-11, t + 18, 22, 17, "#8b5a2b", 2)
        sc.rect(-8, t + 20, 16, 13, "#f7f7f2")
    sc.rect(-4, t - 7, 8, 8, sk)
    sc.circle(0, t - 15, 11, sk)
    if not back:
        sc.rect(-9, t - 18, 18, 4, "#263238", 2, ' opacity=".85"')
    else:
        sc.add(f'<path d="M-11 {t - 14}a11 11 0 0 0 22 0z" fill="#3b2a20" opacity=".35"/>')
    sc.add(f'<path d="M-13 {t - 20}A13 12 0 0 1 13 {t - 20}Z" fill="{hat}"/>')
    sc.rect(-16, t - 21, 32, 3.5, hat, 1.5)
    sc.line(0, t - 31, 0, t - 21, "#000", 1, ' opacity=".12"')
    sc.circle(-5, t - 25, 2.6, GREEN if hat == "#ffffff" else "#ffffff")
    sc.end()


# ---------------------------------------------------------------- equipment

def piling_rig(sc, x, y, s=1.0, flip=False, pile_top=-240):
    sx = -s if flip else s
    sc.group(f"translate({f(x)} {f(y)}) scale({f(sx)} {f(s)})", flip)
    sc.ellipse(-10, 2, 230, 14, "#000", ' opacity=".2"')
    sc.rect(-170, -48, 300, 48, "#2b2f33", 24)
    for k in range(7):
        sc.circle(-146 + k * 42, -24, 13, "#454b51")
        sc.circle(-146 + k * 42, -24, 5, "#2b2f33")
    sc.rect(-150, -60, 260, 14, "#3a4046", 3)
    sc.rect(-176, -142, 36, 84, NAVY_2, 6)
    sc.rect(-160, -146, 232, 90, NAVY, 7)
    sc.rect(-160, -96, 232, 11, GREEN)
    sc.text(-150, -122, "N GLOBAL", 20, "#ffffff", "800")
    sc.text(-150, -104, "RENEWABLE", 10.5, "#ffffff", "700", extra=' letter-spacing="2"')
    sc.rect(-6, -232, 92, 88, "#e9eef2", 7)
    sc.rect(4, -222, 70, 48, "#7fa6c9", 4, ' opacity=".9"')
    sc.line(30, -222, 30, -174, "#e9eef2", 3)
    sc.rect(-8, -236, 96, 8, "#d1d9df", 3)
    # boom / rams
    sc.line(60, -120, 150, -300, "#d9dee3", 14, ' stroke-linecap="round"')
    sc.line(40, -100, 150, -200, "#c4ccd3", 9, ' stroke-linecap="round"')
    sc.line(70, -80, 150, -60, "#c4ccd3", 9, ' stroke-linecap="round"')
    # mast
    sc.rect(140, -580, 28, 560, "#f3f5f7", 3, f' stroke="#b9c3cc" stroke-width="2"')
    for k in range(13):
        yy = -560 + k * 42
        sc.line(142, yy, 166, yy + 30, "#c9d1d8", 2)
    sc.rect(134, -598, 40, 22, NAVY, 4)
    sc.rect(146, -470, 16, 60, GREEN, 2)
    # hammer
    sc.rect(130, pile_top - 96, 48, 96, NAVY, 5)
    sc.rect(130, pile_top - 60, 48, 8, GREEN)
    sc.rect(138, pile_top - 86, 32, 16, "#1d3b6c", 2)
    # pile
    sc.rect(146, pile_top, 16, -pile_top, "url(#steel)")
    sc.rect(141, pile_top, 26, 6, STEEL_D)
    sc.end()


def excavator(sc, x, y, s=1.0, flip=False, reach=(330, 40)):
    sx = -s if flip else s
    sc.group(f"translate({f(x)} {f(y)}) scale({f(sx)} {f(s)})", flip)
    sc.ellipse(-10, 2, 200, 12, "#000", ' opacity=".2"')
    sc.rect(-150, -46, 250, 46, "#2b2f33", 23)
    for k in range(6):
        sc.circle(-126 + k * 40, -23, 12, "#454b51")
    sc.rect(-120, -64, 200, 20, "#3a4046", 4)
    sc.rect(-160, -150, 46, 88, NAVY_2, 8)
    sc.rect(-140, -150, 210, 88, NAVY, 8)
    sc.rect(-140, -104, 210, 10, GREEN)
    sc.text(-128, -118, "N GLOBAL", 18, "#ffffff", "800")
    sc.rect(-6, -238, 84, 90, "#e9eef2", 7)
    sc.rect(4, -228, 62, 52, "#7fa6c9", 4, ' opacity=".9"')
    bx, by = reach
    sc.add(f'<path d="M60 -120 L190 -300 L{bx} {by - 150}" fill="none" stroke="{NAVY}" stroke-width="26" stroke-linejoin="round" stroke-linecap="round"/>')
    sc.add(f'<path d="M60 -120 L190 -300 L{bx} {by - 150}" fill="none" stroke="{GREEN}" stroke-width="5" stroke-linejoin="round"/>')
    sc.line(110, -160, 180, -270, "#c4ccd3", 9, ' stroke-linecap="round"')
    sc.line(bx, by - 150, bx, by - 30, NAVY, 20, ' stroke-linecap="round"')
    sc.add(f'<path d="M{bx - 30} {by - 40} L{bx + 26} {by - 40} L{bx + 18} {by + 8} Q{bx - 10} {by + 20} {bx - 36} {by - 6}Z" fill="#3a4046"/>')
    sc.end()


def total_station(sc, x, y, s=1.0):
    sc.group(f"translate({f(x)} {f(y)}) scale({f(s)})")
    sc.ellipse(0, 2, 40, 5, "#000", ' opacity=".15"')
    for dx in (-34, 2, 32):
        sc.line(0, -92, dx, 0, "#d4a72c", 4.5, ' stroke-linecap="round"')
    sc.rect(-16, -98, 32, 7, "#5b6670", 2)
    sc.rect(-12, -128, 24, 30, "#f0b429", 4)
    sc.rect(-9, -122, 18, 12, "#263238", 2)
    sc.circle(14, -116, 6, "#263238")
    sc.circle(14, -116, 3, "#7fa6c9")
    sc.end()


def gnss_pole(sc, x, y, s=1.0):
    sc.line(x, y, x, y - 172 * s, "#eef0f2", 4 * s)
    for k in range(4):
        sc.line(x, y - (20 + k * 40) * s, x, y - (40 + k * 40) * s, "#e94b3c", 4 * s)
    sc.ellipse(x, y - 176 * s, 16 * s, 5 * s, "#e9eef2")
    sc.add(f'<path d="M{f(x - 14 * s)} {f(y - 177 * s)}a{f(14 * s)} {f(9 * s)} 0 0 1 {f(28 * s)} 0z" fill="#f4f6f8" stroke="#b9c3cc" stroke-width="{f(s)}"/>')
    sc.rect(x - 16 * s, y - 112 * s, 13 * s, 18 * s, "#263238", 2 * s)
    sc.rect(x - 14 * s, y - 110 * s, 9 * s, 9 * s, "#4f8fc0", 1 * s)


def cable_drum(sc, x, y, r, color="#c79a5b", cable="#1b1f22"):
    w = r * 0.9
    sc.ellipse(x + 4, y + 2, r * 1.1, r * 0.12, "#000", ' opacity=".18"')
    sc.ellipse(x + w, y - r, r * 0.34, r, "#a77d45")
    sc.rect(x, y - r * 1.82, w, r * 1.64, cable)
    for k in range(5):
        yy = y - r * 1.8 + k * r * 0.4
        sc.line(x, yy, x + w, yy, "#33393e", 2)
    sc.ellipse(x, y - r, r * 0.34, r, color)
    sc.ellipse(x, y - r, r * 0.25, r * 0.74, "#b88a4f")
    sc.ellipse(x, y - r, r * 0.08, r * 0.24, "#6b4d2b")


def inverter_station(sc, x, y, s=1.0):
    sc.group(f"translate({f(x)} {f(y)}) scale({f(s)})")
    sc.ellipse(170, 4, 230, 12, "#000", ' opacity=".2"')
    sc.rect(-20, -16, 380, 16, "#9aa3aa")
    sc.rect(0, -190, 340, 176, "#eef1f4", 4)
    sc.rect(0, -196, 340, 10, "#c9d1d8", 3)
    for k in range(1, 17):
        sc.line(k * 20, -184, k * 20, -20, "#d6dde3", 2)
    for dx in (30, 190):
        sc.rect(dx, -164, 120, 140, "#dfe5ea", 3, ' stroke="#b9c3cc" stroke-width="2"')
        for k in range(8):
            sc.rect(dx + 14, -150 + k * 10, 92, 5, "#b9c3cc", 1)
        sc.rect(dx + 52, -60, 16, 4, "#6b7680", 1)
    sc.poly([(70, -110), (92, -72), (48, -72)], "#ffd400", ' stroke="#222" stroke-width="2"')
    sc.add('<path d="M72 -102 L64 -86 L72 -86 L66 -76" stroke="#222" stroke-width="2.4" fill="none"/>')
    sc.rect(0, -36, 340, 6, GREEN)
    sc.end()


def site_board(sc, x, y, s=1.0):
    sc.group(f"translate({f(x)} {f(y)}) scale({f(s)})")
    sc.rect(10, -170, 8, 170, "#6b7680")
    sc.rect(202, -170, 8, 170, "#6b7680")
    sc.rect(0, -260, 220, 150, "#ffffff", 4, ' stroke="#c9d1d8" stroke-width="2"')
    sc.rect(0, -260, 220, 34, GREEN, 4)
    sc.text(110, -237, "SITE SAFETY", 17, "#ffffff", "800", "middle")
    for k, cx in enumerate((40, 110, 180)):
        sc.circle(cx, -176, 26, "#1565c0")
        if k == 0:
            sc.add(f'<path d="M{cx - 14} -172A14 13 0 0 1 {cx + 14} -172Z" fill="#fff"/>')
            sc.rect(cx - 17, -174, 34, 4, "#fff", 2)
        elif k == 1:
            sc.rect(cx - 12, -190, 24, 30, "#fff", 4)
            sc.rect(cx - 12, -180, 24, 4, "#1565c0")
        else:
            sc.rect(cx - 13, -172, 26, 10, "#fff", 2)
            sc.rect(cx - 13, -184, 12, 14, "#fff", 2)
    sc.rect(20, -138, 180, 6, "#d6dde3", 3)
    sc.rect(20, -126, 120, 6, "#d6dde3", 3)
    sc.end()


def save(sc, name):
    os.makedirs(OUT, exist_ok=True)
    with open(os.path.join(OUT, name), "w", encoding="utf-8") as fh:
        fh.write(sc.svg())
    print(f"{name}: {os.path.getsize(os.path.join(OUT, name)) // 1024} KB")


# ---------------------------------------------------------------- scenes

def hero():
    sc = Scene(1920, 1080, "Illustration: utility-scale solar farm under construction with a branded solar piling rig, steel foundation posts and site personnel in PPE")
    hz = 470
    sky_and_land(sc, hz, seed=3)
    soil_zone(sc, [(0, 560), (1920, 520), (1920, 1080), (0, 1080)])
    field(sc, hz, 520, 9, 0.72, lambda t, i: -40, lambda t, i: 1960, lambda i: "complete" if i >= 4 else "tube", 1.0)
    field(sc, hz, 700, 4, 0.8, lambda t, i: -40, lambda t, i: 1960 - 600 * (1 - t), lambda i: "posts", 1.6)
    worker(sc, 520, 736, 0.62, "pole", skin=2)
    gnss_pole(sc, 536, 736, 0.62)
    pile_bundle(sc, 120, 990, 1.3, 7, 300)
    solar_row(sc, -40, 1060, 900, 2.6, "posts")
    piling_rig(sc, 1300, 930, 1.12, pile_top=-210)
    worker(sc, 940, 960, 1.18, "clip", hat="#ffffff", skin=0, back=True)
    worker(sc, 1660, 970, 1.25, "point", hat="#ffffff", skin=1, flip=True)
    worker(sc, 1810, 1000, 1.2, "stand", vest=HIVIS_O, hat=GREEN, skin=3, flip=True)
    save(sc, "hero-solar-farm-piling-construction.svg")


def surveying():
    sc = Scene(1600, 1000, "Illustration: surveyors setting out pile positions on a solar farm with a GNSS rover, total station and survey flags")
    hz = 420
    sky_and_land(sc, hz, seed=5)
    field(sc, hz, 470, 5, 0.7, lambda t, i: 900, lambda t, i: 1640, lambda i: "posts", 0.8)
    field(sc, hz, 960, 8, 0.74, lambda t, i: -40 + 0 * t, lambda t, i: 1640, lambda i: "flags", 1.5)
    total_station(sc, 1200, 880, 1.45)
    worker(sc, 1310, 900, 1.3, "stand", skin=1, flip=True, hat=GREEN)
    worker(sc, 520, 930, 1.4, "pole", skin=3)
    gnss_pole(sc, 558, 930, 1.4)
    worker(sc, 860, 700, 0.8, "kneel", skin=0, vest=HIVIS_O)
    save(sc, "service-surveying-setting-out.svg")


def piling():
    sc = Scene(1600, 1000, "Illustration: tracked solar piling rig driving steel foundation posts with site personnel checking alignment")
    hz = 420
    sky_and_land(sc, hz, seed=8)
    soil_zone(sc, [(0, 470), (1600, 450), (1600, 1000), (0, 1000)])
    field(sc, hz, 760, 7, 0.75, lambda t, i: -40, lambda t, i: 1640, lambda i: "posts", 1.6)
    solar_row(sc, -40, 520, 930, 2.8, "posts")
    piling_rig(sc, 760, 930, 1.28, pile_top=-260)
    pile_bundle(sc, 1150, 980, 1.2, 6, 300)
    worker(sc, 1240, 900, 1.3, "clip", skin=2)
    worker(sc, 1460, 920, 1.35, "point", skin=0, flip=True, back=False, vest=HIVIS_O)
    save(sc, "service-solar-piling-foundations.svg")


def civil():
    sc = Scene(1600, 1000, "Illustration: excavator opening a cable trench on a solar farm with sand bedding, cable ducts and spoil heap")
    hz = 400
    sky_and_land(sc, hz, seed=11)
    field(sc, hz, 520, 7, 0.72, lambda t, i: -40, lambda t, i: 1640, lambda i: "complete", 1.0)
    soil_zone(sc, [(0, 560), (1600, 540), (1600, 1000), (0, 1000)])
    # trench receding to the right
    sc.poly([(80, 1000), (430, 1000), (1300, 600), (1240, 600)], "#5e4a35")
    sc.poly([(80, 1000), (180, 1000), (1255, 606), (1240, 600)], "#4a3a29")
    sc.poly([(180, 1000), (430, 1000), (1300, 600), (1255, 606)], "#e2cf9e")
    for k, c in enumerate(["#1b1f22", "#1b1f22", "#c62828"]):
        sc.line(230 + k * 60, 1000, 1262 + k * 10, 608, c, 9 - k * 2, ' stroke-linecap="round"')
    sc.add('<path d="M430 1000 Q520 900 640 860 Q900 760 1310 598 L1360 600 Q1000 760 760 880 Q620 950 600 1000Z" fill="#8a6c4a"/>')
    excavator(sc, 1080, 820, 1.15, flip=True, reach=(330, 30))
    worker(sc, 640, 930, 1.35, "point", skin=1, flip=True, vest=HIVIS_O)
    cable_drum(sc, 1380, 980, 95)
    save(sc, "service-civil-groundworks-cable-trench.svg")


def mechanical():
    sc = Scene(1600, 1000, "Illustration: installers mounting utility-scale solar PV modules onto a tracker structure")
    hz = 400
    sky_and_land(sc, hz, seed=13)
    field(sc, hz, 640, 8, 0.74, lambda t, i: -40, lambda t, i: 1640, lambda i: "complete", 1.5)
    # foreground tracker row: modules on left, tube only on right
    y = 900
    s = 3.0
    solar_row(sc, -40, 760, y, s, "complete")
    solar_row(sc, 980, 1640, y, s, "tube")
    worker(sc, 870, 960, 1.4, "lift", skin=0)
    worker(sc, 1080, 960, 1.4, "lift", skin=2, vest=HIVIS_O, hat=GREEN)
    sc.poly([(800, 732), (1160, 732), (1150, 760), (790, 760)], "url(#pv)", ' stroke="#d4e0ee" stroke-width="3"')
    # module pallet
    for k in range(6):
        sc.rect(1300, 960 - k * 14, 240, 12, "#1a355e" if k % 2 else "#2c4f80", 2)
    sc.rect(1296, 960, 248, 14, "#a77d45")
    save(sc, "service-mechanical-installation-tracker.svg")


def electrical():
    sc = Scene(1600, 1000, "Illustration: solar farm inverter station with LV and MV cable drums and an electrical operative in PPE")
    hz = 420
    sky_and_land(sc, hz, seed=17)
    field(sc, hz, 620, 8, 0.74, lambda t, i: -40, lambda t, i: 1640, lambda i: "complete", 1.4)
    soil_zone(sc, [(0, 760), (1600, 730), (1600, 1000), (0, 1000)])
    inverter_station(sc, 820, 830, 1.65)
    sc.add('<path d="M330 900 C 520 880, 640 860, 880 832" stroke="#1b1f22" stroke-width="9" fill="none" stroke-linecap="round"/>')
    sc.add('<path d="M330 930 C 560 915, 700 880, 960 834" stroke="#c62828" stroke-width="7" fill="none" stroke-linecap="round"/>')
    cable_drum(sc, 90, 960, 130)
    cable_drum(sc, 360, 990, 100, cable="#8b1d1d")
    worker(sc, 700, 960, 1.4, "kneel", skin=3)
    worker(sc, 560, 960, 1.4, "clip", skin=1, hat=GREEN, vest=HIVIS_O)
    save(sc, "service-electrical-installation-inverter.svg")


def about():
    sc = Scene(1600, 1000, "Illustration: completed utility-scale solar farm with an inverter station and site personnel")
    hz = 380
    sky_and_land(sc, hz, seed=21)
    field(sc, hz, 1000, 11, 0.76, lambda t, i: -40, lambda t, i: 1640, lambda i: "complete", 2.4)
    worker(sc, 1270, 770, 0.95, "point", skin=1, flip=True)
    worker(sc, 1170, 772, 0.95, "clip", skin=4, hat=GREEN, vest=HIVIS_O)
    save(sc, "about-solar-farm-infrastructure.svg")


def safety():
    sc = Scene(1600, 1000, "Illustration: site safety briefing with construction personnel wearing hard hats, high-visibility clothing and safety glasses")
    hz = 430
    sky_and_land(sc, hz, seed=25)
    soil_zone(sc, [(0, 480), (1600, 470), (1600, 1000), (0, 1000)])
    field(sc, hz, 640, 6, 0.74, lambda t, i: -40, lambda t, i: 1640, lambda i: "posts", 1.2)
    piling_rig(sc, 1350, 640, 0.55, flip=True, pile_top=-200)
    site_board(sc, 160, 930, 1.4)
    worker(sc, 640, 930, 1.45, "clip", skin=0, hat=GREEN, vest=HIVIS_O)
    crew = [(860, 900, 1, 2), (980, 880, 3, 1), (1100, 890, 2, 0), (1220, 910, 4, 3), (1340, 940, 0, 0), (920, 990, 1, 1), (1160, 1000, 3, 2)]
    for i, (x, y, sk, v) in enumerate(crew):
        worker(sc, x, y, 1.35 + (y - 900) / 600, "stand", skin=sk, flip=True, back=i >= 5,
               vest=HIVIS if v % 2 == 0 else HIVIS_O)
    save(sc, "health-safety-site-briefing.svg")


def projects():
    sc = Scene(1600, 1000, "Illustration: prepared solar farm site with setting-out flags and steel foundation posts")
    hz = 420
    sky_and_land(sc, hz, seed=31)
    soil_zone(sc, [(0, 470), (1600, 460), (1600, 1000), (0, 1000)])
    field(sc, hz, 960, 9, 0.73, lambda t, i: -40, lambda t, i: 820 + 400 * (1 - t), lambda i: "posts", 2.2)
    field(sc, hz, 960, 9, 0.73, lambda t, i: 900 + 300 * (1 - t), lambda t, i: 1640, lambda i: "flags", 2.0)
    worker(sc, 860, 800, 1.0, "pole", skin=2)
    gnss_pole(sc, 887, 800, 1.0)
    save(sc, "projects-solar-site-preparation.svg")


if __name__ == "__main__":
    # The five service illustrations (surveying, piling, civil, mechanical, electrical) have been
    # replaced by photographs; only the remaining illustrations are regenerated.
    for fn in (hero, about, safety, projects):
        fn()
