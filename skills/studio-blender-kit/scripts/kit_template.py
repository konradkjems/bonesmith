"""
Kit template: three unit-size parts of a generic vehicle kit. Copy it, rename it, replace the parts.

  pod    streamlined body. Largest diameter 1, front tip at the origin, runs aft along -X.
         Slots Skin, Bare (front cap), Dark (outlet). Empties: mount (top, where a pylon meets it), exit.
  strut  leg. Length 1, top at the origin, hangs down -Z. Slots Paint, Bare. Empties: foot.
  wheel  wheel. Diameter 1, centre at the origin, axle along Y. Slots Rubber, Bare. Empties: axle_end.

Authored in Blender axes: metres, Z up, front +X. The .glb is Y up; the table is in the .glb's axes.
The game scales unit parts to the real size, so one part serves every size.

Run:    blender --background --factory-startup --python-exit-code 1 --python kit_template.py -- <out dir>
Table only, without Blender:    python3 kit_template.py --table <out dir>
Writes <out dir>/kit.glb, kit.blend and kit.json. Never edit those by hand: change this file and run it again.
"""
import json
import math
import os
import sys

ARGS = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else [a for a in sys.argv[1:] if a != "--table"]
OUT = os.path.abspath(ARGS[0] if ARGS else "kit_out")

# Every slot the game knows. A new name here needs a material for it in the game too.
SLOTS = {  # name: (colour, metallic, roughness) - placeholders, the game supplies the real materials
    "Skin": ((0.9, 0.9, 0.92, 1), 0.05, 0.3), "Paint": ((0.7, 0.72, 0.74, 1), 0.2, 0.4),
    "Bare": ((0.85, 0.87, 0.9, 1), 1.0, 0.2), "Dark": ((0.02, 0.02, 0.025, 1), 0.0, 0.8),
    "Rubber": ((0.03, 0.03, 0.03, 1), 0.0, 0.85),
}


def lathe(profile, axis="x", seg=32):
    """Closed shell from a profile of (along, radius) that starts and ends on the axis (radius 0)."""
    assert profile[0][1] == 0 and profile[-1][1] == 0, "profile must start and end on the axis, or the shell is open"
    def point(a, r, k):
        c, s = r * math.cos(math.tau * k / seg), r * math.sin(math.tau * k / seg)
        return (a, c, s) if axis == "x" else (c, a, s)
    verts, rings, faces = [], [], []
    for a, r in profile:
        n = 1 if r == 0 else seg  # one shared vertex on the axis, so no zero-size faces
        rings.append([len(verts) + k for k in range(n)])
        verts += [point(a, r, k) for k in range(n)]
    for p, q in zip(rings, rings[1:]):
        for k in range(seg):
            f = [p[k % len(p)], p[(k + 1) % len(p)], q[(k + 1) % len(q)], q[k % len(q)]]
            faces.append(tuple(dict.fromkeys(f)))  # a quad, or a triangle at the axis
    if (profile[0][0] < profile[-1][0]) != (axis == "x"):  # keep the faces pointing outward
        faces = [f[::-1] for f in faces]
    return verts, faces


def moved(shell, dx=0.0, dy=0.0, dz=0.0, turn_down=False):
    verts, faces = shell
    if turn_down:  # an x-axis lathe stood on end: +X becomes -Z
        verts = [(z, y, -x) for x, y, z in verts]
    return [(x + dx, y + dy, z + dz) for x, y, z in verts], faces


# name: (shells as (slot, shell), empties as name: position). Each shell is closed by itself and shells
# only overlap: no booleans, so every part rebuilds the same way and stays cheap.
PARTS = {
    "pod": ([
        ("Skin", lathe([(0, 0), (-0.02, 0.2), (-0.12, 0.38), (-0.35, 0.5), (-1.1, 0.5), (-1.7, 0.36), (-2.0, 0.26), (-2.0, 0)], seg=48)),
        ("Bare", lathe([(0.012, 0), (-0.01, 0.21), (-0.1, 0.375), (-0.1, 0)], seg=48)),
        ("Dark", lathe([(-1.95, 0), (-1.95, 0.22), (-2.02, 0.2), (-2.02, 0)], seg=48)),
    ], {"mount": (-0.9, 0.0, 0.5), "exit": (-2.02, 0.0, 0.0)}),
    "strut": ([
        ("Paint", moved(lathe([(0, 0), (0, 0.09), (0.55, 0.09), (0.55, 0)], seg=20), turn_down=True)),
        ("Bare", moved(lathe([(0.5, 0), (0.5, 0.06), (1.0, 0.06), (1.0, 0)], seg=20), turn_down=True)),
    ], {"foot": (0.0, 0.0, -1.0)}),
    "wheel": ([
        ("Rubber", lathe([(-0.15, 0), (-0.15, 0.4), (-0.11, 0.5), (0.11, 0.5), (0.15, 0.4), (0.15, 0)], axis="y", seg=40)),
        ("Bare", lathe([(-0.17, 0), (-0.17, 0.26), (0.17, 0.26), (0.17, 0)], axis="y", seg=40)),  # same seg as the tyre
    ], {"axle_end": (0.0, 0.17, 0.0)}),
}


