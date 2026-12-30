// node check_keys.mjs out/PLAY.md : faults in a timed key list (lines "frame kind code x y"; kind 1 down, 2 up).
// Taps under 6 frames (Enter and Escape aside) mean that the advice flickers and the driver flickers with it.
import { readFileSync } from "node:fs"

const rows = [...readFileSync(process.argv[2], "utf8").matchAll(/^\s*(\d+)\s+([12])\s+(\d+)(?:\s+-?[\d.]+){0,2}\s*$/gm)].map(m => m.slice(1).map(Number))
const faults = [], down = new Map()
let last = 0
for (const [frame, kind, code] of rows) {
  if (frame < last) faults.push(`frame ${frame} stands after frame ${last}`)
  last = Math.max(last, frame)
  if (kind === 1) down.set(code, frame)
  else if (!down.has(code)) faults.push(`frame ${frame}: key ${code} goes up without having gone down`)
  else {
    if (code !== 40 && code !== 41 && frame - down.get(code) < 6) faults.push(`frame ${frame}: key ${code} held for ${frame - down.get(code)} frames`)
    down.delete(code)
  }
}
if (!rows.length) faults.push("no key list found")
console.log(faults.length ? `${faults.length} faults in ${rows.length} lines\n${faults.slice(0, 10).join("\n")}` : `ok: ${rows.length} lines`)
process.exit(faults.length ? 1 : 0)
