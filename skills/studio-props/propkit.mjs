// propkit: hard-surface game props as code. Closed solids -> unwrap -> painted maps (colour, roughness, metal, relief)
// -> .glb + .json + a sheet of pictures + a list of faults. Node 20 or newer, nothing to install.
// Metres, Y up, everything is placed in the space of the whole model at rest. Usage and examples: SKILL.md beside this file.
import { writeFileSync, mkdirSync } from 'node:fs'
import { Worker, isMainThread, workerData, parentPort } from 'node:worker_threads'
import { availableParallelism } from 'node:os'
import { deflateSync } from 'node:zlib'
import { join } from 'node:path'

const PI = Math.PI, TAU = 2 * PI, D = PI / 180
export const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]], sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]]
export const mul = (a, s) => [a[0] * s, a[1] * s, a[2] * s], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2]
export const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]
export const len = a => Math.hypot(a[0], a[1], a[2]), norm = a => mul(a, 1 / (len(a) || 1))
export const lerp = (a, b, t) => a + (b - a) * t, clamp = (x, a = 0, b = 1) => x < a ? a : x > b ? b : x
export const smooth = (a, b, x) => { x = clamp((x - a) / (b - a)); return x * x * (3 - 2 * x) }
const AXES = { x: [1, 0, 0], y: [0, 1, 0], z: [0, 0, 1], '-x': [-1, 0, 0], '-y': [0, -1, 0], '-z': [0, 0, -1] }
export const vec = a => typeof a === 'string' ? AXES[a] : a
// two unit vectors square to n; the second one points as far up as it can
const basis = (n, up) => { n = norm(n); const u = up || (Math.abs(n[1]) > .95 ? [0, 0, -1] : [0, 1, 0]), x = norm(cross(u, n)); return [x, cross(n, x), n] }

// ------------------------------------------------------------------ noise, the same on every run
const hash = (x, y, z) => { let h = Math.imul(x, 374761393) ^ Math.imul(y, 668265263) ^ Math.imul(z, 2146248890); h = Math.imul(h ^ h >>> 13, 1274126177); return ((h ^ h >>> 16) >>> 0) / 4294967296 }
export const noise = (x, y, z) => {
  const X = Math.floor(x), Y = Math.floor(y), Z = Math.floor(z); x -= X; y -= Y; z -= Z; x = x * x * (3 - 2 * x); y = y * y * (3 - 2 * y); z = z * z * (3 - 2 * z)
  const a = hash(X, Y, Z), b = hash(X + 1, Y, Z), c = hash(X, Y + 1, Z), d = hash(X + 1, Y + 1, Z), e = hash(X, Y, Z + 1), f = hash(X + 1, Y, Z + 1), g = hash(X, Y + 1, Z + 1), h = hash(X + 1, Y + 1, Z + 1)
  const p = a + (b - a) * x, q = c + (d - c) * x, r = e + (f - e) * x, s = g + (h - g) * x, t = p + (q - p) * y; return t + (r + (s - r) * y - t) * z
}
// 0..1, middle .5; f = how many features to a metre
export const fbm = (p, f, o = 3, k = 0) => { let a = .5, s = 0, t = 0; for (let i = 0; i < o; i++) { s += a * noise(p[0] * f + k + i * 7.3, p[1] * f + k * 1.7 + i * 3.1, p[2] * f - k); t += a; a *= .5; f *= 2.07 } return s / t }
const drops = (p, f, share) => { let m = 0; const X = Math.floor(p[0] * f), Y = Math.floor(p[1] * f), Z = Math.floor(p[2] * f)
  for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) for (let k = -1; k < 2; k++) { const a = X + i, b = Y + j, c = Z + k; if (hash(a + 91, b, c) > share) continue
    const r = .15 + .4 * hash(a, b + 17, c), d = Math.hypot(p[0] * f - a - hash(a, b, c + 5), p[1] * f - b - hash(a + 3, b, c), p[2] * f - c - hash(a, b + 9, c)); m = Math.max(m, 1 - d / r) } return m }

// ------------------------------------------------------------------ solids: {P: points, F: triangles}, always closed, faces outward
const volume = s => { let v = 0; for (const [a, b, c] of s.F) v += dot(s.P[a], cross(s.P[b], s.P[c])); return v / 6 }
const outward = s => { if (volume(s) < 0) s.F = s.F.map(([a, b, c]) => [a, c, b]); return s }
const mapped = (s, f) => outward({ ...s, P: s.P.map(f) })
/** Move and turn. rot = degrees about x, then y, then z, before the move. */
export function place(s, { at = [0, 0, 0], rot = [0, 0, 0] } = {}) {
  if (Array.isArray(s)) return s.map(q => place(q, { at, rot }))
  const [a, b, c] = rot.map(r => r * D), R = p => { let [x, y, z] = p;[y, z] = [y * Math.cos(a) - z * Math.sin(a), y * Math.sin(a) + z * Math.cos(a)];[x, z] = [x * Math.cos(b) + z * Math.sin(b), -x * Math.sin(b) + z * Math.cos(b)];[x, y] = [x * Math.cos(c) - y * Math.sin(c), x * Math.sin(c) + y * Math.cos(c)]; return [x, y, z] }
  return mapped(s, p => add(R(p), at))
}
/** Turn about a line through `at`. */
export function turn(s, axis, deg, at = [0, 0, 0]) { if (Array.isArray(s)) return s.map(q => turn(q, axis, deg, at)); const u = norm(vec(axis)), c = Math.cos(deg * D), n = Math.sin(deg * D)
  return mapped(s, p => { const v = sub(p, at); return add(at, add(add(mul(v, c), mul(cross(u, v), n)), mul(u, dot(u, v) * (1 - c)))) }) }
/** A copy on the other side: mirror(s, 'z') or mirror(s, 'x', 0.2) about x = 0.2. */
export function mirror(s, axis = 'z', at = 0) { if (Array.isArray(s)) return s.map(q => mirror(q, axis, at)); const k = 'xyz'.indexOf(axis); return mapped(s, p => p.map((v, i) => i === k ? 2 * at - v : v)) }
/** n copies about an axis: ring(6, bolt(...), {axis:'x', at}). */
export const ring = (n, s, { axis = 'y', at = [0, 0, 0], from = 0, sweep = 360 } = {}) => Array.from({ length: n }, (_, i) => turn(s, axis, from + sweep * i / (sweep === 360 ? n : Math.max(1, n - 1)), at)).flat()

// rows of points, joined around; a row of one point is a tip. Ends are capped unless closed.
export function loft(rows, { closed = false, crease } = {}) {
  const P = [], F = [], id = rows.map(r => r.map(p => P.push(p) - 1)), n = Math.max(...rows.map(r => r.length)), at = (r, i) => r.length === 1 ? r[0] : r[i % n], R = rows.length
  for (let j = 0; j < (closed ? R : R - 1); j++) { const a = id[j], b = id[(j + 1) % R]
    for (let i = 0; i < n; i++) { const p = at(a, i), q = at(a, i + 1), r = at(b, i + 1), s = at(b, i)
      const short = len(sub(P[p], P[r])) <= len(sub(P[q], P[s])); for (const t of short ? [[p, q, r], [p, r, s]] : [[p, q, s], [q, r, s]]) if (t[0] !== t[1] && t[1] !== t[2] && t[2] !== t[0]) F.push(t) } }
  if (!closed) for (const [r, e] of [[id[0], 0], [id[R - 1], 1]]) if (r.length > 2) for (const [a, b, c] of cap(r.map(i => P[i]))) F.push(e ? [r[a], r[b], r[c]] : [r[a], r[c], r[b]])
  return outward({ P, F, crease })
}
function cap(p) { let N = [0, 0, 0]; for (let i = 0; i < p.length; i++) N = add(N, cross(p[i], p[(i + 1) % p.length])); const [x, y] = basis(N); return earclip(p.map(q => [dot(q, x), dot(q, y)])) }
function earclip(p) {
  const I = p.map((_, i) => i), o = [], cr = (a, b, c) => (p[b][0] - p[a][0]) * (p[c][1] - p[a][1]) - (p[b][1] - p[a][1]) * (p[c][0] - p[a][0]), same = (a, b) => Math.abs(p[a][0] - p[b][0]) + Math.abs(p[a][1] - p[b][1]) < 1e-9
  while (I.length > 3) { let best = -1, bs = -1
    for (let k = 0; k < I.length; k++) { const a = I[(k + I.length - 1) % I.length], b = I[k], c = I[(k + 1) % I.length], A = cr(a, b, c); if (A <= 1e-13) continue
      if (I.some(q => q !== a && q !== b && q !== c && !same(q, a) && !same(q, b) && !same(q, c) && cr(a, b, q) >= -1e-13 && cr(b, c, q) >= -1e-13 && cr(c, a, q) >= -1e-13)) continue
      const L = (i, j) => (p[i][0] - p[j][0]) ** 2 + (p[i][1] - p[j][1]) ** 2, s = A / (L(a, b) + L(b, c) + L(c, a)); if (s > bs) { bs = s; best = k } }
    if (best < 0) { best = I.findIndex((b, k) => Math.abs(cr(I[(k + I.length - 1) % I.length], b, I[(k + 1) % I.length])) < 1e-12); if (best < 0) throw Error('this outline crosses itself or runs clockwise: ' + JSON.stringify(p.slice(0, 6))) }
    o.push([I[(best + I.length - 1) % I.length], I[best], I[(best + 1) % I.length]]); I.splice(best, 1) }
  return [...o, I]
}
const inset = (p, d) => p.map((q, i) => { const n = p.length, a = p[(i + n - 1) % n], b = p[(i + 1) % n], e = (s, t) => { const l = Math.hypot(t[0] - s[0], t[1] - s[1]) || 1; return [(t[0] - s[0]) / l, (t[1] - s[1]) / l] }, u = e(a, q), v = e(q, b), x = -u[1] - v[1], y = u[0] + v[0], k = Math.min(d * 2 / (x * x + y * y || 1), d * 2.5); return [q[0] + x * k, q[1] + y * k] })
const area2 = p => p.reduce((s, q, i) => { const r = p[(i + 1) % p.length]; return s + q[0] * r[1] - r[0] * q[1] }, 0) / 2
const ccw = p => area2(p) < 0 ? [...p].reverse() : p

/** Outline helpers, lists of [x, y]. */
export const rect = (w, h, r = 0, n = 3) => { if (!r) return [[-w / 2, -h / 2], [w / 2, -h / 2], [w / 2, h / 2], [-w / 2, h / 2]]; const o = []; for (const [x, y, a] of [[w / 2 - r, h / 2 - r, 0], [-w / 2 + r, h / 2 - r, 1], [-w / 2 + r, -h / 2 + r, 2], [w / 2 - r, -h / 2 + r, 3]]) for (let i = 0; i <= n; i++) { const t = (a + i / n) * PI / 2; o.push([x + r * Math.cos(t), y + r * Math.sin(t)]) } return o }
export const disc = (r, n = 20, from = 0) => Array.from({ length: n }, (_, i) => [r * Math.cos(from * D + i / n * TAU), r * Math.sin(from * D + i / n * TAU)])
/** Round the corners of an outline (or of an open path of 3D points with roundPath). */
export const roundCorners = (p, r, n = 3) => p.flatMap((q, i) => arc3([...p[(i + p.length - 1) % p.length], 0], [...q, 0], [...p[(i + 1) % p.length], 0], Array.isArray(r) ? r[i] : r, n).map(v => [v[0], v[1]]))
function arc3(a, p, b, r, n) { const u = sub(a, p), v = sub(b, p), U = norm(u), V = norm(v), c = clamp(dot(U, V), -1, 1), th = Math.acos(c); if (!r || th > PI - .02 || th < .02) return [p]
  const d = Math.min(r / Math.tan(th / 2), len(u) * .49, len(v) * .49), R = d * Math.tan(th / 2), m = add(p, mul(norm(add(U, V)), R / Math.sin(th / 2))), s = sub(add(p, mul(U, d)), m), e = sub(add(p, mul(V, d)), m), w = PI - th
  return Array.from({ length: n + 1 }, (_, k) => add(m, add(mul(s, Math.sin((1 - k / n) * w) / Math.sin(w)), mul(e, Math.sin(k / n * w) / Math.sin(w))))) }
