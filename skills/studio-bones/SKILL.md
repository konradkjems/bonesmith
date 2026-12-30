---
name: studio-bones
description: >
  The engine steps of the studio skills, for the Bones engine (written in Blood): make and check a game, take
  pictures from fixed cameras, import a .glb, place it in a scene, play and measure sound, measure frame cost,
  build. Use whenever another studio skill says "see studio-bones", and for any Bones command. Not a replacement
  for Bones' own guide: `AGENTS.md` in the Bones checkout is the authority, this page maps the studio methods to it.
---

# Studio on Bones

Written against Bones v0.9.0 on macOS (Apple silicon). Run everything from the Bones checkout. Bones' own
`AGENTS.md` is one page: read it first. Lines marked **(tried)** were run while writing this skill; the rest come
from `tools/bones help` and are not proven here.

Always `tools/bones` and `tools/blood`, never a bare `blood`. `tools/bones help COMMAND` explains one command.
Tools read only files inside the checkout: copy outside files in first. **(tried)**

## The loop

```sh
tools/bones new my_game --kind third --empty --idea "a worker gathers five crates"   # --kind is required (tried)
tools/bones guide blood                  # before the first line of Blood
tools/bones go my_game                   # after every edit: check, tests, playtest, one picture; says PASS (tried)
tools/bones check my_game                # type check alone (tried)
tools/bones api kit.Hero ui.Area         # look a name up; never read engine/ source
```

A game is `games/my_game/`: `my_game.blood` (rules in `tick`/`step`, 60 a second; pictures in `frame`) and
`assets/world.scene` (text: entities with blocks under them). `tools/bones scene blocks` lists every block.

## studio-rules on Bones

- Rules go in `tick`/`step`, which is fixed-step already. No clocks; chance only from a seed.
- Put the rules in their own file (`rules.blood`) with their own tick constant. The generated game's round code
  uses `kit.TICK`, which ties rules to the engine.
- Tests: `tools/bones test games/my_game` (`--name` filters). `go` runs them too.
- The bot: `tools/bones playtest my_game` plays towards the goals the game declares and reports crashes, stuck
  players, unreachable goals and non-determinism. `--strategy monkey` presses anything. **(tried: default)**
- A fixed point for a picture: read `app.env("START")` in the first tick, then `--env START=boss`.

Not found in Bones: a headless run of many seeds with a table. Write the many-seed loop as a test.

## studio-evidence on Bones

```sh
tools/bones screenshot my_game --size 1920x1080 --camera "16,4.5,37,12,1.5,20" --out build/after.png   # (tried)
tools/bones screenshot my_game --play "hold W 2s, Space"      # input first, then the picture
tools/bones sheet my_game --orbit 8                           # one picture, eight cameras round the player
tools/bones compare build/before.png build/after.png          # share of pixels changed, and where (tried)
tools/bones profile my_game --seconds 5 --save                # percentiles, draws, worst pass; --save keeps a baseline
```

- `--camera` is `eyeX,eyeY,eyeZ,targetX,targetY,targetZ`. Write the string into the game's folder so before and
  after use the same one. On Bones the gallery of `studio-evidence` is a file of such strings (`camera.txt`);
  `sheet --cameras "a;b;c"` takes several.
- `compare` ignores differences up to 8 of 255 per channel by default; `evidence.py diff` uses 2, and their
  mean differences are computed differently. Use one tool for a before and after pair, and name it.
- Silhouettes on a flat background for `evidence.py iou`: not tried in Bones. `sculta eval --render` on the
  source gives a studio picture on a plain background and is the quicker route for sculta props.
- On/off: change one word in `world.scene` (for example `sky look=`), render, `compare`, and put the line back.

Light, in `world.scene` **(tried, pictures judged)**:

```text
entity air
  sky look=blue_hour                       # 21 looks: golden_hour, rainy_dusk, storm, noir ...
entity lamp_a at=5,6,22
  light power=600 range=30 kelvin=3000     # this lit a 10 m circle of apron at dusk
```

`sky look=rainy_dusk mirror=0.8` gives a wet ground with reflections. `fog=0.004 fog_near=#e8c8a0
fog_far=#7a90b0` and `sun contact=0.3` are accepted; their effect was small in a wide shot.

## Models: import and place

Copy the `.glb` into `games/my_game/assets/`. Check it: `tools/bones assets info games/my_game/assets/crates.glb`.

```text
entity crates at=-12.5,0,27 yaw=120 scale=1
  model file=crates.glb
```

- **Size goes on the entity**: `scale=3`. `size=` on the `model` line does nothing. **(tried)**
- **Imported models stand turned half a turn**: a model whose front is +X faces -X at `yaw=0`. Turn it and look.
  **(tried)**
- One part of a kit file: `model file=kit.glb part=pod`. Node names and material names survive the import. **(tried)**
- Positive yaw: `yaw=90` turns a model that faces -X to face +Z. **(tried)**
- One glowing mesh per entity: two in one entity drew a white flare between them. **(tried)**
- A `pickup` hovers and spins. Judge a model's ground contact on a plain entity, not as a pickup.
- sculta props are Z up with the origin on the floor and export Y up: they land on the ground at `y=0`. **(tried)**

## Sound

- Scene sound: `sound file=engine.wav gain=4 range=80 loop=yes` under an entity. `gain` is 0 to 4. **(tried)**
- **WAV plays. MP3 does not.** Convert: `ffmpeg -i in.mp3 out.wav`. Ogg in a scene: not tried.
- `tools/bones sound analyse FILE` gives loudness, length, clicks, silence. It may flag a click at the ends of a
  loop that is clean as a loop: measure the seam with `fit_sound.py measure` before believing it. **(tried)**
