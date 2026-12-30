# Bones: ray tracing, upscaling, frame generation

## Ray tracing, upscaling and frame generation (macOS, native only)

The studio folder has one patch for Bones v0.9.0: `git apply bones-0.9.0-macos.patch`. It makes rays work on macOS 27,
adds frame generation, and makes the sky in polished surfaces sharp (512 pixels a side for 128, without blocks). Then run `tools/build-wgpu-rays.sh` (Rust, about half a minute) and rebuild the game. **(tried, M3 Pro)**

- **Ask `rhi.has_rays()` first.** Without rays `Rays` does nothing and says nothing: a game that switched its other reflections off for them then has none.
  Test it with `BONES_RAYS=0`. **(tried; it was a real fault)**
- `RaysDesc.reflections` is false by default, and `.Both` alone gives shadows only. For reflections without the dearer shadows:
  `with_mode(..., .Reflections, rays.RaysDesc { shadows: false, reflections: true, mirror_rays: 1 })`. **(tried)**
- **Take `mirror` out of the scene's `sky` line when rays are on.** The mirror of the picture itself wins over the rays wherever it finds something, and
  its reflections tear at the edges. **(tried)**
- Make the rays with `rays.Rays.with_mode(k.frame, mut k.batch, .Both, rays.RaysDesc { mirror_rays: 1 })` after
  `Kit.open`, before models load. Replace `k.show()` by its own steps and call `update` first:
  `for v in k.views() { let c = k.open_view(v)  traced.update(mut k.batch, k.frame, mut c)  k.cast_shadows(mut c)
  k.solids(mut c)  k.clear_things(mut c)  k.close_scene(mut c) }`. Add `Dep { name: "rays" }` to `package.blood`.
- Reflections show on smooth surfaces only (`rough` under 0.35): a polished floor, paint, bare metal, glass.
  Terrain, plants and grass are neither traced nor mirrors: lay a `mesh box` floor with `rough=0.08`.
- Measure before a Mac gets rays by default. A whole hall was far too slow on an M3 Pro at 1920x1080: 80 to 230 ms a picture with rays, 10 to 12 without. **(tried)**
- The sharp sky costs about 0.1 ms of a 5.3 ms picture at 1920x1080 (M3 Pro), some 40 MB of graphics memory, and works with rays off.
  After a cut or a leap of the light it is softer for under a second. How sharp it looks is `rough`: 0.08 is a polished floor, 0.02 nearly a mirror.
- Lamps and bright signs mirrored as hard white discs: lower their glow, here from 12 to 3. **(tried)**
- **A whole mirror without rays, for one flat floor** (RTX 3070 at 1080p: 1.3 ms against 3.6 ms for ray reflections): a second camera (`k.add_camera`, `k.aim`) as deep
  under the floor as the player's is above, its picture (`k.camera_mesh`) hung far off below the ground upside down, and a floor that is a little
  clear (`Blend`, opacity 0.74). Nothing opaque may lie under the floor. `games/night_shift`, `Game.mirrored`, is the whole of it. **(tried)**
- Upscaling is Bones' own: set `k.quality.scale` (0.5 to 1) and `k.desc.taa = true` before `k.begin()`. Values
  written to `k.frame.post` are overwritten by the kit.
- Judge upscaling in frames the game itself draws (`BONES_SHOT`), not with `screenshot --camera`: the free camera
  shows blocky edges that are not in the game.
- **A fast frame time can be a black picture.** A refused shader still "renders". Count `[bones gpu]` lines in the
  log and open the picture before believing a number.
- Make the rays before anything is placed: `Rays.new` stops the game otherwise. Only then are still things drawn one by one;
  a game that makes no rays keeps the merged drawing, also with the ray library in place.
- Compare pictures with rays on and off (`BONES_RAYS=0`). `tools/build-wgpu-rays.sh restore` goes back.
- Run the engine's tests with `BONES_HEADLESS=1 tools/blood test games/gputest --release`. Without it they open windows, and tests
  that count steps fail on a fast screen. All 355 pass with the patch on an M3 Pro.
  On an RTX 3070 one fails, `keep: after a load`, by one level in one pixel: the automatic exposure settles a little differently
  after a load. Bones v0.9.0 without the patch has the same weakness at other brightnesses, so do not chase it in the sky.
- `--env NAME=` works only for names written out in the code as `app.env("NAME")`.

Frame generation (MetalFX, macOS 26 or later):

- `KitDesc { generate: true }`. Without the kit: `frame.generate = true` before `begin`. On a machine that cannot, every
  picture is drawn as before.
- It needs a fast screen. At 120 Hz the game draws 60 pictures and 60 are generated; at 160 Hz, 80 and 80. At 60 Hz nothing
  is generated. Motion gets smoother; controls do not, and every drawn picture is shown half a picture later.
- Cost on an M3 Pro: 3.2 ms a picture at 1920x1080, 7.3 ms at 3440x1440. It pays when a drawn picture costs clearly more than
  that, as with rays. For a light scene draw every picture instead.
- Not with split screen or a parallel camera: those are drawn as before. After a cut the first two or three pictures
  are shown twice. On a background of exactly black, a trailing edge comes half a step late.
- Call `k.frame.cut()` when the camera jumps. Check with `tools/blood test gputest -k "between:" --release` (generated
  against truly drawn pictures) and `tools/test-between.sh` (the order on the screen, no window).

Not there: DLSS, FSR, and frame generation on Windows or Linux.