export const roundPath = (p, r, n = 5, closed = false) => p.flatMap((q, i) => closed || i && i < p.length - 1 ? arc3(p.at(i - 1), q, p[(i + 1) % p.length], r, n) : [q])

/** Flat outline given a thickness along z (middle at z = 0), with a bevel. holes: list of outlines (cut straight through). */
export function plate(outline, thick, { bevel = Math.min(thick * .25, .003), steps = 1, holes = [], crease } = {}) {
  const p = ccw(outline), h = thick / 2
  // a bevel wider than the smallest corner would fold the outline over
  const folds = b => { const q = inset(p, b); return q.some((a, i) => { const j = (i + 1) % p.length; return (q[j][0] - a[0]) * (p[j][0] - p[i][0]) + (q[j][1] - a[1]) * (p[j][1] - p[i][1]) <= 1e-10 }) }; for (let k = 0; bevel && folds(bevel); k++) if (k > 30) bevel = 0; else bevel *= .85
  if (!holes.length) { const lv = []; for (let i = 0; i <= steps; i++) { const a = i / steps * PI / 2; lv.push([bevel * (1 - Math.sin(a)), -h + bevel * (1 - Math.cos(a))]) }
    return loft([...(bevel ? lv : [[0, -h]]), ...(bevel ? [...lv].reverse().map(([i, z]) => [i, -z]) : [[0, h]])].map(([i, z]) => (i ? inset(p, i) : p).map(q => [q[0], q[1], z])), { crease }) }
  const P = [], F = [], loops = [p, ...holes.map(q => ccw(q).reverse())], n = loops.map(l => l.length), base = []; for (const z of [-h, h]) for (const l of loops) { base.push(P.length); for (const q of l) P.push([q[0], q[1], z]) }
  const K = loops.length; loops.forEach((l, k) => l.forEach((_, i) => { const a = base[k] + i, b = base[k] + (i + 1) % n[k], c = base[k + K] + i, d = base[k + K] + (i + 1) % n[k]; F.push([a, b, d], [a, d, c]) }))
  let out = p.map((q, i) => [q, i]) // holes joined to the outline by a bridge, right-most hole first
  for (const k of holes.map((_, i) => i + 1).sort((a, b) => Math.max(...loops[b].map(q => q[0])) - Math.max(...loops[a].map(q => q[0])))) { const l = loops[k].map((q, i) => [q, base[k] + i]); let best = [1e9]
    const hit = (a, b, c, d) => { const o = (p, q, r) => (q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0]); return o(a, b, c) * o(a, b, d) < -1e-15 && o(c, d, a) * o(c, d, b) < -1e-15 }
    const walls = [out.map(q => q[0]), ...loops.slice(1)]; out.forEach(([q], i) => l.forEach(([r], j) => { const d = Math.hypot(q[0] - r[0], q[1] - r[1]); if (d < best[0] && !walls.some(w => w.some((s, m) => hit(q, r, s, w[(m + 1) % w.length])))) best = [d, i, j] }))
    const [, i, j] = best; out = [...out.slice(0, i + 1), ...l.slice(j), ...l.slice(0, j + 1), ...out.slice(i)] }
  const top = base[K]; for (const t of earclip(out.map(q => q[0]))) { const [a, b, c] = t.map(i => out[i][1]); F.push([a, c, b], [a + top, b + top, c + top]) }
  return outward({ P, F, crease })
}
/** Box with bevelled edges; the middle of it is at `at`. */
export const box = (size, at = [0, 0, 0], { bevel = Math.min(.004, Math.min(...size) * .2), steps = 1, rot, round = 0 } = {}) => { const [x, y, z] = size, s = plate(rect(x, y, round || (bevel && steps > 1 ? bevel * 1.3 : 0)), z, { bevel, steps }); return place(s, { at, rot }) }
/** Turned part: profile [[radius, height], ...] about `axis` through `at`; the profile closes on the axis at both ends, or on itself with ring:true. */
export function lathe(profile, { axis = 'y', at = [0, 0, 0], seg = 24, ring: loop = false, crease } = {}) { const [x, y, n] = basis(vec(axis)), p = [...profile]
  if (!loop) { if (p[0][0] > 1e-6) p.unshift([0, p[0][1]]); if (p.at(-1)[0] > 1e-6) p.push([0, p.at(-1)[1]]) }
  return loft(p.map(([r, h]) => r < 1e-6 ? [add(at, mul(n, h))] : Array.from({ length: seg }, (_, i) => { const a = (i + .5) / seg * TAU; return add(at, add(mul(n, h), add(mul(x, r * Math.cos(a)), mul(y, r * Math.sin(a))))) })), { closed: loop, crease }) }
/** Cylinder from a to b, bevelled ends. r2: another radius at b. */
export function rod(a, b, r, { seg = r < .012 ? 10 : r < .04 ? 16 : 28, bevel = Math.min(r * .2, .003), r2 = r } = {}) { const L = len(sub(b, a)); return lathe([[r - bevel, 0], [r, bevel], [r2, L - bevel], [r2 - bevel, L]], { axis: norm(sub(b, a)), at: a, seg }) }
/** Hollow cylinder from a to b. */
export function pipe(a, b, r, wall, { seg = 24, bevel = Math.min(wall * .3, .002) } = {}) { const L = len(sub(b, a)), i = r - wall; return lathe([[i, bevel], [i + bevel, 0], [r - bevel, 0], [r, bevel], [r, L - bevel], [r - bevel, L], [i + bevel, L], [i, L - bevel]], { axis: norm(sub(b, a)), at: a, seg, ring: true }) }
/** Section (list of [x, y]) pulled along a path of 3D points; bend = radius of the corners; up = where the section's y points. */
export function sweep(path, section, { bend = 0, steps = 5, up, end = .003, closed = false, crease } = {}) {
  const p = bend ? roundPath(path, bend, steps, closed) : path, n = p.length, dir = (i, j) => norm(sub(p[(j + n) % n], p[(i + n) % n])), sec = ccw(section), m = Math.max(...sec.map(q => Math.hypot(...q)))
  const T = p.map((_, i) => closed || i && i < n - 1 ? norm(add(dir(i - 1, i), dir(i, i + 1))) : i ? dir(i - 1, i) : dir(0, 1)); let u = up ? vec(up) : Math.abs(T[0][1]) < .9 ? [0, 1, 0] : [0, 0, 1]; const rows = []
  T.forEach((t, i) => { const x = norm(cross(u, t)); if (!up) u = cross(t, x); const y = cross(t, x), inner = closed || i && i < n - 1, B = inner ? sub(dir(i, i + 1), dir(i - 1, i)) : [0, 0, 0], bd = norm(B), wide = inner && len(B) > 1e-6 ? 1 / Math.max(.4, dot(t, dir(i, i + 1))) - 1 : 0 // a corner keeps the width of the bar
    const row = (k, s) => sec.map(q => { const o = add(mul(x, q[0] * k), mul(y, q[1] * k)); return add(add(p[i], mul(t, s)), add(o, mul(bd, dot(o, bd) * wide))) }), k = 1 - end / m
    if (closed || !end || i && i < n - 1) rows.push(row(1, 0)); else if (!i) rows.push(row(k, 0), row(1, end)); else rows.push(row(1, -end), row(k, 0)) })
  return loft(rows, { closed, crease })
}
/** Round bar, tube, hose or cable along a path. */
export const tube = (path, r, o = {}) => sweep(path, disc(r, o.seg || (r < .006 ? 6 : r < .015 ? 10 : 14)), { bend: r * 4, ...o })
export const helix = (a, b, r, turns, wire, { seg = 14 } = {}) => { const n = norm(sub(b, a)), [x, y] = basis(n), L = len(sub(b, a)), N = Math.round(turns * seg); return tube(Array.from({ length: N + 1 }, (_, i) => { const t = i / seg * TAU; return add(add(a, mul(n, L * i / N)), add(mul(x, r * Math.cos(t)), mul(y, r * Math.sin(t)))) }), wire, { bend: 0, seg: 6 }) }
/** Hexagon bolt head with washer, standing on `at` and looking along `dir`; r = half the width of the head. */
export const bolt = (at, dir, r = .008, { washer = true } = {}) => { const n = norm(vec(dir)), o = add(at, mul(n, -.001)); return [...(washer ? [lathe([[r * 1.45, 0], [r * 1.45, .0022], [r * 1.3, .003]], { axis: n, at: o, seg: 14 })] : []), lathe([[r, 0], [r, r * .75], [r * .85, r * .95]], { axis: n, at: o, seg: 6, crease: 20 })] }
/** Toothed ring or gear about `axis`; bore = radius of the hole (0 = solid). */
export function gear(teeth, r, width, { axis = 'y', at = [0, 0, 0], depth = r * PI / teeth * .75, bore = 0 } = {}) { const p = []; for (let g = 0; g < teeth; g++) for (const [f, k] of [[-.34, 0], [-.14, 1], [.14, 1], [.34, 0]]) { const a = (g + f) / teeth * TAU; p.push([(r - depth + depth * k) * Math.cos(a), (r - depth + depth * k) * Math.sin(a)]) }
  const s = plate(p, width, bore ? { holes: [disc(bore, Math.max(20, Math.min(teeth, 48)))], crease: 25 } : { bevel: .001, crease: 25 }), [x, y, n] = basis(vec(axis)); return mapped(s, q => add(at, add(mul(n, q[2]), add(mul(x, q[0]), mul(y, q[1]))))) }
/** Put a flat thing made with plate() on a surface: its z looks along `dir`, its y along `up`. */
export const face = (s, at, dir, up) => { if (Array.isArray(s)) return s.map(q => face(q, at, dir, up)); const [x, y, n] = basis(vec(dir), up && vec(up)); return mapped(s, q => add(at, add(mul(n, q[2]), add(mul(x, q[0]), mul(y, q[1]))))) }
/** Slats of a vent, n of them in a w x h field, on a surface (like face). */
export const vent = (n, w, h, at, dir, up, { depth = .006 } = {}) => Array.from({ length: n }, (_, i) => face(place(box([w, h / n * .5, depth], [0, 0, 0], { bevel: .001 }), { rot: [-28, 0, 0], at: [0, h * ((i + .5) / n - .5), depth * .3] }), at, dir, up))
/** Tyre as two solids-lists: {tyre, rim}. Turns about `axis`, middle at `at`. tread: number of blocks (0 = smooth). */
export function wheel(at, axis, { r = .15, width = .06, rim = r * .62, tread = 18, spokes = 0, hub = r * .2, seg = 32 } = {}) {
  const w = width / 2, s = r - rim, O = { axis, at, seg }, t = tread ? r * .035 : 0, R = r - t
  const tyre = [lathe([[rim, -w * .72], [rim + s * .3, -w], [R - s * .28, -w], [R - s * .08, -w * .8], [R, -w * .5], [R, w * .5], [R - s * .08, w * .8], [R - s * .28, w], [rim + s * .3, w], [rim, w * .72]], { ...O, ring: true })]
  if (tread) { const [x, y, n] = basis(vec(axis)); for (let i = 0; i < tread; i++) for (const e of [-1, 1]) { const a = (i + (e > 0 ? .5 : 0)) / tread * TAU, d = add(mul(x, Math.cos(a)), mul(y, Math.sin(a))), tg = cross(n, d), b = box([R * TAU / tread * .55, w * .84, t * 2.4], [0, 0, 0], { bevel: t * .3 }); tyre.push(mapped(b, q => { const h = q[1] + e * w * .5; return add(at, add(add(mul(tg, q[0]), mul(n, h)), mul(d, R - Math.max(0, Math.abs(h) - w * .55) * .5 + q[2] - t * .2))) })) } }
  const L = [[rim * 1.03, -w * .8], [rim * 1.03, -w * .6], [rim * .95, -w * .5]], out = [lathe([...L.map(([a, b]) => [a, b]), ...L.map(([a, b]) => [a, -b]).reverse(), [rim * .86, w * .5], [rim * .86, -w * .5]], { ...O, ring: true })]
  if (spokes) { const [x, y, n] = basis(vec(axis)); for (let i = 0; i < spokes; i++) { const a = i / spokes * TAU, d = add(mul(x, Math.cos(a)), mul(y, Math.sin(a))); out.push(sweep([add(at, mul(d, hub * .7)), add(at, mul(d, rim * .9))], rect(r * .16, w * .5, w * .1, 2), { up: n })) } }
  else out.push(lathe([[hub, -w * .35], [rim * .55, -w * .15], [rim * .9, -w * .4], [rim * .9, -w * .2], [rim * .55, w * .1], [hub, w * .2]], O))
  out.push(lathe([[hub * .8, -w * 1.02], [hub, -w * .95], [hub, w * .95], [hub * .8, w * 1.02]], { ...O, seg: 20 })); return { tyre, rim: out }
}

