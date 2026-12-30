---
name: studio-interface
license: MIT
description: >
  Design a game's title, in-game display, menus and end screen so that they belong to that one game and a stranger understands them in five
  seconds. Use it for every whole game, and whenever a HUD, title screen, score, tutorial text, key help or closing screen is made or looks generic.
---

# An interface of the game's own

Left alone, agents give every game the same interface. "Make it original" only swaps one habit for another, so here are the habits by name, seen in
eight test games. Do not use them:

- see-through dark boxes with round corners, one in each corner of the picture
- a small grey WORD over a big number over a thin bar, for everything
- advice in a pill or on a dark strip in the middle
- the engine's ready-made theme on title and end: gold letters with a dark rim, wooden boards, night blue with gold
- a band or box of help text over the view, and the same keys a second time in the corner
- three gold stars and a table of four rows at the end

## 1. One idea, before any drawing

Finish this sentence: **"Everything the player reads was made by ___, out of ___."** Take it from what is already in the game's world: who works there, what they
write on, what hangs on the wall, what is painted on the vehicle.

<examples>
<example>Cable car, 1927: made by the railway company, out of enamel, brass and printed card. Title: a hanging sign. Play: station clock, brass dials, a line board. End: a punched ticket. (built)</example>
<example>Crab boat in fog: made by the skipper, out of grease pencil on a wet chart. Title: written across the chart's margin. Play: tally strokes for crabs, the tide as a line creeping up a pole. End: the log book's page for today. (not built)</example>
<example>Night bakery: made by the baker, out of flour, chalk and paper bags. Title: stencilled in flour on the table. Play: orders on clips along a string, the oven's own glow as its gauge. End: the till roll. (not built)</example>
<example>Space salvage: made by a tired computer, out of green light. Title: a boot log. Play: numbers bent round the helmet's rim. End: an insurance form. (not built)</example>
</examples>

They show how far apart four games should be. Do not copy one: a sign, two dials and a ticket in a game that is not about a railway are the next habit.
Then fix three to five colours taken from the main object in the scene, one display face for names, one plain face for sentences and numbers.

## 2. Show, then count, then write

For each thing the player must know, take the first that works:

1. **The world shows it**: clouds come nearer, the load is visible on the deck, the lamp turns red.
2. **A picture shows it**: twelve little hikers standing where they wait, and turning green when safe, replaced three separate numbers. A clock whose red share shrinks. A cabin that swings between two stops.
3. **A number with its word**, only where the exact value matters.

Put things that belong together in one place, and leave out what changes nothing the player does. Aim for four groups at most. Five boxes became a clock, a board and two dials.

**The next thing to do** stays in words, always in the same place: the keys drawn as keys, then two to four words of why. It changes colour when it asks for care. Test its text as `studio` says.

## 3. Three screens, one hand

- **Title**: the name is the largest thing and is drawn, not only typed: two lines, a shape, an arrow, something of the game in it. Under it one sentence with goal and danger, the keys, how one loses. Leave the best
  part of the scene free.
- **Play**: the middle belongs to the game.
- **End**: an object from the game's world that records this round. Say what happened, show the result as a picture, and show **each goal by name, reached or not**: an
  empty place marked "40 s ahead of the storm" is a reason to play again, a grey star is not. A lost round gets the same care and says what to do otherwise.
- **Settings and pause**: the engine's own pages in your colours. Do not build these.
- **One entrance each**, under a second: the sign comes down, the ticket slides in, the holes are punched one after the other. None when the player asked for less movement.

## 4. Look, then make it look better

The first version is the simple one. Take title, calm play, danger, win and loss, at 1280x720 and 1920x1080, open each and ask:

- Cover the name of the game: could this interface belong to another game? Then the idea is not in it yet.
- Is any of the six habits back?
- Five seconds, without reading the code: what do I do, how do I lose, how far am I?
- Does one thing cover or touch another: a stamp on a button, an arrow on a letter, a plate on the main object?
- Is the smallest text readable at 1280x720 (14 units or more for what matters), dark on light or light on dark?
- Does every key named do something?

Then **make it look better**: name the plainest of the five pictures and improve that one. Twice.

Last, press the buttons with real keys: Enter on the end starts a truly new round, the second button leads to the title, Enter there plays. Own pages break this first.

Budget: about a fifth of the time, after the game runs and before the finishing pass of `studio`. On Bones, the calls are in `interface.md` beside `studio-bones`.
