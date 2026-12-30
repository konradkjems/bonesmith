# Bones: set-up on macOS and Windows, packages for players

## Set up a checkout

Once for each computer (macOS): Xcode's command line tools (`xcode-select --install`), Node 20.14 or newer and `cmake`
(`brew install node cmake`), and the Blood compiler 0.0.26. How to get Blood stands in the `README.md` of the checkout, where Linux is
described, too. `tools/blood --version` tells whether it is there. Ask before you install anything on somebody's computer.

```sh
git clone --branch v0.9.0 --depth 1 https://github.com/spacemandev-git/bones-games-engine.git bones && cd bones
git apply /path/to/studio/bones-0.9.0-macos.patch     # rays on macOS 27, frame generation, sharp sky
sh tools/fetch-native.sh && npm ci && tools/blood pkg fetch
export BONES_STORE=my_name BONES_HEADLESS=1            # your own build store; no windows, no sound
```

A game kept in this repository (`games/NAME`) is copied to `games/NAME` in the checkout, never linked. The patch needs
nothing more unless you want rays (`rays.md`).

### On Windows **(tried: Windows 11, RTX 3070, Blood 0.0.26, Clang 23.1.7)**

Not needed here: Xcode, `cmake`. Needed: Git for Windows, Node 20.14 or newer, and three folders that are only unpacked, not installed. In Git Bash, in a
folder for tools (Bones' `docs/WINDOWS.md` has more; the `tar` must be that of Windows 11, not Git's):

```sh
G=https://github.com; T=/c/Windows/System32/tar.exe; mkdir blood llvm
curl -fLO $G/anomalyco/blood/releases/download/v0.0.26/blood-0.0.26-windows-x86_64.zip && unzip -q blood-*.zip -d blood
curl -fLO $G/Jake-Shadle/xwin/releases/download/0.10.0/xwin-0.10.0-x86_64-pc-windows-msvc.tar.gz && $T -xf xwin-*.tar.gz
curl -fLO $G/llvm/llvm-project/releases/download/llvmorg-23.1.7/clang+llvm-23.1.7-x86_64-pc-windows-msvc.tar.xz && $T -xf clang*.tar.xz -C llvm
./xwin-*/xwin.exe --accept-license splat --output SDK      # accepts Microsoft's licence for its SDK: ask the owner of the computer before you start, nothing builds without it
```

The steps were each tried, not yet as this one block. Blood keeps its cache in `%LOCALAPPDATA%\blood`. Then the checkout, with your own three folders in the first line, written `C:/...`; `BLOOD` and `LLVM` are the
folders that hold `bin`:

```sh
BLOOD=C:/tools/blood LLVM=C:/tools/llvm/clang+llvm-23.1.7-x86_64-pc-windows-msvc SDK=C:/tools/SDK
git clone --branch v0.9.0 --depth 1 https://github.com/spacemandev-git/bones-games-engine.git bones && cd bones
git apply /path/to/studio/bones-0.9.0-macos.patch      # for macOS; on Windows leave it out or in, both were tried
export PATH="$PWD/engine/plat/third_party/sdl3/windows/lib:$(cygpath -u $BLOOD)/bin:$(cygpath -u $LLVM)/bin:$PATH"
export INCLUDE="$SDK/crt/include;$SDK/sdk/include/ucrt;$SDK/sdk/include/um;$SDK/sdk/include/shared"
export LIB="$SDK/crt/lib/x86_64;$SDK/sdk/lib/ucrt/x86_64;$SDK/sdk/lib/um/x86_64"
export LINK="/DELAYLOAD:SDL3.dll delayimp.lib /ALTERNATENAME:bones_graft_ask=abort /ALTERNATENAME:bones_graft_take=abort" MSYS2_ENV_CONV_EXCL=LINK
sh tools/fetch-native.sh && npm ci && tools/blood pkg fetch
export BONES_STORE=my_name BONES_HEADLESS=1
```

- **The patch does not apply ("patch does not apply" for every file)**: it has CRLF line ends. `.gitattributes` here prevents that; clone the studio again.
- **Tests end with `exit 53`**: `SDL3.dll` was not found. Blood starts most tests without a `PATH`, so `PATH` alone is not enough: it takes the `LINK` line.
- **A program built with `-o build/NAME.exe`** needs `SDL3.dll` beside it: `cp engine/plat/third_party/sdl3/windows/lib/SDL3.dll build/`.
- `tools/bones` is started as `node tools/bones`. `check` and `test` work. **`screenshot` and `playtest` do not**: they wait for a game they cannot reach. `go`
  needs the playtest too. Use the bare program and the variables below, with `BONES_SHOT` for a picture and `BONES_SCRIPT` for keys.
- `tools/bones test` stops a test after 30 s. For a longer one use `tools/blood test` with `--timeout`.
- No rays: `fetch-native.sh` brings a library without them, and `tools/build-wgpu-rays.sh` knows only macOS and Linux. The `windows/` folder of this
  repository has the way to a library with rays.
- A version for `pack.sh` needs four numbers, `VERSION=0.1.0.0`, or leave `VERSION` out: with three the program may refuse to start (error 14001). Start the packed program, not
  only the built one, and look for the builder's paths in it as under macOS. Players need Microsoft's Visual C++ runtime; say so on the download page. **(tried)**
- For players: `sh tools/pack.sh my_game "My Game" windows` makes `build/release/my_game/My-Game-windows-x64.zip`, with program, `SDL3.dll`, assets and a README.

### A package for players on macOS **(tried)**

`VERSION=0.1.0 tools/pack.sh my_game "My Game"`. It also makes a browser build and stops when `wasm-ld` is missing. For the desktop alone:
`sed '/^BONES_PACKED=1 tools\/build-web.sh/,$d' tools/pack.sh > tools/pack-desktop.sh`, then
`BONES_WASM_LD=true sh tools/pack-desktop.sh my_game "My Game"`. Unpack the zip in an empty folder outside the checkout, with a space in its path, and
play that: title, save, quit, Continue. Players' saves lie in `~/Library/Application Support/bones/TITLE` and `%APPDATA%\bones\TITLE`.
Before giving it away, look for the builder's own paths: `strings -a "Title.app/Contents/MacOS/NAME" | grep /Users/`. A graphics library built here
brings hundreds. Overwrite them with as many letters (`perl -0pi -e 's{\Q$ENV{HOME}\E}{"x" x length $&}ge' FILE`), then `codesign --force -s -` and zip anew.
Test the unpacked zip with the checkout out of reach: `sandbox-exec -p '(version 1)(allow default)(deny file-read* (subpath "CHECKOUT"))' PROGRAM`.
Without a window and without `BONES_SAVE`, saves go to `bones/game`; with a window to `bones/Title`.

