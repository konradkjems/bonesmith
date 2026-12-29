#!/usr/bin/env python3
"""Measure a sound file, or fit it to a loudness target for a game. Python 3 standard library plus ffmpeg and ffprobe.

    fit_sound.py measure FILE
    fit_sound.py fit FILE OUT --lufs -20 [--peak -1.5] [--loop] [--fade 0.05]
    fit_sound.py selftest

measure  integrated loudness (LUFS, EBU R128), true peak (dBTP), length, and the loop seam: how far the waveform
         jumps from the last sample to the first, against its usual step. Under 2 is a clean seam; more is a click.
         Also the level of the first and last 50 ms against the whole: a fade there is a dip on every repeat.
fit      writes OUT as .wav (16-bit) or .ogg (Vorbis), chosen by OUT's extension. One linear gain, no compression:
         gain = min(target - loudness, ceiling - true peak). A sound held back by its peak lands under the target on
         purpose. --loop crossfades the end into the start first, so the result is --fade seconds shorter.
         Exit code 1 if the result breaks the ceiling, or a loop still clicks.
"""
import argparse, array, math, os, re, subprocess, sys, tempfile

SEAM_LIMIT = 2.0     # seam step / usual step; above this a loop clicks
METER_SECONDS = 2.0  # the loudness meter needs time: a shorter sound is measured as if repeated without a pause
EDGE_SECONDS, EDGE_DIP = 0.05, -6.0  # an end this much quieter than the whole is a fade
LOSSY_MARGIN = 0.4   # dB kept under the ceiling for .ogg, because lossy encoding overshoots peaks


def run(args, data=None):
    r = subprocess.run(args, input=data, capture_output=True)
    if r.returncode:
        sys.exit(f"{args[0]} failed: {r.stderr.decode(errors='replace')[-400:]}")
    return r


def decode(path):
    """-> (float samples interleaved, sample rate, channels)"""
    info = run(["ffprobe", "-v", "error", "-select_streams", "a:0", "-show_entries", "stream=sample_rate,channels",
                "-of", "csv=p=0", path]).stdout.decode().strip().split(",")
    rate, channels = int(info[0]), int(info[1])
    x = array.array("f")
    x.frombytes(run(["ffmpeg", "-v", "error", "-i", path, "-map", "a:0", "-f", "f32le", "-"]).stdout)
    if sys.byteorder == "big":
        x.byteswap()
    if len(x) < 2 * channels:
        sys.exit(f"{path}: no audio")
    return x, rate, channels


def raw(x, rate, channels):
    return ["-f", "f32le", "-ar", str(rate), "-ac", str(channels), "-i", "pipe:0"]


def loudness(x, rate, channels):
    """-> (integrated LUFS, true peak dBTP), by ffmpeg's EBU R128 meter"""
    data = x.tobytes() if sys.byteorder == "little" else array.array("f", x).tobytes()
    seconds = len(x) / channels / rate
    data *= max(1, math.ceil(METER_SECONDS / seconds))
    err = run(["ffmpeg", "-hide_banner", "-nostats", *raw(x, rate, channels), "-af", "ebur128=peak=true",
               "-f", "null", "-"], data).stderr.decode(errors="replace")
    tail = err[err.rfind("Summary:"):]
    number = lambda pattern: float((re.search(pattern, tail) or [0, "-inf"])[1])
    return number(r"I:\s*(-?[\d.]+|-inf) LUFS"), number(r"Peak:\s*(-?[\d.]+|-inf) dBFS")


