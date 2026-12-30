// Fine ground mask, 1 m per texel: R = signed distance to the nearest street edge, G = trodden or built ground
import*as T from'three';import{U}from'../gfx/shared.js';import{world,TOWNS}from'./gen.js';import{clamp}from'../core/util.js';
export const MN=4096;let M=null;
export const plazas=[];
const I=(x)=>x+2048;
export function initMask(){M=new Uint8Array(MN*MN*2);world.mask=M;for(const r of world.roads)street(r.pts,r.w>3?2.5:1.45);return M}
// half width w in metres; distances are kept up to 8 m on either side of the edge
export function street(P,w){const R=w+8;for(let i=0;i<P.length-1;i++){const a=P[i],b=P[i+1],dx=b[0]-a[0],dz=b[1]-a[1],L=dx*dx+dz*dz||1;const x0=Math.max(0,Math.floor(I(Math.min(a[0],b[0])-R))),x1=Math.min(MN-1,Math.ceil(I(Math.max(a[0],b[0])+R))),z0=Math.max(0,Math.floor(I(Math.min(a[1],b[1])-R))),z1=Math.min(MN-1,Math.ceil(I(Math.max(a[1],b[1])+R)));for(let z=z0;z<=z1;z++)for(let x=x0;x<=x1;x++){const X=x+.5-2048-a[0],Z=z+.5-2048-a[1],t=clamp((X*dx+Z*dz)/L),d=Math.hypot(X-dx*t,Z-dz*t),v=(.5+(w-d)/16)*255;if(v>0){const k=(z*MN+x)*2;if(v>M[k])M[k]=v>255?255:v}}}}
export function disc(cx,cz,r){const R=r+8;for(let z=Math.max(0,Math.floor(I(cz-R)));z<=Math.min(MN-1,I(cz+R));z++)for(let x=Math.max(0,Math.floor(I(cx-R)));x<=Math.min(MN-1,I(cx+R));x++){const d=Math.hypot(x+.5-2048-cx,z+.5-2048-cz),v=(.5+(r-d)/16)*255,k=(z*MN+x)*2;if(v>M[k])M[k]=v>255?255:v}}
// oriented box of bare ground with a soft rim (under and around buildings)
export function clearBox(cx,cz,ry,hw,hd,soft=1.6,v0=1){if(!M)return;const c=Math.cos(ry),s=Math.sin(ry),R=Math.hypot(hw,hd)+soft;for(let z=Math.max(0,Math.floor(I(cz-R)));z<=Math.min(MN-1,I(cz+R));z++)for(let x=Math.max(0,Math.floor(I(cx-R)));x<=Math.min(MN-1,I(cx+R));x++){const X=x+.5-2048-cx,Z=z+.5-2048-cz,u=Math.abs(X*c-Z*s)-hw,w=Math.abs(X*s+Z*c)-hd,d=Math.hypot(Math.max(u,0),Math.max(w,0)),v=clamp(1-d/soft)*255*v0,k=(z*MN+x)*2+1;if(v>M[k])M[k]=v}}
export function mk(x,z,c){const i=clamp(I(x)|0,0,MN-1),j=clamp(I(z)|0,0,MN-1);return M[(j*MN+i)*2+c]/255}
// metres inside (positive) or outside (negative) the nearest street; -8 when far
export const streetD=(x,z)=>(mk(x,z,0)-.5)*16;
export function uploadMask(){const t=new T.DataTexture(M,MN,MN,T.RGFormat,T.UnsignedByteType);t.minFilter=t.magFilter=T.LinearFilter;t.generateMipmaps=false;t.unpackAlignment=2;t.needsUpdate=true;U.uMask.value=t;const P=[];for(let i=0;i<10;i++){const p=plazas[i];P.push(new T.Vector4(p?p.x:0,p?p.z:0,p?p.r:-1,p?p.k:0))}U.uPlz.value=P}
