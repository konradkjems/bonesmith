// node psnr.mjs REF A B …   RMS error against REF, and sharpness (mean gradient) relative to it
import { read } from './pngdiff.mjs';
const luma=p=>{const l=new Float32Array(p.w*p.h);for(let i=0;i<l.length;i++)l[i]=.299*p.o[i*p.c]+.587*p.o[i*p.c+1]+.114*p.o[i*p.c+2];return l};
const grad=(l,w)=>{let s=0;for(let i=w;i<l.length;i++)s+=Math.abs(l[i]-l[i-1])+Math.abs(l[i]-l[i-w]);return s/l.length};
const f=process.argv.slice(2),r=read(f[0]),R=luma(r),g=grad(R,r.w);
for(const n of f.slice(1)){const p=read(n),L=luma(p);let e=0;for(let i=0;i<L.length;i++)e+=(L[i]-R[i])**2;e/=L.length;console.log(n.split('/').pop().padEnd(16),'rms',Math.sqrt(e).toFixed(2),'psnr',(10*Math.log10(65025/e)).toFixed(2),'sharp',(grad(L,p.w)/g).toFixed(3))}
