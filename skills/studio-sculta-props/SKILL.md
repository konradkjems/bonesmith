---
name: studio-sculta-props
license: MIT
description: >
  Make or change a hard-surface 3D prop or vehicle as sculta code: ground equipment, tools, furniture, machines,
  carts, trucks, landing gear and other mechanical parts built from boxes, cylinders, tubes, lathed and extruded
  profiles. Use it when the thing is man-made, has real dimensions and may have parts that move. Not for organic
  shapes or characters, for families of parts that must fit each other or share numbers with game rules
  (`studio-blender-kit`), for shapes that follow the player's choices at run time (game code), or for shallow
  surface detail (shader or texture).
---

# Hard-surface props as sculta code

One `.sculta` text file per prop. It builds in milliseconds, so the method is: write, render, look, fix the weakest
part, and repeat at least three times. `examples/handtruck.sculta` is a complete small file in these conventions.

Written against sculta 0.4.8-dev. `sculta spec` prints the language on one page; `sculta help` the options.

## 1. File conventions, and why

- **Line 1 is the build command**, as a comment, with the output path. The next agent rebuilds without searching,
  and the file itself says where its `.glb` lives.
- **Then comments with the facts**: what it is, its real overall size, which way it faces, where the origin is,
  and for each moving part the axis and point it turns or slides about. Game code is written from these lines.
- **Metres, Z up, front toward +X, origin on the floor** at the centre of the footprint (or at the point the game
  attaches it by). Every prop then drops into a scene at ground level, facing the same way. The exported `.glb`
  is Y up; sculta converts.
- **Real dimensions.** Look up the real object's size and write it in the header. A prop that is 10% off looks
  like a toy beside a correct one. A part the game will stretch (a leg scaled to length) is built unit-size
  instead, and the header says so.
- **A named top-level part for everything that moves or is swapped**: `wheel_left`, `tiller`, `boom`. A name
  becomes a node in the `.glb` and game code finds it by that name. Renaming one breaks the game silently. Give a
  turning part its hinge as node origin with `| pivot((x,y,z))`, written last. Parts of one shape share a mesh and can move each
  other's origin: end the fixed ones with `| pivot((0,0,0))`. A part of several pieces and materials: `group("body", pivot=...)`.
- **Helpers start with `_`** (`_rail`, `_tyre`). They stay out of the export.
- **Materials through small helper defs**: `def steel(p) = p | mat("Steel",...)`. One place to change a colour,
  and the same material name in every file lets the game map it once. Keep the list short.
- **Put `smooth()` in the helpers for round things** (tyres, tubes, lathed parts) and leave plates and boxes flat.

## 2. Build, look, fix

From this skill's folder (write previews to a temporary folder, not next to the source):

```sh
sculta eval --strict --scene --critique --render preview.png --size 900 examples/handtruck.sculta
sculta eval --strict --scene --render iso.png --view iso --size 900 examples/handtruck.sculta
sculta eval --strict --scene --out handtruck.glb examples/handtruck.sculta
sculta inspect --yup handtruck.glb
```

- `--scene` exports every named part. Without it only the last part is written.
- `--strict` rejects geometry that is not watertight (exit code 3, per `sculta help`). That failure is real: fix it.
- `--critique` warnings need reading, not obeying. `PART_INTERSECTION` and `FLOATING_SHELL` are normal in a prop
  (an axle goes through its hub; two rails are one part). They are a fault when the parts should clear each other:
  a wheel inside its bracket, a moving part inside a fixed one.
- The first line of output gives `parts=`; each part line gives `F=` (faces), its size and bounding box. Check
  the box against the dimensions in your header.
- After export, import into the game and look at it there: see `studio-bones`.

**The loop.** Open the picture (default: four views; `--view iso` for one large view). Name the weakest thing,
fix only that, render again. Three rounds at least; the first rounds fix outline and proportion, later ones
joins and detail. Stop when a round changes nothing you can see at the size the player sees it. What the three
rounds on the example found: wheels cutting into the frame; an open tyre profile and an angular handle bend; a
back lip too tall for a real sack truck.

For a long object (a truss, a rack) the four views show nothing: use `--camera FILE` close to its ends. Every part with its own material is a
draw call: a prop that stands twenty times in a hall gets one or two materials.

What to look for, in this order:

1. **Outline and proportion** against a photograph of the real thing. Does it read at thumbnail size?
2. **Contact**: wheels and feet touch z = 0 exactly. Nothing below the floor.
3. **Joins**: no floating part, no gap, nothing cutting through a neighbour. Check the underside and the back.
4. **The right number of things**: wheels, rungs, bolts, legs. People notice a wrong count without knowing why.
5. **Materials**: paint, bare metal and rubber are different materials, not shades of one.
6. **Motion**: each moving part clears its neighbours through its whole travel.

Do not hide a geometry fault with the camera. The studio render is only the first check; the game's light and
camera are the real one.

## 3. Problems already met in sculta 0.4.8

| Problem | Do this | Seen |
|---|---|---|
| A helper named like a built-in (`mirror`) is refused: "cannot redefine built-in" | Choose another name | run here |
| A variable or part named `x`, `y` or `z` breaks `axis=y` | Do not use those names; or quote: `axis="y"` | run here |
| `[... for i in a for j in b]` is a syntax error | One `for` per list; flatten with `i%n` and `i//n` | run here |
| `xs[0]` is a syntax error | No list indexing; name the values, or loop over the list | run here |
| `extrude2d` takes at most 32 holes | Cut the rest with `cut(box(..., at=[...]))`, or split the plate | run here |
| `union` of overlapping pieces is a real boolean and multiplies faces (box + 24-sided cylinder: 6 + 26 faces apart, 204 joined, 308 with two materials) | Keep overlapping pieces as separate named parts, or as a list of pieces that do not touch. Use `union` for pieces that must be one moving part | run here |
| An open `revolve` profile that does not reach r = 0 is joined to the axis, with only a warning | For a ring, end the profile on its first point | run here |
| Hub and tyre with different segment counts | Give both the same `segs`, so facets line up | reported, not reproduced |
| `smooth()` smears shading across a large flat face next to a rounded corner | Keep big flat faces in a part without `smooth()`, or lower the angle | reported, not reproduced |

| `name=[a,b]` of plain pieces is left out of the export, silently | Pipe it through a material helper, or `union`; count the nodes with `inspect` | run here |
| `sin` and `cos` take radians, `rot` degrees; no `**`; `F=` counts polygons, not triangles | Triangles: `extras.sculta.tris` in the `.glb`, or `inspect` | run here |
| `mat(color=)` is sRGB, the export is linear | Compare in the game, not by number | run here |
| `WT=BAD` where two closed shells share a point | Harmless when `inspect` shows no open edge; move one a millimetre | run here |

More of the language: `sculta spec --topic uv`, `scene`, `curves`, `deform`. Cheap wear: `vcolor(low=,high=)`, `vcolor(color=,faces="bevel")`.

Segment counts: 8 to 12 for thin tubes and pins, 16 to 24 for wheels. Use more only where the outline shows it.

## 4. Finish

- Export to the path in line 1 and import into the game (`studio-bones`).
- Commit the `.sculta` file, the `.glb` and any engine import files together.
- Report the triangle count, the pictures from the last round, and what you did not check.
