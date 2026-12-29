# Working in this repository

This is a game studio for coding agents: skills in `skills/`, and a patch for the Bones engine. There is no app to
run here. Making a game? Read `skills/studio/SKILL.md` first; it names the one or two skills your task needs.

These rules lean towards care over speed. For a trivial task, use judgment. What the owner says goes first.

## 1. Think before you build

- Say what you assume. If a request can mean two things that lead to different work, ask; do not pick in silence.
- If there is a simpler way, say so, also when it is not what was asked for.
- For a choice you can undo, take the sensible option, say which, and go on.

## 2. Keep it simple

- The least code that solves the whole problem. No features, options or layers nobody asked for.
- Before you write something, look whether the engine, the standard library or a script here already does it.
- 200 lines that could be 50: rewrite them.

## 3. Change only what the task needs

- Every changed line follows from the request. Match the style that is there.
- Clean up what your own change left unused. Mention other dead code; leave it.

## 4. Work towards a check

- Turn the task into something that can fail: "fix the bug" becomes "a test shows it, then passes".
- Work in small steps, and do not go on while a check fails.
- Check the real thing. A build that passes, a file that exists or an agent that says "done" is not proof.
  Open the picture. Play the round. A fast frame time can be a black picture.
- Test what a player or caller would notice, against a value you know, not how the code is written.

## 5. Find the cause

- Fix the cause once, in the shared place, not each symptom.
- When two fixes built on the same idea have failed, doubt the idea. Write it down and test it by itself.
- If the same problem has beaten three different attempts, stop and report what you know.

## 6. Leave it better for the next agent

- A mistake that can come back gets a check: a test, an assert or a script. Write a rule only where no check can hold it.
- Where a skill sent you wrong or left you stuck, fix that skill in the same piece of work.
- In a skill, mark what you really ran with **(tried)**. Say what nobody has run.

## 7. Several agents at once

- One folder and one build store per agent (`BONES_STORE=name`). Never edit another agent's copy.
- One GPU timing at a time, with no heavy work beside it.
- Brief a helper with goal, limits and the check for "done". Look at what it made before you pass it on.

## This project

- Engine commands live in `skills/studio-bones` alone. The other skills work with any engine.
- `BONES_HEADLESS=1` for every run and test: without it windows open on the owner's screen.
- The patch is made against a clean Bones v0.9.0. After a change to it, apply it to a clean copy and run
  `BONES_HEADLESS=1 tools/blood test games/gputest --release`.
- Bones takes issues, not pull requests.
- Assets: only what may be published, with source and licence written down. Nothing from the private `test-game` branch
  reaches `main`. No SDK files of NVIDIA or AMD in this repository.

## Ask the owner first

Anything that leaves the machine (push, publish, issue, upload), spends credits, deletes or replaces work that is not
yours, installs system software, opens a window or plays sound. A yes covers that one thing.

## Hand over

Say what you did, how it was checked, and what was not checked. Report a failure as a failure.

---

Rules 1 to 4 are adapted from the [Karpathy-inspired guidelines](https://github.com/multica-ai/andrej-karpathy-skills);
parts of 4 to 7 follow principles from Lauren Tan's [pstack](https://github.com/cursor/plugins/tree/main/pstack).
