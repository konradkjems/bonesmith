---
name: studio-bones
license: MIT
description: >
  The engine steps of the studio skills, for the Bones engine (written in Blood): make and check a game, take
  pictures from fixed cameras, import a .glb, place it in a scene, play and measure sound, measure frame cost,
  build. Use whenever another studio skill says "see studio-bones", and for any Bones command. Not a replacement
  for Bones' own guide: `AGENTS.md` in the Bones checkout is the authority, this page maps the studio methods to it.
---

# Studio on Bones

Written against Bones v0.9.0 on macOS (Apple silicon). Read only when needed: `references/setup.md` (a new checkout, **Windows**, a package
for players) and `references/rays.md` (rays, upscaling, frame generation). Run everything from the Bones checkout. Bones' own
`AGENTS.md` is one page: read it first. Lines marked **(tried)** were run while writing this skill; the rest come
from `tools/bones help` and are not proven here.

Always `tools/bones` and `tools/blood`, never a bare `blood`. `tools/bones help COMMAND` explains one command.
Tools read only files inside the checkout: copy outside files in first. **(tried)**
**Windows**: `tools/bones` is a Node file (`node tools/bones check my_game`), `tools/blood` a shell script (`sh tools/blood ...`, never `node`). `node tools/bones
test games/my_game` works as it is; `tools/blood test` ends with `exit 53` until the `LINK` line of `references/setup.md` is set. `tools/bones screenshot` hangs:
use the bare program below. **(tried)** `go` and `playtest` hang as well: there the
loop is `check`, `test`, then a picture from the bare program. Name skill files by their whole path. A command that waits for input (a bare `cat`, a game reading
keys) blocks your shell for good: give it `< /dev/null`.
**The first build in a new checkout takes 1 to 4 minutes**, `view_model.mjs` too: give it 300 s or run it in the background. A limit of 115 s cut it off. A compile error can hang a script that
builds and tests in one go: `check` first. Set `BONES_SAVE=build/save` for every run of the bare program, or it writes to the owner's own saves. **(tried)**

