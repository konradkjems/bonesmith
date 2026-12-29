#!/usr/bin/env python3
"""Measure two pictures instead of describing them. Python 3 standard library only.

  evidence.py diff A.png B.png [--threshold 2]   share of pixels that differ, and where
  evidence.py iou  A.png B.png [--threshold 16]  overlap of two silhouettes on a flat background
  evidence.py selftest                           builds tiny PNGs in memory and checks known answers

Reads 8-bit RGB and RGBA PNG, non-interlaced. Both pictures must have the same size.
Exit 0 = measured, 2 = could not measure. The numbers are for you to judge; nothing passes by itself.
"""
import argparse
import struct
import sys
import zlib

SIGNATURE = b"\x89PNG\r\n\x1a\n"


def decode_png(data):
    """Returns (width, height, channels, rows); rows is a list of bytearrays."""
    if data[:8] != SIGNATURE:
        raise ValueError("not a PNG file")
    pos, header, packed = 8, None, []
    while pos + 8 <= len(data):
        length, kind = struct.unpack(">I4s", data[pos:pos + 8])
        body = data[pos + 8:pos + 8 + length]
        pos += 12 + length  # length, type, body, CRC
        if kind == b"IHDR":
            header = struct.unpack(">IIBBBBB", body)
        elif kind == b"IDAT":
            packed.append(body)
        elif kind == b"IEND":
            break
    if header is None:
        raise ValueError("no IHDR chunk")
    width, height, depth, colour, _, _, interlace = header
    if depth != 8 or colour not in (2, 6) or interlace != 0:
        raise ValueError(f"only 8-bit RGB or RGBA, non-interlaced (got depth {depth}, colour type {colour}, interlace {interlace})")
    n = 3 if colour == 2 else 4
    stride = width * n
    raw = zlib.decompress(b"".join(packed))
    if len(raw) != height * (stride + 1):
        raise ValueError("pixel data has the wrong length")
    rows, prev, at = [], bytearray(stride), 0
    for _ in range(height):
        kind = raw[at]
        cur = bytearray(raw[at + 1:at + 1 + stride])
        at += stride + 1
        if kind == 1:    # Sub
            for i in range(n, stride):
                cur[i] = (cur[i] + cur[i - n]) & 255
        elif kind == 2:  # Up
            for i in range(stride):
                cur[i] = (cur[i] + prev[i]) & 255
        elif kind == 3:  # Average
            for i in range(stride):
                left = cur[i - n] if i >= n else 0
                cur[i] = (cur[i] + ((left + prev[i]) >> 1)) & 255
        elif kind == 4:  # Paeth
            for i in range(stride):
                a = cur[i - n] if i >= n else 0
                b = prev[i]
                c = prev[i - n] if i >= n else 0
                pa, pb, pc = abs(b - c), abs(a - c), abs(a + b - 2 * c)
                cur[i] = (cur[i] + (a if pa <= pb and pa <= pc else b if pb <= pc else c)) & 255
        elif kind != 0:
            raise ValueError(f"unknown row filter {kind}")
        rows.append(cur)
        prev = cur
    return width, height, n, rows


def same_size(a, b):
    if a[:2] != b[:2]:
        raise ValueError(f"sizes differ: {a[0]}x{a[1]} and {b[0]}x{b[1]}. Render both at one size from one camera.")


def diff(a, b, threshold=2):
    """Pixels where any channel differs by more than threshold. Alpha counts only when both pictures have it."""
    same_size(a, b)
    w, h, na, rows_a = a
    nb, rows_b = b[2], b[3]
    n = min(na, nb)
    changed = total = 0
    x0, y0, x1, y1 = w, h, -1, -1
    for y in range(h):
        ra, rb = rows_a[y], rows_b[y]
        if na == nb and ra == rb:
            continue
        for x in range(w):
            pa, pb = ra[x * na:x * na + n], rb[x * nb:x * nb + n]
            if pa == pb:
                continue
            d = [abs(p - q) for p, q in zip(pa, pb)]
            total += sum(d)
            if max(d) > threshold:
                changed += 1
                x0, x1 = min(x0, x), max(x1, x)
                y0, y1 = min(y0, y), max(y1, y)
    return {
        "pixels": w * h, "changed": changed, "share": changed / (w * h),
        "mean": total / (w * h * n),
        "box": (x0, y0, x1, y1) if changed else None,
    }


