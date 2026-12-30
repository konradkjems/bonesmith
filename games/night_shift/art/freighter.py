# blender --background --factory-startup --python-exit-code 1 --python freighter.py      (run in this folder)
"""
Fictional twin-turboprop freighter, one fixed aircraft in real metres. Writes ../assets/freighter.glb and freighter.json
(sizes, slots, hinge angles, all in the .glb's Y-up axes). Never edit those: change this file and run it again.
`python3 freighter.py --table` writes the table without Blender.

Authored Z up, nose +X, origin on the floor at the foot of the lowered ramp.
body   hull with a hollow hold (x 3.6..11.6, floor z=1.0 = roller tops), wing, nacelles, tail, gear
ramp   hinge (3.6, 0, 1.0), drawn LOWERED. hatch  hinge at its front edge, drawn OPEN.
prop_left (+Y) prop_right (-Y)  origin in the hub, turn about X. beacon  on the fin. glass  cockpit panes.
"""
import json
import math
import os
import random
import sys
from functools import lru_cache

HERE = os.path.dirname(os.path.abspath(__file__))
GLB = os.path.join(HERE, "..", "assets", "freighter.glb")

SLOTS = {  # name: (colour, metallic, roughness, emission colour, strength)
    "Skin": ((0.66, 0.69, 0.72), 0.1, 0.38, None, 0), "Accent": ((0.85, 0.2, 0.035), 0.05, 0.36, None, 0),
    "Bare": ((0.56, 0.58, 0.6), 0.9, 0.34, None, 0), "Dark": ((0.035, 0.038, 0.045), 0.1, 0.6, None, 0),
    "Rubber": ((0.022, 0.022, 0.024), 0.0, 0.85, None, 0), "Glass": ((0.03, 0.05, 0.065), 0.0, 0.08, (1.0, 0.7, 0.4), 0.035),
    "Glow": ((1.0, 0.95, 0.85), 0.0, 0.4, (1.0, 0.86, 0.66), 5.0), "Hold": ((0.58, 0.64, 0.6), 0.05, 0.6, None, 0),
    "GlowRed": ((0.8, 0.03, 0.02), 0.0, 0.3, (1.0, 0.04, 0.02), 4.0),
}

