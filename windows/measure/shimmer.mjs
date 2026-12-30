// node shimmer.mjs A.png B.png C.png …   pictures of a still camera, one after the other: the mean step from each to the next, and the share of pixels that step by more than 12 of 255
import { read } from './pngdiff.mjs';
const p = process.argv.slice(2).map(read), n = p[0].w * p[0].h; let sum = 0, big = 0;
for (let i = 1; i < p.length; i++) for (let a = 0; a < n; a++) { const d = Math.abs(p[i].o[a * p[i].c + 1] - p[i - 1].o[a * p[i - 1].c + 1]); sum += d; if (d > 12) big++; }
console.log('mean step', (sum / n / (p.length - 1)).toFixed(3), ' over 12:', (100 * big / n / (p.length - 1)).toFixed(2) + ' %');
