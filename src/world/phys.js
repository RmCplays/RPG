import RAPIER from'@dimforge/rapier3d-compat';import{world as W,HN,height}from'./gen.js';
export const P={R:RAPIER,w:null};export const G_STATIC=1,G_CHAR=2,G_RAG=4,G_PROJ=8,G_VEH=16;
export const grp=(m,f)=>(m<<16)|f;
export async function initPhys(){await RAPIER.init();P.w=new RAPIER.World({x:0,y:-18,z:0});P.w.timestep=1/60;P.cells=new Map();P.live=new Map();P.hf=new Map();P.dyn=new Set()}
const q={x:0,y:0,z:0,w:1};function quat(ry,rx=0,rz=0){// YXZ
 const c1=Math.cos(rx/2),c2=Math.cos(ry/2),c3=Math.cos(rz/2),s1=Math.sin(rx/2),s2=Math.sin(ry/2),s3=Math.sin(rz/2);return{x:s1*c2*c3+c1*s2*s3,y:c1*s2*c3-s1*c2*s3,z:c1*c2*s3-s1*s2*c3,w:c1*c2*c3+s1*s2*s3}}
const CS=32;const key=(x,z)=>Math.floor(x/CS)*4096+Math.floor(z/CS);
export function addStatic(cols,x,y,z,ry=0,s=1,data=null){const o={cols,x,y,z,ry,s,data,body:null};let r=2;for(const c of cols)r=Math.max(r,Math.hypot(c.x,c.z)*s+Math.max(c.hx||c.r||0,c.hz||c.r||0)*s);o.r=r;const k=key(x,z);let a=P.cells.get(k);if(!a)P.cells.set(k,a=[]);a.push(o);o.k=k;return o}
export function removeStatic(o){if(!o)return;const a=P.cells.get(o.k);if(a){const i=a.indexOf(o);if(i>=0)a.splice(i,1)}if(o.body){P.w.removeRigidBody(o.body);o.body=null;P.live.delete(o)}}
function spawn(o){const R=RAPIER;const b=P.w.createRigidBody(R.RigidBodyDesc.fixed().setTranslation(o.x,o.y,o.z).setRotation(quat(o.ry)));for(const c of o.cols){const s=o.s;const d=c.t==='b'?R.ColliderDesc.cuboid(c.hx*s,c.hy*s,c.hz*s).setRotation(quat(c.ry||0,c.rx||0,c.rz||0)):R.ColliderDesc.cylinder(c.h*s,c.r*s);d.setTranslation(c.x*s,c.y*s,c.z*s).setCollisionGroups(grp(G_STATIC,0xffff)).setFriction(.8);const col=P.w.createCollider(d,b);if(o.data)(P.meta||(P.meta=new Map())).set(col.handle,o.data)}o.body=b;P.live.set(o,1)}
let lx=1e9,lz=1e9;
export function streamStatics(x,z,force){// colliders near the focus
 const mv=Math.hypot(x-lx,z-lz)>6;if(mv||force||P.dirty){lx=x;lz=z;P.dirty=false;const R=3,cx=Math.floor(x/CS),cz=Math.floor(z/CS);for(let i=-R;i<=R;i++)for(let j=-R;j<=R;j++){const a=P.cells.get((cx+i)*4096+cz+j);if(a)for(const o of a)if(!o.body&&Math.hypot(o.x-x,o.z-z)<72+o.r)spawn(o)}for(const o of P.live.keys())if(Math.hypot(o.x-x,o.z-z)>105+o.r){P.w.removeRigidBody(o.body);o.body=null;P.live.delete(o)}
  // terrain heightfield tiles 64m
  const T=64,want=new Set();if(Math.abs(x)<2200&&Math.abs(z)<2200){const tx=Math.floor(x/T),tz=Math.floor(z/T);for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++){const k=(tx+i)+','+(tz+j);want.add(k);if(!P.hf.has(k)){const n=32,h=new Float32Array((n+1)*(n+1)),ox=(tx+i)*T,oz=(tz+j)*T;for(let c=0;c<=n;c++)for(let r=0;r<=n;r++)h[c*(n+1)+r]=height(ox+c*2,oz+r*2);const col=P.w.createCollider(RAPIER.ColliderDesc.heightfield(n,n,h,{x:T,y:1,z:T}).setTranslation(ox+T/2,0,oz+T/2).setCollisionGroups(grp(G_STATIC,0xffff)).setFriction(.9));P.hf.set(k,col)}}}for(const[k,c]of P.hf)if(!want.has(k)){P.w.removeCollider(c,false);P.hf.delete(k)}}}
