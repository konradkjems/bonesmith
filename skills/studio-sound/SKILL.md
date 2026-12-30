---
name: studio-sound
license: MIT
description: >
  Make or change a game's sound with an agent: keep every sound, music track and spoken line in one written list, generate
  several takes of each, choose a take by measurement (and by a model that can hear, if there is one), fit it to the loudness
  of its bus and a true-peak ceiling, mend loop seams, convert to a format the engine reads, and record where it came from.
  Use for "add sounds", "the music is too loud", "this loop clicks", "convert the audio", "redo the narration".
  Not for wiring playback, buses or the mixer in the engine (see `studio-bones`), and not for a video's soundtrack.
---

# Sound

You cannot hear. Everything here is built so that a list, a meter and a second listener do the judging, and so that the
hand-over says plainly what nobody listened to.

`F=<this skill's folder>/scripts/fit_sound.py` needs Python 3 and `ffmpeg`. `python3 $F selftest` proves it works on this machine.

## 1. The list is the source

One file in the game's sound folder names every sound. The tools read it to make them; where the engine allows, the game
reads it to play them (`studio-bones`).
A sound that is not in the list does not exist.

```json
{ "id": "eng_idle", "file": "engines/eng_idle.ogg", "loop": true, "bus": "Effects", "seconds": 10, "takes": 3,
  "prompt": "Turbofan engine at ground idle. Smooth deep hum, steady fan tone. Constant, seamless loop. No voices, no music." }
```

- `seconds` is a wish: not every generator takes a length. Measure what came back.
- `id` is what code plays. `bus` decides the loudness target. `loop` decides the seam check and the format.
- Write prompts in sound words only, no visual words. Say what must not be there ("no voices, no music"). For a loop, ask
  for a steady, constant sound. For looping music, ask for constant energy, no build and no fade-out: a loud moment tells
  the player that it repeats.
- Spoken lines are a list too: id, text, voice. Text a player hears follows the project's writing rules.
- The game skips a listed file that is missing, with one log line, and never fails. So the list can run ahead of the files.

## 2. Ask before spending

Generation costs the owner's credits. Before any paid call, say what you will generate (how many sounds, how many takes,
which service) and the balance if the service reports one, and wait for a yes. A yes covers that batch only.

- Read the key from the environment inside the process. Never print it, log it or write it to a file.
- Note the balance before and after, and keep a line per run: ids, credits spent, failures.
- Never regenerate a take that exists: a second run fills gaps only. Retry a "too many requests" answer with a wait;
  do not blindly repeat any other failed call, because a repeat can charge again.
- Free routes first when they fit: an existing recording with a clear licence, or a sound computed in code.
- `earshot` (MIT, on your own machine, no credits) makes new takes from models of public domain recordings. Best use: one recipe a sound, layers of
  its catalogue pitched down, cut and filtered, in a script that writes the game's files. `games/night_shift/art/sounds.py` is a complete
  one with 27 sounds. **(tried)** Its loops fade at both ends: cut a second off each and crossfade.

**Not run for this kit:** no generation service was called while writing this skill. The step is described from the source
project, which used a text-to-sound, a music and a speech service.

## 3. Several takes, kept apart

Ask for several takes: 3 of an effect, 2 of a music track. Takes of one prompt differ, and some come out broken. Keep takes in a scratch folder
outside the game, as `<id>/take<N>` with the prompt and settings beside them. Only the chosen take enters the game.

## 4. Choose a take

Measure every take first: `python3 $F measure take1.mp3`. Throw out a take that

- is silent, or peaks above -1 dBFS (clipped at the source);
- misses the length you asked for by more than 1 second or 15 %, whichever is larger;
- is a loop with a seam step of 2 or more, or with a faded end (the script says "CLICK" or "FADED");
- is speech whose seconds per character are under 0.7 or over 1.45 times the median of the other lines: a clipped,
  garbled or stretched reading shows as odd pace.

Numbers remove broken takes. They do not say which take sounds right. For that:

- **A model that can hear.** See "Who listens" below. Give it the takes under neutral names and one question per sound
  ("which is a steady idle without a voice in it?").
- **The owner**, for anything with character: a voice, a theme, the sound the player hears most.
- **Neither**: take the first take that passes the numbers, and say so.

Record the choice as `{ "id": take number }` in a picks file, so the install can be repeated.

### Who listens

Split the work: a model that takes audio as input picks takes, describes what is wrong and judges the mix; you write the
sounds and the code, measure, and fix. The owner has the last word.

**Recommended listener: GPT-6.3 Astra** (December 2026; look up what is current). In a blind test for this kit it
got five of five short clips right through Codex: a spoken phrase, knocks, glass, rain, and faint knocks under rain.
In a second one it found every planted fault in 9 to 12 second mixes: a warning drowned by a motor, distortion, a loop that
clicks, a dropout. It called the clean version clean and ranked it first. **(tried)** Not tried: music, long recordings,
and fine balance between sounds that are nearly right.

- Ask it as a separate agent with the model `gpt-6.3-astra` in Codex. It opens a local WAV itself with the `audio()`
  helper of its `exec` tool. Not every account can: Codex users report "Audio input is not supported by this model".
  Test with one clip of spoken words first, since words cannot be guessed from a file name.
- Tell it to use its own hearing, not spectrograms or taggers, to say so if it receives no audio, and not to guess.
- Do not tell it what you hope to hear. Name files neutrally, mix in one clip whose answer you know, and ask for the time of
  each fault.
