<p align="center"><img src="docs/banner.svg" alt="Bonesmith: a game studio for you and your coding agent" width="100%"></p>

You say what the game should be. Your coding agent builds it: rules, models, light, sound and a build for testers.
Bonesmith is the set of skills that tells the agent how, and makes it check its work with pictures, tests and numbers instead of
saying "done".

It is made for the [Bones](https://github.com/spacemandev-git/bones-games-engine) engine, which is written in
[Blood](https://github.com/anomalyco/blood). It is a separate project, not made by the people behind either.
Not to be confused with [fishfolk/bones](https://github.com/fishfolk/bones), another engine of the same name, for 2D games in Rust.

[![The launch video: a forklift loads a plane, a bone lands on an anvil, a bot's paths fill the hangar floor, and ray traced reflections appear](docs/launch.webp)](docs/bonesmith-launch.mp4)

*Click for the whole video, 48 seconds with sound. The engine drew every frame of it. The voice and the music were made with ElevenLabs.*

![A yellow forklift carries cartons to the open ramp of a cargo plane, both mirrored in the polished floor of a night hangar](docs/night-shift.jpg)

*[Night Shift](https://github.com/konradkjems/night-shift), the example game, with ray traced reflections. Every model was made from code.
You can [download it](https://github.com/konradkjems/night-shift/releases/latest) for Windows and Mac.*

## What a small game takes

Five small games, each made by Claude Opus 5.6 alone from one short brief, with about 45 minutes to spend:

| Game | With Bonesmith | | | With Bones alone | | |
|---|---|---|---|---|---|---|
| | **Score** | Time | Cost | **Score** | Time | Cost |
| Crab pots | **8.8** | 42 min | $4.72 | **7.2** | 25 min | $3.70 |
| Lighthouse | **8.6** | 38 min | $5.03 | **6.9** | 34 min | $4.51 |
| Snow plough | **8.1** | 39 min | $5.11 | **7.8** | 42 min | $3.76 |
| Cable car | **8.1** | 44 min | $4.58 | not made | | |
| Ice cream van | **8.6** | 41 min | $5.58 | not made | | |

*Averages of two runs; the snow plough with Bones alone is one run. Cost is what Claude Code reports at API list prices, without the judging.
Scores go from 1 to 10 (5 ordinary, 9 excellent), for clarity, looks, code and hand-over, by two AI judges of other makers who did not know
which was which. The judges were not the same for every game, so compare along a row, not down a column. These were practice tasks, used to improve
the skills between rounds. That is few runs: a hint, not proof.*

The lighthouse was part of a round of twelve runs with other tasks too. A 3D model of a coin-operated viewer got 8.0 with Bonesmith and 7.5
without, but the best single model was made without. The rules of a trading game got 9.1 and 7.8. Bonesmith cost about 30 % more in that round.
A usage limit cut two lighthouse runs off, one of each kind; both were made again from the start.

Night Shift, above, is a much larger game, made over many sittings. What it cost was not measured.

## What is in it

| Skill | What the agent learns |
|---|---|
| [`studio`](skills/studio/SKILL.md) | **Start here.** Which skill to read, and the order of work for a new game |
| [`studio-rules`](skills/studio-rules/SKILL.md) | Game rules without graphics, tested by bots that play whole games |
| [`studio-props`](skills/studio-props/SKILL.md) | Machines, vehicles and tools that look used and real, with whatever tool the agent does best |
| [`studio-interface`](skills/studio-interface/SKILL.md) | A title, in-game display and end screen that belong to this one game |
| [`studio-blender-kit`](skills/studio-blender-kit/SKILL.md) | Families of parts that fit together, from a Blender script |
| [`studio-evidence`](skills/studio-evidence/SKILL.md) | Judging looks from fixed cameras, before and after |
| [`studio-sound`](skills/studio-sound/SKILL.md) | Sounds, music and loudness, with a model that can hear as the listener |
| [`studio-release`](skills/studio-release/SKILL.md) | A build that testers can download, checked before it goes out |
| [`studio-bones`](skills/studio-bones/SKILL.md) | Every engine command. The other skills work with any engine |

## Get started

1. Install the skills, from your game's folder:

   ```sh
   npx bonesmith
   ```

   Or with Homebrew:

   ```sh
   brew install konradkjems/tap/bonesmith
   bonesmith
   ```

   Or without Node, on Mac, Linux and in Git Bash:

   ```sh
   curl -fsSL https://raw.githubusercontent.com/konradkjems/bonesmith/main/install.sh | sh
   ```

   All three copy `skills/` to `.claude/skills`. For every project: `npx bonesmith --global`. For another agent: `npx bonesmith --dir FOLDER`,
   or `npx skills add konradkjems/bonesmith`, which knows many agents. As a Claude Code plugin:
   `/plugin marketplace add konradkjems/bonesmith`, then `/plugin install bonesmith@bonesmith`.

   Coming from 0.1? Delete the old skill `studio-sculta-props`; `studio-props` replaces it.

2. Get [Bones v0.9.0](https://github.com/spacemandev-git/bones-games-engine) and set it up as its README says; on Windows as
   "On Windows" in [`studio-bones`](skills/studio-bones/SKILL.md) says (about 9 GB of tools and caches).
   The skills also use Python 3, `ffmpeg`, sculta and Blender 5, each only for its own task.
3. Ask for a game:

   > Use the studio skill. Make a small game where I load cargo planes with a forklift before they leave.

## Better graphics

Optional patches for Bones v0.9.0. Bones works without them.

| | Mac (Apple silicon) | Windows |
|---|---|---|
| Ray traced reflections and shadows | they work, too slow to play with on an M3 Pro | yes |
| Upscaling | built into Bones | FSR 3.1 or DLSS |
| Frame generation | MetalFX, macOS 26 or later | FSR 3.1, not tried in a window yet |
| Where | [`bones-0.9.0-macos.patch`](bones-0.9.0-macos.patch), steps in [`studio-bones`](skills/studio-bones/SKILL.md) | patches and steps in [`windows/`](windows/README.md) |

Tried on two computers only: an M3 Pro and an RTX 3070. On the M3 Pro, Night Shift at 1920x1080 takes 10 to 12 ms of graphics time a picture without rays, and 80 to 230 ms with them. On the RTX 3070, Night Shift with ray traced reflections takes 6.2 ms of
graphics time a frame at 1920x1080, and 12.1 ms at 3440x1440. The kits of AMD and NVIDIA are not in this repository; you get them
yourself, under their own terms.

## Status

Early. Each skill marks what was really run as **(tried)** and says what was not. Night Shift 0.1.0 can be played
from start to finish; its source is in [`games/night_shift`](games/night_shift). A new agent with only this repository built it on
Windows from an empty folder, and another on a Mac that already had Blood and Node. Its sound was judged by a model, not yet by people.

Working on this repository, as a person or an agent? Read [AGENTS.md](AGENTS.md).

## Licence

[MIT](LICENSE). The patches change code of others, which keeps its own licence: Bones is MIT, wgpu-native is MIT or Apache 2.0.

## Thanks

To the makers of Bones and Blood, and to the authors of the
[Karpathy-inspired guidelines](https://github.com/multica-ai/andrej-karpathy-skills) and
[pstack](https://github.com/cursor/plugins/tree/main/pstack), whose ideas are in `AGENTS.md`.
The lettering in the banner is [Archivo](https://github.com/google/fonts/tree/main/ofl/archivo) (SIL Open Font License 1.1).
