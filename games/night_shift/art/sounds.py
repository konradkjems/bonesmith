#!/usr/bin/env python3
"""The list of recorded-like sounds of Night Shift: what each is built from, and how loud. Writes ../assets/sounds/*.
Needs earshot 1.0 (MIT; renders new takes from models of public-domain recordings) and ffmpeg. Run in this folder: python3 sounds.py [name ...]"""
import json, os, subprocess, sys, tempfile
FIT = os.environ.get("FIT_SOUND", "../../../../studio/skills/studio-sound/scripts/fit_sound.py")
def s(sound, **k): return {"sound": sound, **k}
def air(color, dur, **k): return {"source": "noise", "color": color, "dur": dur, **k}
WOOD = [s("land/wood", pitch=-3, lowpass=3500), s("hit/wood", pitch=-6, gain=-5, lowpass=2500)]
# name: (takes, LUFS, loop, space, layers)
LIST = {
    # The forks go under and take the weight: steel on wood, then the pump.
    "lift": (3, -23, False, "room", [s("knock/hollow", pitch=-7), s("metal/drop", pitch=-6, cut=[0, 0.35], decay=0.15, lowpass=2600, gain=-9), s("skateboard/roll", pitch=-4, cut=[1.0, 1.6], at=0.1, lowpass=1300, gain=-15, fade_in=0.05, fade_out=0.1), s("switch/industrial", pitch=-3, cut=[0, 0.4], decay=0.12, at=0.72, gain=-10, lowpass=2500)]),
    "set_boxes": (3, -22, False, "room", WOOD + [s("drop/sack", gain=-6, at=0.03, lowpass=1800)]),
    "set_mail": (2, -23, False, "room", [s("drop/sack", pitch=-2), s("cloth/rustle", at=0.05, gain=-12), s("hit/wood", pitch=-7, gain=-9, lowpass=1600)]),
    "set_drums": (3, -22, False, "hall", WOOD + [s("metal/drop", pitch=-10, cut=[0, 0.8], decay=0.35, gain=-6, at=0.02, lowpass=3000), s("saucepan/hit", pitch=-14, gain=-10, at=0.06, lowpass=1500)]),
    "set_glass": (3, -23, False, "room", WOOD + [s("glass/tap", gain=-9, at=0.06, scatter={"rate": 16, "rate_to": 4, "dur": 0.5, "pitch": 3, "gain": 8})]),
    "set_cool": (2, -22, False, "room", WOOD + [s("microwave/close", pitch=-7, gain=-5, at=0.02)]),
    # Over the rollers into the hold.
    "rolls": (2, -26, False, "room", [s("skateboard/roll", pitch=-6, cut=[1.0, 2.3], lowpass=2400, fade_in=0.12, fade_out=0.4), s("land/wood", pitch=-5, at=1.55, gain=-6, lowpass=1800)]),
    "bump": (3, -21, False, "room", [s("heavy_drop/floor", pitch=-3, cut=[0, 0.8], decay=0.35, lowpass=1700), s("hit/wood", pitch=-7, gain=-7, lowpass=1500)]),
    "crash": (3, -24, False, "room", [s("heavy_drop/floor", pitch=-5, cut=[0, 0.9], decay=0.4, lowpass=1500), s("car_door/slam", pitch=-8, lowpass=1600, gain=-4, fade_in=0.006), s("metal/drop", pitch=-8, gain=-10, at=0.04, lowpass=2000)]),
    "broken_glass": (2, -18, False, "hall", [s("break/glass"), s("break/crate", gain=-6)]),
    "broken": (2, -20, False, "hall", [s("land/wood", pitch=-5), s("break/crate", pitch=-4, gain=-4, at=0.02, fade_in=0.012, lowpass=3200)]),
    "horn": (1, -17, False, "hall", [s("car_horn/honk", pitch=3, lowpass=5000)]),
    "radio": (3, -33, False, "dry", [s("switch/small", pitch=-2, lowpass=2500, highpass=400), air("pink", 0.22, at=0.05, highpass=900, lowpass=3200, gain=-9, fade_in=0.01, fade_out=0.08), s("switch/small", pitch=-5, at=0.3, gain=-5, lowpass=2500, highpass=400)]),
    "loaded": (1, -38, False, "room", [s("bell/desk", pitch=-20, cut=[0, 1.0], decay=0.3, lowpass=650, fade_in=0.035)]),
    "scratched": (1, -23, False, "room", [s("bell/desk", pitch=-12, cut=[0, 0.7], decay=0.18, lowpass=1200), s("metal/drop", pitch=-9, cut=[0, 0.5], decay=0.2, gain=-8, at=0.12, lowpass=1500)]),
    "wrong": (2, -22, False, "room", [s("error/knock", lowpass=3000)]),
    # A bay is full: the loading bell twice, the second higher.
    "full": (1, -37, False, "hall", [s("bell/desk", pitch=-20, cut=[0, 0.9], decay=0.3, lowpass=650, fade_in=0.035), s("bell/desk", pitch=-15, cut=[0, 1.3], decay=0.45, at=0.34, lowpass=750, fade_in=0.035)]),
    # The signs over the bays: twenty seconds left, and too late.
    "hurry": (1, -28, False, "hall", [s("countdown/beep", pitch=-3 if i % 2 else -7, lowpass=1600, fade_in=0.01, at=0.3 * i) for i in range(4)]),
    "late": (1, -25, False, "hall", [s("bell/desk", pitch=-15, cut=[0, 0.9], decay=0.25, lowpass=1500), s("bell/desk", pitch=-20, cut=[0, 1.6], decay=0.5, at=0.45, lowpass=1500)]),
    "beep": (1, -33, False, "room", [s("countdown/beep", pitch=-12, lowpass=800, fade_in=0.03)]),
    "dark": (1, -18, False, "hall", [s("switch/industrial", cut=[0, 1.2], decay=0.4)]),
    "gate": (2, -26, False, "hall", [s("garage_door/open", cut=[1.0, 2.6], lowpass=2500, fade_in=0.1, fade_out=0.5), s("cloth/flag", at=0.9, gain=-8, pitch=-5)]),
    "polisher": (1, -26, True, "dry", [s("vacuum/cleaner", pitch=-5, cut=[1.0, 4.0], lowpass=900, fade_in=0.05)]),
    "bed_hall": (1, -36, True, "hall", [s("fridge/hum", pitch=-3, lowpass=700), air("brown", 20, lowpass=300, gain=-6), air("pink", 20, lowpass=1500, gain=-24)]),
    # The electric motor of the truck at middling speed; the game bends its pitch.
    "motor": (1, -28, True, "dry", [s("vacuum/cleaner", pitch=-12, dur=16, lowpass=650, highpass=70), air("brown", 16, lowpass=300, gain=-10)]),
    "bed_night": (1, -31, True, "dry", [s("wind/open", pitch=-4, lowpass=1200, dur=20), air("brown", 20, lowpass=110, gain=-6)]),
    "morning": (1, -33, True, "dry", [s("forest/morning", dur=45, lowpass=2000), air("pink", 45, lowpass=600, gain=-20)]),
}
def run(*a): return subprocess.run(a, capture_output=True, text=True)
PLAIN = ("bed_night", "bed_hall")
out = "../assets/sounds"; os.makedirs(out, exist_ok=True)
for name in sys.argv[1:] or LIST:
    takes, lufs, loop, space, layers = LIST[name]
    for t in range(takes):
        # Another take is another seed in every layer.
        recipe = {"name": name, "says": name.replace("_", " "), "space": space, "kind": "ambience" if loop else "event", "layers": [{"seed": t, **l} if "sound" in l else l for l in layers]}
        with tempfile.TemporaryDirectory() as d:
            open(d + "/r.json", "w").write(json.dumps(recipe))
            a = run("earshot", "make", "--recipe", d + "/r.json", "-o", d + "/a.wav")
            if not os.path.exists(d + "/a.wav"): sys.exit(f"{name}: {a.stdout}{a.stderr}")
            if not loop: run("ffmpeg", "-y", "-i", d + "/a.wav", "-ac", "1", d + "/b.wav")   # placed in the hall: one channel
            else:                                                                             # its soft ends would dip on every repeat, and its layers end one by one
                long = float(run("ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", d + "/a.wav").stdout)
                run("ffmpeg", "-y", "-ss", str(4.0 if name == "motor" else min(1.0, long / 10)), "-to", str(12.5 if name == "motor" else min(44.0 if name == "morning" else 19.0, long - 0.8)), "-i", d + "/a.wav", *(["-ar", "16000"] if name in PLAIN else []), d + "/b.wav")
            # Deep noise clicks at the seam as Ogg: WAV, and few samples a second, which it does not need.
            file = f"{out}/{name}.{'wav' if name in PLAIN else 'ogg'}" if loop else f"{out}/{name}{t + 1}.wav"
            f = run(sys.executable, FIT, "fit", d + "/b.wav", file, "--lufs", str(lufs), "--peak", "-1.5", *(["--loop", "--fade", "0.4" if name == "polisher" else "1.5"] if loop else []))
            print(name, t + 1, "|", (a.stdout.strip().splitlines() or ["?"])[0][-80:], "|", (f.stdout + f.stderr).strip().replace("\n", " ")[-170:], flush=True)
