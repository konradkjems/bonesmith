---
name: studio-blender-kit
license: MIT
description: >
  Build or change a kit of 3D parts with a Blender Python script that runs headless and can be run again: parts the
  game assembles in many combinations (vehicle bodies, engines, noses, modular buildings), with named parts,
  attachment points, material slots and a table of sizes that game code reads. Use it when shape comes from curves
  and numbers, when parts must fit each other, or when game rules need the same dimensions as the model. Not for
  one-off hard-surface props (`studio-sculta-props`), shapes that follow the player's choices at run time (game
  code), shallow surface detail (shader or texture), or anything modelled by hand in the Blender window.
---

# Scripted Blender part kits

A kit is one Python file that builds every part from numbers and writes three things: a `.glb` for the game, a
`.blend` for a person to look at, and a table for game code. The script is the source. The outputs are never edited.

A render in Blender proves nothing. Judge the part in the game, from the player's camera: see `studio-bones`.

## 1. Start from the template

`scripts/kit_template.py` builds three parts (`pod`, `strut`, `wheel`). Copy it into the project's art folder, rename
it, and replace the parts. Extend an existing kit script before starting a new one. From this skill's folder:

```sh
blender --background --factory-startup --python-exit-code 1 --python scripts/kit_template.py -- kit_out
python3 scripts/kit_template.py --table kit_out      # the table alone, without Blender
sculta inspect --yup kit_out/kit.glb                 # lists each part: size, triangles, watertight (WT=ok)
```

- `--factory-startup` and `read_factory_settings(use_empty=True)`: the result must not depend on the user's
  preferences, add-ons or whatever scene was open.
- `--python-exit-code 1`: without it Blender exits 0 when the script throws, and a broken kit looks built.
- `sculta inspect` does not list empties. Read them in the table; it comes from the same numbers.
- Then import the `.glb` into the game: one step, in `studio-bones`.

Tested with Blender 5.2.2 only.

## 2. Rules, and why

**The script is the only source.** Work done by hand in a live Blender scene is lost the next time the script runs.
If you try something in the Blender window, move it into the script before you finish.

**Keep geometry as plain Python data; touch `bpy` only to write files.** Then the table can be written without
Blender (`--table`), tests can import the numbers, and a Blender upgrade can only break the output step.

**Parts are unit size, the game scales them.** Largest diameter 1, or length 1. One nose, pod or leg then serves
every size the player can choose. First ask of each feature: does it grow with the body? Doors, windows, wheels,
seats and handles keep their size in metres. If such a feature dominates the part, build two or three size classes
of it instead of stretching one (a small body scaled up gets a giant's face).

**Names, origins and empties are a contract with game code.** Code finds parts by name, moves parts by name
pattern (`wheel*`, `axle*`), and reads where to attach things from empties. Renaming or moving one breaks the game
without any error in Blender. So:
- Put the origin where the part joins its neighbour (the joint centre, the top of a leg, the axle of a wheel).
- Name empties `<part>.<point>` and parent them to the part, so two parts can both have an `exit`.
- A later kit file may replace a part by using the same name. Never reuse a name for a different thing.

**Materials are named slots, not finished materials.** Use a short fixed list (`Skin`, `Bare`, `Metal`, `Glass`,
`Dark`, `Rubber`, ...). The game maps each slot name to its own material, so paint schemes and wear work on every
part with no further work. A new slot name needs an entry on the game side too; the colours in the script are
placeholders.

**State the contract for each part** in the script's docstring and the kit's table document. Six things:
1. Inputs: the player's choice, the period or style, sizes in metres. No real product names.
2. Joint: where it meets its neighbour, the section there, and the number of vertices round it.
3. Sockets: the empties others attach to.
4. What stretches with the design and what keeps its real size.
5. Slots.
6. Which details appear or disappear per period or style.

**Joints share vertices.** Both sides use the same ring (same segment count, same radius) or one snaps to the
other. "Nearly the same" leaves a line of light. Match the slope as well: a fairing that does not end flat shows
as a crease in every highlight. Where parts only overlap, a few millimetres is right; none flickers.

**Check sealing in the script and stop the export on failure.** Games do not draw back faces, so an open edge or
an inside-out shell shows the background through the part, often only from one angle. The template asserts that
every edge has two faces and that the volume is positive. For hollow parts (ducts, intakes, cockpits) also cast
rays into the openings from several angles and fail if one exits or first hits a back face: such a part can be
closed and still let you see through it.

**One closed shell per piece; let shells overlap,** but not into a hollow: assert that no outer shell reaches into a hold or a cabin. No booleans in the kit script. Each shell stays simple to
regenerate and to seal, and the triangle count stays what you wrote.

**The game's rules own the dimensions.** Never change a rule or a figure to suit a model. Where the rules need
the model's numbers (attachment points, lengths), the script writes them as a table and both sides read that. Mark
it generated and never edit it by hand: edit the script and run it. In the source project the script wrote source
code for the rules; the template writes JSON so that it fits any engine.

**Write the table in the exported file's axes.** Blender is Z up, glTF is Y up, and the game reads glTF. A table
in Blender axes puts every attachment point on its side.

**In the `.glb` every part sits on its own origin.** Lay parts out side by side only in the `.blend`.

**Keep it generic and fictional.** Measure two or more real examples and blend them: what they share is the class,
what only one has is its signature, and that stays out. Reference models are for looking and measuring. No mesh,
texture or traced outline from them goes into the game. Record author, licence and page for each one.

**One fixed vehicle is not a kit.** An aircraft that only parks, opens and rolls away is built in real metres, each node at its place, with the
origin of a moving part on its hinge. Unit size and an origin per part are for parts that combine. **(tried: `games/night_shift/art/freighter.py`)**

**Moving parts:** say in the table which state is drawn (open or closed), the axis in glTF axes, and the angle with its sign to the other state.
Blender's +Y is glTF's -Z. For hollow things run the ray check in both states: here it found a nacelle folded into itself.

## 3. Order of work

Skipping a step costs more later.

1. **Reference.** One or two detailed models or photographs of the real thing. A reference with fewer triangles
   than your part knows less than you do: use it for proportions only.
2. **Measure** the reference and your own part in the same unit, side by side in one table. The largest faults
   are invisible until then.
3. **Before.** Picture of the current part in the game, same camera you will use after.
4. **Outline first.** Fix profile and proportions only. Stay here until side, front and quarter views pass. Describe
   a profile as a few knots joined by a curve that cannot overshoot; it is easy to tune against the table.
5. **Joints**, then **scale cues** (frames, seams, fittings at real size), then **motion**.
6. **Loop:** build, look in the game, fix the weakest thing, build again. Compare with the same lens, distance
   and angle each time. The first three rounds make most of the difference. Stop when a round changes nothing the
   player's camera can see.

## 4. Test the corners

A part must survive everything the player can combine it with. At least: smallest and largest size; every mount
or position it can have; every period or style; lightest and darkest paint; both sides and from below (the
mirrored side is where normals and sockets go wrong); moving parts through their full travel. Then once in real
play, not only in a gallery scene: a tidy still hides faults that play shows.

## 5. Finish

- Compare the game's frame time and rebuild time before and after, same settings (`studio-bones`). In the
  source project separate meshes, materials and rebuild time were the limit, not triangles.
- Run the tests of any game code that reads the table.
- Commit script, `.glb`, table and any engine import files together, so no checkout has a model that disagrees
  with its numbers.
- Update the kit's table document: name, size, origin, slots, empties, triangles.
- Show before and after pictures and say what you did not check.
