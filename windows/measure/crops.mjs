// node crops.mjs OUT x y w h zoom A.png B.png …   the same part of each, side by side in rows of 3, whole pixels
import fs from 'fs'; import zlib from 'zlib'; import { read } from './pngdiff.mjs';
const [out,...r]=process.argv.slice(2),[x0,y0,w,h,z]=r.slice(0,5).map(Number),f=r.slice(5),cols=3,rows=Math.ceil(f.length/3),g=6,W=cols*(w*z+g),H=rows*(h*z+g),o=Buffer.alloc((W*3+1)*H);
f.forEach((n,k)=>{const p=read(n),X=(k%cols)*(w*z+g),Y=((k/cols)|0)*(h*z+g);for(let y=0;y<h*z;y++)for(let x=0;x<w*z;x++){const a=((y0+(y/z|0))*p.w+x0+(x/z|0))*p.c,b=(Y+y)*(W*3+1)+1+(X+x)*3;for(let c=0;c<3;c++)o[b+c]=p.o[a+c]}});
const T=new Int32Array(256).map((_,n)=>{for(let k=0;k<8;k++)n=n&1?0xedb88320^(n>>>1):n>>>1;return n}),crc=b=>{let c=-1;for(const v of b)c=T[(c^v)&255]^(c>>>8);return~c>>>0};
const ch=(t,d)=>{const b=Buffer.alloc(d.length+12);b.writeUInt32BE(d.length);b.write(t,4,'latin1');d.copy(b,8);b.writeUInt32BE(crc(b.subarray(4,d.length+8)),d.length+8);return b},hd=Buffer.alloc(13);hd.writeUInt32BE(W);hd.writeUInt32BE(H,4);hd[8]=8;hd[9]=2;
fs.writeFileSync(out,Buffer.concat([Buffer.from([137,80,78,71,13,10,26,10]),ch('IHDR',hd),ch('IDAT',zlib.deflateSync(o)),ch('IEND',Buffer.alloc(0))]));
