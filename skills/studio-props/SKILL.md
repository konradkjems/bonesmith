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
few words of lettering.

Use whatever makes the best model: a generator you write yourself (Node or Python), Blender, or anything else on the computer. No tool is prescribed.

Whatever you use, the model needs its own UVs and baked textures (colour, roughness and metal, normal; 2048 px is enough): shade in corners,
bare edges, dirt, small changes of colour, lettering. Flat colour per material is not finished.

If you write the generator: keep a running count of triangles for each piece from the first draft (first drafts came out at 25,000 to 40,000 for a limit
of 20,000, and trimming late costs the detail you wanted); build flat shapes with holes as strips between two outlines rather than by a general
triangulation, which got stuck; bake at 1024 while you work and at 2048 at the end.

## Way of working

1. **Know the thing.** Write down, before any code: its real size; the chain that makes it work (motor, shaft, belt, wheel, load); what a
   person touches; how it stands; what it is bolted together from. Then a list of 25 to 50 visible pieces with sizes. A brief's
   list is the least, not the whole: add what every real one has (guards, hinges, brackets, cable and plug, grips, feet, filler
   caps, a data plate).
2. **The source rebuilds the model** with one command and lies beside it, with a small script that draws pictures of the model from any side.
3. **Outline first.** Big pieces, then look at a picture. Compare with what you know of the real one: is it too boxy, too thin, are
   the wheels too small? Wrong proportion is not repaired by detail.
4. **Then pieces, then paint, then marks.** Look after each group.
5. **Compute, do not guess**: size, centre and ground; triangles; closed edges for each part; pieces that touch nothing; every moving part turned through
   its travel without running into something; its origin on its axis; no two faces in one plane.
   A fault you decide to keep goes into your hand-over with the reason.
6. **Look like a buyer, four rounds at least.** Six views from outside and four close-ups, as large as the player ever sees it: from behind, from above, into every
   opening, onto the main mechanism. In each round write down the two worst things *for every picture*, mend them, take the same pictures again. Ask each time:
   - Can a stranger follow the mechanism with a finger, from the hand to the load, without a hidden step? If a plate hides it, cut a window or move it out.
   - Where does each loose end go: rope, cable, chain, hose, rod, cover? An end in the air, a stub, or a fitting that lies on something is a fault.
   - What holds each thing on: bracket, bolt, weld, pin? A guard, a plate or a box without a holder floats, even when it touches.
   - Does a pattern change its size, direction or colour abruptly (rope layers, tread, chequer plate)?
   - Would you see a repeat, an even sprinkle or a sticker-like patch in the wear? Blotches of mud and evenly spread chips cost points in almost every model.
   - Is what the hand takes found at once from two metres: another colour than what lies behind it, and clear of frame and posts?
   - Is the back of every box and panel as finished as its front: seams, screws, a cable that goes in?
   - What feeds it? Fuel hose, ignition lead, cable, oil: follow each line from end to end. A gap where one belongs is seen.
7. **A second pair of eyes is part of the work, not an extra.** Start a fresh agent with the pictures and the brief, nothing else: "A strict art lead will score this from
   1 to 10. Name the five things that cost most, with the picture." Mend them, and ask a new one about the mended
   model, until one gives 9 or the time is up. Runs stopped at 7.5 with 16 to 19 of 45 minutes left, and the judges gave them 8 and 8.5.
   Ask the last one for faults only, view by view: letters or digits lost behind a rim when seen from the side, a hose too short for its work, a part that nothing holds.

## What separates good from very good

- **A hole is a hole.** Slots in a table or foot, vents and bolt holes go through, with walls one sees; a dark groove painted or sunk a little reads as a sticker.
- **Bare steel shines.** Metal at 1 and roughness 0.25 to 0.45 where it is machined or rubbed, more only where it is dirty or rusty. Light grey at roughness 0.7 reads as chalk or paint. Judge
  it in the game's light, not in flat light.
- **Things have thickness and an inside.** An opening shows a dark, deep, dirty inside with what belongs there. An inside in one flat grey reads as a lid.
- **Mechanisms close.** Teeth meet teeth, a shaft ends in a bearing, a wheel sits on an axle with a nut, a lever has a pivot, a grip encloses
  its bar, a cable goes in somewhere. Pieces overlap by a few millimetres, never only touch.
- **What is linked moves together.** A lever pulls its rod and band, a pinion turns with its wheel. Make the driven piece its own node, or say
  in the hand-over by what ratio the game must turn it.
- **Working parts stand apart in tone**: gear from pinion, pawl from ratchet, blades from the inside of a drum. Dark on dark is unreadable at two metres.
- **Teeth are trapezes** with a flat tip a third of the pitch wide; points look like a saw, squares like a toy.
- **Sheet metal has an edge**: guards and covers get a folded rim or 2 to 3 mm of visible thickness, and tabs with bolts that hold them.
- **Rope and cable**: a twist in the relief, one thickness throughout, an end that is tied, clamped or leads to a hook; a cable hangs in a natural curve.
- **Legs and frames carry the load**: triangles, not zigzags; ask where each force goes to the ground.
- **Controls can be reached**, face outward and are the right size for a hand (grip 30 to 40 mm thick, button 20 to 30).
- **Curved and tapering shapes** (turned, swept, lofted, rounded); five stacked boxes are not a machine.
- **Wear tells where it was used.** Bare corners, handles and undersides; quiet large faces. Even speckles over everything look
  artificial: choose two to four places, and keep sheltered faces, insides of frames and the middle of panels clean. Rust starts at edges, bolts and
  welds and runs down from there. Mud only for what stands outside.
- **Two paint colours, one dark and one bright**, and neutral metal, rubber and plastic. Vary shades a little between pieces.
- **Lettering in one or two places**, small enough not to be the first thing one sees: a model name, a data plate, a warning. Invented names, no real brands.
- **Relief is modelled where the outline shows it**: tyre tread, ribs, knurling. Painted on a smooth band it reads as a smudge.
- **Spend triangles where the outline is**: 32 to 48 sides for the largest round, 16 for medium, 8 to 10 for tubes.

## Into the game

Each moving part turns about its own node's origin. In Bones: `studio-bones`, "Models"; its
`view_model.mjs` shows the model in the game's own light with one command. Do that before the last round of mending, not after it.

Hand over: size, triangles, materials, faults left, what you looked at, what you did not check.
