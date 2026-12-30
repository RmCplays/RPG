// Solid bodies: people, monsters, animals and mounts take up room and nobody walks through anybody.
// Every body is an upright capsule, stretched along its heading for four-legged ones. Whoever moves asks solid() how far it can go;
// the part of the overlap that belongs to the other one is stored on it (bx, bz) and taken by its own next step.
import{G}from'./ctx.js';import{ray,groundY}from'../world/phys.js';
// [half length along the heading, radius, weight] at size 1; people weigh 1
const BEAST={elk:[.62,.33,4],donkey:[.5,.3,3.5],rat:[.09,.09,.12],horse:[.72,.36,6],cow:[.6,.38,6],pig:[.28,.24,1.4],sheep:[.26,.26,1.2],wolf:[.4,.22,.9],dog:[.24,.15,.5],cat:[.1,.08,.12],deer:[.42,.22,1.5],rabbit:[.05,.08,.06],chicken:[.04,.1,.06],rooster:[.05,.11,.07],
 bear:[.55,.48,5],boar:[.38,.28,1.8],spider:[.12,.42,1],slime:[0,.42,1],bat:[0,.22,.3],eagle:[0,.15,.2],wyvern:[.8,.65,14],dragon:[2.3,1.15,200],golem:[0,1.3,200],skeleton:[0,.3,1]};
export function shape(b){let s=b.shp;const ride=b.veh||b.v;const k=ride?ride.kind+(ride.k?.c||''):b.size||1;if(s&&s.k===k)return s;let c=BEAST[b.cr?.kind||b.k],hl=0,r=.29,w=1;
 if(ride){if(ride.kind==='mount'){c=BEAST[ride.k.c];const z=ride.k.s;hl=c[0]*z;r=c[1]*z;w=8}else if(ride.kind==='cart'){hl=1;r=.5;w=14}else{hl=0;r=.6;w=30}}
 else if(c){const z=b.cr?b.size||1:1;hl=c[0]*z;r=c[1]*z;w=c[2]*z*z*z}
 else{const z=b.size||b.char?.size||1;r=.29*Math.max(.8,z);w=z*z*z}
 if(b.boss)w=200;else if(b.elite)w=Math.max(w,6);if(b.team==='npc'&&b.kind!=='villager')w=60;
 return b.shp={k,hl,r,w}}
// distance from a point to the surface of a body (negative inside) and the nearest point of its axis
export const N={d:0,x:0,z:0};
export function gap(b,x,z){const s=shape(b);let px=b.pos.x,pz=b.pos.z;if(s.hl){const fx=Math.sin(b.yaw),fz=Math.cos(b.yaw);let t=(x-px)*fx+(z-pz)*fz;t=t<-s.hl?-s.hl:t>s.hl?s.hl:t;px+=fx*t;pz+=fz*t}N.x=px;N.z=pz;return N.d=Math.hypot(x-px,z-pz)-s.r}
let fr=-1,L=[];
function all(){if(fr===G.frame)return L;fr=G.frame;L.length=0;for(const a of G.actors)if(!a.dead&&!a.gone&&a.pos.y>-800)L.push(a);if(G.npcs?.values)for(const n of G.npcs.values())if(!G.actors.has(n)&&n.pos&&!n.dead&&!n.gone)L.push(n);return L}
const ghost=b=>b.D?.ghost||b.stealth&&b.net_||b.mode==='rag'||b.mode==='climb'||b.scr||b.ex;
const O=[0,0];
// how a body that wants to move by (dx,dz) really moves; slim lets a rolling hero slip between two enemies
export function solid(a,dx,dz,o={}){O[0]=dx;O[1]=dz;if(a.bx||a.bz){O[0]+=a.bx;O[1]+=a.bz;a.bx=a.bz=0}if(ghost(a))return O;const A=shape(a),h=a.h||1.7,y=a.pos.y,wa=(o.w||1)*A.w,slim=o.slim||1;const fx=Math.sin(a.yaw),fz=Math.cos(a.yaw);const lim=.1+Math.hypot(dx,dz);let sx=0,sz=0;
 for(const b of all()){if(b===a||b.dead||b.gone||a.veh&&a.veh===b.veh||ghost(b))continue;const B=shape(b),X=a.pos.x+O[0],Z=a.pos.z+O[1],R=(A.r+B.r)*slim,far=R+A.hl+B.hl;const ex=X-b.pos.x,ez=Z-b.pos.z;if(ex>far||ex<-far||ez>far||ez<-far)continue;const bh=b.h||b.c?.height||1;if(y>b.pos.y+bh-.2||b.pos.y>y+h-.2)continue;
  let ax=X,az=Z,d=gap(b,ax,az);if(A.hl)for(let i=0;i<2;i++){let t=(N.x-X)*fx+(N.z-Z)*fz;t=t<-A.hl?-A.hl:t>A.hl?A.hl:t;ax=X+fx*t;az=Z+fz*t;d=gap(b,ax,az)}
  const over=R-(d+B.r);if(over<=0)continue;let nx=ax-N.x,nz=az-N.z,l=Math.hypot(nx,nz);if(l<1e-3){const q=(a.nid||1)*2.4;nx=Math.sin(q);nz=Math.cos(q);l=1}nx/=l;nz/=l;
  // who is driven by another computer cannot be pushed from here
  const wb=b.net_||b===G.player&&b.mode==='ground'&&a.team!=='player'?B.w*1.6:B.w;const mine=b.net_?1:wb/(wa+wb);const m=Math.min(over*mine,lim);sx+=nx*m;sz+=nz*m;O[0]+=nx*m;O[1]+=nz*m;if(!b.net_&&mine<1){const p=Math.min(over*(1-mine),.12);b.bx=(b.bx||0)-nx*p;b.bz=(b.bz||0)-nz*p}
  a.touch=b;a.touchT=G.time}
 return O}
// townsfolk and animals: step aside from whoever presses against them, never into a wall
export function settle(n){if(n.dead)return;const p=n.pos,q=solid(n,0,0);const x=q[0],z=q[1],l=Math.hypot(x,z);if(l<1e-4)return;if(ray(p.x,p.y+.6,p.z,x/l,0,z/l,l+.25))return;p.x+=x;p.z+=z;const g=groundY(p.x,p.z,p.y+.8,2);if(Math.abs(g-p.y)<.6){p.y=g;n.gy=g}}
