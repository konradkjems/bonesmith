# Credits

Every asset in this folder was made for this game. No model, texture, sound file or picture was downloaded or bought, and no
paid generator was used. Names of planes, places and companies are invented or plain city names.

| Asset | Made with | Source | Licence |
|---|---|---|---|
| `forklift` `driver` `robot` `pallet` `load_*` `rack` `truss` `column` `lamp` `gate` `door_frame` `bench` `cone` `bollard` `extinguisher` `letters` `.glb` | sculta, from code written by Claude | `art/<name>.sculta` | this repository's |
| `freighter.glb` | Blender without a window, from a script written by Claude | `art/freighter.py` | this repository's |
| `floor.glb`, `puddle.glb` with their textures | Python (numpy, Pillow), computed | `art/floor.py` | this repository's |
| `icon.png` | a picture taken in the game, without walls and signs | this game | this repository's |
| `world.scene` | Python | `art/hall.py` | this repository's |
| `assets/sounds/*` | earshot 1.0.0 (MIT, Copyright (c) 2026 Leon Lin), which computes new takes from models of public domain recordings and asks no credit for what it makes; mixed and levelled with ffmpeg | `art/sounds.py`, one recipe a sound | this repository's |
| Plane motors and music | computed while the game runs, by the Bones engine | `sounds.blood` | Bones is MIT |

The leaderboard (see README) runs on Cloudflare Workers; the game reaches it with the `curl` that macOS and Windows bring along. No part of either is in
the package.

## In a build, from the engine

- Bones engine, MIT, Copyright (c) 2026 spacemandev.
- Bones' typefaces are cut-down, renamed versions of Inter, Overpass and STIX, and one display face of the theme:
  SIL Open Font License 1.1.
- `THIRD_PARTY.md` and `LICENSE` of the Bones checkout list the rest and belong in every build that is given away.
