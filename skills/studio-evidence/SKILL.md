---
name: studio-evidence
license: MIT
description: >
  Judge visual game work by pictures and measurements instead of claims. Use for any change to how a game looks:
  models, materials, shaders, light, scenes, effects, screens with 3D in them. Covers the "before" picture, fixed
  cameras named after what changed, the judging list, on/off and silhouette measurements, checks that must report 0,
  frame-cost comparison and the hand-over. Not for game rules and balance (`studio-rules`), and not for how to take
  a picture in a given engine (`studio-bones`).
---

# Evidence for visual work

"It looks better" is a claim. A picture from a fixed camera, next to the picture from before, is evidence. An agent
cannot see the game while it writes code, so every visual task ends in pictures it has opened and numbers it has read.

Judge the result in the running game. A good render in the modelling tool proves nothing: the game has other light,
other materials and another camera.

How to take a picture, run a gallery or read the frame time in the engine: see the skill `studio-bones`.

## 1. Before you change anything

1. Write down what the player should see when you are done. One or two sentences you can check in a picture.
2. Render the current state with the camera you will judge with, and keep it as the "before".
   Reason: afterwards you cannot get it back, and without it nobody can tell an improvement from a change.

## 2. Fixed cameras, named after what changed

Do not point a free camera at your work and pick the flattering frame. Give the game a gallery mode: started by an
environment variable or argument, it builds fixed scenes, saves pictures and a text report to a folder, and quits
with an exit code. Each gallery is named after the kind of change it checks, so the choice is a lookup:

| Changed | Gallery shows |
|---|---|
| A part or a style | A line-up of every variant, side by side, same camera |
| Where two parts meet | Close-ups of each join, both sides and from below |
| Things that stand on the ground | Each one on the ground, with a contact check |
| Paint, materials | The same object in each finish |
| Seams, shimmer, highlights | An orbit: many frames round one object |
| A scene the player visits | The player's camera, then close-ups |
| Cost | A benchmark: frame time, rebuild time, draw calls, memory |

Rules for every gallery:

- One picture size for all runs, and not a small one. Before and after must match pixel for pixel.
- Same scene, seed and settings each run. If the picture needs a game in progress, let a bot play to that point
  from a fixed seed (`studio-rules`).
- Read the log as well as the exit code. A mode that skips an unknown option without a word gives you a full folder
  and no evidence; make skipped checks say that they were skipped.
- New kind of change with no gallery? Add one. It is used again every time that part changes.

## 3. Judge it

Open the pictures. Compare with the "before" and with the target, from the same camera. Look from the player's normal
camera first, then close up.

- **Silhouette and scale**: right for what it is? Full-sized beside a person or a known object?
- **Contact**: wheels, feet and props touch the ground and have a contact shadow.
- **Joins**: no gap, ridge, floating part, flicker of overlapping faces or see-through opening. Both sides, underside.
- **Materials**: paint, bare metal, glass and rubber answer light differently. White keeps highlights, dark keeps shape.
- **Light**: at night the lamps and windows light the scene, not the sky.
- **Wear**: follows the story. Ground and buildings get dirt; a new product does not.
- **Motion**: no shimmer or crawling seams in an orbit; moving parts clear each other through their whole travel.
- **Range**: the extremes that reach the change: smallest and largest, oldest and newest, each variant.

## 4. Measure what the eye is bad at

`scripts/evidence.py` (Python 3, no packages) measures two PNG files of the same size. Run from this skill's folder:

```sh
python3 scripts/evidence.py selftest               # prints "selftest ok"
python3 scripts/evidence.py diff before.png after.png
python3 scripts/evidence.py iou one.png other.png
```

**On/off: does the effect do anything?** A setting that is switched on is not an effect that shows.

1. Render the same frame twice with nothing changed and `diff` them. That is the noise floor.
2. Switch one effect off, render, `diff` against the all-on frame. One effect at a time.
3. Read the share of pixels changed (default: a channel differs by more than 2 of 255) and the box.
   At or near the noise floor the effect is invisible in this framing: fix it, or stop paying for it.
   The project this method comes from called under 0.1% of pixels "no visible effect".
4. The box tells you if the change stayed where you meant it. A model edit that changes the whole frame moved the
   camera or the light as well.

**Silhouettes: can the player tell two things apart?** Render both as plain shapes on a flat background, straight
on (side, top, front), at one fixed scale. `iou` gives the overlap of the two shapes: 1 is the same outline, 0 no
overlap. Distance is 1 - IoU; average it over the views. Set a floor for the closest pair in a set and fail under
it (the source project used 0.12). `iou` takes the background from the top-left pixel and prints how much of each
picture is object. Near 0% or 100% means the corner was not background, and the number is worthless.

Limits: 8-bit RGB or RGBA, not interlaced; about 2 to 3 seconds for two 1920x1080 pictures. It measures; you decide.

## 5. Checks that must report 0

What can be computed should not be eyeballed. Put geometry checks in the gallery and let them count failures:
objects that do not reach the ground, parts that intersect, a region of the picture that is flat when it should
have texture. The run prints the count and exits non-zero unless it is 0.

Reason: a hundred variants times several stances is more than anyone inspects by eye, and a count that fails the
run cannot be forgotten in a summary.

## 6. Fix the weakest part, render again

Pick the worst thing in the pictures, fix it, render the same gallery, look again. Repeat until nothing stands out.
A visual task is not the smallest diff that runs: the smallest complete change includes a finished look.

Never hide a fault with the camera, darker light or a tighter crop. Fixed cameras exist to make that hard.

## 7. Frame cost

Compare before and after with the same settings, picture size and scene, with nothing else running on the machine.
Read frame time at the 95th percentile, not only the mean, plus anything the change rebuilds. Agree a limit before
you start (the source project used 10%). At the top quality settings keep the look and report the cost; keep the
lowest preset fast. A number from one machine holds for that machine: name it.

## 8. Hand over

- The before and after pictures, same camera, and where they are.
- The numbers: on/off shares with the noise floor, counts (0 failures of how many), frame time before and after.
- What you did not check, and why: a platform you do not have, a gallery you did not run, sound you cannot hear.
  Reason: the reader takes silence for "checked".
