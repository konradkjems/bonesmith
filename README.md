# Studio

Skills that teach a coding agent to make a game: rules first, then models, sound and a tester build, each checked
by pictures and numbers instead of claims.

The methods are engine-neutral. Engine commands are in one skill, `studio-bones`, for the
[Bones](https://github.com/spacemandev-git/bones-games-engine) engine, which is written in
[Blood](https://github.com/anomalyco/blood).

| Skill | For |
|---|---|
| `studio` | Start here: which skill, in what order |
| `studio-bones` | Every engine command |
| `studio-rules` | Rules as a seeded simulation, tests, bots, balance |
| `studio-sculta-props` | Hard-surface props as sculta code |
| `studio-blender-kit` | Part kits from a headless Blender script |
| `studio-evidence` | Judging looks by fixed cameras and measurements |
| `studio-sound` | Takes, loudness, loop seams, formats |
| `studio-release` | Tester builds |

`games/night_shift` is a small complete game made with these skills: how to start it is in its README.

Needs, depending on the skill: Python 3, `ffmpeg`, sculta, Blender 5.x, a
Bones checkout.

Agents that work in this repository follow [AGENTS.md](AGENTS.md); `CLAUDE.md` points to it.

Install: copy the folders in `skills/` to where your agent reads skills (for Claude Code: `.claude/skills/`).

Status: early. Each skill says what was run and what was not.