# ---------------------------------------------------------------- the numbers that code and shape share
HX, FLOOR, CEIL, FRONT = 3.6, 1.0, 3.42, 11.6
TOE = 0.012
A0 = math.atan((FLOOR - TOE) / HX)                 # ramp slope, lowered
L = math.hypot(HX, FLOOR - TOE)                    # ramp length
R = math.asin((CEIL - 0.01 - FLOOR) / L)           # ramp slope, closed
RAMP_CLOSE = math.degrees(A0 + R)
OPEN_X = HX - L * math.cos(R) + 0.012              # aft wall of the opening; the closed ramp's toe sinks 12 mm into it
HATCH = (3.55, 0.0, CEIL)
HATCH_CLOSE = 7.0
SLOT_POS = {f"slot.{i + 1}": (10.4 - 1.4 * (i // 2), 0.66 if i % 2 == 0 else -0.66, FLOOR) for i in range(6)}
PROP = (12.42, 3.75, 3.78)
FIN_TOP = 6.69


def curve(knots):
    """Monotone cubic through (x, value) knots: never overshoots."""
    xs, ys = zip(*sorted(knots))
    d = [(b - a) / (q - p) for a, b, p, q in zip(ys, ys[1:], xs, xs[1:])]
    m = [d[0]] + [0 if a * b <= 0 else 2 * a * b / (a + b) for a, b in zip(d, d[1:])] + [d[-1]]
    def f(x):
        x = min(max(x, xs[0]), xs[-1])
        i = next((k for k in range(len(xs) - 1) if x <= xs[k + 1]), len(xs) - 2)
        h = xs[i + 1] - xs[i]
        t = (x - xs[i]) / h
        return (ys[i] * (1 + 2 * t) * (1 - t) ** 2 + m[i] * h * t * (1 - t) ** 2
                + ys[i + 1] * t * t * (3 - 2 * t) + m[i + 1] * h * t * t * (t - 1))
    return f


def ramp_top(x):
    return FLOOR + (HX - x) * math.tan(R)


def ramp_thick(s):
    return 0.17 if s < 0.75 * L else 0.17 + (TOE * 0.9 - 0.17) * (s / L - 0.75) / 0.25


# hull outline. The nose runs in sqrt(distance from the tip), so that it closes round.
TIP = 17.5
nose = lambda knots: (lambda f: lambda x: f(math.sqrt(max(TIP - x, 0))))(curve([(math.sqrt(TIP - x), v) for x, v in knots]))
top_n = nose([(17.5, 1.72), (17.38, 1.98), (17.0, 2.27), (16.4, 2.56), (15.72, 2.84), (15.2, 3.28), (14.65, 3.68), (13.9, 3.9), (12.8, 3.95), (12, 3.95)])
bot_n = nose([(17.5, 1.72), (17.38, 1.42), (17.0, 1.12), (16.2, 0.8), (15.0, 0.56), (13.6, 0.46), (12, 0.45)])
wid_n = nose([(17.5, 0.0), (17.38, 0.33), (17.0, 0.66), (16.2, 1.06), (15.2, 1.38), (14.0, 1.58), (12.8, 1.65), (12, 1.65)])
top_t = curve([(0, 3.93), (0.12, 3.99), (0.5, 4.09), (1.3, 4.17), (3.0, 4.08), (5.0, 3.97), (6.2, 3.95), (12, 3.95)])
bot_t = curve([(0, 3.81), (0.12, 3.735), (0.4, 3.57), (OPEN_X, ramp_top(OPEN_X) - 0.02)])
bot_f = curve([(HX, 0.777), (4.4, 0.6), (5.6, 0.485), (6.8, 0.45), (12, 0.45)])
wid_t = curve([(0, 0.62), (0.05, 0.85), (0.16, 1.08), (0.42, 1.3), (OPEN_X, 1.415), (2.2, 1.57), (4.2, 1.65), (12, 1.65)])
mid_z = curve([(0, 3.89), (OPEN_X, 3.79), (1.7, 3.3), (HX, 2.35), (5.2, 2.2), (12.5, 2.2), (15.0, 1.95), (17.0, 1.72), (17.5, 1.72)])
low_n = curve([(0, 2.2), (0.4, 3.5), (OPEN_X, 8), (HX, 8), (5.2, 4.2), (7, 3.3), (12.5, 3.1), (15.5, 2.4), (17.5, 2.0)])
top_e = curve([(0, 2.2), (OPEN_X, 2.6), (12.5, 2.6), (15.5, 2.25), (17.5, 2.0)])
cut_r = curve([(0, 0.8), (OPEN_X, 0.915), (HX, 0.8636), (12, 0.8636), (17.5, 0.8)])


def hull(x):
    """(half width, top, bottom, mid height, upper and lower exponent) of the section at x."""
    if x > 12:
        w, t, b = wid_n(x), top_n(x), bot_n(x)
    else:
        w, t = wid_t(x), top_t(x)
        s = (HX - x) / math.cos(R)
        b = bot_f(x) if x >= HX else bot_t(x) if x <= OPEN_X else ramp_top(x) - ramp_thick(min(s, L)) / math.cos(R)
    return w, t, b, min(max(mid_z(x), b + 1e-4), t - 1e-4), top_e(x), low_n(x)


def hull_pt(x, deg):
    """Point on the skin; deg from the top centre line, positive toward +Y."""
    w, t, b, m, nu, nl = hull(x)
    a = math.radians(deg)
    s, c = math.sin(a), math.cos(a)
    n, h = (nu, t - m) if c >= 0 else (nl, m - b)
    return (x, math.copysign(w * abs(s) ** (2 / n), s), m + math.copysign(h * abs(c) ** (2 / n), c))


K1, K2 = 7, 23                     # columns: belly centre to the cut line, cut line to the top
H = K1 + K2
N = 2 * H


def cut_y(x):
    return cut_r(x) * hull(x)[0]


@lru_cache(None)
def ring(x):
    """N points round the hull from the belly centre over +Y; column K1 is the edge of the ramp opening."""
    pts = [hull_pt(x, 180 - 180 * k / 360)[1:] for k in range(361)]
    pts = [(max(y, 0), z) for y, z in pts]
    cy = cut_y(x)
    k = next(i for i, p in enumerate(pts) if p[0] >= cy)
    f = (cy - pts[k - 1][0]) / (pts[k][0] - pts[k - 1][0])
    cut = (cy, pts[k - 1][1] + f * (pts[k][1] - pts[k - 1][1]))
    if OPEN_X <= x <= HX:
        cut = (cy, min(cut[1], ramp_top(x) - 0.015))

    def spread(line, n):
        acc = [0.0]
        size = hull(x)[0] + 0.05
        for i in range(1, len(line)):
            step = math.dist(line[i], line[i - 1]) / size
            turn = 0
            if 1 < i < len(line) - 1:
                a = [line[i][q] - line[i - 1][q] for q in (0, 1)]
                b = [line[i + 1][q] - line[i][q] for q in (0, 1)]
                turn = abs(math.atan2(a[0] * b[1] - a[1] * b[0], a[0] * b[0] + a[1] * b[1]))
            acc.append(acc[-1] + step + 0.9 * turn)
        out, i = [], 1
        for q in range(n + 1):
            goal = acc[-1] * q / n
            while i < len(acc) - 1 and acc[i] < goal:
                i += 1
            u = min(max((goal - acc[i - 1]) / max(acc[i] - acc[i - 1], 1e-12), 0), 1)
            out.append(tuple(a + (b - a) * u for a, b in zip(line[i - 1], line[i])))
        return out
    half = spread(pts[:k] + [cut], K1) + spread([cut] + pts[k:], K2)[1:]
    return [(x, y, z) for y, z in half] + [(x, -y, z) for y, z in half[-2:0:-1]]


def slanted(x0, k):
    """The ring at x0 leaned with height, for a paint band that follows the fin."""
    if not k:
        return ring(x0)
    out = []
    for j, p in enumerate(ring(x0)):
        for _ in range(4):
            p = ring(round(x0 + k * (p[2] - 2.2), 5))[j]
        out.append(p)
    return out


# ---------------------------------------------------------------- shells: (verts, faces, slot per face), each closed
def volume(v, f):
    t = 0
    for face in f:
        a = v[face[0]]
        for p, q in zip(face[1:], face[2:]):
            b, c = v[p], v[q]
            t += (a[0] * (b[1] * c[2] - b[2] * c[1]) + a[1] * (b[2] * c[0] - b[0] * c[2]) + a[2] * (b[0] * c[1] - b[1] * c[0]))
    return t / 6


def shell(v, f, s):
    """Checks that each edge has two faces running opposite ways, and turns the shell outward."""
    s = [s] * len(f) if isinstance(s, str) else s
    seen = set()
    for face in f:
        for e in zip(face, face[1:] + face[:1]):
            assert e not in seen, "edge used twice in the same direction"
            seen.add(e)
    assert all((b, a) in seen for a, b in seen), "open edge"
    if volume(v, f) < 0:
        f = [g[::-1] for g in f]
    return v, f, s


def loft(rings, slot, caps=None):
    """Closed shell through rings with equal point counts. slot: a name or f(ring, column)."""
    n = len(rings[0])
    pick = slot if callable(slot) else lambda i, j: slot
    v = [p for r in rings for p in r]
    f, s = [], []
    for i in range(len(rings) - 1):
        for j in range(n):
            k = (j + 1) % n
            f.append((i * n + j, i * n + k, (i + 1) * n + k, (i + 1) * n + j))
            s.append(pick(i, j))
    last = (len(rings) - 1) * n
    f += [tuple(reversed(range(n))), tuple(last + j for j in range(n))]
    s += [caps or pick(0, 0), caps or pick(len(rings) - 2, 0)]
    return shell(v, f, s)


def oval(x, y, z, ry, rz, n=2.0, seg=24):
    e = lambda t: math.copysign(abs(t) ** (2 / n), t)
    return [(x, y + ry * e(math.cos(math.tau * k / seg)), z + rz * e(math.sin(math.tau * k / seg))) for k in range(seg)]


def box(x0, x1, y0, y1, z0, z1, slot):
    return loft([[(x, y0, z0), (x, y1, z0), (x, y1, z1), (x, y0, z1)] for x in (x0, x1)], slot)


def rod(a, b, r, slot, seg=12, r2=None):
    """Cylinder or cone from a to b."""
    d = [q - p for p, q in zip(a, b)]
    l = math.hypot(*d)
    d = [c / l for c in d]
    u = (0, 0, 1) if abs(d[2]) < 0.9 else (1, 0, 0)
    e = (d[1] * u[2] - d[2] * u[1], d[2] * u[0] - d[0] * u[2], d[0] * u[1] - d[1] * u[0])
    m = math.hypot(*e)
    e = [c / m for c in e]
    g = (d[1] * e[2] - d[2] * e[1], d[2] * e[0] - d[0] * e[2], d[0] * e[1] - d[1] * e[0])
    return loft([[tuple(p[i] + rr * (math.cos(math.tau * k / seg) * e[i] + math.sin(math.tau * k / seg) * g[i]) for i in range(3))
                  for k in range(seg)] for p, rr in ((a, r), (b, r2 or r))], slot)


def lathe(profile, at, axis, slot, seg=28):
    """Rings (along, radius) about an axis through `at`; slot: name or f(ring, column)."""
    ax = "xyz".index(axis)
    out = []
    for a, r in profile:
        pts = []
        for k in range(seg):
            p = [0, 0, 0]
            p[ax], p[(ax + 1) % 3], p[(ax + 2) % 3] = a, r * math.cos(math.tau * k / seg), r * math.sin(math.tau * k / seg)
            pts.append(tuple(c + o for c, o in zip(p, at)))
        out.append(pts)
    return loft(out, slot)


def moved(sh, f):
    return shell([f(*p) for p in sh[0]], sh[1], sh[2])


def mirror(sh):
    return moved(sh, lambda x, y, z: (x, -y, z))


def both(*shells):
    return [s for sh in shells for s in (sh, mirror(sh))]


def patch(corners, slot, out, deep=0.05, n=5, m=5):
    """A closed pane lying on the hull: four (x, degrees) corners in order, its face `out` metres proud."""
    a, b, c, d = corners
    grid = []
    for i in range(n + 1):
        for j in range(m + 1):
            u, v = i / n, j / m
            x, g = (sum(w * q[k] for w, q in zip(((1 - u) * (1 - v), u * (1 - v), u * v, (1 - u) * v), (a, b, c, d))) for k in (0, 1))
            p, px, pg = hull_pt(x, g), hull_pt(x + 0.02, g), hull_pt(x, g + 0.5)
            s, t = [q - r for q, r in zip(px, p)], [q - r for q, r in zip(pg, p)]
            nn = (s[1] * t[2] - s[2] * t[1], s[2] * t[0] - s[0] * t[2], s[0] * t[1] - s[1] * t[0])
            l = math.hypot(*nn)
            sign = 1 if nn[1] * p[1] + nn[2] * (p[2] - 2.0) > 0 else -1
            grid.append((p, [sign * q / l for q in nn]))
    M = (n + 1) * (m + 1)
    verts = [tuple(q + e * h for q, e in zip(p, nn)) for h in (out, -deep) for p, nn in grid]
    at = lambda i, j: i * (m + 1) + j
    f = []
    for i in range(n):
        for j in range(m):
            q = (at(i, j), at(i + 1, j), at(i + 1, j + 1), at(i, j + 1))
            f += [q, tuple(M + k for k in reversed(q))]
    rim = [at(i, 0) for i in range(n)] + [at(n, j) for j in range(m)] + [at(i, m) for i in range(n, 0, -1)] + [at(0, j) for j in range(m, 0, -1)]
    f += [(q, p, p + M, q + M) for p, q in zip(rim, rim[1:] + rim[:1])]
    return shell(verts, f, slot)


# ---------------------------------------------------------------- hull with its hollow hold, one shell
SEAMS = [0.6, 4.05, 6.9, 7.95, 9.35, 10.7, 12.05, 13.55, 16.55]
BAND = (4.75, 6.15)


def fuselage():
    lean = curve([(4.05, 0), (4.75, -0.3), (6.15, -0.3), (6.9, 0)])
    st = [0, 0.03, 0.12, 0.25, 0.42, 0.52, 0.68, OPEN_X, 1.0, 1.35, 1.75, 2.2, 2.7, 3.15, HX, 4.3, BAND[0], 5.2, 5.7, BAND[1], 6.5, 7.4, 8.6, 10.0, 11.4, 12.5,
          13.0, 14.0, 14.4, 14.7, 15.0, 15.3, 15.6, 15.9, 16.2, 16.8, 17.02, 17.2, 17.33, 17.42, 17.475, 17.496]
    st += [s + d for s in SEAMS for d in (-0.007, 0.007)] + [BAND[0] - 0.05, BAND[1] + 0.05]
    st = sorted(st)
    rings = [slanted(x, lean(x) if 4.06 < x < 6.88 else 0) for x in st]
    for p, q in zip(rings, rings[1:]):
        assert all(a[0] < b[0] for a, b in zip(p, q)), "hull rings cross"
    ia, im = st.index(OPEN_X), st.index(HX)
    v = [p for r in rings for p in r]
    f, s = [], []
    O = lambda i, j: i * N + j % N

    def quad(a, b, c, d, slot):
        f.append((a, b, c, d))
        s.append(slot)
    for i in range(len(st) - 1):
        x = (st[i] + st[i + 1]) / 2
        slot = "Skin"
        if any(abs(x - q) < 0.005 for q in SEAMS):
            slot = "Dark"
        elif BAND[0] < x < BAND[1] or 0.25 < x < 0.59:  # the tail ring shows the bay colour to a driver behind
            slot = "Accent"
        for j in range(N):
            belly = j < K1 or j >= N - K1
            if belly and ia <= i < im:
                continue
            quad(O(i, j), O(i + 1, j), O(i + 1, j + 1), O(i, j + 1), slot)
    f.append(tuple(O(0, j) for j in range(N)))
    f.append(tuple(O(len(st) - 1, j) for j in reversed(range(N))))
    s += ["Skin", "Skin"]

    def sym(half):  # half: points (y, z) from the +Y foot to the centre line
        return half + [(-y, z) for y, z in half[-2::-1]]
    inner = {}
    for i in range(ia, im + 1):
        x, hw = st[i], cut_y(st[i])
        roof = CEIL + 0.09 + (HATCH[0] - x) * math.tan(math.radians(HATCH_CLOSE)) + 0.03
        pts = sym([(hw, ramp_top(x)), (hw, max(3.12, ramp_top(x) + 0.05)), (1.17, roof), (0, roof)])
        inner[i] = len(v)
        v += [(x, y, z) for y, z in pts]
    hold = sym([(1.41, FLOOR - 0.015), (1.41, 3.1), (1.14, CEIL), (0, CEIL)])
    h0 = len(v)
    v += [(HX, y, z) for y, z in hold]
    h1 = len(v)
    v += [(FRONT, y, z) for y, z in hold]
    M = len(hold)
    for i in range(ia, im):
        a = [O(i, K1)] + [inner[i] + k for k in range(M)] + [O(i, N - K1)]
        b = [O(i + 1, K1)] + [inner[i + 1] + k for k in range(M)] + [O(i + 1, N - K1)]
        for k in range(M + 1):
            quad(a[k + 1], b[k + 1], b[k], a[k], "Dark" if k in (0, M) else "Hold")
    for k in range(M - 1):
        quad(inner[im] + k + 1, h0 + k + 1, h0 + k, inner[im] + k, "Bare")
        quad(h0 + k + 1, h1 + k + 1, h1 + k, h0 + k, "Hold")
    quad(h0, h1, h1 + M - 1, h0 + M - 1, "Hold")
    belly = lambda i: [O(i, j) for j in range(-K1, K1 + 1)]
    f.append(tuple(belly(im) + [inner[im], h0, h0 + M - 1, inner[im] + M - 1]))
    f.append(tuple(belly(ia) + [inner[ia] + k for k in range(M)])[::-1])
    f.append(tuple(h1 + k for k in range(M)))
    s += ["Dark", "Dark", "Hold"]
    for x in (HX, 5, 7, 9, FRONT):  # the hold must stay inside the skin
        w, t, b, m, nu, nl = hull(x)
        for y, z in hold[:3]:
            n, h = (nu, t - m) if z > m else (nl, m - b)
            assert abs(y / w) ** n + abs((z - m) / h) ** n < 0.99, f"hold pokes through the skin at x={x}, y={y}, z={z}"
    return shell(v, f, s)


# ---------------------------------------------------------------- hold fittings
def arch(x, wide, depth):
    """One frame round the hold's walls and ceiling, standing `depth` proud of them."""
    line = [(1.43, 0.97), (1.43, 3.11), (1.15, 3.44), (-1.15, 3.44), (-1.43, 3.11), (-1.43, 0.97)]
    d = depth + 0.02
    ins = [(1.43 - d, 0.97), (1.43 - d, 3.11 - d * 0.36), (1.15 - d * 0.4, 3.44 - d), (-1.15 + d * 0.4, 3.44 - d), (-1.43 + d, 3.11 - d * 0.36), (-1.43 + d, 0.97)]
    loop = line + ins[::-1]
    return loft([[(q, y, z) for y, z in loop] for q in (x - wide / 2, x + wide / 2)], "Hold")


def hold_parts():
    out = []
    ribs = [3.68 + 0.79 * k for k in range(11)]
    out += [arch(x, 0.07, 0.028) for x in ribs]
    for a, b in zip(ribs, ribs[1:]):  # lamps in the corner between wall and ceiling
        m, l = (a + b) / 2, 0.29
        def bar(w, up, slot, l=l):
            t = math.atan2(0.32, -0.27)
            c = (1.275, 3.26)
            e, n = (math.cos(t), math.sin(t)), (-math.sin(t), math.cos(t))
            pts = [(c[0] + e[0] * p + n[0] * q, c[1] + e[1] * p + n[1] * q) for p, q in ((-w, -0.02), (w, -0.02), (w * 0.8, up), (-w * 0.8, up))]
            return loft([[(x, y, z) for y, z in pts] for x in (m - l, m + l)], slot)
        out += both(bar(0.085, 0.03, "Bare", l + 0.02), bar(0.055, 0.045, "Glow"))
    for y in (0.34, 0.98):  # roller lanes: a dark tray, two rails, rollers with their tops at the floor height
        out += both(box(3.63, 11.5, y - 0.2, y + 0.2, 0.95, 0.989, "Dark"))
        for e in (-0.2, 0.2):
            out += both(box(3.63, 11.5, y + e - 0.013, y + e + 0.013, 0.95, 1.004, "Bare"))
        k = 3.8
        while k < 11.5:
            out += both(rod((k, y - 0.175, 0.962), (k, y + 0.175, 0.962), 0.038, "Bare", 8))
            k += 0.26
    for z in (1.42, 2.02, 2.62):  # lashing rails along the walls
        out += both(box(3.66, 11.55, 1.385, 1.43, z - 0.035, z + 0.035, "Bare"))
    out += both(box(3.62, 11.55, 1.36, 1.43, 0.95, 1.09, "Dark"))
    # front wall: beams, crew door, two notice plates
    out += [box(11.5, 11.62, -1.4, 1.4, z - 0.05, z + 0.05, "Hold") for z in (1.1, 3.05)]
    out += both(*[box(11.53, 11.62, y - 0.035, y + 0.035, 1.0, 3.35, "Hold") for y in (0.55, 1.05)])
    out += [box(11.55, 11.62, -0.4, 0.4, 1.16, 2.95, "Bare"), box(11.535, 11.6, -0.35, 0.35, 1.21, 2.9, "Skin"),
            box(11.52, 11.6, -0.14, 0.14, 2.4, 2.68, "Dark"), box(11.5, 11.6, 0.24, 0.29, 1.9, 2.1, "Dark")]
    out += [box(11.555, 11.62, 0.64, 0.96, 2.2, 2.6, "Accent"), box(11.555, 11.62, -0.96, -0.64, 2.2, 2.6, "Skin")]
    # sill lamps over the ramp, and the hinge line
    out += both(rod((HX, 0.12, 0.965), (HX, 1.4, 0.965), 0.032, "Bare", 10))
    return out


# ---------------------------------------------------------------- wings and tails
FOIL = [1, 0.86, 0.735, 0.722, 0.55, 0.38, 0.22, 0.11, 0.045, 0.012, 0]


def foil(chord_le, chord_te, thick, camber=0.0):
    """Section points (x, h) from the top rear edge round the nose to the bottom rear edge."""
    c = chord_le - chord_te
    def t(u):
        return 5 * thick * (0.2969 * math.sqrt(u) - 0.126 * u - 0.3516 * u * u + 0.2843 * u ** 3 - 0.1015 * u ** 4) + 0.002 * u
    mean = lambda u: camber * 4 * u * (1 - u)
    up = [(chord_le - u * c, (mean(u) + t(u)) * c) for u in FOIL]
    lo = [(chord_le - u * c, (mean(u) - t(u)) * c) for u in FOIL[-2::-1]]
    return up + lo


NF = 2 * len(FOIL) - 1


def foil_slot(j, base, nose_slot):
    if j in (2, NF - 4):
        return "Dark"
    if len(FOIL) - 3 <= j <= len(FOIL):
        return nose_slot
    return base


def wing():
    le = curve([(0, 10.42), (3.75, 10.4), (9.2, 9.86), (9.62, 9.72), (9.75, 9.4)])
    te = curve([(0, 7.62), (3.75, 7.66), (9.2, 8.44), (9.62, 8.58), (9.75, 8.8)])
    th = curve([(0, 0.165), (3.75, 0.155), (9.2, 0.115), (9.62, 0.09), (9.75, 0.03)])
    gap = [2.0, 5.55, 9.0]
    ys = sorted([0, 1.2, 3.75, 6.5, 7.8, 9.35, 9.5, 9.62, 9.7, 9.75] + [g + d for g in gap for d in (0, 0.014)])
    ys = [-y for y in ys[:0:-1]] + ys
    rings = [[(x, y, 4.06 + 0.035 * max(abs(y) - 1.6, 0) + h) for x, h in foil(le(abs(y)), te(abs(y)), th(abs(y)), 0.02)] for y in ys]

    def slot(i, j):
        m = abs(ys[i] + ys[i + 1]) / 2
        rear = j < 2 or NF - 4 < j < NF - 1
        if rear and any(g < m < g + 0.014 for g in gap):
            return "Dark"
        if m > 9.36:
            return "Accent"
        return foil_slot(j, "Skin", "Bare")
    return loft(rings, slot)


def fin():
    le = curve([(3.92, 6.3), (4.12, 5.5), (4.3, 4.75), (4.55, 4.1), (4.9, 3.62), (6.5, 2.22), (6.62, 2.05), (FIN_TOP, 1.75)])
    te = curve([(3.92, 0.42), (4.55, 0.34), (6.5, 0.04), (6.62, 0.06), (FIN_TOP, 0.2)])
    th = curve([(3.92, 0.05), (4.12, 0.06), (4.55, 0.1), (4.9, 0.12), (6.5, 0.115), (FIN_TOP, 0.07)])
    zs = [3.92, 4.0, 4.12, 4.2, 4.3, 4.42, 4.55, 4.7, 4.72, 4.9, 5.3, 5.8, 6.18, 6.194, 6.5, 6.62, 6.67, FIN_TOP]

    def slot(i, j):
        z = (zs[i] + zs[i + 1]) / 2
        return foil_slot(j, "Accent" if 4.71 < z < 6.185 else "Skin", "Bare" if z > 4.7 else "Skin")
    return loft([[(x, h, z) for x, h in foil(le(z), te(z), th(z))] for z in zs], slot)


def tailplane():
    le = curve([(0, 2.75), (1.2, 2.62), (3.55, 1.72), (3.72, 1.5), (3.78, 1.2)])
    te = curve([(0, 0.36), (1.2, 0.32), (3.55, 0.3), (3.72, 0.38), (3.78, 0.55)])
    ys = [0, 1.2, 1.55, 1.564, 2.5, 3.3, 3.314, 3.55, 3.66, 3.72, 3.78]
    ys = [-y for y in ys[:0:-1]] + ys

    def slot(i, j):
        m = abs(ys[i] + ys[i + 1]) / 2
        rear = j < 2 or NF - 4 < j < NF - 1
        return "Dark" if rear and (1.55 < m < 1.564 or 3.3 < m < 3.314) else foil_slot(j, "Accent" if m > 3.31 else "Skin", "Bare")
    return loft([[(x, y, 4.02 + h) for x, h in foil(le(abs(y)), te(abs(y)), 0.11 if abs(y) < 3.6 else 0.07)] for y in ys], slot)


# ---------------------------------------------------------------- nacelles, gear, small things
def nacelle():
    x0, y, z = PROP
    ry = curve([(x0 - 0.1, 0.3), (x0 - 0.22, 0.4), (x0 - 0.7, 0.5), (x0 - 1.8, 0.55), (x0 - 3.3, 0.5), (x0 - 4.6, 0.3), (x0 - 5.35, 0.04)])
    up = curve([(x0 - 0.1, 0.31), (x0 - 0.22, 0.4), (x0 - 0.9, 0.5), (x0 - 2.2, 0.58), (x0 - 3.5, 0.55), (x0 - 4.8, 0.4), (x0 - 5.35, 0.26)])
    dn = curve([(x0 - 0.1, 0.31), (x0 - 0.22, 0.42), (x0 - 0.7, 0.6), (x0 - 1.8, 0.7), (x0 - 3.0, 0.62), (x0 - 4.4, 0.24), (x0 - 5.35, -0.2)])
    xs = [0.1, 0.13, 0.22, 0.4, 0.62, 0.634, 0.95, 1.4, 1.9, 1.914, 2.4, 3.0, 3.6, 4.2, 4.8, 5.2, 5.35]
    seg = 28
    rings = []
    for d in xs:
        x = x0 - d
        rings.append([(x, y + ry(x) * math.copysign(abs(math.cos(a)) ** 0.85, math.cos(a)),
                       z + (up(x) - dn(x)) / 2 + (up(x) + dn(x)) / 2 * math.copysign(abs(math.sin(a)) ** 0.85, math.sin(a)))
                      for a in (math.tau * k / seg for k in range(seg))])
    skin = loft(rings, lambda i, j: "Dark" if i in (4, 8) else "Accent" if i in (2, 3) else "Skin")
    # chin intake: a cup, outer wall forward round the lip and back inside
    zc = z - 0.5
    cup = [(1.9, 0.1, 0.05, 0.02), (1.2, 0.27, 0.16, 0.0), (0.5, 0.32, 0.185, 0), (0.3, 0.32, 0.18, 0), (0.25, 0.3, 0.165, 0), (0.27, 0.275, 0.14, 0), (0.75, 0.24, 0.11, 0.02)]
    intake = loft([oval(x0 - d, y, zc + up_, a, b, 2.6, 20) for d, a, b, up_ in cup], lambda i, j: "Skin" if i < 2 else "Bare" if i < 5 else "Dark", "Dark")
    # exhaust stub on the outer side, hollow as well
    ex = [((2.0, 0.42), 0.13), ((2.5, 0.6), 0.13), ((2.72, 0.68), 0.125), ((2.72, 0.68), 0.1), ((2.45, 0.58), 0.09)]
    pipe = loft([[(x0 - d - 0.35 * r * math.cos(t), y + e + r * math.cos(t) * 0.95, z - 0.12 + r * 1.15 * math.sin(t)) for t in (math.tau * k / 16 for k in range(16))]
                 for (d, e), r in ex], lambda i, j: "Bare" if i < 3 else "Dark", "Dark")
    vents = [box(x0 - 1.62, x0 - 1.18, y + 0.3, y + 0.565 * (1 - ((k + 0.115) / 0.58) ** 2.35) ** 0.425 + 0.012, z + 0.1 + k, z + 0.13 + k, "Dark") for k in (0, 0.07, 0.14)]
    return [skin, intake, pipe] + vents


def prop(hand):
    """Six blades and a spinner about the hub at the origin; hand turns the twist over for the other side."""
    out = [lathe([(-0.12, 0.3), (0.02, 0.305), (0.14, 0.27), (0.3, 0.19), (0.41, 0.1), (0.46, 0.035), (0.47, 0.004)], (0, 0, 0), "x",
                 lambda i, j: "Bare" if i == 0 else "Accent", 28)]
    st = [(0.2, 0.07, 1.0, 66), (0.36, 0.075, 0.9, 62), (0.5, 0.15, 0.3, 52), (0.8, 0.185, 0.17, 42), (1.15, 0.19, 0.11, 33), (1.5, 0.175, 0.085, 26), (1.62, 0.16, 0.08, 24), (1.74, 0.125, 0.07, 23), (1.8, 0.06, 0.07, 22)]
    for b in range(6):
        t = math.tau * b / 6
        rings = []
        for r, half, thick, pitch in st:
            p, sweep = math.radians(pitch), -0.13 * (r / 1.8) ** 3 + 0.03
            pts = []
            for k in range(10):
                a = math.tau * k / 10
                u, w = half * math.cos(a) + sweep, half * thick * math.sin(a)
                e, x = u * math.cos(p) - w * math.sin(p), u * math.sin(p) + w * math.cos(p)
                e *= hand
                pts.append((x, r * math.cos(t) - e * math.sin(t), r * math.sin(t) + e * math.cos(t)))
            rings.append(pts)
        out.append(loft(rings, lambda i, j: "Accent" if i == 6 else "Bare" if i == 0 else "Dark"))
    return out


def wheel(x, y, r, half):
    prof = [(-half * 0.8, r * 0.56), (-half, r * 0.72), (-half * 0.93, r * 0.9), (-half * 0.62, r * 0.985), (-half * 0.2, r), (-half * 0.17, r * 0.975),
            (half * 0.17, r * 0.975), (half * 0.2, r), (half * 0.62, r * 0.985), (half * 0.93, r * 0.9), (half, r * 0.72), (half * 0.8, r * 0.56)]
    hub = [(-half * 0.55, r * 0.2), (-half * 0.88, r * 0.5), (-half * 0.88, r * 0.58), (half * 0.88, r * 0.58), (half * 0.88, r * 0.5), (half * 0.55, r * 0.2)]
    out = [lathe(prof, (x, y, r), "y", "Rubber", 32), lathe(hub, (x, y, r), "y", "Bare", 20),
           lathe([(-half * 0.95, r * 0.13), (half * 0.95, r * 0.13)], (x, y, r), "y", "Dark", 10)]
    return out


def gear():
    # sponson: a long pod on each side, the wheels stand out of its belly
    sec = [(5.35, 0.03, 0.03, 1.02), (5.42, 0.09, 0.09, 1.02), (5.8, 0.24, 0.27, 0.98), (6.5, 0.4, 0.46, 0.93), (7.3, 0.47, 0.55, 0.92), (8.4, 0.49, 0.57, 0.92), (8.414, 0.49, 0.57, 0.92),
           (9.5, 0.48, 0.56, 0.92), (10.3, 0.4, 0.47, 0.93), (10.9, 0.27, 0.32, 0.95), (11.25, 0.13, 0.15, 0.97), (11.34, 0.05, 0.05, 0.97)]
    clear = lambda p: (p[0], max(p[1], 1.47 - 0.8 * max(0.95 - p[2], 0)), p[2])  # never through the hold's wall
    out = both(loft([[clear(p) for p in oval(x, 1.6, z, a, b, 2.7, 28)] for x, a, b, z in sec], lambda i, j: "Dark" if i == 5 else "Skin"))
    for x in (7.72, 8.98):
        for w in wheel(x, 1.74, 0.47, 0.15):
            out += both(w)
        out += both(box(x - 0.54, x + 0.54, 1.57, 1.91, 0.385, 0.5, "Dark"), box(x - 0.09, x + 0.09, 1.5, 1.6, 0.4, 0.8, "Bare"),
                    rod((x, 1.45, 0.47), (x, 1.62, 0.47), 0.06, "Bare", 10))
    # nose leg
    x = 14.55
    for w in wheel(x, 0.2, 0.35, 0.1):
        out += both(w)
    out += [rod((x, 0, 0.32), (x + 0.02, 0, 0.62), 0.05, "Bare", 12), rod((x + 0.02, 0, 0.5), (x + 0.04, 0, 1.0), 0.075, "Dark", 12), rod((x, -0.2, 0.35), (x, 0.2, 0.35), 0.045, "Bare", 10),
            rod((x + 0.05, 0, 0.52), (x + 0.5, 0, 0.8), 0.03, "Bare", 8), box(x - 0.5, x + 0.6, -0.24, 0.24, 0.52, 0.9, "Dark")]
    out += both(box(x - 0.5, x + 0.6, 0.25, 0.275, 0.3, 0.8, "Skin"))
    return out


def details():
    out = []
    # wing root fairing: a long hump over the hull
    sec = [(6.35, 0.1, 0.12), (6.5, 0.3, 0.2), (7.0, 0.78, 0.38), (7.7, 1.15, 0.58), (8.7, 1.32, 0.73), (9.7, 1.34, 0.76), (10.4, 1.26, 0.68), (10.9, 1.02, 0.52), (11.3, 0.66, 0.36), (11.52, 0.3, 0.22), (11.6, 0.08, 0.13)]
    out.append(loft([[(x, y, max(z, 3.52)) for x, y, z in oval(x, 0, 3.77, a, b, 2.5, 32)] for x, a, b in sec], "Skin"))
    # flap track fairings
    for y in (2.75, 5.0, 6.9):
        z = 4.06 + 0.035 * (y - 1.6)
        out += both(loft([oval(x, y, z - q, a, b, 2, 10) for x, a, b, q in ((8.9, 0.02, 0.02, 0.16), (8.7, 0.05, 0.07, 0.18), (8.1, 0.06, 0.1, 0.15), (7.75, 0.05, 0.07, 0.1), (7.45, 0.012, 0.015, 0.05))], "Skin"))
    # crew door each side with a small window, service panels, hold emergency door
    def panel(x0, x1, a, b, slot="Skin", line=0.012):
        g = line * 60
        return both(patch([(x0 - line, a - g), (x1 + line, a - g), (x1 + line, b + g), (x0 - line, b + g)], "Dark", 0.009, 0.03, 3, 12),
                    patch([(x0, a), (x1, a), (x1, b), (x0, b)], slot, 0.016, 0.03, 3, 12))
    out += panel(12.3, 13.1, 62, 128) + both(patch([(12.53, 70), (12.87, 70), (12.87, 79), (12.53, 79)], "Dark", 0.022, 0.03, 2, 3))
    out += panel(6.95 + 0.25, 7.75, 64, 86) + panel(10.95, 11.35, 100, 112)
    for x in (9.8, 8.6):  # portholes
        out += both(patch([(x - 0.17, 71), (x + 0.17, 71), (x + 0.17, 80), (x - 0.17, 80)], "Bare", 0.01, 0.03, 2, 4),
                    patch([(x - 0.13, 72), (x + 0.13, 72), (x + 0.13, 79), (x - 0.13, 79)], "Dark", 0.016, 0.037, 2, 4))
    # strake under the tail sides, antennas, drain mast, tail bumper light housings
    out += [loft([[(x + 0.24, -0.012, 3.85), (x - 0.12, -0.012, 3.85), (x - 0.12, 0.012, 3.85), (x + 0.24, 0.012, 3.85)],
                  [(x + 0.0, -0.006, 4.14), (x - 0.13, -0.006, 4.14), (x - 0.13, 0.006, 4.14), (x + 0.0, 0.006, 4.14)]], "Dark") for x in (12.4, 13.3)]
    out += [loft([[(x + 0.2, -0.012, 0.5), (x - 0.12, -0.012, 0.5), (x - 0.12, 0.012, 0.5), (x + 0.2, 0.012, 0.5)],
                  [(x, -0.006, 0.3), (x - 0.13, -0.006, 0.3), (x - 0.13, 0.006, 0.3), (x, 0.006, 0.3)]], "Dark") for x in (11.8, 12.9)]
    out += both(rod((16.35, 0.9, 1.75), (16.35, 1.13, 1.72), 0.02, "Dark", 8), rod((16.33, 1.12, 1.72), (16.6, 1.12, 1.72), 0.014, "Bare", 8))
    # loading lamps in the cheeks of the opening
    out += both(box(3.05, 3.42, 1.22, 1.33, 3.2, 3.3, "Bare"), box(3.07, 3.4, 1.2, 1.3, 3.185, 3.27, "Glow"))
    for x in (3.0, 2.45, 1.9):
        y = cut_y(x)
        out += both(box(x - 0.035, x + 0.035, y - 0.03, y + 0.03, ramp_top(x) + 0.09, 3.14, "Hold"))
    # tail lamp on the very end and a rounded housing
    out += [rod((0.14, 0, 3.87), (0.012, 0, 3.87), 0.05, "Bare", 14), rod((0.1, 0, 3.87), (0.0, 0, 3.87), 0.034, "Glow", 12)]
    # reflectors and load lamps under the tail's rim, static wicks
    out += both(box(0.25, 0.5, 0.62, 0.86, 3.6, 3.72, "Bare"), box(0.235, 0.3, 0.64, 0.84, 3.615, 3.7, "Glow"))
    out += both(*[rod((0.4, y, 4.02), (0.14, y, 4.0), 0.006, "Dark", 5) for y in (2.0, 2.6, 3.1)])
    # frame of the cockpit panes
    out += [patch(c, "Dark", 0.006, 0.05, 6, 6) for c in FRAMES] + [mirror(patch(c, "Dark", 0.006, 0.05, 6, 6)) for c in FRAMES]
    return out


def deg_at(x, z):
    """Degrees from the top at which the skin at x has height z."""
    lo, hi = 0, 170
    for _ in range(40):
        lo, hi = ((lo + hi) / 2, hi) if hull_pt(x, (lo + hi) / 2)[2] > z else (lo, (lo + hi) / 2)
    return lo


def panes(g):
    """Windscreen, quarter and side pane; g grows them into the dark frame round them."""
    q = lambda x, z: (x, deg_at(x, z))
    return [[(15.62 + g, 4 - 80 * g), q(15.43 + g, 2.76 - g), q(14.83 - g, 3.42 + g), (14.76 - g, 4 - 80 * g)],
            [q(15.38 + 1.8 * g, 2.75 - g), q(14.98 - g, 2.74 - g), q(14.6 - g, 3.42 + g), q(14.77 + g, 3.42 + g)],
            [q(14.91 + g, 2.74 - g), q(14.3 - g, 2.8 - g), q(14.12 - g, 3.34 + g), q(14.53 + g, 3.42 + g)]]


PANES, FRAMES = panes(0), panes(0.05)


def ramp():
    """In its own axes: s runs aft from the hinge, h is up from the tread."""
    c, si = math.cos(A0), math.sin(A0)
    at = lambda s, y, h: (-s * c - h * si, y, -s * si + h * c)
    hw = lambda s: cut_y(HX - s * math.cos(R)) + 0.01
    st = [0, 0.35, 0.364, 1.2, 2.0, 2.4, 2.414, 0.75 * L, 0.88 * L, L]
    rings = []
    for s in st:
        t, w = ramp_thick(s), hw(s)
        rings.append([at(s, y, h) for y, h in ((w, 0), (w, -t * 0.55), (w - 0.05, -t * 0.88), (w - 0.13, -t), (-w + 0.13, -t), (-w + 0.05, -t * 0.88), (-w, -t * 0.55), (-w, 0))])
    out = [loft(rings, lambda i, j: "Hold" if j == 7 else "Dark" if i in (1, 5) else "Bare" if i == 8 else "Skin", "Dark")]

    def slab(s0, s1, y0, y1, h0, h1, slot):
        return loft([[at(s, y0, h0), at(s, y1, h0), at(s, y1, h1), at(s, y0, h1)] for s in (s0, s1)], slot)
    for y in (0.42, 0.95):
        out += both(slab(0.12, 0.74 * L, y - 0.03, y + 0.03, -0.185, -0.12, "Bare"))
    s = 0.2
    while s < L - 0.3:  # cleats of the two tracks, plain walkway between them
        out += both(slab(s, s + 0.045, 0.3, hw(s) - 0.13, -0.01, 0.012, "Dark"))
        s += 0.165
    out += both(loft([[at(s, y, h) for y, h in ((hw(s) - 0.075, -0.01), (hw(s) - 0.012, -0.01), (hw(s) - 0.012, 0.05), (hw(s) - 0.075, 0.05))] for s in (0.06, L - 0.42)], "Accent"))
    out.append(slab(L - 0.24, L - 0.18, -hw(L) + 0.05, hw(L) - 0.05, -0.006, 0.006, "Accent"))
    return out


def hatch():
    """In its own axes, built closed (flat) and swung open by HATCH_CLOSE."""
    end = HATCH[0] - OPEN_X - 0.03
    box_ = lambda x0, x1, y0, y1, z0, z1, slot: box(-x1, -x0, y0, y1, z0, z1, slot)
    out = [box_(0, end, -1.12, 1.12, 0.03, 0.09, "Hold"), box_(end - 0.1, end, -1.12, 1.12, 0.0, 0.06, "Accent")]
    out += both(box_(0.02, end - 0.1, 1.04, 1.115, 0.002, 0.05, "Bare"))
    out += [box_(x, x + 0.06, -1.05, 1.05, 0.0, 0.05, "Hold") for x in (0.05, 0.55, 1.05, 1.55, 2.05, 2.5)]
    out += both(box_(0.03, end - 0.1, 0.38, 0.43, 0.005, 0.05, "Hold"))
    a = math.radians(HATCH_CLOSE)
    return [moved(s, lambda x, y, z: (x * math.cos(a) + z * math.sin(a), y, -x * math.sin(a) + z * math.cos(a))) for s in out]


def parts():
    outer = [wing(), fin(), tailplane()] + both(*nacelle()) + gear() + details()
    for v, f, s in outer:  # nothing from outside may reach into the hold
        for face in f:
            for a, b in zip(face, face[1:] + face[:1]):
                for u in (0, 0.25, 0.5, 0.75):
                    x, y, z = (p + (q - p) * u for p, q in zip(v[a], v[b]))
                    assert not (HX + 0.02 < x < FRONT - 0.02 and abs(y) < 1.4 and 1.0 < z < 3.09 or HX < x < FRONT and abs(y) < 1.13 and 1.0 < z < CEIL), f"{s[0]} in the hold at {x:.2f} {y:.2f} {z:.2f}"
    body = [fuselage()] + hold_parts() + outer
    dome = [(0, 0.055), (0.02, 0.055), (0.06, 0.048), (0.09, 0.03), (0.105, 0.01)]
    return {
        "body": ((0, 0, 0), body),
        "ramp": ((HX, 0, FLOOR), ramp()),
        "hatch": (HATCH, hatch()),
        "prop_left": (PROP, prop(1)),
        "prop_right": ((PROP[0], -PROP[1], PROP[2]), prop(-1)),
        "beacon": ((1.05, 0, FIN_TOP), [lathe(dome, (0, 0, 0.005), "z", "GlowRed", 16)]),
        "glass": ((0, 0, 0), [s for c in PANES for s in both(patch(c, "Glass", 0.014, 0.04, 6, 6))]),
    }


gltf = lambda p: [round(q, 4) + 0.0 for q in (p[0], p[2], -p[1])]


def table(built):
    out = {"generated_by": "freighter.py", "units": "metres", "axes": "glTF: Y up, nose +X, left side -Z", "parts": {}}
    for name, (at, shells) in built.items():
        pts = [gltf([a + b for a, b in zip(p, at)]) for s in shells for p in s[0]]
        out["parts"][name] = {"origin": gltf(at), "min": [min(c) for c in zip(*pts)], "max": [max(c) for c in zip(*pts)],
                              "triangles": sum(len(f) - 2 for s in shells for f in s[1]), "materials": sorted({q for s in shells for q in s[2]})}
    out["triangles"] = sum(p["triangles"] for p in out["parts"].values())
    out["close"] = {"ramp": {"axis": [0, 0, 1], "degrees": round(-RAMP_CLOSE, 2)}, "hatch": {"axis": [0, 0, 1], "degrees": HATCH_CLOSE}}
    out["slots"] = {k: gltf(p) for k, p in SLOT_POS.items()}
    lo = [min(p["min"][i] for p in out["parts"].values()) for i in range(3)]
    hi = [max(p["max"][i] for p in out["parts"].values()) for i in range(3)]
    out["min"], out["max"] = lo, hi
    for i, (a, b) in enumerate(((0, 17.5), (0, 6.8), (-9.75, 9.75))):
        assert abs(lo[i] - a) < 0.02 and abs(hi[i] - b) < 0.02, f"axis {i}: {lo[i]}..{hi[i]}, contract {a}..{b}"
    assert out["triangles"] < 45000, out["triangles"]
    return out


def check_seen(built):
    """Rays from all round, ramp open and closed: no first hit on a back face; closed, none reaches the hold."""
    from mathutils import Vector
    from mathutils.bvhtree import BVHTree
    rnd = random.Random(1)
    for closed in (False, True):
        v, f, tag = [], [], []
        for name, (at, shells) in built.items():
            turn = math.radians({"ramp": RAMP_CLOSE, "hatch": -HATCH_CLOSE}.get(name, 0)) if closed else 0
            c, s = math.cos(turn), math.sin(turn)
            for sv, sf, ss in shells:
                f += [tuple(len(v) + k for k in g) for g in sf]
                tag += [(name, q) for q in ss]
                v += [(at[0] + x * c + z * s, at[1] + y, at[2] - x * s + z * c) for x, y, z in sv]
        tree = BVHTree.FromPolygons(v, f)
        bad, inside = [], []
        for k in range(120000):
            if k % 2:  # toward the opening from behind and below
                goal = Vector((rnd.uniform(0.3, 6), rnd.uniform(-1.6, 1.6), rnd.uniform(0.4, 4)))
                start = Vector((rnd.uniform(-20, -0.5), rnd.uniform(-14, 14), rnd.uniform(0.02, 5)))
                if not closed and k % 4 == 1:  # a driver on the ramp
                    start = Vector((rnd.uniform(0, 3), rnd.uniform(-0.9, 0.9), rnd.uniform(1.2, 2.6)))
                    goal = Vector((rnd.uniform(0, 12), rnd.uniform(-1.5, 1.5), rnd.uniform(0, 4)))
            else:
                goal = Vector((rnd.uniform(0, 17.5), rnd.uniform(-4, 4), rnd.uniform(0, 5)))
                a, u = rnd.uniform(0, math.tau), rnd.uniform(-1, 1)
                q = math.sqrt(1 - u * u)
                start = Vector((8 + 30 * q * math.cos(a), 30 * q * math.sin(a), 2 + 30 * u))
            d = (goal - start).normalized()
            hit, normal, i, _ = tree.ray_cast(start, d)
            if hit is None:
                continue
            if normal.dot(d) > 0.05 and all(  # 0.05: a twisted quad has one normal for two triangles; a ray can slip through an exact edge: a real hole also shows 1 mm beside it
                    (h := tree.ray_cast(start + Vector(o), d))[0] and h[1].dot(d) > 0.05 for o in ((0, 1e-3, 1e-3), (0, -1e-3, 1e-3))):
                bad.append((tag[i], [round(q, 2) for q in hit], [round(q, 2) for q in start], [round(q, 2) for q in normal], round(normal.dot(d), 2)))
            if closed and HX + 0.05 < hit.x < FRONT - 0.05 and abs(hit.y) < 1.2 and 1.0 < hit.z < 3.3:
                inside.append((tag[i], [round(q, 2) for q in hit]))
        print("closed" if closed else "open", "back faces seen:", len(bad), bad[:6], "rays into the hold:", len(inside), inside[:4])
        assert not bad and not inside


def build(built, info):
    import bpy
    bpy.ops.wm.read_factory_settings(use_empty=True)
    mats = {}
    for name, (colour, metal, rough, glow, power) in SLOTS.items():
        mat = mats[name] = bpy.data.materials.new(name)
        mat.use_backface_culling = True
        b = next(n for n in mat.node_tree.nodes if n.type == "BSDF_PRINCIPLED").inputs
        b["Base Color"].default_value, b["Metallic"].default_value, b["Roughness"].default_value = (*colour, 1), metal, rough
        if glow:
            b["Emission Color"].default_value, b["Emission Strength"].default_value = (*glow, 1), power
    for name, (at, shells) in built.items():
        v, f, s = [], [], []
        for sv, sf, ss in shells:
            f += [tuple(len(v) + k for k in g) for g in sf]
            s += ss
            v += sv
        slots = sorted(set(s))
        mesh = bpy.data.meshes.new(name)
        mesh.from_pydata(v, [], f)
        for q in slots:
            mesh.materials.append(mats[q])
        mesh.polygons.foreach_set("material_index", [slots.index(q) for q in s])
        mesh.polygons.foreach_set("use_smooth", [True] * len(f))
        mesh.set_sharp_from_angle(angle=math.radians(32))
        mesh.update()
        obj = bpy.data.objects.new(name, mesh)
        obj.location = at
        bpy.context.scene.collection.objects.link(obj)
    for name, at in SLOT_POS.items():
        e = bpy.data.objects.new(name, None)
        e.location = at
        bpy.context.scene.collection.objects.link(e)
    bpy.ops.export_scene.gltf(filepath=GLB, export_format="GLB", export_yup=True, export_apply=False, export_cameras=False, export_lights=False)


built = parts()
info = table(built)
if "--table" not in sys.argv:
    check_seen(built)
    build(built, info)
with open(os.path.join(HERE, "freighter.json"), "w") as out:
    json.dump(info, out, indent=1)
print("triangles", info["triangles"], {k: p["triangles"] for k, p in info["parts"].items()})
print("ramp closes", round(RAMP_CLOSE, 2), "opening ends at x", round(OPEN_X, 3), info["min"], info["max"])