// ------------------------------------------------------------------ lettering: strokes on a 4 x 6 grid
const G = { A: '00 05 16 36 45 40|03 43', B: '00 06 36 45 44 33 03|33 42 41 30 00', C: '45 36 16 05 01 10 30 41', D: '00 06 26 44 42 20 00', E: '46 06 00 40|03 33', F: '46 06 00|03 33', G: '45 36 16 05 01 10 30 41 43 23', H: '00 06|40 46|03 43', I: '20 26', J: '46 41 30 10 01', K: '00 06|46 03 40', L: '06 00 40', M: '00 06 23 46 40', N: '00 06 40 46', O: '01 05 16 36 45 41 30 10 01', P: '00 06 36 45 44 33 03', Q: '01 05 16 36 45 41 30 10 01|22 40', R: '00 06 36 45 44 33 03|23 40', S: '45 36 16 05 04 13 33 42 41 30 10 01', T: '06 46|26 20', U: '06 01 10 30 41 46', V: '06 20 46', W: '06 10 23 30 46', X: '00 46|06 40', Y: '06 23 46|23 20', Z: '06 46 00 40', 0: '01 05 16 36 45 41 30 10 01', 1: '14 26 20|10 30', 2: '05 16 36 45 44 00 40', 3: '05 16 36 45 44 33 42 41 30 10 01|13 33', 4: '30 36 02 42', 5: '46 06 03 33 42 41 30 10 01', 6: '45 36 16 05 01 10 30 41 42 33 03', 7: '06 46 10', 8: '13 04 05 16 36 45 44 33 13 02 01 10 30 41 42 33', 9: '01 10 30 41 45 36 16 05 04 13 43', '-': '13 33', '.': '20 20', '/': '00 46', ':': '21 21|24 24', '+': '13 33|22 24', '%': '00 46|05 05|41 41', '!': '26 23|20 20', '&': '40 05 16 25 02 01 10 20 42', '>': '15 33 11', '<': '35 13 31' }
function textField(t, h, weight) { const S = [], k = h / 6; let x = 0; for (const c of String(t).toUpperCase()) { if (G[c]) for (const l of G[c].split('|')) { const q = l.split(' ').map(s => [x + +s[0] * k, +s[1] * k - h / 2]); for (let i = 0; i < q.length - 1; i++) S.push([...q[i], ...q[i + 1]]) } x += (c === 'I' || c === '.' ? 5 : c === ' ' ? 3.5 : 5.6) * k }
  const W = x - 1.6 * k; for (const s of S) { s[0] -= W / 2; s[2] -= W / 2 } const r = h * weight / 2
  return { w: W + 2 * r, f: (u, v) => { let m = 1e9; for (const [a, b, c, d] of S) { const X = c - a, Y = d - b, q = X * X + Y * Y, e = q ? clamp(((u - a) * X + (v - b) * Y) / q) : 0; m = Math.min(m, (u - a - X * e) ** 2 + (v - b - Y * e) ** 2) } return Math.sqrt(m) - r } } }

const hex = c => Array.isArray(c) ? c : [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16) / 255)

// ------------------------------------------------------------------ finishes. In the .glb each name used becomes one material.
//        metal rough  colour if none given
export const FINISHES = { paint: [0, .42, '#8a8f94'], steel: [1, .38, '#9b9a97'], cast: [.85, .62, '#5b5a58'], zinc: [.9, .5, '#a4a8a8'], chrome: [1, .12, '#c9cbcc'], brass: [1, .3, '#b8924a'], copper: [1, .32, '#b06a45'], rubber: [0, .85, '#1d1d1f'], plastic: [0, .5, '#2a2b2e'], wood: [0, .72, '#9a7048'], concrete: [0, .93, '#9a968c'], fabric: [0, .92, '#4b5148'], glass: [0, .08, '#26343a'], lamp: [0, .25, '#fff1cf'] }
const METALS = new Set(['steel', 'cast', 'zinc', 'chrome', 'brass', 'copper'])

// Colour, roughness, metal and relief (metres) at one point. s: {p, n, ao 0..1, edge 0..1, finish, color, wear, dirt, marks, prop}
function paintPoint(s, o) {
  const { p, n, ao, edge } = s, f = FINISHES[s.finish], P = s.prop.look, metalKind = METALS.has(s.finish)
  let [r, g, b] = s.color, me = f[0], ro = f[1], h = 0
  const big = fbm(p, 2.2, 3, s.seed), mid = fbm(p, 11, 3, s.seed), fine = fbm(p, 95, 2)
  // where this thing has been knocked and handled: a few places, not everywhere
  let site = smooth(.53, .72, fbm(p, 2.9 * clamp(1 / s.prop.big, .5, 2.5), 3, 31 + P.seed)); const low = s.prop.max[1] ? 1 - clamp((p[1] - s.prop.min[1]) / (s.prop.max[1] - s.prop.min[1])) : 0
  site = clamp(site * (.55 + .45 * smooth(.35, 1, ao)) + low * low * .22); for (const w of P.worn) site = clamp(site + w.amount * (1 - smooth(w.r * .3, w.r, len(sub(p, w.at))) ) * (.45 + mid))
  let v = 1 + (big - .5) * .22 + (mid - .5) * .12 + (fine - .5) * .035
  if (s.finish === 'wood') { const a = Math.abs(n[0]) > .8 ? [p[1], p[2] * .12, p[0]] : [p[0] * (s.grain === 'x' ? .08 : 1), p[1] * (s.grain === 'y' ? .08 : 1), p[2] * (s.grain === 'z' ? .08 : 1)], q = fbm(a, 55, 3, s.seed), ringy = Math.abs(Math.sin((q * 3 + fbm(a, 14, 2, s.seed) * 9) * PI)); v *= .78 + .3 * ringy; h -= (1 - ringy) * .00025; ro += .1 * (1 - ringy) }
  if (s.finish === 'steel' || s.finish === 'chrome') { const q = noise(p[0] * 40, p[1] * 700, p[2] * 40); ro += (q - .5) * .12 * (s.finish === 'steel' ? 1 : .3); v *= .96 + q * .08 }
  if (s.finish === 'cast') { const q = fbm(p, 420, 2); v *= .85 + q * .3; h += q * .00025 }
  if (s.finish === 'zinc') { const q = noise(p[0] * 75 + fine * 2, p[1] * 75, p[2] * 75 + fine * 2); v *= .86 + .26 * q; ro += (q - .5) * .18 }
  if (s.finish === 'rubber' || s.finish === 'concrete' || s.finish === 'fabric') { const q = fbm(p, s.finish === 'fabric' ? 800 : 260, 2); v *= .85 + q * .3; h += q * (s.finish === 'concrete' ? .0006 : .00022) }
  if (s.finish === 'plastic') h += fbm(p, 520, 2) * .00012
  r *= v; g *= v; b *= v; ro += (mid - .5) * .16
  if (s.finish === 'paint' || s.finish === 'plastic') { const q = smooth(.4, 1, n[1]) * P.sun; r = lerp(r, r * .82 + .15, q); g = lerp(g, g * .82 + .15, q); b = lerp(b, b * .82 + .15, q); ro += q * .14 }
  // markings lie on the paint and are worn with it
  for (const m of s.marks) { const d = sub(p, m.at), z = dot(d, m.n); if (Math.abs(z) > m.depth || dot(n, m.n) < m.face) continue; const u = dot(d, m.x), w = dot(d, m.y); if (Math.abs(u) > m.w / 2 || Math.abs(w) > m.h / 2) continue
    const c = m.f(u, w); if (!c) continue; const a = clamp(c[3] ?? 1) * (.93 + .07 * fine); r = lerp(r, c[0], a); g = lerp(g, c[1], a); b = lerp(b, c[2], a); if (me < .5) ro = lerp(ro, .5, a); else { me = lerp(me, 0, a); ro = lerp(ro, .55, a) } h += a * .00012 }
  const wear = s.wear, dirt = s.dirt
  // damage: chips on worn edges, few on open faces; primer shows around bare metal
  if (s.finish === 'paint' || s.finish === 'wood' || s.finish === 'plastic') {
    const chip = fbm(p, 58, 4, 7), a = wear * (edge * (.13 + .72 * site) + site * site * .17), t = .75 - a * .6, c = smooth(t, t + .022, chip), pr = smooth(t - .03, t - .012, chip)
    if (s.finish === 'paint') { const k = .8 + .4 * fine, L = s.prop.look.primer; r = lerp(r, L[0] * k, pr); g = lerp(g, L[1] * k, pr); b = lerp(b, L[2] * k, pr); ro = lerp(ro, .75, pr)
      const ox = smooth(.42, .62, fbm(p, 40, 3, 3)); r = lerp(r, lerp(.47, .30, ox) * k, c); g = lerp(g, lerp(.455, .185, ox) * k, c); b = lerp(b, lerp(.44, .12, ox) * k, c); me = lerp(me, .85 * (1 - ox), c); ro = lerp(ro, .48 + .4 * ox, c); h -= pr * .0002 + c * .0002
      const run = smooth(.56, .74, noise(p[0] * 70, p[1] * 3.2, p[2] * 70)) * smooth(.75, .3, Math.abs(n[1])) * site * wear * P.rust; r = lerp(r, .36, run * .55); g = lerp(g, .2, run * .55); b = lerp(b, .11, run * .55); ro = lerp(ro, .8, run * .5) }
    else { const q = (s.finish === 'wood' ? .22 : .07) * (.4 + .6 * mid); r += c * q; g += c * q; b += c * q; ro = lerp(ro, .85, c); h -= c * .0003 }
  } else if (metalKind) { const bright = edge * wear * (.35 + .65 * site) * smooth(.3, .6, mid); r = lerp(r, .74, bright * .6); g = lerp(g, .735, bright * .6); b = lerp(b, .72, bright * .6); ro = lerp(ro, .24, bright * .6)
    const ox = smooth(.5, .74, fbm(p, 17, 4, 12) + (1 - ao) * .16 - edge * .1) * P.rust * (s.finish === 'chrome' || s.finish === 'brass' || s.finish === 'copper' ? .25 : .8); r = lerp(r, .36 * (.7 + .6 * fine), ox); g = lerp(g, .215 * (.7 + .6 * fine), ox); b = lerp(b, .13 * (.7 + .6 * fine), ox); me = lerp(me, .05, ox); ro = lerp(ro, .88, ox); h += ox * fine * .0003 }
  else if (s.finish === 'rubber') { const q = edge * wear * .5 + site * wear * .25; r += q * .1; g += q * .1; b += q * .1 }
  // dirt: grease and dust in corners, mud from the ground up, dust on what faces the sky, splashes
  if (dirt && s.finish !== 'lamp') { const cav = Math.pow(1 - ao, 1.25), M = P.mud, y = p[1] - s.prop.min[1], mud = M ? smooth(M * 1.15, 0, y + (big - .5) * M * 1.1 + (mid - .5) * M * .35) : 0
    const run = smooth(.52, .8, noise(p[0] * 46, p[1] * 2.1, p[2] * 46)) * smooth(.8, .2, Math.abs(n[1])) * smooth(.35, .7, big) * .32
    let a = cav * 1.05 * (.5 + mid) + run + smooth(.55, 1, n[1]) * .3 * smooth(.35, .7, mid * .6 + big * .4); const jit = (noise(p[0] * 130, p[1] * 130, p[2] * 130) - .5) * .02, w = [p[0] + jit, p[1] * .8 + jit, p[2] - jit], sp = M ? Math.max(drops(w, 34, .13) * smooth(M * 2.2, M * .2, y), drops(w, 85, .16) * smooth(M * 3, M * .2, y)) : 0
    const c = P.dirtColor, dark = P.grease, ga = clamp(cav * 1.4 - .25) * .75 * dirt; r = lerp(r, dark[0], ga * .6); g = lerp(g, dark[1], ga * .6); b = lerp(b, dark[2], ga * .6)
    a = clamp(a * dirt * .8); const m2 = clamp((mud * (.6 + .5 * mid) + smooth(.05, .2, sp) * .85) * Math.min(1, dirt * 1.5)), k = .82 + .36 * fine; r = lerp(r, c[0] * k, a * .72); g = lerp(g, c[1] * k, a * .72); b = lerp(b, c[2] * k, a * .72); r = lerp(r, P.mudColor[0] * k, m2); g = lerp(g, P.mudColor[1] * k, m2); b = lerp(b, P.mudColor[2] * k, m2)
    const all = Math.max(a * .8, m2); me *= 1 - all; ro = lerp(ro, .93, all); h += m2 * (.0004 + fine * .0005) + a * .0001 }
  const shade = lerp(1, ao, s.finish === 'lamp' ? 0 : .42); o[0] = clamp(r * shade); o[1] = clamp(g * shade); o[2] = clamp(b * shade); o[3] = clamp(ro, .07, 1); o[4] = clamp(me); o[5] = h
  if (s.prop.custom) s.prop.custom(s, o)
}

