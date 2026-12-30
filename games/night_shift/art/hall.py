#!/usr/bin/env python3
"""Writes ../assets/world.scene: the hall that never changes. Run in this folder: python3 hall.py
Lamps that go out in the power cut, planes, cargo and the truck are drawn by the game (look.blood)."""
o = []
def e(name, at, *blocks, yaw=0, scale=None):
    o.append(f"entity {name} at={at[0]:g},{at[1]:g},{at[2]:g}" + (f" yaw={yaw:g}" if yaw else "") + (f" scale={scale:g}" if scale else ""))
    o.extend("  " + b for b in blocks)
def box(name, x, y, z, sx, sy, sz, look): e(name, (x, y, z), f"mesh box size={sx:g},{sy:g},{sz:g} {look}")
def model(name, file, x, y, z, yaw=0): e(name, (x, y, z), f"model file={file}.glb", yaw=yaw)

o.append("// Made by art/hall.py: change that and run it. Inside: x -36..36, z -24 (doors) .. 24 (gates). The apron lies beyond -24.")
o.append("scene hall min=-260,-10,-170 max=260,40,40\n")
e("view", (0, 3, 14), "camera target=0,1.5,-4 fov=50")
e("air", (0, 0, 0), "sky look=night roofs=0.6 bounce=1 ao=0.9")
box("apron", 0, -0.24, -94, 520, 0.2, 139.4, "color=#14181b rough=0.85")
wall = "color=#7d8890 rough=0.7"
box("wall_s", 0, 0, 24.15, 72, 11.8, 0.3, wall)
box("wall_w", -36.15, 0, 0, 0.3, 11.8, 48.6, wall)
box("wall_e", 36.15, 0, 0, 0.3, 11.8, 48.6, wall)
box("head", 0, 9.9, -24.15, 72, 1.9, 0.3, wall)
box("roof", 0, 11.75, 0, 72.6, 0.2, 48.9, "color=#2b3035 rough=0.85")
# A painted band and a kick plate along the walls.
for n, (x, z, sx, sz) in enumerate([(0, 23.97, 72, 0.08), (-35.97, 0, 0.08, 48), (35.97, 0, 0.08, 48)]):
    box(f"kick_{n}", x, 0, z, sx, 1.3, sz, "color=#20262b rough=0.4")
    box(f"band_{n}", x, 1.3, z, sx, 0.16, sz, "color=#e0a21c rough=0.4")
# Upright ribs, so that the walls are not flat.
for i in range(37):
    x = -36 + 2 * i
    box(f"rib_s{i}", x, 1.46, 23.95, 0.12, 10.2, 0.12, "color=#4d575f rough=0.6")
for i in range(25):
    z = -24 + 2 * i
    box(f"rib_w{i}", -35.95, 1.46, z, 0.12, 10.2, 0.12, "color=#4d575f rough=0.6")
    box(f"rib_e{i}", 35.95, 1.46, z, 0.12, 10.2, 0.12, "color=#4d575f rough=0.6")
for i in range(9): model(f"truss_{i}", "truss", -32 + 8 * i, 0, 0)
for n, (x, z) in enumerate([(-11, -2), (11, -2), (-24, 8.5), (24, 8.5), (0, 8.5)]): model(f"column_{n}", "column", x, 0, z)
for n, x in enumerate([-12, 12]):
    model(f"rack_{n}a", "rack", x, 0, 7.94)
    model(f"rack_{n}b", "rack", x, 0, 9.06, 180)
for n, x in enumerate([-24, -12, 0, 12, 24]): model(f"rack_s{n}", "rack", x, 0, 23.2, 180 if n % 2 else 0)
model("bench_w", "bench", -35.1, 0, 2, 180)
model("bench_e", "bench", 35.1, 0, 2)
for n, (x, y, z, yaw) in enumerate([(-35.8, 1.0, 6, 180), (35.8, 1.0, 6, 0), (-35.8, 1.0, -10, 180), (35.8, 1.0, -10, 0)]): model(f"ext_{n}", "extinguisher", x, y, z, yaw)
for n, x in enumerate([-30, -18, -6, 6, 18, 30]): model(f"gate_{n}", "gate", x, 0, 23.55, -90)
for n, x in enumerate([-22, 0, 22]): model(f"door_{n}", "door_frame", x, 0, -23.9, 90)
# Rods for the letters of the bays, which hang beside the tails.
for n, x in enumerate((-22, 0, 22)):
    for s in (-1, 1): box(f"rod{n}_{s+1}", x + 4.6 + s * 0.42, 7.6, -5.0, 0.05, 4.0, 0.05, "color=#20262b rough=0.5")
k = 0
for bay in (-22, 0, 22):
    for d in (-9.5, -6.5, -3.5, 3.5, 6.5, 9.5):
        model(f"bollard_{k}", "bollard", bay + d, 0, -7.75); k += 1