def silhouette(image, threshold):
    """One bytes per row: 1 where the pixel is further than threshold from the top-left corner's colour."""
    w, _, n, rows = image
    bg = bytes(rows[0][:n])
    blank, flat = bytes(w), bg * w
    out = []
    for row in rows:
        if row == flat:
            out.append(blank)
            continue
        out.append(bytes(
            1 if max(abs(row[i + k] - bg[k]) for k in range(n)) > threshold else 0
            for i in range(0, w * n, n)))
    return out


def iou(a, b, threshold=16):
    same_size(a, b)
    ma, mb = silhouette(a, threshold), silhouette(b, threshold)
    both = either = in_a = in_b = 0
    for ra, rb in zip(ma, mb):
        ca, cb = sum(ra), sum(rb)
        in_a += ca
        in_b += cb
        if ca and cb:
            both += sum(p & q for p, q in zip(ra, rb))
            either += sum(p | q for p, q in zip(ra, rb))
        else:
            either += ca + cb
    if either == 0:
        raise ValueError("no silhouette in either picture: everything matches the corner colour")
    pixels = a[0] * a[1]
    return {"iou": both / either, "cover_a": in_a / pixels, "cover_b": in_b / pixels}


# ---------------------------------------------------------------- self-check

def encode_png(width, height, n, pixel):
    """Test helper. pixel(x, y) -> tuple of n values. Rows cycle through all five filters, so the decoder meets each."""
    def chunk(kind, body):
        return struct.pack(">I", len(body)) + kind + body + struct.pack(">I", zlib.crc32(kind + body))

    stride, prev, raw = width * n, bytearray(width * n), bytearray()
    for y in range(height):
        cur = bytearray(v for x in range(width) for v in pixel(x, y))
        kind = y % 5
        raw.append(kind)
        for i in range(stride):
            a = cur[i - n] if i >= n else 0
            b = prev[i]
            c = prev[i - n] if i >= n else 0
            pa, pb, pc = abs(b - c), abs(a - c), abs(a + b - 2 * c)
            guess = (0, a, b, (a + b) >> 1, a if pa <= pb and pa <= pc else b if pb <= pc else c)[kind]
            raw.append((cur[i] - guess) & 255)
        prev = cur
    head = struct.pack(">IIBBBBB", width, height, 8, 2 if n == 3 else 6, 0, 0, 0)
    return SIGNATURE + chunk(b"IHDR", head) + chunk(b"IDAT", zlib.compress(bytes(raw))) + chunk(b"IEND", b"")