`games/night_shift`, named here and there as an example, lies in the [Bonesmith repository](https://github.com/konradkjems/bonesmith), not in the Bones checkout.

## The loop

```sh
tools/bones new my_game --kind third --empty --idea "a worker gathers five crates"   # --kind is required (tried)
tools/bones guide blood                  # before the first line of Blood
tools/bones go my_game                   # after every edit, not on Windows: check, tests, playtest, one picture; says PASS (tried)
tools/bones check my_game                # type check alone (tried)
tools/bones api kit.Hero ui.Area         # look a name up; never read engine/ source
```

A game is `games/my_game/`: `my_game.blood` (rules in `tick`/`step`, 60 a second; pictures in `frame`) and
`assets/world.scene` (text: entities with blocks under them). `tools/bones scene blocks` lists every block.

`tools/bones run my_game` is headless and paused; `run my_game --window` is the one a person plays. The bare program,
which every measurement below uses: `tools/blood build my_game.main --release -o build/my_game`, then `build/my_game`
from the checkout. **(tried)**

## studio-rules on Bones

- Rules go in `tick`/`step`, which is fixed-step already. No clocks; chance only from a seed.
- Put the rules in their own file (`rules.blood`) with their own tick constant. The generated game's round code
  uses `kit.TICK`, which ties rules to the engine.
- Tests: `tools/bones test games/my_game` (`--name` filters). `go` runs them too. To see what a test prints with `dbg(...)`, and for a
  test over 30 s: `tools/blood test my_game -k balance --show-output '--timeout=my_game.balance: every driver=500'`. **(tried)**
- Let the drivers in code stay in the game behind `app.env("BOT")`: the same bot then plays for tests, pictures, sound recordings and a film.
- **A bot in code does not press keys.** It passes over menus, dialogs and key bindings. In Night Shift every bot won while Enter did not start
  an hour. Play the way from the title into the game with real keys and open the pictures: **(tried)**
  `tools/bones screenshot my_game --menus --play "wait 1s, shot a, press Enter, wait 1s, shot b, press Enter, hold W 2s, shot c"`
- **Keys the game does not use** still stand on the title ("Move WASD"): `k.unbind("left")`, `k.unbind("right")`; `k.bind("forward", "Drive up", app.KEY_W, kit.PAD_Y)` renames one. **(tried)**
- **Check the key list** that wins: `node /whole/path/studio-bones/scripts/check_keys.mjs out/PLAY.md` finds times out of order and the stutter of flickering advice: one key up and down again within 6 frames. **(tried on thirteen lists: six had faults)**
- `ui.Button { main: true }` only draws the Enter sign. The key itself is `g.k.ui.main`: `if u.button_as(...) || u.main { ... }`. **(tried)**
- **What is eased in `frame` takes the elapsed time**: `x += (to - x) * (1.0 - (-rate * k.app.dt).exp())`, never a fixed share a picture. A run without a
  window always makes 60 pictures a second, so the fault shows only on a faster screen: a camera here followed twice as fast at 120. Test the share at 30,
  60 and 120 (`games/night_shift`, `share`). In `tick`/`step` a fixed share is right. **(tried; it was a real fault)**
- Names of enum values as text: `@derive(Copy, std.Name)`, then `.name()`.
- The bot: `tools/bones playtest my_game` plays towards the goals the game declares and reports crashes, stuck
  players, unreachable goals and non-determinism. `--strategy monkey` presses anything. **(tried: default)**
- A fixed point for a picture: read `app.env("START")` in the first tick, then `--env START=boss`.

Not found in Bones: a headless run of many seeds with a table. Write the many-seed loop as a test that prints with `dbg`.

### Running the bare program without a window **(tried)**

Set `BONES_HEADLESS=1` in the same shell call as the run. An agent's shell often forgets an `export` between two calls, and then a window with sound opens
on the owner's screen (happened). Only without a window is a picture one step of the rules and the seed always 1, so only there do written keys fit.
A driver in code can write its keys down for `BONES_SCRIPT`, so that the real input path is played to the end: `games/night_shift/write_keys.blood`.

| Variable | Does |
|---|---|
| `BONES_FRAMES=900` | ends after so many frames; the time in the game is frames / 60, however slow the machine |
| `BONES_SIZE=1920x1080` `BONES_SHOT=build/x.png` | the last frame as a picture |
| `BONES_DRAW=0` | rules and sound only: 90 s of play in 2 s. Buttons and pages are not there: Enter does nothing in what a game asks while it draws |
| `BONES_SOUND=build/x.f32` | what the game's mixer puts out, 48 kHz stereo: `ffmpeg -f f32le -ar 48000 -ac 2 -i x.f32 x.wav` |
| `BONES_SCRIPT=keys.txt` | lines `frame kind code x y`; kind 1 key down, 2 key up; codes 26 W, 4 A, 22 S, 7 D, 44 Space, 40 Enter, 41 Escape, 79 Right, 80 Left, 81 Down, 82 Up (SDL scancodes) |
| `KIT_MENU=title` | starts at the title as for a player; without it a tool lands in the round |
| `BONES_SAVE=dir` | saves there: play with it, end, start again, and look for "Continue". Only the bare program reads it, `tools/bones screenshot` does not. By keys: Enter presses the first button; the second is Down, Down, Enter, as the first Down only shows where one stands. The kit's first button always starts a round: with a saved game make that one go on with it (label: `k.ui.strings = ui.Strings.parse("[en]\nui.play = Continue")`) and put "New game" in `desc.more`, or one Enter costs a player the save. **(tried)** |

- A follow camera must not end up inside what stands in the room: walk from the player to the camera's place and stop before the first
  block. Play pictures at a few odd moments (`BOT=good`, three frame counts) showed it; posed ones did not. **(tried)**
- A headlamp close behind its load burns it white. Put the light higher and let the beam pass over the load. **(tried)**
- With ray reflections an even glowing disc shows as a hard spot of paint in a smooth floor: draw it as rings that get dimmer. **(tried)**

Open a picture of every page in every outcome, the bad ones too: a page for a lost plane showed the player a raw `<danger>`. `ui.text`
knows `<b> <accent> <good> <bad> <warn> <dim>`; any other tag is shown as it stands, and `check` does not see it. **(tried)**

## studio-interface on Bones

Own title, display and end page, faces, own theme, buttons that keep working: [interface.md](interface.md). **(tried)**

## studio-evidence on Bones

```sh
tools/bones screenshot my_game --size 1920x1080 --camera "16,4.5,37,12,1.5,20" --out build/after.png   # (tried)
tools/bones screenshot my_game --play "hold W 2s, Space"      # input first, then the picture
tools/bones sheet my_game --orbit 8                           # one picture, eight cameras round the player
tools/bones compare build/before.png build/after.png          # share of pixels changed, and where (tried)
tools/bones profile my_game --seconds 5 --save                # percentiles, draws, worst pass; --save keeps a baseline
```

- GPU time of the bare program: `BONES_TIMES=1 BONES_HEADLESS=1 BONES_SIZE=1920x1080 BONES_QUALITY=2 BONES_FRAMES=600 build/my_game`; the line
  `any pass` gives the least and the middle ms of a whole picture. First see that nobody else uses the chip:
  `ioreg -r -d 1 -c IOAccelerator | grep -o '"Device Utilization %"=[0-9]*'` near 0 twice. Measure the first place again at the end. Night Shift on an
  M3 Pro: 10 to 12 ms, and 82 to 232 ms with ray traced reflections, so leave those off on a Mac. **(tried)**
- `--camera` is `eyeX,eyeY,eyeZ,targetX,targetY,targetZ`. Write the string into the game's folder so before and
  after use the same one. On Bones the gallery of `studio-evidence` is a file of such strings (`camera.txt`);
  `sheet --cameras "a;b;c"` takes several.
- `compare` ignores differences up to 8 of 255 per channel by default; `evidence.py diff` uses 2, and their
  mean differences are computed differently. Use one tool for a before and after pair, and name it.
- Silhouettes on a flat background for `evidence.py iou`: not tried in Bones.
- On/off: change one word in `world.scene` (for example `sky look=`), render, `compare`, and put the line back.

Light, in `world.scene` **(tried, pictures judged)**:

```text
entity air
  sky look=blue_hour                       # 21 looks: golden_hour, rainy_dusk, storm, noir ...
entity lamp_a at=5,6,22
  light power=600 range=30 kelvin=3000     # this lit a 10 m circle of apron at dusk
```

**Rain on grass**: the looks `rain`, `rainy_dusk`, `storm` and `noir` bring `wet` 0.85 to 1, and level turf then shines with silver patches like old snow. Cap it: `look.wet = look.wet.min(0.25)` before `k.wear(look)` and
in `kit.Air { wet }`; asphalt and stone may have more. Rain falls only when `k.air_now` is set. **(tried: same picture at 1, 0.5 and 0.25)**

`sky look=rainy_dusk mirror=0.8` gives a wet ground with reflections. `fog=0.004 fog_near=#e8c8a0
fog_far=#7a90b0` and `sun contact=0.3` are accepted; their effect was small in a wide shot.

## Models: import and place

Copy the `.glb` into `games/my_game/assets/`. Check it: `tools/bones assets info games/my_game/assets/crates.glb`.

```text
entity crates at=-12.5,0,27 yaw=120 scale=1
  model file=crates.glb
```

**See one model in the engine's light**, without building a viewer: `node /whole/path/studio-bones/scripts/view_model.mjs MODEL.glb` from the checkout writes
`build/view_front.png`, `_left`, `_back`, `_right` in half a minute; `gears=20,0.6,0.9,0,0.4,0.2` adds a close-up (azimuth, camera height, distance, point
looked at). `assets info`, `assets check` and `model look` can take minutes on Windows, and `model look` builds nothing while any game in `games/` has an error.
**(tried on macOS and Windows)**

- **A box stands on its base.** `mesh box size=30,1,30` at 0 has its top at y = 1 and hides what stands on y = 0: give it `offset=0,-1,0`. **(tried)**
- `model look` stops on a recipe `tube` with `from=` and `to=`: use another shape there. **(tried)**
- **Size goes on the entity**: `scale=3`. `size=` on the `model` line does nothing. **(tried)**
- **Imported models stand turned half a turn**: a model whose front is +X faces -X at `yaw=0`. Turn it and look.
  **(tried)**
- One part of a kit file: `model file=kit.glb part=pod`. Node names and material names survive the import. **(tried)**
- Positive yaw: `yaw=90` turns a model that faces -X to face +Z. **(tried)**
- One glowing mesh per entity: two in one entity drew a white flare between them. **(tried)**
- A `pickup` hovers and spins. Judge a model's ground contact on a plain entity, not as a pickup.
- Props made with `studio-props` stand on the ground at `y=0`, and their moving parts are nodes with the origin on the axis.

## Sound

- Scene sound: `sound file=engine.wav gain=4 range=80 loop=yes` under an entity. `gain` is 0 to 4. **(tried)**
- **WAV and Ogg play. MP3 does not.** Convert: `ffmpeg -i in.mp3 out.wav`. **(tried, both loaded in code)**
- In code: `mixer.decode(name, app.load_now(k.path(file)))`, `k.mix.add`, `k.mix.play`; a loop is a voice whose gain you glide with `set_gain`.
- Music with its own say: leave `KitDesc.song` out and play `mixer.Player.new(mixer.compose(desc))` with `k.mix.play_music`. The kit's own
  song starts by itself, and it sets the volume of the buses again every frame. `song.enter` says from which `intensity` each layer plays: put the
  lead last, and a low intensity is accompaniment alone. **(tried)**
- `mixer.MotorDesc.propeller()` was heard as sloshing water; a turboprop from `MotorDesc.jet()` with few blades was not. **(one listener)**
- `tools/bones sound analyse FILE` gives loudness, length, clicks, silence. It may flag a click at the ends of a
  loop that is clean as a loop: measure the seam with `fit_sound.py measure` before believing it. **(tried)**
- `tools/bones sound render "heavy wooden door slams" --save games/my_game/assets/door.wav` makes a sound in the
  engine, free. Fit it to its bus with `fit_sound.py` afterwards.
- **Proof that it plays**: log the master meter for a few ticks, with and without the sound line, and compare.
  **(tried: -180 dB without, -35 dB RMS near the source with)** Better for a whole mix: record it, `BONES_SOUND` above.
  ```blood
  let m = g.k.mix.meter(mixer.MASTER)
  g.k.app.log("mix rms ${m.rms_db} peak ${m.peak_db}")
  ```
  `screenshot` prints the log lines. Remove the line afterwards.
- `sound render` has no length option and saves only under `games/NAME/assets/`, `library/` or `build/`. Render
  takes to `build/takes/<id>/` and copy the chosen one into the game.
- The scene plays the sound, not a list. Keep the sound list of `studio-sound` as the record of what exists.

## Build and release

`tools/build-web.sh my_game` builds for the browser; `tools/bones playtest --folder DIR --keys "shot title, Enter"`
tests the delivered folder alone. `tools/bones preflight my_game` checks a whole game before others play it.
`tools/bones phone check my_game` for phones. None of these were run for this skill.

### Asking a server, such as a leaderboard **(tried on macOS)**

Bones speaks no TLS natively. `games/night_shift/board.blood` runs the system's own curl (`/usr/bin/curl`, `System32\curl.exe`) on a thread beside the game
and is there to copy: `-q --max-time 8 --proto =https,http`, no shell, `detached` on Windows, output capped, and a number per question so that a late or
stopped answer is dropped.
- Send only after a press, and say beside the button what is sent. Check lengths, letters and numbers of every reply before drawing it; never show the
  server's own words.
- Give each thing sent a random name kept in the save, so that "Try again" cannot make two of it.
- Headless runs, bots and tests get no server unless an environment variable names one. Test against a local one that is slow, dead, endless,
  half-finished, refusing and talking nonsense, and quit the game while it waits.
- `Kit.lay_aside(true)` hides the kit's menus on the title and the closing screen; draw your own page then. `Kit.desc.more` adds title buttons.
- A level that loads restarts the game twice in its first picture: whatever `restart` uses up must survive the second call.

## When Bones is wrong

Work round it, tell the owner, and draft an issue for the Bones project. Do not patch `engine/` from a game task; the patch above is
the one exception.
