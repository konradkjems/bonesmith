---
name: studio-rules
license: MIT
description: >
  Build and change game rules as a pure, deterministic, seeded simulation with no drawing in it, checked by tests,
  by bots that play whole games headless, and by balance reports over many seeds. Use when adding or changing
  rules, economy, AI opponents, progression, saves or difficulty, and when fixing a bug in any of them. Not for
  how the game looks (`studio-evidence`), and not for engine commands (`studio-bones`).
---

# Rules as a simulation

An agent cannot play your game for forty hours, and neither can you after every change. A program can, if the rules
run without a screen and give the same game for the same seed. Everything below follows from that.

Where rules live in a project and how to run them headless in the engine: see the skill `studio-bones`.
The code blocks here are pseudocode to show shape. They were not run.

## 1. One library, no drawing

- All rules go in one library: state, the actions a player can take, and the step that advances time.
- It imports nothing from the engine: no nodes, windows, input, sound or frame time.
- The interface calls the library and shows its state. It never computes a rule itself. If a screen needs a number
  (a forecast, a price, a count of late orders), the library gets a function for it and the screen displays that.

Reason: rules that sit in a screen can only be tested by clicking, and bots, tests and the game then disagree.

```text
game = Game.new(seed, options)      # the whole world from one number
game.act(action) -> ok | reason     # the only way to change anything; the UI and the bots both use it
game.step()                         # one fixed tick: a frame, a turn or a month
game.state                          # plain data: read by the UI, written to the save
```

## 2. Deterministic and seeded

- One random generator, created from the seed. Its state is part of the game state and of the save file.
  Never use the language's global random, the clock, or the order of an unordered collection.
- A fixed step. Never feed frame time into the rules.
- A game with no chance still takes a seed and keeps the rest: fixed step, same inputs give the same game, and the
  "same seed, same game" test becomes "same inputs, same game".
- Looking must not change the world. Previews, forecasts, tooltips and reports draw no random numbers and write
  nothing. A hidden roll happens once, when the player commits.
  Reason: otherwise opening a screen changes what happens next, and no seed reproduces anything.
- Save, load, save again gives identical bytes. A game loaded mid-way continues exactly as the unbroken one does.

Test both properties, because they break quietly:

```text
test "same seed, same game":      play(seed 7, bot) == play(seed 7, bot)          # compare whole saved states
test "load changes nothing":      save(load(save(g))) == save(g)
test "an old save still loads":   load(file from an older version) has sane defaults for new fields
```

## 3. Tests on the rules

- Name a test as the sentence it proves: "a shipment inside its promise is not counted late".
- Test both sides of every rule: the case that must pass and the nearest case that must not.
- Test the extremes that reach the change: first and last period, smallest and largest, empty and full.
- A generated table or derived number that the drawing side also reads gets a test in the rules, not a look.
- After any rule change, run the rule tests. They need no engine, so they are fast enough to run every time.

## 4. Bots that play whole games

A bot is a player written in code. It plays through the same actions as the interface (`game.act`), never through
back doors, or it tests a game that nobody can play. What lies between a key and `game.act` (menus, dialogs, bindings) it does not
test: play that once with real key presses and look (`studio-bones`).

A driver needs more than a line to its goal: a way round obstacles, an approach line in front of each target, two thresholds for every switch
(or it dithers), and backing out when stuck. Write it early; the first one that only aims at the target will hang on the first column.

```text
while not game.over and game.date < stop:
    bot.step(game)        # look at state, choose actions, call game.act
    game.step()
```

Keep several, because one bot shows one way to play:

- **Idle**: starts the game and does nothing. The control. If idling beats playing, the economy is wrong.
- **Follows advice**: does what the game itself recommends, at the suggested prices. The nearest thing to a new
  player. If it fails, the advice is wrong.
- **Optimiser**: searches for the best move. Finds exploits and runaway growth.
- **Cautious** and **reckless**: the two ends of risk.
- **Keys only**, for a game of skill: no half throttle, whole key presses some ten times a second. A bot that steers with fractions of a degree
  proves nothing about a keyboard. In `games/night_shift` the smooth driver never needed a second try; this one needed it on 8 of 10 nights, and
  the times were eased.

Every run also checks what must never happen: an exception, a number that is not a number, a value that runs away,
an event recorded twice or out of order. These counts must be 0.

Bots have more uses. The same bot plays the game to a fixed point for screenshots (`studio-evidence`), and a long
bot game is the timing test for a late save: time per step, size of the save.

## 5. Balance reports

A balance question is answered by a table from many seeded runs, not by an opinion and not by one lucky game.

1. Write the target as a number before you tune: "follows-advice survives and sells in at least 8 of 10".
2. Pair the seeds: every policy and every variant plays the same seeds, so one seed is one world and a difference
   comes from the change. Record seed, version, start options and policy with each result.
3. Change one thing at a time and rerun the same seeds. Keep the smallest change that meets the target.
4. Use few seeds while working and more before accepting (the source project used 10 and 30). Report counts and
   medians; a mean hides the one run that exploded.
5. Say what a run was, with separate flags. "Alive at the end" is not success if the company never made anything.
   Define success as what the player came for.
6. Watch the neighbours: state how far other starts may move, and check them in the same report.
7. Leave room to fail. A target is a floor and a ceiling; a game nobody can lose is also off target.
8. Keep the report command opt-in and leave old commands as they were, so old results stay reproducible.

Checks too slow for a unit test (a whole long game) belong in the headless tool, with a note in the test that
says so. A bot is not a person: a balance target met by bots is still a guess until someone outside has played.

## 6. A bug: fixed seed first

1. Reproduce it before you touch the rule: a fixed seed and the shortest list of actions that shows it. Add a
   save and load if that is part of it.
2. Turn that into a failing test.
3. Fix the rule. The same case now passes, and the nearest opposite case still behaves (late is still late).
4. Run all rule tests, then the bots, to see that the fix did not move the balance.

Reason: a fix without a reproduction is a guess, and an agent will report a guess as done.

## 7. The rules do not bend to a picture

How something looks comes from the rule state: its design, the date it was made, its sizes. Not the other way
round. If a model does not fit the numbers, change the model or the way it is drawn. Never change a rule, a size
or a stat so that a picture looks right, and never keep a second copy of a rule on the drawing side.

Reason: the bots and the balance tables do not see pictures. A rule changed for looks shifts every result you
have recorded, and nothing tells you.

## Hand over

Say which tests and bot runs you ran, with seeds and counts, how the report moved against its target, and what you
did not run.