- **At most 20 seconds a file, one channel, 24 kHz, one file per call.** Through Codex bigger files, or two at once, were left out without
  an error; it only says so if you ask it to. `ffmpeg -i clip.wav -ac 1 -ar 24000 -f segment -segment_time 20 part%d.wav` **(tried, four rounds)**
- Send single sounds, then 60 to 90 seconds of real play cut that way, and keep the list of what happens when to yourself: ask it what is
  happening. What it cannot tell is a finding. OpenAI allows 20 minutes, and
  warns that faint sounds can be missed and times can be wrong. Here they were up to half a second off, and it missed one of six
  clicks. Find the exact spot with a measurement before you cut.
- Do not use it to tell real from synthetic: in the same test it took sounds made by a program for real recordings.
- Other listeners cut more: in the source project one silently dropped pieces longer than 8 seconds. If a listener does,
  send 8 seconds, mono, 24 kHz: `ffmpeg -i take1.mp3 -ss 0 -t 8 -ac 1 -ar 24000 piece.wav`

What it found in a whole mix, that no number showed **(tried, `games/night_shift`)**: a tune that tires, a success jingle "from another game",
a regular tick one begins to count, a bell and a beep in the same instant, a propeller like water. Two or three rounds were worth it; a round is
record, listen, fix the worst three. When it names a time, look up in your list what sounded just then, also what you no longer notice: the "piercing
alert" was the reversing beeper, three rounds long blamed on the bell. Its times and its taste are one opinion.
When it keeps naming something you cannot place, record the game again with one layer silent at a time and compare the bands. That showed a
background file with scrapes in it, and a truck motor that nobody could have heard. Do this before the first round: is every layer there at all?
What wore the listener out in the example game, round after round: **(tried)**
- One event, two sounds: a bell for the full plane and, on top, the click of the radio that says so. One sound for one event.
- A motor whose pitch and volume follow the speed closely. In a game of starts and stops it wails. A few per cent are enough.
- A loop that swells: its volume must be even from end to end (print the level of 20 slices), not only join without a click.

No such model? `earshot`, a listening tool that runs on your own machine, can rank takes against a description.
Then measurement alone, and say so.

## 5. Fit to the bus

`python3 $F fit take2.mp3 out/eng_idle.ogg --lufs -20 --peak -1.5 --loop`

Every sound on a bus gets the same integrated loudness, so the mixer's sliders mean something and no sound has a private
volume in code. The source project's targets, a fair start: Interface -24, Ambience -28, Effects -20, Music -23,
Narration -18 LUFS, true peak at most -1.5 dBTP.

- The script applies one linear gain: the smaller of "reach the target" and "stay under the ceiling". No compression, so
  loops and tails stay as they were. A short sound with a sharp peak lands under its target on purpose; the script says by
  how much. Speech is held back 2 to 5 LU this way. If it must reach its target it needs a limiter, which this script
  does not have.
- For `.ogg` it leaves 0.4 dB more room, because lossy encoding overshoots peaks. It measures the written file again
  and fails if the ceiling is broken.
- A sound under 2 seconds is measured as if repeated without a pause: the loudness meter needs time.
- Still put a hard limiter on the master bus in the engine, and do not let a one-shot stack on itself (`studio-bones`).

## 6. Loop seams

A loop clicks when its last sample does not run on into its first. `measure` gives the jump at the seam against the
waveform's usual step: under 2 is clean. `fit --loop` crossfades the last 50 ms into the start (`--fade` changes that),
so the file is that much shorter; anything timed to the loop's length must use the new length.

- A faded end is a different fault: a dip on every repeat. A crossfade does not mend it. Trim the fade or pick another take.
- The number compares the seam with the usual step. In hiss-like sounds (engines, rain, crowds) every step is large, so
  a step at the seam does not stand out. Pure tones and hums show every step. Check those hardest.
- A tool that analyses a loop as a single sound may report a sudden step at its start and end, because the sound starts
  at full level. Measure the seam before you call it a click. In this kit's test the engine flagged such a step on an
  engine loop whose seam measured 0.4 times the usual step.

## 7. Formats

Ship what the engine reads (`studio-bones` names the formats). Rules that hold everywhere:

- **No MP3 for loops or short clicks.** MP3 pads both ends: a gap in a loop, a delay in a click. Generators often hand
  out MP3; treat it as a take, never as the shipped file.
- **Ogg Vorbis** for long sounds and loops, **WAV** for short ones and for a tonal loop that still clicks as Ogg.
- `fit` picks the format from the output name and keeps the take's sample rate. If `ffmpeg` has no `libvorbis` it uses
  the built-in encoder and says so: stereo only, lower quality. On this machine that encoder left a click in a pure
  110 Hz loop that was clean as WAV.

## 8. Manifest and credits, same change

When a sound goes in, the list and a credits file change with it. Per file the credits say: what made it (service and
model, or the recording and its licence), under which plan or licence it may be sold, the date, and the take used.
For a voice, say that no real person is imitated, or name the consent.

## 9. Prove it in the game, then hand over

A file at the right loudness can still be silent in the game: wrong id, wrong bus, never triggered. Measure the game's
output during a short scripted run with the sound and once without: a recording measured with `measure`, or the engine's
own meter (`studio-bones` says which). The difference is your proof that it plays and how loud. Automated runs otherwise keep sound off.

Hand over: what was added, the measured numbers, who or what listened to each sound, and one plain sentence if nobody
did: "I cannot hear; these were chosen by measurement only." Name the two sounds most worth the owner's ears.
