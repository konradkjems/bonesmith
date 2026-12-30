#!/usr/bin/env node
// Copies the Bonesmith skills to where a coding agent reads them. Deletes nothing.
import { cpSync, readdirSync } from "node:fs"
import { homedir } from "node:os"
import { join, resolve } from "node:path"
import { fileURLToPath } from "node:url"

const args = process.argv.slice(2)
const usage = "Usage: npx bonesmith [--global | --dir FOLDER]\n  no option   .claude/skills in this folder\n  --global    .claude/skills in your home folder\n  --dir       another folder, for other agents"
let to = resolve(".claude/skills")
if (args.length === 1 && args[0] === "--global") to = join(homedir(), ".claude", "skills")
else if (args.length === 2 && args[0] === "--dir" && args[1]) to = resolve(args[1])
else if (args.length) {
  console.error(usage)
  process.exit(args[0] === "--help" ? 0 : 1)
}
const from = fileURLToPath(new URL("../skills", import.meta.url))
cpSync(from, to, { recursive: true })
console.log(`${readdirSync(from).length} Bonesmith skills are in ${to}\nNext, ask your agent: "Use the studio skill. Make a small game where ..."`)
