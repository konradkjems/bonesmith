// Pictures of a .glb in Bones' own light, without `tools/bones screenshot` (which hangs on Windows).
// From the Bones checkout: node view_model.mjs MODEL.glb [--size 1200x900] [--look fair] [NAME=azimuth,height,distance[,x,y,z] ...]
// Writes build/view_NAME.png. Azimuth in degrees: 0 looks from +X, 90 from +Z; x,y,z is the point looked at. Needs no window, plays no sound.
import { execFileSync } from 'node:child_process'
import { copyFileSync, existsSync, mkdirSync, readFileSync, writeFileSync, rmSync } from 'node:fs'

const args = process.argv.slice(2), opt = (n, d) => { const i = args.indexOf('--' + n); return i < 0 ? d : args.splice(i, 2)[1] }
const size = opt('size', '1200x900'), look = opt('look', 'fair'), [glb, ...given] = args
if (!glb || !existsSync('tools/blood')) { console.error('usage, from the Bones checkout: node view_model.mjs MODEL.glb [NAME=azimuth,height,distance[,x,y,z] ...]'); process.exit(1) }

// Middle and reach of the model, from the corners written in the file
const file = readFileSync(glb), json = JSON.parse(file.subarray(20, 20 + file.readUInt32LE(12)).toString())
const lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9]
const walk = (id, at) => {
  const n = json.nodes[id], t = n.translation ?? [0, 0, 0], p = at.map((v, i) => v + t[i])
  if (n.mesh != null) for (const q of json.meshes[n.mesh].primitives) { const a = json.accessors[q.attributes.POSITION]; for (let i = 0; i < 3; i++) { lo[i] = Math.min(lo[i], a.min[i] + p[i]); hi[i] = Math.max(hi[i], a.max[i] + p[i]) } }
  for (const c of n.children ?? []) walk(c, p)
}
for (const id of json.scenes[json.scene ?? 0].nodes) walk(id, [0, 0, 0])
const mid = lo.map((v, i) => (v + hi[i]) / 2), reach = Math.hypot(...hi.map((v, i) => v - lo[i]))
const shots = given.length ? given : ['front=35,1.1', 'left=145,1.1', 'back=215,1.1', 'right=325,1.1'].map(s => { const [n, v] = s.split('='), [az, h] = v.split(','); return `${n}=${az},${mid[1] + h * reach * .4},${reach * 1.5}` })

const dir = 'games/model_view', env = { ...process.env, BONES_HEADLESS: '1' }
const sh = (cmd, a, more) => execFileSync(cmd, a, { env: { ...env, ...more }, stdio: ['ignore', 'pipe', 'inherit'], timeout: 600000 })
if (!existsSync(dir)) {
  sh(process.execPath, ['tools/bones', 'new', 'model_view', '--kind', 'third', '--empty', '--idea', 'shows one model'])
  writeFileSync(`${dir}/model_view.blood`, `/// Shows one model in the engine's light. CAM="eyeX,eyeY,eyeZ,atX,atY,atZ" places the camera.
namespace model_view

pub struct Game { pub k: kit.Kit, level: kit.Level }

pub fn init() -> Game needs { rhi.Host, plat.Plat } {
    let k = kit.Kit.open(kit.KitDesc { title: "Model view", assets: "games/model_view/assets", camera: "fly speed 6" })
    k.menu = .Play
    k.ready()
    let level = kit.Level.open(k, "world")
    Game { k, level }
}
pub fn frame(mut g: Game) needs { rhi.Host, plat.Plat, std.tasks.Tasks } {
    if !g.k.begin() { return }
    let _ = g.level.follow(mut g.k)
    if g.level.ready { while g.k.tick() { g.level.step(mut g.k, math.Vec3.ZERO) } }
    let n = [std.num.parse_f32(p) ?? 0.0 for p in (app.env("CAM") ?? "2,1.5,2,0,0.5,0").split(",")]
    g.k.view = seq.View.look(math.Vec3 { x: n[0], y: n[1], z: n[2] }, math.Vec3 { x: n[3], y: n[4], z: n[5] }, 0.62)
    if !g.k.drawing() { return }
    g.level.draw(mut g.k)
    g.k.show()
}
`)
}
mkdirSync(`${dir}/assets`, { recursive: true })
copyFileSync(glb, `${dir}/assets/model.glb`)
// A box stands on its base, so the floor hangs one thickness lower. yaw=180 undoes the half turn of imported models.
writeFileSync(`${dir}/assets/world.scene`, `entity air\n  sky look=${look}\nentity floor\n  mesh box size=30,1,30 offset=0,-1,0 color=#77756f\nentity model at=0,0,0 yaw=180\n  model file=model.glb\n`)
// Windows looks for the library beside the program
if (process.platform === 'win32') { mkdirSync('build', { recursive: true }); copyFileSync('engine/plat/third_party/sdl3/windows/lib/SDL3.dll', 'build/SDL3.dll') }
const bin = 'build/model_view' + (process.platform === 'win32' ? '.exe' : '')
sh(process.platform === 'win32' ? 'sh' : 'tools/blood', [...(process.platform === 'win32' ? ['tools/blood'] : []), 'build', 'model_view.main', '--release', '-o', bin])
for (const s of shots) {
  const [name, v] = s.split('='), [az, h, d, x = mid[0], y = mid[1], z = mid[2]] = v.split(',').map(Number), a = az * Math.PI / 180, out = `build/view_${name}.png`
  rmSync(out, { force: true })
  sh(bin, [], { BONES_FRAMES: '40', BONES_SIZE: size, BONES_SHOT: out, CAM: [x + d * Math.cos(a), h, z + d * Math.sin(a), x, y, z].join(',') })
  console.log(existsSync(out) ? out : `${name}: no picture`)
}
