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

Written against Bones v0.9.0 on macOS (Apple silicon); for Windows read "On Windows" below first. Run everything from the Bones checkout. Bones' own
`AGENTS.md` is one page: read it first. Lines marked **(tried)** were run while writing this skill; the rest come
from `tools/bones help` and are not proven here.

Always `tools/bones` and `tools/blood`, never a bare `blood`. `tools/bones help COMMAND` explains one command.
Tools read only files inside the checkout: copy outside files in first. **(tried)**

## Set up a checkout

Once for each computer (macOS): Xcode's command line tools (`xcode-select --install`), Node 20.14 or newer and `cmake`
(`brew install node cmake`), and the Blood compiler 0.0.26. How to get Blood stands in the `README.md` of the checkout, where Linux is
described, too. `tools/blood --version` tells whether it is there. Ask before you install anything on somebody's computer.

```sh
git clone --branch v0.9.0 --depth 1 https://github.com/spacemandev-git/bones-games-engine.git bones && cd bones
git apply /path/to/studio/bones-0.9.0-macos.patch     # rays on macOS 27, frame generation, sharp sky
sh tools/fetch-native.sh && npm ci && tools/blood pkg fetch
export BONES_STORE=my_name BONES_HEADLESS=1            # your own build store; no windows, no sound
```

A game kept in this repository (`games/NAME`) is copied to `games/NAME` in the checkout, never linked. The patch needs
nothing more unless you want rays (last section).

### On Windows **(tried: Windows 11, RTX 3070, Blood 0.0.26, Clang 23.1.7)**

Not needed here: Xcode, `cmake`. Needed: Git for Windows, Node 20.14 or newer, and three folders that are only unpacked, not installed. In Git Bash, in a
folder for tools (Bones' `docs/WINDOWS.md` has more; the `tar` must be that of Windows 11, not Git's):

```sh
G=https://github.com; T=/c/Windows/System32/tar.exe; mkdir blood llvm
curl -fLO $G/anomalyco/blood/releases/download/v0.0.26/blood-0.0.26-windows-x86_64.zip && unzip -q blood-*.zip -d blood
curl -fLO $G/Jake-Shadle/xwin/releases/download/0.10.0/xwin-0.10.0-x86_64-pc-windows-msvc.tar.gz && $T -xf xwin-*.tar.gz
curl -fLO $G/llvm/llvm-project/releases/download/llvmorg-23.1.7/clang+llvm-23.1.7-x86_64-pc-windows-msvc.tar.xz && $T -xf clang*.tar.xz -C llvm
./xwin-*/xwin.exe --accept-license splat --output SDK      # accepts Microsoft's licence for its SDK: ask the owner of the computer before you start, nothing builds without it
```

The steps were each tried, not yet as this one block. Blood keeps its cache in `%LOCALAPPDATA%\blood`. Then the checkout, with your own three folders in the first line, written `C:/...`; `BLOOD` and `LLVM` are the
folders that hold `bin`:

```sh
BLOOD=C:/tools/blood LLVM=C:/tools/llvm/clang+llvm-23.1.7-x86_64-pc-windows-msvc SDK=C:/tools/SDK
git clone --branch v0.9.0 --depth 1 https://github.com/spacemandev-git/bones-games-engine.git bones && cd bones
git apply /path/to/studio/bones-0.9.0-macos.patch      # for macOS; on Windows leave it out or in, both were tried
export PATH="$PWD/engine/plat/third_party/sdl3/windows/lib:$(cygpath -u $BLOOD)/bin:$(cygpath -u $LLVM)/bin:$PATH"
export INCLUDE="$SDK/crt/include;$SDK/sdk/include/ucrt;$SDK/sdk/include/um;$SDK/sdk/include/shared"
export LIB="$SDK/crt/lib/x86_64;$SDK/sdk/lib/ucrt/x86_64;$SDK/sdk/lib/um/x86_64"
export LINK="/DELAYLOAD:SDL3.dll delayimp.lib /ALTERNATENAME:bones_graft_ask=abort /ALTERNATENAME:bones_graft_take=abort" MSYS2_ENV_CONV_EXCL=LINK
sh tools/fetch-native.sh && npm ci && tools/blood pkg fetch
export BONES_STORE=my_name BONES_HEADLESS=1
```

- **The patch does not apply ("patch does not apply" for every file)**: it has CRLF line ends. `.gitattributes` here prevents that; clone the studio again.
- **Tests end with `exit 53`**: `SDL3.dll` was not found. Blood starts most tests without a `PATH`, so `PATH` alone is not enough: it takes the `LINK` line.
- **A program built with `-o build/NAME.exe`** needs `SDL3.dll` beside it: `cp engine/plat/third_party/sdl3/windows/lib/SDL3.dll build/`.
- `tools/bones` is started as `node tools/bones`. `check` and `test` work. **`screenshot` and `playtest` do not**: they wait for a game they cannot reach. `go`
  needs the playtest too. Use the bare program and the variables below, with `BONES_SHOT` for a picture and `BONES_SCRIPT` for keys.