for n, (x, z) in enumerate([(-33.4, -3), (33.4, -3), (-9.2, 6.1), (9.2, 6.1), (-14.8, 10.9), (14.8, 10.9)]): model(f"cone_{n}", "cone", x, 0, z)
# Painted lines: thin, a little above each other, so that nothing flickers.
line = "color=#e2a81e rough=0.16"
white = "color=#d8dcdc rough=0.16"
def paint(name, x, z, sx, sz, look, up=0.0): box(name, x, up, z, sx, 0.006, sz, look)
paint("stop", 0, -7.4, 69, 0.14, line)
for n, (bay, col) in enumerate([(-22, "#2f8cff"), (0, "#ffb01c"), (22, "#ff3f9a")]):
    c = f"color={col} rough=0.16"
    for s in (-1, 1): paint(f"bay{n}_side{s+1}", bay + s * 1.7, -1.3, 0.16, 5.2, c)
    paint(f"bay{n}_foot", bay, 1.25, 3.56, 0.16, c)
    for j in range(5): paint(f"bay{n}_dash{j}", bay, 3.0 + j * 1.0, 0.16, 0.5, c)
for n, x in enumerate([-30, -18, -6, 6, 18, 30]):
    for s in (-1, 1): paint(f"in{n}_side{s+1}", x + s * 0.95, 19.4, 0.1, 5.4, white)
    paint(f"in{n}_front", x, 16.72, 2.0, 0.1, white)
for n, z in enumerate((3.0, 4.2)):
    for j in range(28): paint(f"walk{n}_{j}", -33.75 + j * 2.5, z, 1.2, 0.09, white)
# Out on the apron: lights of the taxiway and of the town behind it, seen through the doors and in the floor.
for i in range(52):
    x = -204 + i * 8
    for r, (z, col) in enumerate([(-42, "#2a62ff"), (-60, "#2a62ff")]):
        box(f"taxi{r}_{i}", x, 0, z, 0.22, 0.28, 0.22, f"color={col} glow=9")
# Slabs, a taxi line to every door and one along, darker patches where planes stood, grass between the taxiway and the fence.
for i in range(27): box(f"joint_x{i}", -195 + i * 15, -0.04, -52, 0.12, 0.005, 56, "color=#07090b rough=0.9")
for i in range(4): box(f"joint_z{i}", 0, -0.04, -32 - i * 15, 420, 0.005, 0.12, "color=#07090b rough=0.9")
for n, x in enumerate((-22, 0, 22)): box(f"lead_{n}", x, -0.035, -37, 0.25, 0.006, 26, "color=#8a6a18 rough=0.8")
box("lead_along", 0, -0.035, -50, 400, 0.006, 0.25, "color=#8a6a18 rough=0.8")
import random
random.seed(4)
for i in range(16): box(f"stain_{i}", random.uniform(-70, 70), -0.038, random.uniform(-72, -28), random.uniform(3, 11), 0.004, random.uniform(2, 6), "color=#0a0c0e rough=0.7")
box("grass", 0, -0.2, -114, 520, 0.19, 62, "color=#0b110c rough=1")
# The town: houses of every height before a hill, with lit windows on them; the terminal and its tower to the left.
box("hills", 0, -0.2, -168, 520, 6, 1, "color=#0c1018 rough=1")
x = -255
k = 0
while x < 255:
    w, h, z = random.uniform(7, 22), random.choice([3, 4, 5, 6, 8, 11, 15]) * random.uniform(0.8, 1.2), -150 - random.uniform(0, 12)
    shade = random.choice(["#0e131c", "#121824", "#0a0e15"])
    box(f"house_{k}", x + w / 2, -0.2, z, w, h, 6, f"color={shade} rough=1")
    for m in range(int(w * h / 26) + 1):
        col = random.choice(["#ffd9a0", "#ffb86a", "#ffe9cc", "#cfe0ff"])
        box(f"town_{k}_{m}", x + random.uniform(1, w - 1), random.uniform(0.8, h - 1.2), z + 3.1, random.uniform(0.4, 1.0), random.uniform(0.4, 0.7), 0.1, f"color={col} glow={random.uniform(1, 4):.1f}")
    x += w + random.choice([0, 0, 1, 4, 9])
    k += 1
box("terminal", -78, -0.2, -112, 64, 8, 12, "color=#1a212b rough=0.8")
for i in range(15): box(f"terminal_window_{i}", -107 + i * 4.1, 2.6, -105.9, 3.5, 2.2, 0.1, f"color=#ffdfae glow={0.5 + 0.35 * (i * 7 % 4):.2f}")
box("tower", -36, -0.2, -118, 4, 17, 4, "color=#1a212b rough=0.8")
box("tower_top", -36, 16.8, -118, 7, 2.6, 7, "color=#9fd0ff glow=0.8")
box("tower_roof", -36, 19.4, -118, 8, 0.7, 8, "color=#141a22 rough=0.8")
box("tower_lamp", -36, 20.1, -118, 0.6, 0.6, 0.6, "color=#ff2a1a glow=9")
open("../assets/world.scene", "w").write("\n".join(o) + "\n")
print(len([x for x in o if x.startswith("entity")]), "entities")