def gltf(p):
    """Blender (x, y, z) with Z up -> glTF (x, y, z) with Y up, rounded for a stable table."""
    return [round(v, 4) + 0.0 for v in (p[0], p[2], -p[1])]


def table():
    """Sizes and attachment points, from the same numbers as the meshes, for game code to read."""
    parts = {}
    for name, (shells, empties) in PARTS.items():
        pts = [gltf(v) for _, (verts, _) in shells for v in verts]
        lo, hi = [min(c) for c in zip(*pts)], [max(c) for c in zip(*pts)]
        parts[name] = {
            "size": [round(b - a, 4) for a, b in zip(lo, hi)], "min": lo, "max": hi,
            "slots": list(dict.fromkeys(slot for slot, _ in shells)),
            "triangles": sum(len(f) - 2 for _, (_, faces) in shells for f in faces),
            "empties": {f"{name}.{e}": gltf(p) for e, p in empties.items()},
        }
    return {"generated_by": os.path.basename(__file__), "units": "metres", "axes": "glTF: Y up", "parts": parts}


def write_table():
    os.makedirs(OUT, exist_ok=True)
    with open(os.path.join(OUT, "kit.json"), "w") as f:
        json.dump(table(), f, indent=1)
        f.write("\n")


def check_sealed(name, mesh):
    """Stops the build on an open edge or an inside-out shell: the game does not draw back faces, so
    either shows the background through the part."""
    import bmesh
    bm = bmesh.new()
    bm.from_mesh(mesh)
    open_edges = sum(not e.is_manifold for e in bm.edges)
    volume = bm.calc_volume(signed=True)
    bm.free()
    assert open_edges == 0, f"{name}: {open_edges} open or shared-by-three edges"
    assert volume > 0, f"{name}: faces point inward (volume {volume:.4f})"
    print(f"{name}: sealed, volume {volume:.4f}")


def build():
    import bpy
    bpy.ops.wm.read_factory_settings(use_empty=True)  # same result whatever was open before
    mats = {}
    for slot, (colour, metallic, roughness) in SLOTS.items():
        mat = mats[slot] = bpy.data.materials.new(slot)
        bsdf = next(n for n in mat.node_tree.nodes if n.type == "BSDF_PRINCIPLED")
        bsdf.inputs["Base Color"].default_value = colour
        bsdf.inputs["Metallic"].default_value = metallic
        bsdf.inputs["Roughness"].default_value = roughness
    for i, (name, (shells, empties)) in enumerate(PARTS.items()):
        verts, faces, slot_of_face = [], [], []
        slots = list(dict.fromkeys(slot for slot, _ in shells))
        for slot, (v, f) in shells:
            faces += [tuple(len(verts) + k for k in face) for face in f]
            slot_of_face += [slots.index(slot)] * len(f)
            verts += v
        mesh = bpy.data.meshes.new(name)
        mesh.from_pydata(verts, [], faces)
        for slot in slots:
            mesh.materials.append(mats[slot])
        mesh.polygons.foreach_set("material_index", slot_of_face)
        mesh.polygons.foreach_set("use_smooth", [True] * len(faces))
        mesh.set_sharp_from_angle(angle=math.radians(35))  # round sides shade smooth, rims stay crisp
        mesh.update()
        check_sealed(name, mesh)
        obj = bpy.data.objects.new(name, mesh)
        bpy.context.scene.collection.objects.link(obj)
        for point, pos in empties.items():
            e = bpy.data.objects.new(f"{name}.{point}", None)
            e.empty_display_size = 0.05
            e.location = pos
            e.parent = obj
            bpy.context.scene.collection.objects.link(e)
        obj.location = (0.0, 1.5 * i, 0.0)  # side by side in the .blend, for a person to look at
    os.makedirs(OUT, exist_ok=True)
    bpy.ops.wm.save_as_mainfile(filepath=os.path.join(OUT, "kit.blend"))
    for obj in bpy.data.objects:
        if obj.type == "MESH":
            obj.location = (0.0, 0.0, 0.0)  # in the .glb every part sits on its own origin
    bpy.ops.export_scene.gltf(filepath=os.path.join(OUT, "kit.glb"), export_format="GLB", export_yup=True,
                              export_apply=False, export_cameras=False, export_lights=False)
    print("wrote kit.glb, kit.blend and kit.json in", OUT)


write_table()
if "--table" not in sys.argv:
    build()
