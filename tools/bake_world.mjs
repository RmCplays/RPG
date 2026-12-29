import{generate,world,drawMap,POIS,TOWNS,GN,CN}from'../src/world/gen.js';import zlib from'zlib';import fs from'fs';import sharp from'sharp';
await generate();const N=GN*GN,q=new Uint8Array(N*2);let p=0;for(let i=0;i<N;i++){const v=Math.round(world.G[i]*64),d=(v-p)<<16>>16;p=v;q[i]=d&255;q[N+i]=d>>8&255}
const enc=a=>{const M=CN*CN,o=new Uint8Array(M*4);for(let c=0;c<4;c++){let p=0;for(let i=0;i<M;i++){const v=a[i*4+c];o[c*M+i]=v-p&255;p=v}}return o};
const R=v=>Math.round(v*10)/10;const h=Buffer.from(JSON.stringify({roads:world.roads.map(r=>({w:r.w,pts:r.pts.map(p=>p.map(R))})),bridges:world.bridges,poiH:POIS.map(p=>R(p.h))}));const L=Buffer.alloc(4);L.writeUInt32LE(h.length);
const z=zlib.gzipSync(Buffer.concat([L,h,q,enc(world.ctrlA),enc(world.ctrlB),enc(world.tint)]),{level:9});fs.writeFileSync('assets/world.dat',z);
let im;const cv={getContext:()=>({createImageData:(w,h)=>({data:new Uint8ClampedArray(w*h*4)}),putImageData:i=>im=i})};drawMap(cv,2048);await sharp(Buffer.from(im.data),{raw:{width:2048,height:2048,channels:4}}).removeAlpha().webp({quality:80}).toFile('assets/map.webp');
console.log('world.dat',z.length,'map',fs.statSync('assets/map.webp').size,'low pois',POIS.filter(p=>p.h<2.7).map(p=>p.id).join(),'bridges',world.bridges.length);await sharp('assets/map.webp').resize(900).png().toFile('/tmp/map.png');