// ------------------------------------------------------------------ rays
class Bvh {
  constructor(T, own) { this.T = T; this.own = own; const n = T.length / 9, id = this.id = new Uint32Array(n).map((_, i) => i), C = new Float64Array(n * 3), B = [], N = []
    for (let i = 0; i < n; i++) for (let k = 0; k < 3; k++) C[i * 3 + k] = Math.min(T[i * 9 + k], T[i * 9 + 3 + k], T[i * 9 + 6 + k]) + Math.max(T[i * 9 + k], T[i * 9 + 3 + k], T[i * 9 + 6 + k])
    const build = (a, b) => { const me = N.length / 2; N.push(0, 0); const lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9], cl = [1e9, 1e9, 1e9], ch = [-1e9, -1e9, -1e9]
      for (let i = a; i < b; i++) { const t = id[i]; for (let k = 0; k < 3; k++) { for (let c = 0; c < 9; c += 3) { const v = T[t * 9 + c + k]; if (v < lo[k]) lo[k] = v; if (v > hi[k]) hi[k] = v } const v = C[t * 3 + k]; if (v < cl[k]) cl[k] = v; if (v > ch[k]) ch[k] = v } }
      B.push(...lo.map(v => v - 1e-7), ...hi.map(v => v + 1e-7)); if (b - a <= 4) { N[me * 2] = -a - 1; N[me * 2 + 1] = b; return me }
      const e = sub(ch, cl), k = e[0] >= e[1] && e[0] >= e[2] ? 0 : e[1] >= e[2] ? 1 : 2, S = id.subarray(a, b).sort((x, y) => C[x * 3 + k] - C[y * 3 + k]), m = a + (S.length >> 1); build(a, m); N[me * 2 + 1] = build(m, b); return me }
    if (n) build(0, n); this.B = new Float64Array(B); this.N = new Int32Array(N); this.S = new Int32Array(96); this.t = 0; this.tri = -1; this.u = 0; this.v = 0 }
  // nearest hit between lo and hi (any: the first one found). skip: a shell to look through
  hit(ox, oy, oz, dx, dy, dz, lo, hi, any = false, skip = -1) { const { T, B, N, S, id, own } = this; if (!N.length) return false; let sp = 0, best = hi, found = -1; const ix = 1 / (dx || 1e-30), iy = 1 / (dy || 1e-30), iz = 1 / (dz || 1e-30); S[sp++] = 0
    while (sp) { const m = S[--sp], q = m * 6; let a = (B[q] - ox) * ix, b = (B[q + 3] - ox) * ix, t0 = a < b ? a : b, t1 = a < b ? b : a; a = (B[q + 1] - oy) * iy; b = (B[q + 4] - oy) * iy; t0 = Math.max(t0, a < b ? a : b); t1 = Math.min(t1, a < b ? b : a); a = (B[q + 2] - oz) * iz; b = (B[q + 5] - oz) * iz; t0 = Math.max(t0, a < b ? a : b); t1 = Math.min(t1, a < b ? b : a); if (t0 > t1 || t1 < lo || t0 > best) continue
      const L = N[m * 2]; if (L >= 0) { S[sp++] = N[m * 2 + 1]; S[sp++] = m + 1; continue }
      for (let i = -L - 1; i < N[m * 2 + 1]; i++) { const t = id[i]; if (skip >= 0 && own[t] === skip) continue; const o = t * 9, ax = T[o], ay = T[o + 1], az = T[o + 2], e1x = T[o + 3] - ax, e1y = T[o + 4] - ay, e1z = T[o + 5] - az, e2x = T[o + 6] - ax, e2y = T[o + 7] - ay, e2z = T[o + 8] - az, px = dy * e2z - dz * e2y, py = dz * e2x - dx * e2z, pz = dx * e2y - dy * e2x, det = e1x * px + e1y * py + e1z * pz; if (det > -1e-18 && det < 1e-18) continue
        const f = 1 / det, sx = ox - ax, sy = oy - ay, sz = oz - az, u = f * (sx * px + sy * py + sz * pz); if (u < 0 || u > 1) continue; const qx = sy * e1z - sz * e1y, qy = sz * e1x - sx * e1z, qz = sx * e1y - sy * e1x, v = f * (dx * qx + dy * qy + dz * qz); if (v < 0 || u + v > 1) continue
        const d = f * (e2x * qx + e2y * qy + e2z * qz); if (d > lo && d < best) { best = d; found = t; this.u = u; this.v = v; if (any) { this.t = d; this.tri = t; return true } } } }
    this.t = best; this.tri = found; return found >= 0 }
}

// ------------------------------------------------------------------ the prop
export class Prop {
  /** size: the real [x, y, z] in metres, checked. nodes: see node(). look: how it has lived, see look(). */
  constructor(name, { size, tris = 20000, centred = true, ground = true } = {}) { Object.assign(this, { name, size, limit: tris, centred, ground, nodes: new Map(), shells: [], marks: [], custom: null })
    this.look = { seed: 0, wear: .5, dirt: .5, rust: .6, sun: .25, mud: 0, primer: hex('#8d8478'), dirtColor: hex('#6e6353'), mudColor: hex('#7d6e58'), grease: hex('#2b2622'), worn: [], edge: 0 } }
  /** seed, wear 0..1, dirt 0..1, rust 0..1, sun 0..1, mud = height in metres, primer, dirtColor, mudColor, edge = width of worn edges in metres */
  setLook(o) { for (const [k, v] of Object.entries(o)) this.look[k] = /primer|Color|grease/.test(k) ? hex(v) : v; return this }
  /** A part of the .glb with its own origin. at: a point on its axis. axis + turn:[from, to] degrees, or slide:[x, y, z] = how far it moves. */
  node(name, { at = [0, 0, 0], axis, turn = [0, 360], slide, parent } = {}) { this.nodes.set(name, { name, at, axis: axis && norm(vec(axis)), turn, slide, parent }); return name }
  /** Solids of one finish. color '#rrggbb'. wear and dirt override the look for this piece. */
  add(node, finish, solids, { color, wear, dirt, name, crease, grain = 'x' } = {}) { if (!this.nodes.has(node)) this.node(node); if (!FINISHES[finish]) throw Error(`no finish "${finish}": ${Object.keys(FINISHES).join(' ')}`)
    for (const s of [solids].flat(9)) this.shells.push({ ...s, node, finish, color: hex(color || FINISHES[finish][2]), wear, dirt, grain, name: name || finish, crease: s.crease ?? crease ?? 40, seed: this.shells.length % 97 }); return this }
  /** A place that is touched, knocked or scraped a lot. */
  wornAt(at, r = .12, amount = .8) { this.look.worn.push({ at, r, amount }); return this }
  /** Any marking, projected along dir onto what lies within depth of `at`. paint(u, v) in metres from the middle, v up: [r, g, b, a] or nothing. */
  mark(at, dir, w, h, paint, { up, depth = .05, node, finish, face = .35 } = {}) { const [x, y, n] = basis(vec(dir), up && vec(up)); this.marks.push({ at, n, x, y, w, h, depth, f: paint, node, finish, face }); return this }
  text(t, at, dir, height, { color = '#f2efe6', weight = .21, up, ...o } = {}) { const T = textField(t, height * (1 - weight), weight), c = hex(color), e = .0006; return this.mark(at, dir, T.w + .004, height + .004, (u, v) => { const d = T.f(u, v); return d < e ? [...c, smooth(e, -e, d)] : 0 }, { up, ...o }) }
  stripe(at, dir, w, h, { color = '#f2efe6', hazard, step = h * .9, ...o } = {}) { const a = hex(color), b = hazard && hex(hazard); return this.mark(at, dir, w, h, (u, v) => { const q = hazard ? ((u + v) / step % 2 + 2) % 2 : 0; return [...(q < 1 ? a : b), 1] }, o) }
  /** A sticker or data plate: lines of text on a coloured field with a border. */
  label(lines, at, dir, w, h, { color = '#e9e6dc', ink = '#1b1b1d', border = true, weight = .13, ...o } = {}) { const L = [lines].flat(), bg = hex(color), c = hex(ink), H = h / (L.length + .5), T = L.map(t => { let s = H * .62, f = textField(t, s, weight); if (f.w > w * .86) { s *= w * .86 / f.w; f = textField(t, s, weight) } return f }), m = Math.min(w, h) * .05
    return this.mark(at, dir, w, h, (u, v) => { const e = Math.min(w / 2 - Math.abs(u), h / 2 - Math.abs(v)); if (border && e > m * .8 && e < m * 1.5) return [...c, 1]; for (let i = 0; i < L.length; i++) if (T[i].f(u, v - H * ((L.length - 1) / 2 - i)) < .0002) return [...c, 1]; return [...bg, 1] }, o) }
  /** Warning triangle with a bolt or an exclamation mark. */
  warning(at, dir, size, { color = '#f0b81c', ink = '#17171a', sign = '!', ...o } = {}) { const a = hex(color), c = hex(ink), T = textField(sign, size * .42, .2), side = (u, v) => Math.min(v + size * .42, (-v + size * .46) * .5 - Math.abs(u) * .866 + size * .03); return this.mark(at, dir, size, size, (u, v) => { const e = side(u, v); if (e < 0) return 0; return e < size * .055 || T.f(u, v + size * .13) < 0 ? [...c, 1] : [...a, 1] }, o) }
  /** Last word on every point: paint(s, o), o = [r, g, b, rough, metal, relief in metres]; s has p, n, ao, edge, finish, node. */
  paint(f) { this.custom = f; return this }

