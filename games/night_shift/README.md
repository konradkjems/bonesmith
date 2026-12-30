# Night Shift

A short night in a cargo hangar. You drive forklift 07 and load planes before they leave. Six rounds, from ten in the evening to
six in the morning, 10 to 15 minutes in all. Miss three planes and you are sent home; the lost hour can be tried again.

## Start

Needs a Bones v0.9.0 checkout, on macOS with this repository's `bones-0.9.0-macos.patch`, set up as `skills/studio-bones` says.
Copy this folder to `games/night_shift` in that checkout, then from the checkout:

```sh
tools/bones check night_shift
tools/blood test night_shift '--timeout=night_shift.balance: every driver over many nights=500'
tools/bones run night_shift --window     # a window to play in
```

A stand-alone program: `tools/blood build night_shift.main --release -o build/night_shift`, then `build/night_shift`
(started from the checkout: it reads `games/night_shift/assets`).

**On Windows** set up the checkout as "On Windows" in `skills/studio-bones` says, then in Git Bash:

```sh
node tools/bones check night_shift
tools/blood test night_shift '--timeout=night_shift.balance: every driver over many nights=500'   # 18 tests, two to four minutes
tools/blood build night_shift.main --release -o build/night_shift.exe
cp engine/plat/third_party/sdl3/windows/lib/SDL3.dll build/
build/night_shift.exe                                      # from the checkout; opens a window unless BONES_HEADLESS=1
sh tools/pack.sh night_shift "Night Shift" windows         # for players: build/release/night_shift/Night-Shift-windows-x64.zip
```

A player unpacks the whole zip and starts `Night Shift.exe`. Beside it must stay `SDL3.dll`, the `.glb` files, `world.scene`, `world.scene.baked`, `sounds`
and `fonts`. It needs a graphics driver with Vulkan and Microsoft's Visual C++ runtime. Saves are in `%APPDATA%\bones`.

`BONES_HEADLESS=1` before a command keeps windows and sound away. Played to the end by a tool, without a window:
`BONES_HEADLESS=1 BOT=good BONES_FRAMES=60000 BONES_DRAW=0 BONES_SIZE=320x180 build/night_shift`; its lines say `cue TIME what`,
and the last one `won pay ... missed 0`, with a pay between about 5000 and 6500. `BOT=idle` is sent home instead.

**With real keys instead of the driver in code.** A small program works out which keys win the night, and the game plays them through its keyboard input.
Run this as one block, for `BONES_HEADLESS=1` must hold for the game as well: with a window the steps and the seed differ, and the keys no longer fit.

```sh
export BONES_HEADLESS=1 KIT_MENU=title                              # from the title, as a player; without KIT_MENU a tool lands in the first hour
tools/blood run night_shift.write_keys.main 2> build/night.keys      # "# won: pay 5334, missed 2, last picture 55870"
rm -rf build/fresh_save && mkdir build/fresh_save                    # empty: with a saved night Enter means "Continue"
BONES_SAVE=build/fresh_save BONES_SCRIPT=build/night.keys BONES_FRAMES=56900 BONES_SIZE=640x360 BONES_SHOT=build/end.png build/night_shift
```

About six minutes on an M3 Pro, more than an agent's shell may wait: run it in the background. It prints nothing about the night. The end is in
`build/end.png`: "The sun is up" and the same pay as in the first line of the keys. `BONES_FRAMES` is the last picture plus a
thousand, for the dawn. Do not set `BONES_DRAW=0`: Enter is read where the notes are drawn. `LOST=1 tools/blood run night_shift.write_keys.main 2> build/lost.keys` writes a night in which
nobody drives, which ends "Sent home". After a change to the rules write the keys anew.

Saving and "Continue" with the same keys, in the same shell call as the `export` above and with a new empty `build/fresh_save`: put
`BONES_SAVE=build/fresh_save BONES_SCRIPT=build/night.keys BONES_SIZE=640x360 BONES_SHOT=build/x.png` before `build/night_shift` and run it three times.
`BONES_FRAMES=7200` ends on "Hour 1 is done", saved; then `BONES_FRAMES=100` shows "Continue" on the title; `BONES_FRAMES=200` has pressed it and shows "Hour 2 of 6".

## Play

| | Keys | Gamepad |
|---|---|---|
| Drive and steer | W A S D or arrows | left stick |
| Lift, set down | Space | A |
| Horn (moves the polishing machine) | H | X |
| Pause | Esc | Start |

Every hour begins with a note and ends with a report: Enter, or A, goes on from both. For a script that is one Enter on the title, one on the note, then
the driving keys. Drive the forks under a pallet, lift, carry it up the ramp of the plane whose colour and letter it wears, set it down.
Bumps scratch cargo, and glass breaks. The night is saved after every hour: "Continue", then the first button on
the title, goes on from there. "New night" leaves the saved one alone until its own first hour is done.

## The leaderboard

Public, and never asked for you: the game goes online only when you press "Leaderboard" on the title, or "Send to the leaderboard" after a won night.
**Sent:** your three letters, pay, pallets loaded, pallets without a scratch, planes missed, the game's version, and a random number for that night, so
that sending it twice makes one entry. Everyone can see the letters, the pay and the clean pallets. Nothing else leaves your computer; as with every
page on the internet, the server sees your internet address while you ask. The system's own `curl` does the asking.

## Settings for tools (environment variables)

| Name | Does |
|---|---|
| `RAYS=1`, `RAYS=0` | Reflections in the floor ray traced, or mirrored by a second camera. Without it: traced on a PC whose graphics card and graphics library can, mirrored elsewhere. The library that Bones fetches for Windows cannot: there both give the same picture |
| `BOT=good` | A driver in code plays, from title to end. Also `keys` (whole key presses only), `newcomer`, `reckless`, `idle` |
| `BOARD=off`, `BOARD=http://localhost:8787` | No leaderboard, or another server. With `BOT`, `HOUR`, `SKIP`, `POSE` or `BONES_HEADLESS` the game has none unless this names one |
| `HOUR=0` to `5` | Starts in that hour. 3 has the power cut |
| `SKIP=22` | With `BOT`: that many seconds are played before the first picture |
| `POSE=x,z,yaw[,1]` | With `BOT`: the truck stands there and waits; `1` puts a pallet on its forks |

With `BOT` or `HOUR` the save file is left alone, unless `BONES_SAVE=folder` names another. Good places to compare pictures and frame times, at 90 frames, `BOT=good`:
`SKIP=22 POSE=8.0,3.2,1.42,1` · `SKIP=22 POSE=2.0,1.9,1.05,1` · `SKIP=38 POSE=-0.4,-0.6,-0.1` · `SKIP=22 POSE=13.5,5.2,1.15,1`
The morning: `HOUR=5 SKIP=165 BOT=good` at 3100 frames. At 2900 the sky is still dark.

## Files

`rules.blood` the whole game without a picture · `bot.blood` drivers for tests · `night_shift.blood` pages, save, camera, light ·
`look.blood` models · `panels.blood` what one reads · `sounds.blood` what one hears · `board.blood` the leaderboard · `write_keys.blood` keys that win a night, for `BONES_SCRIPT` · `art/` sources of every model
(first line = its build command; contract in `CONTRACT.md`) · [CREDITS.md](CREDITS.md)
