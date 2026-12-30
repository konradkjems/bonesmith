---
name: studio-release
license: MIT
description: >
  Make and hand out a test build of a game: pick the code, raise the version, build, check the packed file a tester will
  download, try what is new in the built game, upload it privately, write notes for testers and report honestly.
  Use for "make a release", "new tester build", "build the Windows version", "upload a build".
  Not for a public release, a store page or store upload, or for running the game while developing.
---

# Test builds

A tester build leaves the machine and cannot be called back, and a build can work in the editor and fail once packed.
So the checks are made on the packed file. The engine's own commands (export, run, where the version lives) are in
`studio-bones`; this skill is the order of work and the checks.

## What "make a release" allows

Asking for a release is the owner's yes to: the version commit, the build, the upload to the usual private place, and a
private release record. Asked for less ("only a build", "only Mac"), do only that.

It is never a yes to: making a repository, release or folder public; changing who can open the download folder;
writing to testers; replacing or deleting a version already handed out; uploading to a store. Each needs a yes to exactly
that. These are the steps that cannot be taken back.

## 1. Pick the code

- Build from the up-to-date main branch unless the owner names another.
- If work they expect in the build is not merged, ask. Do not merge it yourself to be helpful.
- Run the tests if the code changed since they last passed. A build is not the place to find out.

## 2. Version first

Every tester build gets a new version, shown in the game and in the file names. A tester must be able to say which build
they played.

- Take one step up from the newest version found in *any* place a build leaves a trace: release records, the download
  folder, the project's version field. A raised version may never have been committed. Refuse a version that is taken.
- Set it everywhere it lives in one go, then read all the places back and check that they agree.
- Commit the version, get it merged (ask if you were not told to merge), and build from that merged, pushed commit with
  nothing uncommitted. Put the commit id into the build. The order matters: version and commit come **before** the
  build, so the build, the tag and the notes all name the same code.

## 3. Build

- Build into a scratch folder outside the repository. Check free disk space first; say how much it needs.
- Long builds run in the background. Stop at the first failure, fix the cause, and start over from a clean folder.
  Never patch a half-made build.
- Build platforms one after the other if they share a build folder.
- If the build opens a window on the owner's screen, tell them before it starts and ask them to leave it alone.
  Keep sound off in automated runs.

## 4. Check the packed file, not the editor

Check the file a tester downloads, after unpacking it the way they will. These were run for this kit on a sample archive:

```
unzip -tq MyGame-0.3.1-Windows.zip         # the archive is whole
unzip -Z1 MyGame-0.3.1-Windows.zip         # exactly the files you mean to ship, and nothing else
grep -a -c <commit id> unpacked/MyGame/game.bin   # built from the commit you will tag (count 1 or more)
```

Then, by whatever means the engine gives (`studio-bones`):

- **Every data file is inside.** List the files the game loads at run time and prove each is in the package. Export
  tools drop what they do not recognise, without an error.
- **The built game says its version**, the same one as the file name.
- **Signing or packaging checks pass** where the platform has them.
- **It plays.** Start the unpacked build and drive a short scripted path through the first minutes (new game to first real
  action), with a time limit, a log and pictures. Pass means: clean exit, the script's own "ok" line, no failure line in
  the log. Then look at a few of the pictures yourself; a black screen also exits cleanly.

## 5. Try what is new, in the built game

Whatever this version adds, use it yourself in the built game, not in the editor. A file the export leaves out works in
the editor and fails in the build. A new kind of data file must be added to the export settings of every platform.

## 6. Upload privately

- Put the builds and the instructions in a new folder named for the version, in the private place testers already use.
  Refuse to write into a folder that exists: a shipped version is never replaced.
- Wait until the upload has really finished before you say it is there. A copy into a synced folder returns long before
  the file is online.
- If the project keeps release records, add a private pre-release for the same version, pointing at the exact commit,
  with the same files. It ties each build to its code.

## 7. Notes for testers

Write from the list of changes since the last build, but write what a tester will notice, not what was done.

- The point first, in everyday words, addressed to "you". No internal names, no hype, nothing said twice.
- Every number true and with its unit.
- A known problem names its way out: what happens, and what to do about it.
- Say what you would like tested first.

Ship a short "How to run" text beside the builds: the steps past each system's warning for unsigned apps; any slowness
that is expected (a slow first start is normal, a slow later start is a bug); and how to report: the version, what
you did, what happened, the computer and graphics card, a screenshot, and the log file with its path, sent before the
game is started again.

## 8. Hand over honestly

Give the owner: the links, the version and commit, what changed, and a list of **what was not checked**. Typical lines:

- "The Windows build was made and its contents checked, but it cannot be run on this machine. Ask one Windows tester to
  start a new game first."
- "Sound was off in the test run; nobody listened."
- "I tried the new screen in the built game; I did not play past the first hour."

Do not round up. "Built and checked" means the checks in step 4 passed on the packed file. Anything less gets its own line.

## Not run for this kit

No build, version commit, upload or release record was made while writing this skill: there is no finished game on the
new engine yet. The method is the source project's tester-build procedure. The three commands in step 4
were run here on a sample archive. Version-control and upload commands are left to the project.