  // --- numbers for everything that follows
  prepare() { const min = [1e9, 1e9, 1e9], max = [-1e9, -1e9, -1e9]; this.tn = 0; for (const s of this.shells) { s.first = this.tn; this.tn += s.F.length; for (const p of s.P) for (let k = 0; k < 3; k++) { min[k] = Math.min(min[k], p[k]); max[k] = Math.max(max[k], p[k]) } }
    this.min = min; this.max = max; this.big = Math.max(...sub(max, min)); const L = this.look; L.edge ||= clamp(this.big * .0045, .002, .012); const T = this.T = new Float64Array(this.tn * 9), own = this.own = new Int32Array(this.tn), N = this.N = new Float32Array(this.tn * 9)
    this.shells.forEach((s, si) => { const nf = s.nf = s.F.map(f => cross(sub(s.P[f[1]], s.P[f[0]]), sub(s.P[f[2]], s.P[f[0]]))), un = s.un = nf.map(norm), by = s.P.map(() => []), lim = Math.cos(s.crease * D); s.F.forEach((f, i) => f.forEach(v => by[v].push(i)))
      s.F.forEach((f, i) => { own[s.first + i] = si; f.forEach((v, c) => { let n = [0, 0, 0]; for (const g of by[v]) if (dot(un[g], un[i]) >= lim) n = add(n, nf[g]); n = norm(n); const o = (s.first + i) * 9 + c * 3; for (let k = 0; k < 3; k++) { T[o + k] = s.P[v][k]; N[o + k] = n[k] } }) })
      // neighbours, open edges and the sharp outer edges that wear first
      const E = new Map(); s.F.forEach((f, i) => { for (let c = 0; c < 3; c++) { const a = f[c], b = f[(c + 1) % 3], k = a < b ? a * 1e6 + b : b * 1e6 + a; (E.get(k) || E.set(k, []).get(k)).push(i) } }); s.next = s.F.map(() => []); s.sharp = []; s.edges = []; s.open = 0
      for (const [k, l] of E) { const a = Math.floor(k / 1e6), b = k % 1e6; s.edges.push([a, b]); if (l.length !== 2) { s.open++; continue } const [i, j] = l; s.next[i].push(j); s.next[j].push(i); if (dot(un[i], un[j]) < .88) { const c = s.F[j].find(v => v !== a && v !== b); if (dot(un[i], sub(s.P[c], s.P[a])) < -1e-9) s.sharp.push([s.P[a], s.P[b]]) } }
      s.lo = [0, 1, 2].map(k => Math.min(...s.P.map(p => p[k]))); s.hi = [0, 1, 2].map(k => Math.max(...s.P.map(p => p[k]))) })
    this.all = new Bvh(T, own) }
  bvhOf(node) { this.nb ??= new Map(); if (!this.nb.has(node)) { const id = []; this.shells.forEach(s => { if (s.node === node) for (let i = 0; i < s.F.length; i++) id.push(s.first + i) }); const T = new Float64Array(id.length * 9); id.forEach((t, i) => T.set(this.T.subarray(t * 9, t * 9 + 9), i * 9)); this.nb.set(node, new Bvh(T, new Int32Array(id.length))) } return this.nb.get(node) }

  // --- charts: neighbours that face about the same way, laid flat, packed into one square
  unwrap(W) { const C = this.charts = []; this.shells.forEach((s, si) => { const done = new Uint8Array(s.F.length), order = s.F.map((_, i) => i).sort((a, b) => len(s.nf[b]) - len(s.nf[a]))
      for (const seed of order) { if (done[seed]) continue; const F = [seed], n = s.un[seed]; done[seed] = 1; for (let i = 0; i < F.length; i++) for (const j of s.next[F[i]]) if (!done[j] && dot(s.un[j], n) > .74) { done[j] = 1; F.push(j) }
        let m = [0, 0, 0]; for (const i of F) m = add(m, s.nf[i]); let [x, y, z] = basis(len(m) > 1e-14 ? m : n); const V = [...new Set(F.flatMap(i => s.F[i]))].map(v => s.P[v]); let best = [1e9]
        for (let a = 0; a < 90; a += 7.5) { const c = Math.cos(a * D), q = Math.sin(a * D), X = add(mul(x, c), mul(y, q)), Y = add(mul(y, c), mul(x, -q)); let a0 = 1e9, a1 = -1e9, b0 = 1e9, b1 = -1e9; for (const p of V) { const u = dot(p, X), v = dot(p, Y); a0 = Math.min(a0, u); a1 = Math.max(a1, u); b0 = Math.min(b0, v); b1 = Math.max(b1, v) } const A = (a1 - a0 + .004) * (b1 - b0 + .004); if (A < best[0]) best = [A, X, Y, a0, b1, a1 - a0, b1 - b0] }
        let [, X, Y, u0, v1, w, h] = best, seen = 0, tried = 0; const step = Math.max(1, F.length >> 3), B = this.all, far = this.big * .5 // hidden charts get few pixels
        for (let i = 0; i < F.length; i += step) { const t = (s.first + F[i]) * 9, T = this.T, N = s.un[F[i]], g = [(T[t] + T[t + 3] + T[t + 6]) / 3, (T[t + 1] + T[t + 4] + T[t + 7]) / 3, (T[t + 2] + T[t + 5] + T[t + 8]) / 3].map((v, k) => v + N[k] * 2e-4), [bx, by] = basis(N); for (let k = 0; k < 10; k++) { const a = k * 2.4, r = Math.sqrt((k + .5) / 10), d = add(mul(N, Math.sqrt(1 - r * r)), add(mul(bx, r * Math.cos(a)), mul(by, r * Math.sin(a)))); tried++; if (!B.hit(...g, ...d, 1e-6, far, true)) seen++ } }
        C.push({ s: si, F, X, Y, Z: z, u0, v1, w, h, dens: seen === 0 ? .12 : seen / tried < .06 ? .5 : 1 }) } })
    const pad = 3; let k = Math.sqrt(.86 * W * W / C.reduce((a, c) => a + c.w * c.h * c.dens ** 2, 0)); const order = [...C]
    for (; ; k *= .97) { for (const c of C) { c.pw = Math.ceil(c.w * k * c.dens) + 1 + 2 * pad; c.ph = Math.ceil(c.h * k * c.dens) + 1 + 2 * pad } if (C.some(c => c.pw > W || c.ph > W)) continue; order.sort((a, b) => b.ph - a.ph || b.pw - a.pw); let sky = [[0, 0, W]], ok = true
      for (const c of order) { let b = [1e9]; for (let i = 0; i < sky.length; i++) { const x = sky[i][0]; if (x + c.pw > W) break; let y = 0, j = i; while (j < sky.length && sky[j][0] < x + c.pw) y = Math.max(y, sky[j++][1]); if (y < b[0]) b = [y, x] }
        if (b[0] + c.ph > W) { ok = false; break } [c.py, c.px] = b; const e = c.px + c.pw, n = []; for (const [x, y, w] of sky) { if (x + w <= c.px || x >= e) n.push([x, y, w]); else { if (x < c.px) n.push([x, y, c.px - x]); if (x + w > e) n.push([e, y, x + w - e]) } } n.push([c.px, b[0] + c.ph, c.pw]); n.sort((a, b) => a[0] - b[0]); sky = n.reduce((o, q) => (o.length && o.at(-1)[1] === q[1] ? o.at(-1)[2] += q[2] : o.push(q), o), []) }
      if (ok) break }
    this.scale = k; this.pad = pad; const UV = this.UV = new Float32Array(this.tn * 6); this.chartOf = new Int32Array(this.tn)
    C.forEach((c, ci) => { const s = this.shells[c.s], q = k * c.dens; for (const i of c.F) { this.chartOf[s.first + i] = ci; s.F[i].forEach((v, e) => { const p = s.P[v], o = (s.first + i) * 6 + e * 2; UV[o] = (c.px + pad + .5 + (dot(p, c.X) - c.u0) * q) / W; UV[o + 1] = (c.py + pad + .5 + (c.v1 - dot(p, c.Y)) * q) / W }) } }) }

  bakeChart(c, W, maps, fast) { const { px, py, pw, ph } = c, n = pw * ph, tri = new Int32Array(n).fill(-1), bu = new Float32Array(n), bv = new Float32Array(n), s = this.shells[c.s], { UV, T, N } = this, node = this.nodes.get(s.node), B = node.axis || node.slide ? this.bvhOf(s.node) : this.all
    for (const i of c.F) { const o = (s.first + i) * 6, x0 = UV[o] * W - px, y0 = UV[o + 1] * W - py, x1 = UV[o + 2] * W - px, y1 = UV[o + 3] * W - py, x2 = UV[o + 4] * W - px, y2 = UV[o + 5] * W - py, d = (x1 - x0) * (y2 - y0) - (x2 - x0) * (y1 - y0); if (Math.abs(d) < 1e-9) continue
      for (let y = Math.max(0, Math.floor(Math.min(y0, y1, y2) - .8)); y <= Math.min(ph - 1, Math.max(y0, y1, y2) + .8); y++) for (let x = Math.max(0, Math.floor(Math.min(x0, x1, x2) - .8)); x <= Math.min(pw - 1, Math.max(x0, x1, x2) + .8); x++) { const X = x + .5 - x0, Y = y + .5 - y0, u = (X * (y2 - y0) - (x2 - x0) * Y) / d, v = ((x1 - x0) * Y - X * (y1 - y0)) / d, q = y * pw + x, e = 1e-4, ins = u >= -e && v >= -e && u + v <= 1 + e; if (ins || tri[q] < 0 && u > -1.5 && v > -1.5 && u + v < 2.5 && Math.min(u, v, 1 - u - v) * Math.abs(d) > -Math.max(Math.abs(x1 - x0) + Math.abs(y1 - y0), Math.abs(x2 - x0) + Math.abs(y2 - y0), Math.abs(x2 - x1) + Math.abs(y2 - y1))) { const cu = clamp(u), cv = clamp(v, 0, 1 - cu); tri[q] = s.first + i; bu[q] = cu; bv[q] = cv } } }
    const P3 = new Float32Array(n * 3), N3 = new Float32Array(n * 3), ao = new Float32Array(n), R = this.big * .28, rays = fast ? 3 : 6
    for (let q = 0; q < n; q++) { const t = tri[q]; if (t < 0) continue; const o = t * 9, u = bu[q], v = bv[q], w = 1 - u - v; for (let k = 0; k < 3; k++) { P3[q * 3 + k] = T[o + k] * w + T[o + 3 + k] * u + T[o + 6 + k] * v; N3[q * 3 + k] = N[o + k] * w + N[o + 3 + k] * u + N[o + 6 + k] * v } const l = Math.hypot(N3[q * 3], N3[q * 3 + 1], N3[q * 3 + 2]) || 1; for (let k = 0; k < 3; k++) N3[q * 3 + k] /= l
      const g = s.un[t - s.first], nx = g[0], ny = g[1], nz = g[2], X = c.X, Y = c.Y; let sum = 0; const r0 = hash(px + q % pw, py + (q / pw | 0), 7), ox = P3[q * 3] + nx * 3e-4, oy = P3[q * 3 + 1] + ny * 3e-4, oz = P3[q * 3 + 2] + nz * 3e-4
      for (let k = 0; k < rays; k++) { const a = (r0 + k * .618034) * TAU, e = (k + hash(q, k, 3)) / rays, r = Math.sqrt(e), z = Math.sqrt(1 - e); let dx = nx * z + (X[0] * Math.cos(a) + Y[0] * Math.sin(a)) * r, dy = ny * z + (X[1] * Math.cos(a) + Y[1] * Math.sin(a)) * r, dz = nz * z + (X[2] * Math.cos(a) + Y[2] * Math.sin(a)) * r; sum += B.hit(ox, oy, oz, dx, dy, dz, 0, R, false) ? Math.sqrt(B.t / R) * .75 : dy < 0 && this.ground && (this.min[1] - oy) / dy < R ? .6 + .4 * (this.min[1] - oy) / dy / R : 1 } ao[q] = sum / rays }
    const bl = new Float32Array(n), rad = 3; for (let y = 0; y < ph; y++) for (let x = 0; x < pw; x++) { const q = y * pw + x; if (tri[q] < 0) continue; let a = 0, m = 0; for (let j = Math.max(0, y - rad); j <= Math.min(ph - 1, y + rad); j++) for (let i = Math.max(0, x - rad); i <= Math.min(pw - 1, x + rad); i++) { const z = j * pw + i; if (tri[z] >= 0) { a += ao[z]; m++ } } bl[q] = a / m }
    const near = new Map(), eR = this.look.edge, marks = this.marks.filter(m => (!m.node || m.node === s.node) && (!m.finish || m.finish === s.finish)), H = new Float32Array(n), o = [0, 0, 0, 0, 0, 0], S = { p: [0, 0, 0], n: [0, 0, 0], ao: 1, edge: 0, finish: s.finish, node: s.node, color: s.color, wear: s.wear ?? this.look.wear, dirt: s.dirt ?? this.look.dirt, grain: s.grain, seed: s.seed, marks, prop: this }
    for (let q = 0; q < n; q++) { const t = tri[q]; if (t < 0) continue; const p = S.p = [P3[q * 3], P3[q * 3 + 1], P3[q * 3 + 2]]; S.n = [N3[q * 3], N3[q * 3 + 1], N3[q * 3 + 2]]; S.ao = bl[q]
      let L = near.get(t); if (!L) { const f = s.F[t - s.first].map(v => s.P[v]), lo = [0, 1, 2].map(k => Math.min(f[0][k], f[1][k], f[2][k]) - eR), hi = [0, 1, 2].map(k => Math.max(f[0][k], f[1][k], f[2][k]) + eR); near.set(t, L = s.sharp.filter(([a, b]) => { for (let k = 0; k < 3; k++) if (a[k] < lo[k] && b[k] < lo[k] || a[k] > hi[k] && b[k] > hi[k]) return false; return true })) }
      let m = 1e9; for (const [a, b] of L) { const ex = b[0] - a[0], ey = b[1] - a[1], ez = b[2] - a[2], wx = p[0] - a[0], wy = p[1] - a[1], wz = p[2] - a[2], k = clamp((wx * ex + wy * ey + wz * ez) / (ex * ex + ey * ey + ez * ez || 1)), dx = wx - ex * k, dy = wy - ey * k, dz = wz - ez * k; m = Math.min(m, dx * dx + dy * dy + dz * dz) } S.edge = m < eR * eR ? 1 - Math.sqrt(m) / eR : 0
      paintPoint(S, o); H[q] = o[5]; const g = ((py + (q / pw | 0)) * W + px + q % pw) * 3; for (let k = 0; k < 3; k++) maps.color[g + k] = o[k] * 255 + .5; maps.orm[g] = 255 * (.25 + .75 * bl[q]); maps.orm[g + 1] = o[3] * 255 + .5; maps.orm[g + 2] = o[4] * 255 + .5 }
    const k = this.scale * c.dens * 1.15, at = (x, y, d) => x < 0 || y < 0 || x >= pw || y >= ph || tri[y * pw + x] < 0 ? d : H[y * pw + x]
    for (let y = 0; y < ph; y++) for (let x = 0; x < pw; x++) { const q = y * pw + x, g = ((py + y) * W + px + x) * 3; if (tri[q] < 0) continue; const h = H[q], a = clamp((at(x - 1, y, h) - at(x + 1, y, h)) * k / 2, -1, 1), b = clamp((at(x, y + 1, h) - at(x, y - 1, h)) * k / 2, -1, 1), l = Math.hypot(a, b, 1); maps.normal[g] = 127.5 + 127.5 * a / l; maps.normal[g + 1] = 127.5 + 127.5 * b / l; maps.normal[g + 2] = 127.5 + 127.5 / l }
    // spread the border so that small pictures of it do not bleed
    let f = tri.map(v => v >= 0 ? 1 : 0); for (let r = 0; r < 3; r++) { const g = f.slice(); for (let y = 0; y < ph; y++) for (let x = 0; x < pw; x++) { const q = y * pw + x; if (f[q]) continue; for (const [i, j] of [[-1, 0], [1, 0], [0, -1], [0, 1], [-1, -1], [1, 1], [-1, 1], [1, -1]]) { const X = x + i, Y = y + j; if (X < 0 || Y < 0 || X >= pw || Y >= ph || !f[Y * pw + X]) continue; const a = ((py + y) * W + px + x) * 3, b = ((py + Y) * W + px + X) * 3; for (const M of [maps.color, maps.orm, maps.normal]) for (let e = 0; e < 3; e++) M[a + e] = M[b + e]; g[q] = 1; break } } f = g } }

