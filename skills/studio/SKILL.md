---
name: studio
license: MIT
description: >
  Start here to make or finish a game with an agent: the order of work for a whole game, which studio skill to read for a model, rules, sound,
  looks or a release, and the finishing pass that separates a working game from a good one. Use at the start of any game task.
---

# Studio

Methods, not an engine. Every engine command lives in `studio-bones`.

| Task | Read |
|---|---|
| Engine commands, Windows, pictures, models in a scene, light | `studio-bones` |
| Rules, economy, AI, saves, balance | `studio-rules` |
| A man-made thing the player sees from near | `studio-props` |
| A family of parts that share numbers with the rules | `studio-blender-kit` |
| Title, in-game display, key help, end screen | `studio-interface` |
| Proving a change of looks | `studio-evidence` |
| Sounds, music, loudness | `studio-sound` |
| A build for testers | `studio-release` |

Read `studio-bones` plus the one for your task. A single model needs `studio-props` alone.

## A whole game, in this order

1. **Three sentences**: what the player does every five seconds; what they decide every half minute, with something to lose either way; how a round
   ends. If the second is empty, the game is a chore: add a limit (what fits aboard, time, fuel) or a risk that pays (one more, but the way home grows
   dangerous).
2. **The whole simulation in `rules.blood`** (or your engine's like): movement, collisions, clock, chance, goals, winning, losing. It imports nothing from the
   engine but numbers. The game file reads keys into it and draws what it says. Not only the scores: if steering or hitting a wall lives in the game object,
   no test can play a round.
3. **Tests that play**: a small driver in code wins a round, one loses by each way there is, restart gives a truly fresh round (compare *every* field with a
   new one), the limits hold, same seed same game. Eight to fifteen tests, each a sentence. Get there by driving: a test
   that sets the field itself proves nothing about the way to it. Each optional goal, each collision and each refusal (the goal reached with something missing) gets one.
4. **It runs with boxes**: title, a round, both ends, again; with real keys, not only by the driver.
5. **The look**, largest first: light and weather, ground and horizon, then the **two or three things that are on screen all the time** (what the player steers,
   what they handle, the place they come home to) from `studio-props`, then small things that move by themselves. One warm accent in a cold picture, or the other way round.
6. **Answers**: every action gets a picture, a movement and a sound within a tenth of a second. Then ambience, then music, quietly.
7. **The interface**, from `studio-interface`: one idea of the game's own behind title, display and end. The engine's ready theme is a placeholder.
8. **The finishing pass** below. Keep a third of your time for it.

**The first look of anything is the simple one.** After each first picture of a scene, a model or a page, make it look better once more before you go on: more shape, more depth, more of what belongs there.

After every step the game still runs and the engine's check passes.

## The finishing pass

Take pictures by key script at the title, the first ten seconds, the main action, the moment of most danger, each way to lose, the win. Open each at full size and ask:

- **Five seconds at the title**: does a stranger know the goal, the keys and how one loses? Every key named works, and no key is named that does nothing. No heavy band of text across the view.
- **Any moment in the round**: is the next thing to do in words or an unmistakable sign; also when nothing is near, when full, when it is time to go home? No icon without
  a word the first time. No advice that is wrong at that moment: hold the action key too early, too long, in the wrong place.
- **Obey the advice to the letter**: let a driver do exactly what the line on screen says, at the moment it says it, and nothing else. It must win. If the
  advice sends it into the danger the rules punish, the advice is wrong. Advice that switches at one threshold flickers; judges
  found it in two good games: use two, one to stop and a lower one to go on, and a test that plays a round by the advice and fails when a line stands for less than half a second. A key list with taps
  of a few frames shows the same fault. Advice about a place waits until that place is in view. Advice about a target out of reach lets go of it. A message about a loss or a gain shows the true number.
- **The player can always change their mind**: every action that holds them has a way out.
- **Markers do not cover each other**: put two goals in one direction and look.
- **The main action is the best picture of the game**: large enough, lit from the side, not against glare or behind the vehicle, with the hands, the load and the
  effect visible. Move the camera for it. What the player changes stands out sharply from what is not changed yet, dark against light, from the camera of play.
  What flies (snow, dust, water, sparks) reads as its material: many small, soft, scattered pieces. Solid balls read as marbles.
- **The brief's mood is in every picture**: if the weather turns, the picture of play shows it turning; lit windows, rain that falls, the snow on the peaks.
- **Nothing stands before the camera**: no post, wall or tree across a picture, the end picture above all. No confetti in a quiet mood.
- **Nothing floats, sinks or cuts through**: things carried, stacked and tied especially, also in the end picture. Look at each from close by.
- **Bare surfaces**: a large plain deck, wall or floor near the camera needs seams, wear and things that belong there.
- **Text**: nothing cut off, covered or over a busy background; one hierarchy: goal, clock, hint.
- **Another size**: the same page at 1280x720 and 1920x1080. A panel drawn in pixels does not grow with the text on it.
- **Second time round**: win, back to the title, start again; lose, press restart. Is the player's thing back at its place, on the title too? Nothing of the old round may
  stand behind the menu.
- **The end** tells why, shows the result against something (last, best, possible) and offers again with one key.

Name the worst, mend it, take the same pictures again; three rounds.

**A second pair of eyes is part of the work, not an extra**; most runs skipped it and handed over faults a stranger saw at once. Start a fresh agent with the brief, the
pictures and the folder, not your story: "Score clarity, looks, code with tests, and hand-over from 1 to 10. For each: what costs most, and where?" Mend the top five.

**Then a fault check, by another fresh agent, on the mended version.** It gives no score and no advice on taste. It looks for things that are wrong, and
shows each with a file and line, a picture, or input and output. In finished, well scored games two judges still found every one of these:

- a test whose name or limit no longer agrees with the rule (the test said 8 %, the rule 12 %), or that still passes when the rule is broken: break three rules in a copy, one at a time, and see a test fail;
- an action that also works from the wrong place, side or speed;
- the old save lost when writing the new one fails half way;
- two actions on one key or gamepad button;
- lettering cut off, hidden by a wheel or a rim, or gone from the side view;
- a claim in the hand-over that the code or a test does not bear out.

Mend what it shows, each with a test where one can hold it. (The faults are real; the check as a step of its own has not been run yet.)
**Plan it by the clock**, or building eats it. Copy this list into your notes and tick it off; times for 45 minutes. If you are late, drop a feature, not the reviewer.

```text
[ ] 12 min  first picture opened; it runs from title to end
[ ] 22 min  title, display and end have the game's own look
[ ] 25 min  first reviewer
[ ] 34 min  fault check, on the mended version
[ ] 42 min  tests again, delivered pictures from the delivered build, hand-over
```
Test again after the last change, and take the delivered pictures last, from the
delivered build.

## Hand over

What works; the commands that build and test it, written out in the hand-over itself and not only in a README; what you checked and how; the faults you know of, in the pictures too; what you did not (sound nobody heard, steering no hand has felt, a gamepad you do not have). Then lay the texts side by
side, screen, play notes, hand-over: a key, a number or a claim in one that another does not support is a fault. Do not write "gamepad works" in one and "not tried" in the other.
Before that: no text of the template left in any file, no `dbg` in tests, no unused variable, key lists in rising order of time, no scratch folders.

## Needs a yes from the owner

Spending credits; anything that leaves the machine; deleting or replacing shipped work; a window or sound on their screen. A yes covers that one thing.
