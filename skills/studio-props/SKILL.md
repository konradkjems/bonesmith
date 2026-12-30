---
name: studio-props
license: MIT
description: >
  Make a hard-surface 3D model that looks used and real, for any game engine: machines, vehicles, tools, furniture, boats, weapons,
  street and factory equipment, as a .glb with painted colour, wear, dirt, lettering, relief and named moving parts. Use it whenever a
  game or brief needs a man-made thing the player sees from near, also when the brief says nothing about textures. Not for people,
  animals or plants, and not for whole families of parts that share game numbers (`studio-blender-kit`).
---

# Props that look finished

A clean model in flat colours looks like a placeholder, however good its shape. What sells a machine from two metres is: parts that
visibly do something, edges that catch light, paint that wore off where hands and boots go, dirt where water leaves it, and a
few words of lettering. `propkit.mjs` in this folder does the second half by itself. You spend your time on the first.

`propkit.mjs` is one file for Node 20 or newer with nothing to install. You write one `.mjs` with the solids; it unwraps, paints and packs
them, writes `NAME.glb` and `NAME.json` (axes), draws `sheet.png` and lists faults. A full build takes 10 to 40 seconds, `--draft` 3 to 10.

## Way of working

1. **Know the thing.** Write down, before any code: its real size; the chain that makes it work (motor, shaft, belt, wheel, load); what a
   person touches; how it stands; what it is bolted together from. Then a list of 25 to 50 visible pieces with sizes. A brief's
   list is the least, not the whole: add what every real one has (guards, hinges, brackets, cable and plug, grips, feet, filler
   caps, a data plate).
2. **Copy `propkit.mjs` next to your file** (sources that rebuild the model belong with it) and read `examples/pump.mjs`: 40 lines, complete.
3. **Outline first.** Big pieces, `--draft`, open `sheet.png`. Compare with what you know of the real one: is it too boxy, too thin, are
   the wheels too small? Wrong proportion is not repaired by detail.
4. **Then pieces, then paint, then marks.** Draft after each group.
5. **The list of faults must be empty.** It is computed, not guessed: `FLOATING` names the piece and the gap in mm, `COLLIDES` turns every moving part
   through its travel, `ORIGIN` finds an axis that is off, `FLICKER` faces in one plane, `HIDDEN` triangles nobody sees.
   A fault you decide to keep goes into your hand-over with the reason.
6. **Look like a buyer, three times at least.** Open `sheet.png`, then two or three close-ups (`--look`), one of them from behind or below and
   one into every opening. Name the worst thing, mend it, look again. Then give the pictures and the brief, nothing else, to a fresh
   agent if you can start one, and ask for the five things that look least real. Mend those.
7. Last build without `--draft`.

```sh
node pump.mjs --draft                          # quick
node pump.mjs --look 35,12,0.9,0,0.3,0.1       # one large picture: azimuth, height angle, distance, point looked at. --clay: shape alone
node pump.mjs                                  # the real one, into out/
```

## What separates good from very good

- **Things have thickness and an inside.** An opening shows a dark, deep, dirty inside with what belongs there. An inside in one flat grey reads as a lid.
- **Mechanisms close.** Teeth meet teeth, a shaft ends in a bearing, a wheel sits on an axle with a nut, a lever has a pivot, a grip encloses
  its bar, a cable goes in somewhere. Pieces overlap by a few millimetres, never only touch.
- **Controls can be reached**, face outward and are the right size for a hand (grip 30 to 40 mm thick, button 20 to 30).
- **Curved and tapering shapes** from `lathe`, `sweep`, `loft` and rounded `plate`; five stacked boxes are not a machine.
- **Wear tells where it was used.** Bare corners, handles and undersides; quiet large faces. Even speckles over everything look
  artificial: leave `wear` near .5 and add `wornAt` in two to four places. Mud only for what stands outside.