def seam(x, channels):
    """-> (largest jump from last sample to first, the usual step: the 99.9th percentile of sample-to-sample steps)"""
    jump = max(abs(x[c] - x[len(x) - channels + c]) for c in range(channels))
    stride = max(1, len(x) // 2_000_000)  # shortcut: long files are sampled, read every step if a seam is misjudged
    steps = sorted(abs(x[i + channels] - x[i]) for i in range(0, len(x) - channels, stride))
    return jump, steps[int(len(steps) * 0.999)]


def level(x):
    return 10 * math.log10(max(1e-12, sum(v * v for v in x) / len(x)))


def measure(path):
    x, rate, channels = decode(path)
    lufs, peak = loudness(x, rate, channels)
    jump, usual = seam(x, channels)
    ratio = jump / usual if usual else 0.0
    edge, whole = min(len(x) // 2, int(EDGE_SECONDS * rate) * channels), level(x[::max(1, len(x) // 2_000_000)])
    return {"lufs": lufs, "peak": peak, "seconds": len(x) / channels / rate, "rate": rate, "channels": channels,
            "jump": jump, "ratio": ratio, "first": level(x[:edge]) - whole, "last": level(x[len(x) - edge:]) - whole}


def show(path, m):
    verdict = "ok" if m["ratio"] < SEAM_LIMIT else "CLICK if looped"
    print(f"{path}\n  loudness   {m['lufs']:.1f} LUFS\n  true peak  {m['peak']:.1f} dBTP\n"
          f"  length     {m['seconds']:.3f} s, {m['rate']} Hz, {m['channels']} ch\n"
          f"  loop seam  step {m['jump'] * 100:.2f} % of full scale, {m['ratio']:.1f} x the usual step ({verdict})\n"
          f"  loop ends  first 50 ms {m['first']:+.1f} dB, last 50 ms {m['last']:+.1f} dB against the whole"
          + (" (FADED: a dip on every repeat if looped)" if min(m["first"], m["last"]) < EDGE_DIP else ""))


def crossfade(x, rate, channels, seconds):
    """The end is faded into the start (equal power, for noise-like beds), so the last sample runs on into the first."""
    n = int(seconds * rate) * channels
    if n < channels or 2 * n > len(x):
        sys.exit("--fade does not fit this file")
    out = x[:len(x) - n]
    frames = n // channels
    for i in range(n):
        t = (i // channels) / frames * math.pi / 2
        out[i] = x[len(x) - n + i] * math.cos(t) + x[i] * math.sin(t)
    return out


def fit(src, dst, target, ceiling, loop=False, fade=0.05):
    kind = os.path.splitext(dst)[1].lower()
    if kind not in (".wav", ".ogg"):
        sys.exit("OUT must end in .wav or .ogg (MP3 pads both ends: a gap in a loop, a delay in a click)")
    if os.path.exists(dst) and os.path.samefile(src, dst):
        sys.exit("OUT is FILE: keep the take, write the fitted copy elsewhere")
    x, rate, channels = decode(src)
    if loop:
        x = crossfade(x, rate, channels, fade)
    lufs, peak = loudness(x, rate, channels)
    if lufs <= -70 or peak == float("-inf"):
        sys.exit(f"{src}: silent, nothing to fit")
    room = ceiling - (LOSSY_MARGIN if kind == ".ogg" else 0) - peak
    gain = min(target - lufs, room)
    if kind == ".wav":
        codec = ["-c:a", "pcm_s16le"]
    elif b" libvorbis " in run(["ffmpeg", "-hide_banner", "-encoders"]).stdout:
        codec = ["-c:a", "libvorbis", "-q:a", "5"]
    else:  # ffmpeg's own Vorbis encoder: stereo only, and it needs a bitrate
        codec = ["-c:a", "vorbis", "-strict", "experimental", "-ac", "2", "-b:a", "160k"]
        print("  note: no libvorbis in this ffmpeg; using its built-in Vorbis encoder (stereo, lower quality)")
    data = x.tobytes() if sys.byteorder == "little" else array.array("f", x).tobytes()
    os.makedirs(os.path.dirname(os.path.abspath(dst)), exist_ok=True)
    run(["ffmpeg", "-y", "-v", "error", *raw(x, rate, channels), "-af", f"volume={gain:.3f}dB", *codec,
         "-map_metadata", "-1", dst], data)
    m = measure(dst)
    show(dst, m)
    print(f"  gain       {gain:+.1f} dB" + (f", held by the peak ceiling: {target - m['lufs']:.1f} LU under the target"
                                           if room < target - lufs else ""))
    problems = [p for p, bad in ((f"true peak over {ceiling} dBTP", m["peak"] > ceiling + 0.05),
                                 ("the loop still clicks", loop and m["ratio"] >= SEAM_LIMIT)) if bad]
    if loop and min(m["first"], m["last"]) < EDGE_DIP:
        print("  note: an end is faded. A crossfade does not mend that: trim the fade off first, or pick another take")
    for p in problems:
        print("  FAIL " + p)
    return m, not problems


def selftest():
    with tempfile.TemporaryDirectory() as tmp:
        def synth(name, source):
            path = os.path.join(tmp, name)
            run(["ffmpeg", "-y", "-v", "error", "-f", "lavfi", "-i", source, path])
            return path
        # 440.37 Hz over 3 s does not end where it starts: a seam step
        tone = synth("tone.wav", "sine=frequency=440.37:sample_rate=44100:duration=3,volume=-6dB")
        before = measure(tone)
        show(tone, before)
        assert before["ratio"] >= SEAM_LIMIT, "the test tone should click at its seam"
        for out in ("fit.wav", "fit.ogg"):
            m, ok = fit(tone, os.path.join(tmp, out), -20, -1.5)
            assert ok and abs(m["lufs"] + 20) <= 1, f"{out}: {m['lufs']} LUFS, wanted -20 within 1 LU"
            assert m["peak"] <= -1.5, f"{out}: peak {m['peak']}"
        for out in ("loop.wav", "loop.ogg"):
            m, ok = fit(tone, os.path.join(tmp, out), -20, -1.5, loop=True)
            assert ok and abs(m["lufs"] + 20) <= 1 and m["ratio"] < SEAM_LIMIT, f"{out}: seam {m['ratio']}"
            assert abs(m["seconds"] - 2.95) < 0.01, f"{out}: {m['seconds']} s, wanted 2.95"
        click = synth("click.wav", "sine=frequency=1000:sample_rate=44100:duration=0.2")  # shorter than the meter needs
        m, ok = fit(click, os.path.join(tmp, "click-fit.wav"), -24, -1.5)
        assert ok and abs(m["lufs"] + 24) <= 1, f"short sound: {m['lufs']} LUFS"
        loud = synth("noise.wav", "anoisesrc=color=pink:sample_rate=44100:duration=3:seed=1")  # peaks far above its loudness
        m, ok = fit(loud, os.path.join(tmp, "noise-fit.wav"), -6, -1.5)
        assert ok and m["peak"] <= -1.5 and m["lufs"] < -6, "the peak ceiling should win over the target"
        faded = synth("faded.wav", "anoisesrc=color=pink:sample_rate=44100:duration=3:seed=1,"
                                   "afade=t=in:d=0.3,afade=t=out:st=2.7:d=0.3")
        m = measure(faded)
        assert m["first"] < EDGE_DIP and m["last"] < EDGE_DIP and before["first"] > EDGE_DIP, "a faded end should show"
    print("selftest ok")


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    sub = ap.add_subparsers(dest="cmd", required=True)
    sub.add_parser("measure").add_argument("file")
    f = sub.add_parser("fit")
    f.add_argument("file")
    f.add_argument("out")
    f.add_argument("--lufs", type=float, required=True, help="loudness target of the sound's bus")
    f.add_argument("--peak", type=float, default=-1.5, help="true-peak ceiling in dBTP")
    f.add_argument("--loop", action="store_true", help="crossfade the end into the start")
    f.add_argument("--fade", type=float, default=0.05, help="crossfade length in seconds")
    sub.add_parser("selftest")
    a = ap.parse_args()
    if a.cmd == "measure":
        show(a.file, measure(a.file))
    elif a.cmd == "fit":
        sys.exit(0 if fit(a.file, a.out, a.lufs, a.peak, a.loop, a.fade)[1] else 1)
    else:
        selftest()


if __name__ == "__main__":
    main()
