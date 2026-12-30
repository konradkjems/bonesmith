#!/usr/bin/env python3
"""Writes ../assets/floor.glb (polished concrete: slabs of 6 m with joints, wear and a few stains) and ../assets/puddle.glb. Needs numpy and Pillow. Run in this folder: python3 floor.py"""
import io, json, struct
import numpy as np
from PIL import Image
R = np.random.default_rng(11)

def noise(n, cells):
    """Smooth noise from 0 to 1 that repeats at the edges."""
    g = R.random((cells, cells)); t = np.arange(n) * cells / n; i = t.astype(int); f = t - i; f = f * f * (3 - 2 * f); j = (i + 1) % cells
    a = g[i][:, i] * (1 - f)[None] + g[i][:, j] * f[None]; b = g[j][:, i] * (1 - f)[None] + g[j][:, j] * f[None]
    return a * (1 - f)[:, None] + b * f[:, None]
def png(a):
    b = io.BytesIO(); Image.fromarray(np.clip(a * 255 + 0.5, 0, 255).astype(np.uint8)).save(b, "PNG", optimize=True); return b.getvalue()
def glb(path, pos, uv, idx, images, material):
    blob = b""; views = []
    def add(b):
        nonlocal blob
        views.append({"buffer": 0, "byteOffset": len(blob), "byteLength": len(b)}); blob += b + b"\0" * (-len(b) % 4); return len(views) - 1
    pos = np.array(pos, "<f4"); nrm = np.tile(np.array([[0, 1, 0]], "<f4"), (len(pos), 1))
    acc = [{"bufferView": add(pos.tobytes()), "componentType": 5126, "count": len(pos), "type": "VEC3", "min": pos.min(0).tolist(), "max": pos.max(0).tolist()},
           {"bufferView": add(nrm.tobytes()), "componentType": 5126, "count": len(pos), "type": "VEC3"},
           {"bufferView": add(np.array(uv, "<f4").tobytes()), "componentType": 5126, "count": len(pos), "type": "VEC2"},
           {"bufferView": add(np.array(idx, "<u2").tobytes()), "componentType": 5123, "count": len(idx), "type": "SCALAR"}]
    imgs = [{"bufferView": add(i), "mimeType": "image/png"} for i in images]
    j = json.dumps({"asset": {"version": "2.0", "generator": "night_shift floor.py"}, "scene": 0, "scenes": [{"nodes": [0]}], "nodes": [{"mesh": 0, "name": "body"}],
        "meshes": [{"primitives": [{"attributes": {"POSITION": 0, "NORMAL": 1, "TEXCOORD_0": 2}, "indices": 3, "material": 0}]}], "materials": [material],
        "textures": [{"source": i, "sampler": 0} for i in range(len(imgs))], "samplers": [{"wrapS": 10497, "wrapT": 10497, "magFilter": 9729, "minFilter": 9987}],
        "images": imgs, "accessors": acc, "bufferViews": views, "buffers": [{"byteLength": len(blob)}]}).encode()
    j += b" " * (-len(j) % 4)
    open(path, "wb").write(struct.pack("<III", 0x46546C67, 2, 28 + len(j) + len(blob)) + struct.pack("<II", len(j), 0x4E4F534A) + j + struct.pack("<II", len(blob), 0x004E4942) + blob)

N = 1024                                   # one picture covers 12 m
broad = noise(N, 5) * 0.6 + noise(N, 11) * 0.4
fine = noise(N, 60) * 0.5 + noise(N, 170) * 0.3 + noise(N, 400) * 0.2
worn = np.clip((broad - 0.5) * 3.2, 0, 1)  # where wheels have dulled the polish
m = (np.arange(N) + 0.5) / N * 12 % 6; d = np.minimum(m, 6 - m); joint = np.clip(1.6 - d / 0.02, 0, 1); joint = np.maximum(joint[:, None], joint[None])
tone = 0.9 + 0.16 * (broad - 0.5) + 0.14 * (fine - 0.5)
slab = np.kron(np.array([[1.0, 0.95], [0.96, 1.02]]), np.ones((N // 2, N // 2)))
tone = tone * slab * (1 - 0.93 * joint)
albedo = np.stack([tone * c for c in (0.66, 0.76, 0.86)], -1)
rough = 0.085 + 0.12 * worn + 0.05 * (fine - 0.5)
metal = np.full((N, N), 0.84)                # the same everywhere: a joint without metal would be a pale line
glb("../assets/floor.glb", [[-36, 0, -24.3], [36, 0, -24.3], [36, 0, 24.3], [-36, 0, 24.3]], [[0, 0], [6, 0], [6, 4.05], [0, 4.05]], [0, 2, 1, 0, 3, 2],
    [png(albedo), png(np.stack([np.ones((N, N)), rough, metal], -1))],
    {"name": "Floor", "pbrMetallicRoughness": {"baseColorTexture": {"index": 0}, "metallicRoughnessTexture": {"index": 1}, "roughnessFactor": 1, "metallicFactor": 1}})
# Water on the floor: dark and glossy, thin towards an uneven edge, so that many in a row run together.
y, x = np.mgrid[-1:1:128j, -1:1:128j]; r = np.hypot(x, y); a = np.arctan2(y, x)
edge = 0.86 + 0.05 * np.sin(3 * a + 1) + 0.04 * np.sin(5 * a) + 0.03 * np.sin(8 * a + 2)
wet = np.clip((edge - r) / 0.45, 0, 1); wet = wet * wet * (3 - 2 * wet) * 0.42
glb("../assets/puddle.glb", [[-1, 0, -1], [1, 0, -1], [1, 0, 1], [-1, 0, 1]], [[0, 0], [1, 0], [1, 1], [0, 1]], [0, 2, 1, 0, 3, 2], [png(np.dstack([np.full((128, 128, 3), 0.02), wet]))],
    {"name": "Water", "alphaMode": "BLEND", "pbrMetallicRoughness": {"baseColorTexture": {"index": 0}, "metallicFactor": 0, "roughnessFactor": 0.03}})