- `tools/bones test` stops a test after 30 s. For a longer one use `tools/blood test` with `--timeout`.
- No rays: `fetch-native.sh` brings a library without them, and `tools/build-wgpu-rays.sh` knows only macOS and Linux. The `windows/` folder of this
  repository has the way to a library with rays.
- A version for `pack.sh` needs four numbers, `VERSION=0.1.0.0`, or leave `VERSION` out: with three the program may refuse to start (error 14001). Start the packed program, not
  only the built one, and look for the builder's paths in it as under macOS. Players need Microsoft's Visual C++ runtime; say so on the download page. **(tried)**
- For players: `sh tools/pack.sh my_game "My Game" windows` makes `build/release/my_game/My-Game-windows-x64.zip`, with program, `SDL3.dll`, assets and a README.

### A package for players on macOS **(tried)**

`VERSION=0.1.0 tools/pack.sh my_game "My Game"`. It also makes a browser build and stops when `wasm-ld` is missing. For the desktop alone:
`sed '/^BONES_PACKED=1 tools\/build-web.sh/,$d' tools/pack.sh > tools/pack-desktop.sh`, then
`BONES_WASM_LD=true sh tools/pack-desktop.sh my_game "My Game"`. Unpack the zip in an empty folder outside the checkout, with a space in its path, and
play that: title, save, quit, Continue. Players' saves lie in `~/Library/Application Support/bones/TITLE` and `%APPDATA%\bones\TITLE`.
Before giving it away, look for the builder's own paths: `strings -a "Title.app/Contents/MacOS/NAME" | grep /Users/`. A graphics library built here
brings hundreds. Overwrite them with as many letters (`perl -0pi -e 's{\Q$ENV{HOME}\E}{"x" x length $&}ge' FILE`), then `codesign --force -s -` and zip anew.
Test the unpacked zip with the checkout out of reach: `sandbox-exec -p '(version 1)(allow default)(deny file-read* (subpath "CHECKOUT"))' PROGRAM`.
Without a window and without `BONES_SAVE`, saves go to `bones/game`; with a window to `bones/Title`.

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

## Ray tracing, upscaling and frame generation (macOS, native only)

The studio folder has one patch for Bones v0.9.0: `git apply bones-0.9.0-macos.patch`. It makes rays work on macOS 27,
adds frame generation, and makes the sky in polished surfaces sharp (512 pixels a side for 128, without blocks). Then run `tools/build-wgpu-rays.sh` (Rust, about half a minute) and rebuild the game. **(tried, M3 Pro)**

- **Ask `rhi.has_rays()` first.** Without rays `Rays` does nothing and says nothing: a game that switched its other reflections off for them then has none.
  Test it with `BONES_RAYS=0`. **(tried; it was a real fault)**
- `RaysDesc.reflections` is false by default, and `.Both` alone gives shadows only. For reflections without the dearer shadows:
  `with_mode(..., .Reflections, rays.RaysDesc { shadows: false, reflections: true, mirror_rays: 1 })`. **(tried)**
- **Take `mirror` out of the scene's `sky` line when rays are on.** The mirror of the picture itself wins over the rays wherever it finds something, and
  its reflections tear at the edges. **(tried)**
- Make the rays with `rays.Rays.with_mode(k.frame, mut k.batch, .Both, rays.RaysDesc { mirror_rays: 1 })` after
  `Kit.open`, before models load. Replace `k.show()` by its own steps and call `update` first:
  `for v in k.views() { let c = k.open_view(v)  traced.update(mut k.batch, k.frame, mut c)  k.cast_shadows(mut c)
  k.solids(mut c)  k.clear_things(mut c)  k.close_scene(mut c) }`. Add `Dep { name: "rays" }` to `package.blood`.
- Reflections show on smooth surfaces only (`rough` under 0.35): a polished floor, paint, bare metal, glass.
  Terrain, plants and grass are neither traced nor mirrors: lay a `mesh box` floor with `rough=0.08`.
- Measure before a Mac gets rays by default. A whole hall was far too slow on an M3 Pro at 1920x1080: 80 to 230 ms a picture with rays, 10 to 12 without. **(tried)**
- The sharp sky costs about 0.1 ms of a 5.3 ms picture at 1920x1080 (M3 Pro), some 40 MB of graphics memory, and works with rays off.
  After a cut or a leap of the light it is softer for under a second. How sharp it looks is `rough`: 0.08 is a polished floor, 0.02 nearly a mirror.
- Lamps and bright signs mirrored as hard white discs: lower their glow, here from 12 to 3. **(tried)**
- **A whole mirror without rays, for one flat floor** (RTX 3070 at 1080p: 1.3 ms against 3.6 ms for ray reflections): a second camera (`k.add_camera`, `k.aim`) as deep
  under the floor as the player's is above, its picture (`k.camera_mesh`) hung far off below the ground upside down, and a floor that is a little
  clear (`Blend`, opacity 0.74). Nothing opaque may lie under the floor. `games/night_shift`, `Game.mirrored`, is the whole of it. **(tried)**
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
