---
name: studio
license: MIT
description: >
  Entry point for making a game with an agent: which studio skill to read for the task at hand, the order of work
  for a new game, and what "done" means. Use at the start of any game task: a new game, a model, a prop, a sound,
  a rule change, a look change, a tester build.
---

# Studio

The studio is a set of methods, not an engine. The methods are engine-neutral; every engine command lives in one
skill, `studio-bones`. To move to another engine, replace that one skill.

## Which skill

| Task | Read |
|---|---|
| Any command in the engine: new game, check, picture, import, measure, build | `studio-bones` |
| Rules, economy, AI, saves, a rule bug | `studio-rules` |
| One prop or vehicle: man-made, real dimensions | `studio-sculta-props` |
| A family of parts that fit each other or share numbers with rules | `studio-blender-kit` |
| Anything that changes how the game looks | `studio-evidence`, with the skill that makes the thing |
| Sounds, music, spoken lines | `studio-sound` |
| A build for testers | `studio-release` |

Read `studio-bones` plus the one skill for your task. Do not read them all. Someone who only draws a model skips `studio-bones` too, if you
give them size, direction, origin, moving parts and materials in writing.

A finished example is `games/night_shift` (rules, drivers, models as code, sounds as recipes, credits). To build or play it: its
`README.md`, after "Set up a checkout" in `studio-bones`.

## Order of work for a new game

1. **One sentence**: what the player does and how a round ends. If you cannot write it, ask.
2. **Rules with plain boxes.** The game runs, can be won and lost, and a bot can play it (`studio-rules`).
3. **Light and ground**, then **models** (`studio-sculta-props`, `studio-blender-kit`), then **sound** (`studio-sound`).
4. After every step the game still runs and the engine's check passes (`studio-bones`).
5. Look at pictures from the player's camera after every visual step, and fix the worst thing (`studio-evidence`).

Reason for the order: a pretty scene with no game in it cannot be tested, and rules written late bend to the pictures.

## Done

- The engine's check, the tests and a played round pass.
- You opened pictures from the player's camera, before and after.
- You went from the title into the game and out of its end with real key presses, not only with a bot.
- The hand-over lists what you did not check: sound nobody heard, a platform you do not have, a step you skipped.

## Things that need a yes from the owner

Spending generation credits; anything that leaves the machine (push, upload, publish); deleting or replacing
shipped work; opening a window or playing sound on their screen. A yes covers that one thing.