  // --- faults a player would see
  check() { const out = [], S = this.shells, say = (k, t) => out.push(`${k}: ${t}`), f3 = v => v.map(x => +x.toFixed(3)).join(' '), dims = sub(this.max, this.min), mid = mul(add(this.min, this.max), .5), B = S.map(() => null), bvh = i => B[i] ??= new Bvh(this.T.slice(S[i].first * 9, (S[i].first + S[i].F.length) * 9), new Int32Array(S[i].F.length))
    const label = i => `${S[i].node}/${S[i].name} at ${f3(mul(add(S[i].lo, S[i].hi), .5))}`
    if (this.size) dims.forEach((v, k) => { if (Math.abs(v - this.size[k]) > this.size[k] * .02) say('SIZE', `${'xyz'[k]} is ${v.toFixed(3)} m, asked ${this.size[k]}`) })
    if (this.ground && Math.abs(this.min[1]) > .002) say('GROUND', `lowest point at y = ${this.min[1].toFixed(4)}`); if (this.centred) for (const k of [0, 2]) if (Math.abs(mid[k]) > .01) say('CENTRE', `middle of ${'xyz'[k]} at ${mid[k].toFixed(3)}`)
    if (this.tn > this.limit) say('TRIANGLES', `${this.tn} of ${this.limit}; heaviest: ${Object.entries(S.reduce((a, s) => (a[`${s.node}/${s.name}`] = (a[`${s.node}/${s.name}`] || 0) + s.F.length, a), {})).sort((a, b) => b[1] - a[1]).slice(0, 5).map(e => e.join(' ')).join(', ')}`)
    S.forEach((s, i) => { if (s.open) say('OPEN', `${label(i)}: ${s.open} edges without exactly two faces`) })
    const boxes = (a, b, t) => a.lo.every((v, k) => v <= b.hi[k] + t && b.lo[k] <= a.hi[k] + t), cross1 = (P, E, b, t) => { for (const [i, j] of E) { const p = P[i], q = P[j], d = sub(q, p), l = len(d); if (l < 1e-9) continue; const u = mul(d, 1 / l); if (b.hit(...p, ...u, -t, l + t, true)) return true } return false }
    const inside = (p, b) => { let n = 0, t = 1e-7; while (b.hit(...p, .3713, .7391, .5621, t, 1e3) && n < 60) { n++; t = b.t + 1e-6 } return n % 2 === 1 }
    const touch = (i, j, t = .0015) => boxes(S[i], S[j], t) && (cross1(S[i].P, S[i].edges, bvh(j), t) || cross1(S[j].P, S[j].edges, bvh(i), t) || inside(S[i].P[0], bvh(j)) || inside(S[j].P[0], bvh(i)) || S[i].P.some((p, q) => q % 3 === 0 && ['x', 'y', 'z'].some(a => bvh(j).hit(...p, ...AXES[a], -t, t, true))))
    const parts = (ids) => { const g = ids.map(i => i), find = i => { while (g[i] !== i) i = g[i] = g[g[i]]; return i }, at = new Map(ids.map((v, i) => [v, i])); g.forEach((_, i) => g[i] = i); for (let a = 0; a < ids.length; a++) for (let b = a + 1; b < ids.length; b++) if (find(a) !== find(b) && touch(ids[a], ids[b])) g[find(a)] = find(b); const m = new Map(); ids.forEach((v, i) => { const r = find(i); (m.get(r) || m.set(r, []).get(r)).push(v) }); return [...m.values()].sort((a, b) => b.length - a.length) }
    const gap = (c, rest) => { let m = [.08]; for (const j of rest) for (const i of c) if (boxes(S[i], S[j], m[0])) for (const [a, b] of [[i, j], [j, i]]) for (const p of S[a].P) for (const d of Object.values(AXES)) if (bvh(b).hit(...p, ...d, 0, m[0])) m = [bvh(b).t, j]; return m.length > 1 ? `; nearest is ${label(m[1])}, ${(m[0] * 1000).toFixed(1)} mm away` : '' }
    const loose = (l, t) => { for (const c of l.slice(1, 9)) say('FLOATING', `${label(c[0])}${c.length > 1 ? ` and ${c.length - 1} pieces joined to it` : ''} ${c.length > 1 ? 'touch' : 'touches'} ${t}${gap(c, l.filter(x => x !== c).flat())}`) }; loose(parts(S.map((_, i) => i)), 'nothing')
    for (const n of this.nodes.values()) if (n.axis || n.slide) { const ids = S.map((s, i) => s.node === n.name ? i : -1).filter(i => i >= 0); if (!ids.length) { say('EMPTY', n.name); continue } loose(parts(ids), `no other piece of "${n.name}", so it will look loose when that moves`)
      if (n.axis) { const pts = ids.flatMap(i => S[i].P).map(p => { const v = sub(p, n.at); return sub(v, mul(n.axis, dot(v, n.axis))) }), R = Math.max(...pts.map(len)), [x, y] = basis(n.axis), e = pts.filter(p => len(p) > R * .6), c = [x, y].map(a => { const d = e.map(p => dot(p, a)); return (Math.max(...d) + Math.min(...d)) / 2 }); n.off = Math.hypot(...c) / R; if (n.turn[1] - n.turn[0] >= 360 && n.off > .05) say('ORIGIN', `"${n.name}" turns ${(n.off * 100).toFixed(0)} % of its radius off its middle`) }
      const below = new Set([n.name]); for (const m of this.nodes.values()) if (below.has(m.parent)) below.add(m.name); const mv = S.map((s, i) => below.has(s.node) ? i : -1).filter(i => i >= 0), st = S.map((s, i) => below.has(s.node) ? -1 : i).filter(i => i >= 0), rest = new Set(), hit = new Map(); for (const i of mv) for (const j of st) if (touch(i, j, 0)) rest.add(i * 1e5 + j)
      const N = 24; for (let k = 1; k <= N; k++) for (const i of mv) { const a = n.axis && lerp(n.turn[0], n.turn[1], n.turn[1] - n.turn[0] >= 360 ? k / (N + 1) : k / N), c = Math.cos(a * D), q = Math.sin(a * D), P = n.axis ? S[i].P.map(p => { const v = sub(p, n.at), u = n.axis; return add(n.at, add(add(mul(v, c), mul(cross(u, v), q)), mul(u, dot(u, v) * (1 - c)))) }) : S[i].P.map(p => add(p, mul(n.slide, k / N))), lo = [0, 1, 2].map(k => Math.min(...P.map(p => p[k]))), hi = [0, 1, 2].map(k => Math.max(...P.map(p => p[k]))); for (const j of st) { const key = i * 1e5 + j; if (rest.has(key) || hit.has(key) || !boxes({ lo, hi }, S[j], 0)) continue; if (cross1(P, S[i].edges, bvh(j), 0)) hit.set(key, n.axis ? `${a.toFixed(0)} degrees` : `${(100 * k / N).toFixed(0)} % of its way`) } }
      for (const [k, w] of [...hit].slice(0, 6)) say('COLLIDES', `${label(Math.floor(k / 1e5))} runs into ${label(k % 1e5)} at ${w}`) }
    const T = this.T, z = new Map(); for (let t = 0; t < this.tn; t++) { const i = this.own[t], n = S[i].un[t - S[i].first], o = t * 9; if (len(S[i].nf[t - S[i].first]) < 2e-6) continue; const c = [0, 1, 2].map(k => (T[o + k] + T[o + 3 + k] + T[o + 6 + k]) / 3); if (this.all.hit(...c, ...n, -3e-4, 3e-4, true, i)) { const j = this.own[this.all.tri], m = S[j].un[this.all.tri - S[j].first]; if (dot(m, n) > .99 && !this.all.hit(...c, ...n, 5e-4, .02, true)) z.set(Math.min(i, j) * 1e5 + Math.max(i, j), 1) } }
    for (const k of [...z.keys()].slice(0, 6)) say('FLICKER', `${label(Math.floor(k / 1e5))} and ${label(k % 1e5)} have faces in the same plane; move one by a millimetre`)
    const dead = S.map((s, i) => i).filter(i => this.charts.every(c => c.s !== i || c.dens < .2)); if (dead.length) say('HIDDEN', `nobody can see ${dead.slice(0, 5).map(label).join('; ')}${dead.length > 5 ? ` and ${dead.length - 5} more` : ''}`)
    if (!this.marks.length) say('PLAIN', 'no lettering, label, stripe or warning anywhere; real machines carry some'); const fin = new Set(S.map(s => s.finish)); if (fin.size < 3) say('PLAIN', `only ${fin.size} finishes`)
    return out }