const ray0={origin:{x:0,y:0,z:0},dir:{x:0,y:0,z:0}};let RY=null;
export function ray(ox,oy,oz,dx,dy,dz,max,normal=false){if(!RY)RY=new RAPIER.Ray({x:0,y:0,z:0},{x:0,y:1,z:0});RY.origin.x=ox;RY.origin.y=oy;RY.origin.z=oz;RY.dir.x=dx;RY.dir.y=dy;RY.dir.z=dz;if(normal)return P.w.castRayAndGetNormal(RY,max,true,undefined,grp(0xffff,G_STATIC));const h=P.w.castRay(RY,max,true,undefined,grp(0xffff,G_STATIC));return h}
export function groundY(x,z,from=1000,max=2000){const h=ray(x,from,z,0,-1,0,max);const t=Math.abs(x)<2048&&Math.abs(z)<2048?height(x,z):-1e3;if(h){const y=from-h.timeOfImpact;return y>t-.5||from<t?y:t}return t}
// ---- player space checks: a body slightly slimmer than the controller capsule, feet at y ----
let CAP=null,CAPS=null;const RI={x:0,y:0,z:0,w:1},SF=grp(0xffff,G_STATIC),c0={x:0,y:0,z:0},c1={x:0,y:0,z:0};
export function capFree(x,y,z){if(!CAP)CAP=new RAPIER.Capsule(.5,.22);c0.x=x;c0.y=y+.92;c0.z=z;return P.w.intersectionWithShape(c0,RI,CAP,undefined,SF)===null}
export function sweepFree(x,y,z,X,Y,Z){const d=Math.hypot(X-x,Y-y,Z-z);if(d<1e-4)return true;if(!CAPS)CAPS=new RAPIER.Capsule(.5,.18);c0.x=x;c0.y=y+.92;c0.z=z;c1.x=(X-x)/d;c1.y=(Y-y)/d;c1.z=(Z-z)/d;return P.w.castShape(c0,RI,c1,CAPS,0,d,false,undefined,SF)===null}
export function segFree(x,y,z,X,Y,Z){const d=Math.hypot(X-x,Y-y,Z-z);return d<1e-4||!ray(x,y,z,(X-x)/d,(Y-y)/d,(Z-z)/d,d)}
// inside a building whose door never opens: returns the spot in front of its door
export function sealAt(x,y,z){const cx=Math.floor(x/CS),cz=Math.floor(z/CS);for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++){const a=P.cells.get((cx+i)*4096+cz+j);if(a)for(const o of a)if(o.seal){const c=Math.cos(o.ry),s=Math.sin(o.ry),dx=(x-o.x)/o.s,dz=(z-o.z)/o.s,lx=dx*c-dz*s,lz=dx*s+dz*c,ly=(y-o.y)/o.s;for(const q of o.seal){const cc=Math.cos(q.or),ss=Math.sin(q.or),ex=lx-q.x,ez=lz-q.z;const u=Math.abs(ex*cc-ez*ss);if(ly>-1&&ly<Math.max(q.y1,q.y1+q.rf[0]-u*q.rf[1]-.2)&&u<q.hx&&Math.abs(ex*ss+ez*cc)<q.hz){const d=o.door||[q.x,q.z+q.hz+1.6];return{x:o.x+(d[0]*c+d[1]*s)*o.s,y:o.y,z:o.z+(-d[0]*s+d[1]*c)*o.s}}}}}return null}