- `tools/bones sound render "heavy wooden door slams" --save games/my_game/assets/door.wav` makes a sound in the
  engine, free. Fit it to its bus with `fit_sound.py` afterwards.
- **Proof that it plays**: log the master meter for a few ticks, with and without the sound line, and compare.
  **(tried: -180 dB without, -35 dB RMS near the source with)**
  ```blood
  let m = g.k.mix.meter(mixer.MASTER)
  g.k.app.log("mix rms ${m.rms_db} peak ${m.peak_db}")
  ```
  `screenshot` prints the log lines. Remove the line afterwards. This meter log is the "record a run" step of
  `studio-sound`: Bones was not found to write the game's output to a file.
- `sound render` has no length option and saves only under `games/NAME/assets/`, `library/` or `build/`. Render
  takes to `build/takes/<id>/` and copy the chosen one into the game.
- The scene plays the sound, not a list. Keep the sound list of `studio-sound` as the record of what exists.

## Build and release

`tools/build-web.sh my_game` builds for the browser; `tools/bones playtest --folder DIR --keys "shot title, Enter"`
tests the delivered folder alone. `tools/bones preflight my_game` checks a whole game before others play it.
`tools/bones phone check my_game` for phones. None of these were run for this skill.

## Ray tracing, upscaling and frame generation (macOS, native only)

The studio folder has one patch for Bones v0.9.0: `git apply bones-0.9.0-macos.patch`. It makes rays work on macOS 27,
adds frame generation, and makes the sky in polished surfaces sharp (512 pixels a side for 128, without blocks). Then run `tools/build-wgpu-rays.sh` (Rust, about half a minute) and rebuild the game. **(tried, M3 Pro)**

- Make the rays with `rays.Rays.with_mode(k.frame, mut k.batch, .Both, rays.RaysDesc { mirror_rays: 1 })` after
  `Kit.open`, before models load. Replace `k.show()` by its own steps and call `update` first:
  `for v in k.views() { let c = k.open_view(v)  traced.update(mut k.batch, k.frame, mut c)  k.cast_shadows(mut c)
  k.solids(mut c)  k.clear_things(mut c)  k.close_scene(mut c) }`. Add `Dep { name: "rays" }` to `package.blood`.
- Reflections show on smooth surfaces only (`rough` under 0.35): a polished floor, paint, bare metal, glass.
  Terrain, plants and grass are neither traced nor mirrors: lay a `mesh box` floor with `rough=0.08`.
- Measure before a Mac gets rays by default. A whole hall was far too slow on an M3 Pro at 1920x1080: 80 to 230 ms a picture with rays, 10 to 12 without. **(tried)**
- The sharp sky costs about 0.1 ms of a 5.3 ms picture at 1920x1080 (M3 Pro), some 40 MB of graphics memory, and works with rays off.
  After a cut or a leap of the light it is softer for under a second. How sharp it looks is `rough`: 0.08 is a polished floor, 0.02 nearly a mirror.
- Upscaling is Bones' own: set `k.quality.scale` (0.5 to 1) and `k.desc.taa = true` before `k.begin()`. Values
  written to `k.frame.post` are overwritten by the kit.
- Judge upscaling in frames the game itself draws (`BONES_SHOT`), not with `screenshot --camera`: the free camera
  shows blocky edges that are not in the game.
- **A fast frame time can be a black picture.** A refused shader still "renders". Count `[bones gpu]` lines in the
  log and open the picture before believing a number.
- Make the rays before anything is placed: `Rays.new` stops the game otherwise. Only then are still things drawn one by one;
  a game that makes no rays keeps the merged drawing, also with the ray library in place.
- Compare pictures with rays on and off (`BONES_RAYS=0`). `tools/build-wgpu-rays.sh restore` goes back.
- Run the engine's tests with `BONES_HEADLESS=1 tools/blood test games/gputest --release`. Without it they open windows, and tests
  that count steps fail on a fast screen. All 355 pass with the patch on an M3 Pro.
  On an RTX 3070 one fails, `keep: after a load`, by one level in one pixel: the automatic exposure settles a little differently
  after a load. Bones v0.9.0 without the patch has the same weakness at other brightnesses, so do not chase it in the sky.
- `--env NAME=` works only for names written out in the code as `app.env("NAME")`.

Frame generation (MetalFX, macOS 26 or later):

- `KitDesc { generate: true }`. Without the kit: `frame.generate = true` before `begin`. On a machine that cannot, every
  picture is drawn as before.
- It needs a fast screen. At 120 Hz the game draws 60 pictures and 60 are generated; at 160 Hz, 80 and 80. At 60 Hz nothing
  is generated. Motion gets smoother; controls do not, and every drawn picture is shown half a picture later.
- Cost on an M3 Pro: 3.2 ms a picture at 1920x1080, 7.3 ms at 3440x1440. It pays when a drawn picture costs clearly more than
  that, as with rays. For a light scene draw every picture instead.
- Not with split screen or a parallel camera: those are drawn as before. After a cut the first two or three pictures
  are shown twice. On a background of exactly black, a trailing edge comes half a step late.
- Call `k.frame.cut()` when the camera jumps. Check with `tools/blood test gputest -k "between:" --release` (generated
  against truly drawn pictures) and `tools/test-between.sh` (the order on the screen, no window).

Not there: DLSS, FSR, and frame generation on Windows or Linux.

## When Bones is wrong

Work round it, tell the owner, and draft an issue for the Bones project. Do not patch `engine/` from a game task; the patch above is
the one exception.