  glb(maps, W) { const bin = [], views = [], acc = []; let off = 0; const view = (b, target) => { const pad = (4 - b.length % 4) % 4; bin.push(b, Buffer.alloc(pad)); views.push({ buffer: 0, byteOffset: off, byteLength: b.length, ...(target && { target }) }); off += b.length + pad; return views.length - 1 }
    const put = (a, type, n) => { const f = Float32Array.from(a), o = { bufferView: view(Buffer.from(f.buffer), 34962), componentType: 5126, count: f.length / n, type }; if (type === 'VEC3') { o.min = [1e9, 1e9, 1e9]; o.max = [-1e9, -1e9, -1e9]; f.forEach((v, i) => { o.min[i % 3] = Math.min(o.min[i % 3], v); o.max[i % 3] = Math.max(o.max[i % 3], v) }) } return acc.push(o) - 1 }
    const fin = [...new Set(this.shells.map(s => s.finish))], names = [...this.nodes.keys()].filter(n => this.shells.some(s => s.node === n) || [...this.nodes.values()].some(m => m.parent === n)), nodes = [{ name: this.name, children: [] }], meshes = []
    for (const n of names) { const N = this.nodes.get(n), up = N.parent ? this.nodes.get(N.parent).at : [0, 0, 0], prims = []
      for (const m of fin) { const pos = [], nor = [], uv = [], tan = [], idx = [], seen = new Map(); this.shells.forEach(s => { if (s.node !== n || s.finish !== m) return; for (let i = 0; i < s.F.length; i++) { const t = s.first + i, c = this.charts[this.chartOf[t]]; for (let e = 0; e < 3; e++) { const p = [0, 1, 2].map(k => this.T[t * 9 + e * 3 + k] - N.at[k]), q = [0, 1, 2].map(k => this.N[t * 9 + e * 3 + k]), u = [this.UV[t * 6 + e * 2], this.UV[t * 6 + e * 2 + 1]], key = `${s.first},${s.F[i][e]},${this.chartOf[t]},${q.map(v => Math.round(v * 500))}`; let id = seen.get(key); if (id === undefined) { let X = sub(c.X, mul(q, dot(q, c.X))); X = len(X) < 1e-5 ? basis(q)[0] : norm(X); seen.set(key, id = pos.length / 3); pos.push(...p); nor.push(...q); uv.push(...u); tan.push(...X, dot(cross(q, X), c.Y) < 0 ? -1 : 1) } idx.push(id) } } })
        if (idx.length) prims.push({ attributes: { POSITION: put(pos, 'VEC3', 3), NORMAL: put(nor, 'VEC3', 3), TANGENT: put(tan, 'VEC4', 4), TEXCOORD_0: put(uv, 'VEC2', 2) }, indices: acc.push({ bufferView: view(Buffer.from(Uint32Array.from(idx).buffer), 34963), componentType: 5125, count: idx.length, type: 'SCALAR' }) - 1, material: fin.indexOf(m) }) }
      const o = { name: n, translation: sub(N.at, up) }; if (prims.length) o.mesh = meshes.push({ name: n, primitives: prims }) - 1; nodes.push(o) }
    names.forEach((n, i) => { const p = this.nodes.get(n).parent; (nodes[p ? names.indexOf(p) + 1 : 0].children ??= []).push(i + 1) })
    const images = ['color', 'orm', 'normal'].map((k, i) => ({ name: k, mimeType: 'image/jpeg', bufferView: view(encodeJPEG(maps[k], W, W, [92, 90, 92][i])) }))
    const g = { asset: { version: '2.0', generator: 'propkit' }, scene: 0, scenes: [{ nodes: [0] }], nodes, meshes, images, samplers: [{ magFilter: 9729, minFilter: 9987, wrapS: 33071, wrapT: 33071 }], textures: [0, 1, 2].map(source => ({ sampler: 0, source })), accessors: acc, bufferViews: views, buffers: [{ byteLength: off }],
      materials: fin.map(m => ({ name: m, pbrMetallicRoughness: { baseColorTexture: { index: 0 }, metallicRoughnessTexture: { index: 1 } }, normalTexture: { index: 2 }, occlusionTexture: { index: 1 }, ...(m === 'lamp' && { emissiveTexture: { index: 0 }, emissiveFactor: [.6, .6, .6] }) })) }
    let js = Buffer.from(JSON.stringify(g)); js = Buffer.concat([js, Buffer.alloc((4 - js.length % 4) % 4, 32)]); const u = (...a) => { const b = Buffer.alloc(a.length * 4); a.forEach((v, i) => b.writeUInt32LE(v, i * 4)); return b }
    return Buffer.concat([u(0x46546c67, 2, 28 + js.length + off, js.length, 0x4e4f534a), js, u(off, 0x004e4942), ...bin]) }

  // --- pictures: sun, sky, one glossy bounce
  shade(maps, W, e, d, depth, rnd) { const B = this.all, sun = this.sun, sky = d => { if (d[1] < 0) return [.2, .19, .175]; const k = (1 - d[1]) ** 3, w = .75 + .25 * Math.sin(Math.atan2(d[0], d[2]) * 2 + 1); return [(.34 + .56 * k) * w, (.44 + .46 * k) * w, (.62 + .3 * k) * w] }, G = this.min[1]
    const hit = B.hit(...e, ...d, 1e-5, 100), t = hit ? B.t : 1e9, tr = B.tri, u = B.u, v = B.v, tg = d[1] < 0 ? (G - e[1]) / d[1] : 1e9; let p, n, c, ro, me, ao = 1; const dotn = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2]
    if (tg < t) { p = add(e, mul(d, tg)); n = [0, 1, 0]; const f = Math.exp(-((p[0] ** 2 + p[2] ** 2) / (this.big * 3) ** 2)); c = [.29, .27, .24].map((x, k) => (x * (.93 + .14 * noise(p[0] * 9, 0, p[2] * 9))) * f + [.4, .42, .45][k] * (1 - f)); ro = .95; me = 0 } else if (!hit) return sky(d)
    else { p = add(e, mul(d, t)); const w = 1 - u - v, q = tr * 9, z = tr * 6, U = this.UV; n = norm([0, 1, 2].map(k => this.N[q + k] * w + this.N[q + 3 + k] * u + this.N[q + 6 + k] * v)); const X = (U[z] * w + U[z + 2] * u + U[z + 4] * v) * W, Y = (U[z + 1] * w + U[z + 3] * u + U[z + 5] * v) * W, o = (clamp(Y | 0, 0, W - 1) * W + clamp(X | 0, 0, W - 1)) * 3
      if (this.clay) { c = [.45, .45, .45]; ro = .6; me = 0 } else { c = [0, 1, 2].map(k => LIN[maps.color[o + k]]); ao = maps.orm[o] / 255; ro = Math.max(.08, maps.orm[o + 1] / 255); me = maps.orm[o + 2] / 255; const ch = this.charts[this.chartOf[tr]], T = norm(sub(ch.X, mul(n, dot(n, ch.X)))), Bt = cross(n, T), m = [0, 1, 2].map(k => maps.normal[o + k] / 127.5 - 1); n = norm(add(add(mul(T, m[0]), mul(Bt, m[1])), mul(n, m[2]))) }
      const q2 = dotn(n, d); if (q2 > 0) n = norm(sub(n, mul(d, q2 * 1.02))) }
    const s = add(p, mul(n, 7e-4)), V = mul(d, -1), nv = Math.max(.03, dotn(n, V)), F0 = c.map(x => .04 * (1 - me) + x * me), out = [0, 0, 0], nl = dotn(n, sun)
    if (nl > 0) { const j = norm(sun.map(x => x + (rnd() - .5) * .05)); if (!B.hit(...s, ...j, 0, 50, true)) { const h = norm(add(V, sun)), nh = Math.max(0, dotn(n, h)), vh = Math.max(0, dotn(V, h)), a = Math.max(.02, ro * ro) ** 2, D1 = a / PI / ((nh * nh * (a - 1) + 1) ** 2), k = (ro + 1) ** 2 / 8, Gm = 1 / (4 * (nl * (1 - k) + k) * (nv * (1 - k) + k)); for (let i = 0; i < 3; i++) { const f = F0[i] + (1 - F0[i]) * (1 - vh) ** 5; out[i] += nl * [6.2, 5.9, 5.3][i] * (c[i] * (1 - me) / PI * (1 - f) + D1 * Gm * f) } } }
    const r1 = rnd(), r2 = rnd() * TAU, r = Math.sqrt(r1), [bx, by] = basis(n), dd = add(mul(n, Math.sqrt(1 - r1)), add(mul(bx, r * Math.cos(r2)), mul(by, r * Math.sin(r2)))), L = B.hit(...s, ...dd, 0, this.big, true) ? [.09, .085, .08] : sky(dd); for (let i = 0; i < 3; i++) out[i] += c[i] * (1 - me) * L[i] * .95
    const rf = norm(add(sub(d, mul(n, 2 * dotn(d, n))), mul(sub(dd, mul(n, .5)), ro * ro))), fr = F0.map(x => x + (Math.max(1 - ro, x) - x) * (1 - nv) ** 5); if (dotn(rf, n) > 0) { const Q = depth && ro < .7 && (me > .3 || ro < .3) ? this.shade(maps, W, s, rf, 0, rnd) : B.hit(...s, ...rf, 0, this.big, true) ? [.1, .09, .085] : sky(rf); for (let i = 0; i < 3; i++) out[i] += fr[i] * Q[i] * .9 } return out }
  picture(px, w, x0, y0, sz, view, maps, W, spp, k, K) { const { az, el, dist, to, fov = 30 } = view, a = az * D, l = el * D, F = [Math.cos(a) * Math.cos(l), Math.sin(l), -Math.sin(a) * Math.cos(l)], eye = add(to, mul(F, dist)), X = norm(cross([0, 1, 0], F)), Y = cross(F, X), tf = Math.tan(fov * D / 2); this.sun = norm(add(add(mul(X, -.75), [0, 1.15, 0]), mul([F[0], 0, F[2]], .75))); let sd = 1 + k * 7919; const rnd = () => (sd = Math.imul(sd ^ sd >>> 15, 0x2c1b3c6d) + 0x6d2b79f5 | 0, ((sd ^ sd >>> 13) >>> 0) / 4294967296)
    for (let y = k; y < sz; y += K) for (let x = 0; x < sz; x++) { const s = [0, 0, 0]; for (let i = 0; i < spp; i++) { const u = ((x + rnd()) / sz * 2 - 1) * tf, v = (1 - (y + rnd()) / sz * 2) * tf, c = this.shade(maps, W, eye, norm(add(mul(F, -1), add(mul(X, u), mul(Y, v)))), 1, rnd); for (let j = 0; j < 3; j++) s[j] += Math.min(c[j], 5) / spp } const o = ((y0 + y) * w + x0 + x) * 3; for (let j = 0; j < 3; j++) { const v = s[j] * .8; px[o + j] = 255 * clamp(v * (2.51 * v + .03) / (v * (2.43 * v + .59) + .14)) ** (1 / 2.2) } } }

  /** Makes DIR/name.glb, name.json (axes) and sheet.png, and prints the faults. Flags when you run your file: --draft (quick), --clay, --look az,el,dist,x,y,z (one large picture). */
  async build(dir = 'out', { texture = 2048 } = {}) { const arg = process.argv.slice(2), val = f => { const i = arg.indexOf(f); return i < 0 ? null : arg[i + 1].split(',').map(Number) }, draft = arg.includes('--draft'), W = draft ? 1024 : texture, look = val('--look'); this.clay = arg.includes('--clay'); this.prepare(); this.unwrap(W)
    const mid = mul(add(this.min, this.max), .5), dia = len(sub(this.max, this.min)), far = dia * 2.05, one = (az, el, d = far, to = mid) => ({ az, el, dist: d, to }), hi = [mid[0], lerp(mid[1], this.max[1], .45), mid[2]], lo = [mid[0], lerp(mid[1], this.min[1], .45), mid[2]]
    const views = look ? [one(look[0], look[1], look[2], look.length > 3 ? look.slice(3, 6) : mid)] : [one(35, 14), one(-40, 14), one(145, 14), one(215, 22), one(30, 38, far * .6, hi), one(-150, 6, far * .6, lo)], sz = look ? 1100 : draft ? 480 : 640, cols = look ? 1 : 3, w = sz * cols, h = sz * views.length / cols, n = W * W * 3
    const run = async (sab, k, K, sync) => { const maps = { color: new Uint8Array(sab, 0, n), orm: new Uint8Array(sab, n, n), normal: new Uint8Array(sab, 2 * n, n) }, next = new Int32Array(sync); for (let i; (i = Atomics.add(next, 0, 1)) < this.charts.length;) this.bakeChart(this.charts[this.bySize[i]], W, maps, draft)
      Atomics.add(next, 1, 1); Atomics.notify(next, 1); for (let v; (v = Atomics.load(next, 1)) < K;) Atomics.wait(next, 1, v); const px = new Uint8Array(sab, 3 * n, w * h * 3); views.forEach((v, i) => this.picture(px, w, i % cols * sz, Math.floor(i / cols) * sz, sz, v, maps, W, draft ? 2 : 5, k, K)) }
    this.bySize = this.charts.map((_, i) => i).sort((a, b) => this.charts[b].pw * this.charts[b].ph - this.charts[a].pw * this.charts[a].ph)
    if (!isMainThread) { const { propkit: q } = workerData; await run(q.sab, q.k, q.K, q.sync); parentPort.postMessage('done'); return new Promise(() => setInterval(() => {}, 1e6)) }
    const t0 = Date.now(), sab = new SharedArrayBuffer(3 * n + w * h * 3), sync = new SharedArrayBuffer(8), K = clamp(availableParallelism() - 2, 1, 10), base = new Uint8Array(sab, 0, 3 * n); base.fill(128, 0, n); base.fill(200, n, 2 * n); for (let i = 2 * n; i < 3 * n; i += 3) { base[i] = base[i + 1] = 128; base[i + 2] = 255 }
    const work = Promise.all(Array.from({ length: K }, (_, k) => new Promise((ok, no) => { const wk = new Worker(process.argv[1], { argv: arg, workerData: { propkit: { sab, sync, k, K } } }); wk.on('message', () => { wk.terminate(); ok() }); wk.on('error', no) })))
    const faults = this.check(); await work; mkdirSync(dir, { recursive: true }); const px = new Uint8Array(sab, 3 * n), pic = join(dir, look ? 'look.png' : 'sheet.png'); writeFileSync(pic, png(px, w, h))
    if (!look) { const maps = { color: base.subarray(0, n), orm: base.subarray(n, 2 * n), normal: base.subarray(2 * n) }, b = this.glb(maps, W), J = {}; for (const m of this.nodes.values()) if (m.axis || m.slide) J[m.name] = m.axis ? { axis: m.axis.map(v => +v.toFixed(6)), ...(m.turn[1] - m.turn[0] < 360 && { turn: m.turn }) } : { slide: m.slide }; writeFileSync(join(dir, `${this.name}.glb`), b); writeFileSync(join(dir, `${this.name}.json`), JSON.stringify(J, null, 1) + '\n')
      console.log(`${this.name}: ${sub(this.max, this.min).map(v => v.toFixed(3)).join(' x ')} m, ${this.tn} triangles, ${this.shells.length} pieces, ${new Set(this.shells.map(s => s.finish)).size} materials, ${(1000 / this.scale).toFixed(1)} mm a texel, ${(b.length / 1e6).toFixed(1)} MB${draft ? '  (DRAFT: build again without --draft)' : ''}`) }
    console.log(faults.length ? faults.join('\n') : 'no faults found by the checks'); console.log(`open ${pic}   (${((Date.now() - t0) / 1000).toFixed(1)} s)`); return faults }
}
const LIN = Float32Array.from({ length: 256 }, (_, i) => { i /= 255; return i <= .04045 ? i / 12.92 : ((i + .055) / 1.055) ** 2.4 })
function png(px, w, h) { const raw = Buffer.alloc(h * (w * 3 + 1)), tab = Int32Array.from({ length: 256 }, (_, n) => { for (let k = 0; k < 8; k++) n = n & 1 ? 0xedb88320 ^ n >>> 1 : n >>> 1; return n }); for (let y = 0; y < h; y++) raw.set(px.subarray(y * w * 3, (y + 1) * w * 3), y * (w * 3 + 1) + 1)
  const ch = (t, d) => { const b = Buffer.concat([Buffer.from(t), d]), l = Buffer.alloc(4), e = Buffer.alloc(4); let c = -1; for (const x of b) c = tab[(c ^ x) & 255] ^ c >>> 8; l.writeUInt32BE(d.length); e.writeUInt32BE(~c >>> 0); return Buffer.concat([l, b, e]) }, H = Buffer.alloc(13); H.writeUInt32BE(w, 0); H.writeUInt32BE(h, 4); H[8] = 8; H[9] = 2; return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), ch('IHDR', H), ch('IDAT', deflateSync(raw)), ch('IEND', Buffer.alloc(0))]) }