- **Two paint colours, one dark and one bright**, and neutral metal, rubber and plastic. Vary shades a little between pieces.
- **Lettering in one or two places**: a model name, a data plate, a warning. Invented names, no real brands.
- **Spend triangles where the outline is**: 32 to 48 sides for the largest round, 16 for medium, 8 to 10 for tubes.

## The kit

Metres, **Y up**, front toward +X, everything placed in the space of the whole model at rest. Points `[x, y, z]`, axes `'x' 'y' 'z' '-x' ...` or a vector.

```js
const p = new Prop('pump', { size: [.6, .5, .4], tris: 20000 })   // size is checked; also centred: false, ground: false
  .setLook({ wear: .5, dirt: .5, rust: .6, sun: .25, mud: .07, seed: 3 })   // 0..1; mud = height in metres; also dirtColor, mudColor, primer
p.node('wheel', { at: [x, y, z], axis: 'z' })                     // turns; turn: [-35, 35] for a lever; slide: [0, .3, 0] for a lift; parent: 'arm'
p.add('body', 'paint', solids, { color: '#a8231c', name: 'tank', wear: .8, dirt: .2 })   // an unknown node is made; one solid or lists of them
p.wornAt([x, y, z], radius, amount)
p.text('AQUA 60', at, dir, height, { color, node, finish, up })    // marks are projected along dir onto what is there
p.label(['WP 60', '230 V'], at, dir, w, h).stripe(at, dir, w, h, { color, hazard: '#17171a' }).warning(at, dir, size)
p.paint((s, o) => { ... })                                         // last word on each point: s.p s.n s.ao s.edge s.node s.finish -> o = [r, g, b, rough, metal, relief]
await p.build('out')
```

Finishes, each one material in the file: `paint steel cast zinc chrome brass copper rubber plastic wood concrete fabric glass lamp`. Wood takes `grain: 'x' | 'y' | 'z'`.

| Solids (closed, outward) | |
|---|---|
| `box([x, y, z], at, { bevel, steps, rot })` | bevelled; `steps: 3` for a soft cast or moulded edge |
| `rod(a, b, r, { r2 })` `pipe(a, b, r, wall)` | full and hollow bar between two points |
| `tube(path, r, { bend, closed })` | bent tube, cable, hose along points |
| `sweep(path, section, { up, bend, closed })` | any section along a path: rails, channels, belts |
| `plate(outline, thick, { bevel, steps, holes })` | flat outline in x, y with thickness along z; outlines: `rect(w, h, r)` `disc(r, n)` `roundCorners(points, r)` |
| `lathe([[r, h], ...], { axis, at, seg, ring })` | turned part; for a vessel go up the outside and down the inside; `ring: true` closes the profile on itself |
| `loft(rows)` | rows of equally many points: hulls, hoods, seats |
| `wheel(at, axis, { r, width, tread, spokes })` | gives `{ tyre, rim }` for two finishes |
| `gear(teeth, r, width, { axis, at, bore })` `bolt(at, dir, r)` `helix(a, b, r, turns, wire)` `vent(n, w, h, at, dir)` | |
| `place(s, { at, rot })` `turn(s, axis, deg, at)` `mirror(s, 'z')` `ring(n, s, { axis, at })` `face(plate, at, dir, up)` | all take lists; `face` lays a flat thing on a surface |

Traps: outlines must not cross themselves; `lathe` heights count from `at` along the axis; a mark reaches `depth` (5 cm) deep, so keep `at` on the
surface and give `node` or `finish` when something stands in front; the build file runs again in helper threads, so no `Math.random()`,
no writing of files before `build`. Too many triangles: the message names the heaviest pieces; lower `seg` and `tread` there.

For a shape the kit cannot do (a cut through a curved body, a hull) model it in sculta or Blender, and read its closed triangles in as `{ P, F }`.

## Into the game

`NAME.json` holds the axis of each moving part; the node's origin lies on it. In Bones: `studio-bones`, "Models". Look at it there too, in
the game's own light, from the player's camera.

Hand over: size, triangles, materials, faults left, what you looked at, what you did not check.
