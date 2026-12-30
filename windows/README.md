# FSR, DLSS and frame generation on Windows

Patches that let Bones v0.9.0 upscale with AMD's FSR 3.1 or NVIDIA's DLSS Super Resolution, and generate pictures between the drawn ones with AMD's FSR 3.1, and the scripts that measured them.
Tried on one PC: RTX 3070, driver 610.88, Windows 11, Blood 0.0.26. No other card was tried.

No file of the two SDKs is here, and none may be added. Each has its own licence, which you accept yourself.

| File | What |
|---|---|
| `patches/wgpu-native-vulkan-bridge.patch` | For wgpu-native v29.0.1.1 (commit `6aed509`): hands out the Vulkan objects behind it, and asks the driver for the extensions that the upscalers need |
| `patches/bones-upscalers-windows.patch` | For Bones v0.9.0 with this repository's `bones-0.9.0-macos.patch`: one switch for off, FSR and DLSS, and frame generation behind the option that macOS has. All off by default |
| `measure/` | Timing one run at a time, and comparing pictures |

## Build

1. Set Bones up as its `docs/WINDOWS.md` says under "Build on Windows itself". Clone with `core.autocrlf=false`. Apply `bones-0.9.0-macos.patch`, then `bones-upscalers-windows.patch`.
2. Library: clone wgpu-native `v29.0.1.1` with its submodules, apply the bridge patch, then `cargo build --release --locked`. It needs Rust and libclang (`LIBCLANG_PATH`).
   For ray tracing as well, apply Bones' `engine/rhi/native/rays/wgpu-native.patch` first (`git apply --index`), then the bridge with `git apply --3way`.
3. Into `engine/rhi/third_party/wgpu/windows` of Bones: `wgpu_native.lib`, `.dll` and `.dll.lib` to `lib/`; `ffi/wgpu_vulkan.h` (and `wgpu_rays.h`) to `include/webgpu/`;
   the folders `vulkan` and `vk_video` of the [Vulkan-Headers](https://github.com/KhronosGroup/Vulkan-Headers) (used: 1.4.341) to `include/`.
4. FSR: get AMD's FidelityFX SDK 2.4.0. The game loads `amd_fidelityfx_loader_vk.dll`, the upscaler and the frame generation from the folder you name.
5. DLSS: get NVIDIA's [DLSS SDK](https://github.com/NVIDIA/DLSS) (used: 310.9.16), make a GUID for your game, and run
   `sh tools/dlss/build.sh SDK VULKAN PROJECT OUT` in Bones. Then copy the SDK's release `nvngx_dlss.dll`, unchanged, into `OUT`.

In the game: `kit.KitDesc { upscaler: .Dlss, upscaler_files: "folder of the DLLs" }`, and `quality.scale` below 1. Where it cannot run, the game says so once and draws as without it.
It is for the main view; further cameras of the game, such as a mirror, are drawn as before. DLSS takes scales from 0.5 to 1, and one third. `BONES_DLSS_PRESET=K` picks a model, `BONES_DLSS_SAY=1` shows its log, `BONES_FSR_VIEW=1` shows what FSR sees.

## Frame generation

`kit.KitDesc { generate: true, generate_files: "folder of AMD's DLLs" }`, with FSR, DLSS or no upscaler. With FSR as the upscaler its folder is taken when `generate_files` is empty.
The SDK 2.4.0 offers version 3.1.6 for Vulkan on the RTX 3070, and no other. Bones shows the pictures itself: AMD's swap chain is not used.

- It needs a screen faster than 60 Hz. The game then draws some 60 pictures a second. At 120 Hz each stands for two beats: a generated one, then the drawn one. On a 60 Hz screen nothing is generated.
- The drawn picture waits for the generated one, so input is seen later. **How much later, and how even the pictures come in a real window, is not measured yet.**
- The interface is kept out of it and stays sharp. It moves with the drawn pictures only.
- Reflections on the floor are the weak spot: motion is known for the floor, not for what it mirrors. In fast turns they double and smear, clearly at 30 drawn pictures a second and a little at 60. Thin bars get small tears where the ground behind them comes into view.
- While it is on, Bones leaves out `Post.fine_edges`, as it does whenever motion is tracked.
- Vulkan's validation reports `VUID-vkCmdDispatch-OpImageWrite-08795` in AMD's own shader: it writes no alpha, so that of a generated picture means nothing.
- With `BETWEEN_FILES` set to the folder, the test `between` of `games/gputest` runs with it.

Measured without a window, in a scene with ray-traced reflections. Milliseconds of the graphics card for each drawn picture, medians of 300 pictures, two rounds:

| Size | Upscaler | Off | On | Generation alone | Memory of AMD's part |
|---|---|---|---|---|---|
| 1920x1080 | none | 6.3 | 8.3 | 1.7 | 105 MB |
| 1920x1080 | FSR, 0.67 | 4.8 | 6.1 | 1.2 | 61 MB |
| 1920x1080 | DLSS M, 0.5 | 4.8 | 5.9 | 1.1 | 47 MB |
| 3440x1440 | none | 12.1 | 16.6 | 3.8 | 247 MB |
| 3440x1440 | FSR, 0.67 | 8.9 | 11.7 | 2.7 | 141 MB |
| 3440x1440 | DLSS M, 0.5 | 9.2 | 11.6 | 2.4 | 103 MB |

It pays only where the card cannot draw as fast as the screen. Where it can, drawn pictures are better and come sooner.

## What the DLSS licence asks of a game that ships it

A summary of the licence of 14 March 2024, not advice. Read `LICENSE.txt` of the SDK that you use.

- Ship the release DLL only, unchanged and with its signature, inside an application with functions of its own, for NVIDIA cards.
- Never put the SDK under an open-source licence, nor in a repository like this one. The terms of your game must protect it at least as well as NVIDIA's do.
- Tell NVIDIA before a commercial release. NVIDIA has to approve how its marks are used: send samples at least two weeks ahead.
- NVIDIA's attribution and marks on the splash screen, in the about box and in the credits, and the third-party notices of the programming guide.
- NVIDIA may update DLSS over the air, may switch off a faulty integration, and may name you in its marketing. There is an indemnity.
- DLSS tells the driver the project GUID, the name of the program, card, driver, Windows version, sizes and model. We found no switch for that.

## Measure

`measure/measure.ps1` says at its top how it is called. `psnr.mjs`, `crops.mjs`, `pngdiff.mjs` and `shimmer.mjs` compare PNG files (Node, no packages).
What came out on the RTX 3070 in a light scene: neither was faster than drawing at full size at a scale of 0.67. DLSS gave the best picture of those that upscale.