// ------------------------------------------------------------------ baseline JPEG
const ZZ=[0,1,8,16,9,2,3,10,17,24,32,25,18,11,4,5,12,19,26,33,40,48,41,34,27,20,13,6,7,14,21,28,35,42,49,56,57,50,43,36,29,22,15,23,30,37,44,51,58,59,52,45,38,31,39,46,53,60,61,54,47,55,62,63]
const QL=[16,11,10,16,24,40,51,61,12,12,14,19,26,58,60,55,14,13,16,24,40,57,69,56,14,17,22,29,51,87,80,62,18,22,37,56,68,109,103,77,24,35,55,64,81,104,113,92,49,64,78,87,103,121,120,101,72,92,95,98,112,100,103,99]
const QC=[17,18,24,47,99,99,99,99,18,21,26,66,99,99,99,99,24,26,56,99,99,99,99,99,47,66,99,99,99,99,99,99,...Array(32).fill(99)]
// One generic Huffman table: DC 0..11 in 4 bits; AC built by length from the actual statistics (see huff()).
const COS=[];for(let u=0;u<8;u++)for(let x=0;x<8;x++)COS.push((u?1:Math.SQRT1_2)*Math.cos((2*x+1)*u*Math.PI/16)/2)
function huff(freq){ // JPEG annex K.2 with the reserved all-ones code
  const f=[...freq,1],size=Array(257).fill(0),other=Array(257).fill(-1)
  for(;;){let a=-1,b=-1;for(let i=0;i<257;i++)if(f[i]){if(a<0||f[i]<=f[a]){b=a;a=i}else if(b<0||f[i]<=f[b])b=i};if(b<0)break
    f[a]+=f[b];f[b]=0;for(let i=a,j=b;;){size[i]++;if(other[i]<0){other[i]=j;break}i=other[i]};for(let i=b;i>=0;i=other[i]){size[i]++}}
  const bits=Array(64).fill(0);for(const s of size)if(s)bits[s]++
  for(let i=63;i>16;i--)while(bits[i]>0){let j=i-2;while(!bits[j])j--;bits[i]-=2;bits[i-1]++;bits[j+1]+=2;bits[j]--}
  let i=16;while(!bits[i])i--;bits[i]--
  const vals=[];for(let s=1;s<64;s++)for(let v=0;v<256;v++)if(size[v]===s)vals.push(v)
  const code=[],len=[];let c=0,k=0;for(let l=1;l<=16;l++){for(let n=0;n<bits[l];n++){code[vals[k]]=c++;len[vals[k++]]=l}c<<=1}
  return {bits:bits.slice(1,17),vals,code,len}}
function encodeJPEG(rgb,W,H,q=90){ const s=q<50?5000/q:200-2*q,Q=[QL,QC].map(t=>t.map(v=>Math.max(1,Math.min(255,Math.floor((v*s+50)/100)))))
  const syms=[],F=[0,1,2,3].map(()=>Array(256).fill(0)),pd=[0,0,0],blk=new Float32Array(64),tmp=new Float32Array(64),out=new Int32Array(64)
  const put=(t,v,b,n)=>{F[t][v]++;syms.push(t<<8|v,b,n)}
  const cat=v=>{v=Math.abs(v);let n=0;while(v){n++;v>>=1}return n}
  for(let by=0;by<H;by+=8)for(let bx=0;bx<W;bx+=8)for(let c=0;c<3;c++){
    for(let y=0;y<8;y++)for(let x=0;x<8;x++){const p=((by+y)*W+bx+x)*3,r=rgb[p],g=rgb[p+1],b=rgb[p+2]
      blk[y*8+x]=c===0?.299*r+.587*g+.114*b-128:c===1?-.168736*r-.331264*g+.5*b:.5*r-.418688*g-.081312*b}
    for(let y=0;y<8;y++)for(let u=0;u<8;u++){let a=0;for(let x=0;x<8;x++)a+=COS[u*8+x]*blk[y*8+x];tmp[y*8+u]=a}
    for(let u=0;u<8;u++)for(let v=0;v<8;v++){let a=0;for(let y=0;y<8;y++)a+=COS[v*8+y]*tmp[y*8+u];out[v*8+u]=Math.round(a/Q[c?1:0][v*8+u])}
    const t=c?1:0,d=out[0]-pd[c];pd[c]=out[0];let n=cat(d);put(t,n,d<0?d+(1<<n)-1:d,n)
    let run=0,last=63;while(last>0&&!out[ZZ[last]])last--
    for(let k=1;k<=last;k++){const v=out[ZZ[k]];if(!v){run++;continue}while(run>15){put(2+t,0xF0,0,0);run-=16}n=cat(v);put(2+t,run<<4|n,v<0?v+(1<<n)-1:v,n);run=0}
    if(last<63)put(2+t,0,0,0)}
  const HT=F.map(huff),o=[0xFF,0xD8,0xFF,0xE0,0,16,74,70,73,70,0,1,1,0,0,1,0,1,0,0]
  for(let i=0;i<2;i++)o.push(0xFF,0xDB,0,67,i,...ZZ.map(z=>Q[i][z]))
  o.push(0xFF,0xC0,0,17,8,H>>8,H&255,W>>8,W&255,3,1,0x11,0,2,0x11,1,3,0x11,1)
  HT.forEach((h,i)=>{const l=19+h.vals.length;o.push(0xFF,0xC4,l>>8,l&255,(i>>1)<<4|(i&1),...h.bits,...h.vals)})
  o.push(0xFF,0xDA,0,12,3,1,0,2,0x11,3,0x11,0,63,0)
  const body=Buffer.alloc(syms.length*3+16);let p=0,acc=0,nb=0
  const w=(v,n)=>{for(let i=n-1;i>=0;i--){acc=acc<<1|(v>>i&1);if(++nb===8){body[p++]=acc;if(acc===255)body[p++]=0;acc=0;nb=0}}}
  for(let i=0;i<syms.length;i+=3){const h=HT[syms[i]>>8],v=syms[i]&255;w(h.code[v],h.len[v]);if(syms[i+2])w(syms[i+1],syms[i+2])}
  while(nb)w(1,1)
  return Buffer.concat([Buffer.from(o),body.subarray(0,p),Buffer.from([0xFF,0xD9])])}