def selftest():
    def noisy(x, y):
        return ((x * 37 + y * 11) % 256, (x * 5 + y * 71) % 256, (x * y * 3) % 256)

    # The decoder returns what the encoder was given, through every row filter, RGB and RGBA.
    w, h, n, rows = decode_png(encode_png(9, 11, 3, noisy))
    assert (w, h, n) == (9, 11, 3)
    assert all(tuple(rows[y][x * 3:x * 3 + 3]) == noisy(x, y) for y in range(11) for x in range(9))
    rgba = decode_png(encode_png(9, 11, 4, lambda x, y: noisy(x, y) + (255 - x,)))
    assert all(tuple(rgba[3][y][x * 4:x * 4 + 4]) == noisy(x, y) + (255 - x,) for y in range(11) for x in range(9))

    def box(x0, y0, x1, y1, colour=(200, 40, 40), bg=(10, 10, 10)):
        return decode_png(encode_png(10, 10, 3, lambda x, y: colour if x0 <= x < x1 and y0 <= y < y1 else bg))

    plain, patch = box(0, 0, 0, 0), box(2, 3, 5, 5)                 # 3 x 2 patch on 100 pixels
    r = diff(plain, plain)
    assert r["changed"] == 0 and r["box"] is None and r["mean"] == 0
    r = diff(plain, patch)
    assert r["changed"] == 6 and abs(r["share"] - 0.06) < 1e-12 and r["box"] == (2, 3, 4, 4), r
    assert abs(r["mean"] - 6 * (190 + 30 + 30) / 300) < 1e-9, r
    # A change of exactly the threshold does not count; one step more does.
    assert diff(plain, box(0, 0, 10, 10, colour=(12, 12, 12)))["changed"] == 0
    assert diff(plain, box(0, 0, 10, 10, colour=(13, 10, 10)))["changed"] == 100
    # RGB against RGBA compares the colour only.
    assert diff(patch, decode_png(encode_png(10, 10, 4, lambda x, y: ((200, 40, 40) if 2 <= x < 5 and 3 <= y < 5 else (10, 10, 10)) + (7,))))["changed"] == 0

    a, b = box(1, 1, 5, 5), box(3, 1, 7, 5)                         # 16 px each, 8 shared, 24 in all
    r = iou(a, b)
    assert abs(r["iou"] - 8 / 24) < 1e-12 and r["cover_a"] == 0.16 and r["cover_b"] == 0.16, r
    assert iou(a, a)["iou"] == 1.0
    assert iou(a, box(6, 6, 9, 9))["iou"] == 0.0
    # The silhouette is "not the corner colour", so a white background works like a black one.
    assert abs(iou(box(1, 1, 5, 5, bg=(255, 255, 255)), b)["iou"] - 8 / 24) < 1e-12

    for bad, why in ((lambda: diff(plain, decode_png(encode_png(9, 10, 3, noisy))), "sizes differ"),
                     (lambda: iou(plain, plain), "no silhouette"),
                     (lambda: decode_png(b"GIF89a"), "not a PNG")):
        try:
            bad()
        except ValueError as e:
            assert why in str(e), e
        else:
            raise AssertionError(f"expected an error: {why}")
    print("selftest ok")


def main(argv=None):
    p = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    sub = p.add_subparsers(dest="command", required=True)
    for name, default, what in (("diff", 2, "a channel must differ by more than this to count (0-255)"),
                                ("iou", 16, "distance from the corner colour that counts as the object (0-255)")):
        s = sub.add_parser(name)
        s.add_argument("a")
        s.add_argument("b")
        s.add_argument("--threshold", type=int, default=default, help=f"{what}; default {default}")
    sub.add_parser("selftest")
    args = p.parse_args(argv)
    if args.command == "selftest":
        selftest()
        return 0
    try:
        images = []
        for path in (args.a, args.b):
            with open(path, "rb") as f:
                images.append(decode_png(f.read()))
        if args.command == "diff":
            r = diff(*images, args.threshold)
            print(f"changed  {100 * r['share']:.2f}% of pixels ({r['changed']} of {r['pixels']}) differ by more than {args.threshold}/255")
            print(f"mean     {r['mean']:.2f}/255 absolute difference per channel")
            if r["box"]:
                x0, y0, x1, y1 = r["box"]
                print(f"box      x {x0}..{x1}, y {y0}..{y1} ({x1 - x0 + 1} x {y1 - y0 + 1} px)")
            else:
                print("box      none")
        else:
            r = iou(*images, args.threshold)
            print(f"iou      {r['iou']:.3f} (distance {1 - r['iou']:.3f})")
            print(f"cover    A {100 * r['cover_a']:.1f}%, B {100 * r['cover_b']:.1f}% of the picture; near 0% or 100% means the corner is not the background")
    except (OSError, ValueError, zlib.error) as e:
        print(f"evidence: {e}", file=sys.stderr)
        return 2
    return 0


if __name__ == "__main__":
    sys.exit(main())
