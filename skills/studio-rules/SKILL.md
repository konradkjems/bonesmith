---
name: studio-rules
license: MIT
description: >
  Build, change or repair game rules as a deterministic, seeded simulation with no drawing in it: economy, turns, AI opponents, saves,
  difficulty, command-line strategy games, and the rules part of an action game. Covers proof by tests, an independent second
  implementation, bots that play whole games, and an honest balance report. Not for looks (`studio-evidence`) or engine commands
  (`studio-bones`).
---

# Rules that can be proven

You already know how to write clean rules: a library that imports no drawing, one seeded generator saved with the state, fixed steps, one way
in for player, bots and tests. This page is what good work still got wrong. Reasons and longer advice: `references/long.md`.

## Before code

Write the order of events inside one step as a numbered list, from the brief, and mark each corner case: the last day, exactly zero, exactly
on the due day, several things at once, a refused command, after the end. Each gets one test on both sides of the line. Where the brief is silent, choose
the plainest reading and write it in the hand-over.

## Proof, in this order

1. **Rule tests**, named as sentences: "delivered on the due day is not late".
2. **A second implementation.** Write the rules again from the brief in another language (a small script), without looking at the first. Give both the
   same few hundred random games, valid and refused commands mixed, and compare every answer. It finds misread rules, which tests written
   from the same misreading do not.
3. **Saves.** At many points of a game: save, restore in a fresh process, go on, and get the same rest of the game, chance included. A preview or
   forecast draws nothing from the real generator.
4. **Hostile input.** Unknown and unfinished commands, missing, negative, huge and non-numeric numbers, empty lines, very long lines, no final
   line break, Windows line ends, input that arrives in pieces, bytes that are not UTF-8, paths with spaces, a folder that does not exist, on Windows the device names
   `CON` and `NUL`. One answer each, nothing changed. Cap the length of a line and the size of a save before reading it.
5. **Bad save files.** Cut off, edited, other version, random bytes. Refuse unless *every* field is possible: ranges, sums against capacity, unique ids,
   dates against each other, money that this day could have, result against state. A refused restore leaves the running game alone.

## Small things that were found wrong

- A save written to a fixed neighbour name (`PATH.tmp`, `PATH.part`) destroys a file that lies there. Use a name that does not exist yet, create it
  only if new, then replace; on failure remove only what you made.
- Limits checked for one number but not for the product: money × amount overflows. Bound every number that can be loaded or typed.
- Reading input by copying the whole rest of the line each time is quadratic. Keep a position.
- A test that repeats the code's own formula proves nothing: write the expected number by hand.
- `else { return }` in a test passes in silence when the answer has the wrong shape: fail there.
- Test in the game's own language, too, what only the outside script covers: the text of each answer, broken saves, how often each chance falls.

## Balance that convinces

- **Players**: at least five that differ in kind: idle, random but legal, one plain rule, a careful planner, one that looks ahead or samples futures, and one for
  each "always do X" trick a lazy player would try. If a trick wins as often as thought, the game has no decision in it: change it.
- **The sensible player is written first and never tuned**: plain good sense, as a person plays after two rounds, ten lines of code. *That* one must land in the share of wins the brief
  asks for. The searched and tuned one is the ceiling, not the proof: a game where good sense won 32 % and the tuned player 67 % was marked down by both judges.
- **Luck must not decide before play begins.** Split the wins by the main chance of the season (number of dry days, good prices). No group that comes up in more than one game of a hundred
  may stand near 0 % or 100 %. Where it does, draw the chance from a bag: so many dry days in each week, their order from the seed, instead of a throw each day (not tried here yet: measure it).
- **Every command and every piece of information must be worth having.** Take the careful player and forbid one thing at a time: the forecast, building, refusing a bad
  offer, planning the end. Each must cost it wins you can measure, five points or more. One that costs nothing is a dead command: turn the numbers the brief leaves
  to you (chances, prices, tightness) until it matters, also far outside your first range. Only when a wide search shows that the brief's fixed numbers forbid it, say so with the table.
  One thing at a time: two habits switched together prove nothing about either.
- **A game that did not finish is an error, not a loss**: the experiment stops and names player and seed.
- **Tune and measure on different seeds.** Tune on one block, then measure once on a fresh, larger block (1,000 or more) and report that. If you tune
  again, take a fresh block again.
- **Play the shipped program**, not only the library or the second implementation: the main table comes from the built program, or every game of it is compared with it.
- **The report** (`BALANCE.md`): the target; a table of players × win share with counts, seeds and an interval (at 1,000 games about ± 3 points); the
  spread of end results; *every* setting you tried and why it was dropped, with its numbers; which choices matter and how you know; the command
  that makes the table again; and what it does not show. Every sentence of the text points at a number in a table: "money rarely runs out" needs the count for each
  player. Never claim more than was measured: a search that gave up is not proof that a seed
  cannot be won, and a bot is not a person.

## Before you hand over

Read the diff as a stranger with the brief in the other hand, sentence by sentence, and point at the line and the test for each. Then a second
pair of eyes, which is part of the work, not an extra: start a fresh agent with the brief and the folder, not your story. Ask it for faults it can *show* with input and
output, and for a score from 1 to 10 for rules with tests, balance report and hand-over, with what costs most in each. Mend it. Then a fault check by another fresh agent on the mended version: no score, only what
is wrong and can be shown. It breaks three rules in a copy, one at a time, and sees a test fail; makes the writing of a save fail half way and looks whether the old one lives;
tries file names close to the forbidden ones; and holds each claim of the hand-over against the code. Mend what it shows. Then
rebuild from nothing, run everything once more, and hand over in one page: what works, the commands that build and test it written out here and not only in a README, no scratch folders, seeds and counts, choices you made where the brief was silent, what you
did not check. No sentence in one document may say more than another one admits.
