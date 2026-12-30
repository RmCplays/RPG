// What happens when a weapon meets a body, a shield, a wall or a tree.
// The blade itself is followed between frames: the wound opens where and when the steel gets there, both fighters are held for an instant,
// the struck one gives way in the direction of the blow, and a blade that meets something hard bounces back.
import*as T from'three';import{G}from'./ctx.js';import{hurt,foes}from'./combat.js';import{gap,N,shape}from'./bodies.js';import{jolt}from'../char/react.js';import{MOBS}from'../data/defs.js';import{ITEMS}from'../data/items.js';import{solidRay}from'../world/phys.js';import{height}from'../world/gen.js';import{set}from'../core/settings.js';import{sfx,synth}from'../core/audio.js';import{rumble}from'../core/input.js';import{angDiff,clamp}from'../core/util.js';
const V=T.Vector3,A=new V(),B=new V(),a0=new V(),b0=new V(),P=new V(),Q=new V(),c1=new V(),c2=new V(),d1=new V(),d2=new V(),r_=new V(),hitP=new V(),dirV=new V();
// weight of each weapon: hold on contact (s), camera kick, how hard the struck body is thrown about, and the pace of the three parts of a blow (draw, strike, follow through)
export const WEIGHT={dagger:[.045,.5,.6,1,1.05,1],claws:[.05,.5,.7,.95,1.05,1],none:[.055,.5,.75,.9,1.05,1],sword:[.065,.8,1,.8,1.02,.9],sickle:[.06,.7,.9,.85,1.02,.92],axe:[.08,.95,1.15,.76,1.02,.85],mace:[.085,1,1.25,.74,1.02,.85],spear:[.07,.8,1,.82,1.02,.9],halberd:[.09,1.05,1.25,.72,1.02,.82],scythe:[.085,1,1.15,.72,1,.84],staff:[.065,.7,.9,.85,1,.9],greatsword:[.105,1.3,1.5,.66,1.05,.78],greataxe:[.115,1.4,1.6,.64,1.05,.76],hammer:[.125,1.5,1.75,.62,1.06,.74]};
export const weight=t=>WEIGHT[t]||WEIGHT.sword;
const EDGE=new Set(['sword','greatsword','dagger','axe','greataxe','halberd','scythe','spear','sickle','claws']);
export const matter=t=>{const k=t.cr?.kind;if(t.kind==='golem'||k==='golem')return'stone';if(MOBS[t.kind]?.ghost)return'ghost';if(k==='slime')return'slime';if(MOBS[t.kind]?.bone)return'bone';return'flesh'};
const len=m=>{const g=m.geometry;if(g.userData.top===undefined){g.computeBoundingBox();g.userData.top=g.boundingBox.max.y}return g.userData.top};
// both ends of what strikes: the blade, or forearm and fist
export function ends(a,off,o,e){const c=a.char,m=off?c.wpn.off:c.wpn.main;const t=m?.userData.v?.t;if(!m||t==='claws'||t==='shield'||t==='bow'||t==='crossbow'||c.sheathed){c.bone(off?9:22,o);c.bone(off?10:23,e);const l=e.distanceTo(o)||1;return e.addScaledVector(d1.subVectors(e,o),(t==='claws'?.3:.12)/l)}const L=len(m);c.tip(L*.1,o,off);c.tip(L*.98,e,off);return e}
// the trace in the air follows the outer half of the real blade
export function trace(a,tr,off){ends(a,off,A,B);A.lerp(B,.42);tr.push(A,B,G.time)}
const STAT=G.cstat={touch:0,late:0,wall:0};
// nearest points of two segments (c1 on p1q1, c2 on p2q2)
function segs(p1,q1,p2,q2){d1.subVectors(q1,p1);d2.subVectors(q2,p2);r_.subVectors(p1,p2);const a=d1.lengthSq(),e=d2.lengthSq(),f=d2.dot(r_);let s=0,t=0;if(e<1e-7)s=clamp(-d1.dot(r_)/(a||1));else{const c=d1.dot(r_),b=d1.dot(d2),q=a*e-b*b;s=q>1e-7?clamp((b*f-c*e)/q):0;t=(b*s+f)/e;if(t<0){t=0;s=clamp(-c/(a||1))}else if(t>1){t=1;s=clamp((b-c)/(a||1))}}c1.copy(p1).addScaledVector(d1,s);c2.copy(p2).addScaledVector(d2,t);return c1.distanceTo(c2)}
// the solid part of a target as a thick line
function trunk(b){const s=shape(b),y=b.pos.y,h=b.h;if(s.hl){const x=Math.sin(b.yaw)*s.hl,z=Math.cos(b.yaw)*s.hl;P.set(b.pos.x-x,y+h*.6,b.pos.z-z);Q.set(b.pos.x+x,y+h*.66,b.pos.z+z);return Math.max(s.r,h*.26)}const r=s.r*(b.char?.82:.95);P.set(b.pos.x,y+Math.min(h*.3,r),b.pos.z);Q.set(b.pos.x,y+h*.9-r*.4,b.pos.z);return r}
// no blow reaches through a wall
export function open(a,b,y=1.15){const s=a.pos,ay=s.y+Math.min(y,(a.h||1.7)*.75);gap(b,s.x,s.z);const dx=N.x-s.x,dy=b.pos.y+b.h*.6-ay,dz=N.z-s.z,l=Math.hypot(dx,dy,dz);if(l<.5)return true;const h=solidRay(s.x,ay,s.z,dx/l,dy/l,dz/l,l-(b.r||.3)*.8);return!h}
export function openAt(x,y,z,b){const dx=b.pos.x-x,dy=b.pos.y+b.h*.6-y,dz=b.pos.z-z,l=Math.hypot(dx,dy,dz);return l<.6||!solidRay(x,y,z,dx/l,dy/l,dz/l,l-(b.r||.3)*.8)}
// one frame of a swing. sw keeps the blade of the last frame; done holds who was already struck. Returns how many were struck now
export function swing(a,sw,o){const c=a.char;ends(a,o.off,A,B);const f=sw.f;if(!f){sw.f=[A.clone(),B.clone()];sw.R=Math.hypot(B.x-a.pos.x,B.z-a.pos.z);return 0}a0.copy(f[0]);b0.copy(f[1]);f[0].copy(A);f[1].copy(B);sw.R=Math.max(sw.R,Math.hypot(B.x-a.pos.x,B.z-a.pos.z));dirV.subVectors(B,b0);let n=0;
 foes(a,a.pos.x,a.pos.y+1,a.pos.z,sw.R+.35,(b,d)=>{if(o.done.has(b))return;const R=trunk(b)+.07;let best=9;for(let i=1;i<4;i++){const k=i/3,p=r1.lerpVectors(a0,A,k),q=r2.lerpVectors(b0,B,k);const g=segs(p,q,P,Q);if(g<best){best=g;c1b.copy(c1);c2b.copy(c2)}}if(best>R)return;if(!open(a,b))return;o.done.add(b);n++;STAT.touch++;hitP.subVectors(c1b,c2b);const l=hitP.length();hitP.multiplyScalar(l>1e-3?Math.min(1,R*.85/l):0).add(c2b);strike(a,b,o.i,hitP,dirV,o)});
 if(!sw.w&&!n&&!o.done.size)wall(a,sw,o);return n}
const r1=new V(),r2=new V(),c1b=new V(),c2b=new V();
// at the end of the swing: who stood within the reach of the blade and was only missed by the drawing is struck as well
export function swingEnd(a,sw,o){let n=0;const R=(sw.R||1.5)+.22;foes(a,a.pos.x,a.pos.y+1,a.pos.z,R,(b,d)=>{if(o.done.has(b)||gap(b,a.pos.x,a.pos.z)>R)return;const an=Math.atan2(N.x-a.pos.x,N.z-a.pos.z);if(d>.3&&Math.abs(angDiff(a.yaw,an))>o.arc*Math.PI/360||!open(a,b))return;o.done.add(b);n++;STAT.late++;near(a,b,hitP);strike(a,b,o.i,hitP,dirV,o)});return n}
// the point of a body that faces the attacker
export function near(a,b,out,y=1.2){gap(b,a.pos.x,a.pos.z);const s=shape(b),x=N.x,z=N.z,dx=a.pos.x-x,dz=a.pos.z-z,l=Math.hypot(dx,dz)||1;return out.set(x+dx/l*s.r*.85,clamp(a.pos.y+y,b.pos.y+b.h*.3,b.pos.y+b.h*.85),z+dz/l*s.r*.85)}
// the blow lands
export function strike(a,b,i,p,dir,o={}){const W=weight(o.wt||a.wt);const x=b.pos.x-a.pos.x,z=b.pos.z-a.pos.z,l=Math.hypot(x,z)||1,vl=dir?Math.hypot(dir.x,dir.z):0,q=vl>.02?.6:0;const jx=x/l*(1-q)+(q?dir.x/vl*q:0),jz=z/l*(1-q)+(q?dir.z/vl*q:0);const hit={...i,at:{x:p.x,y:p.y,z:p.z},jx,jz,w:W,wt:o.wt||a.wt};
 p=hit.at;const d=hurt(b,a,hit);if(!d&&!hit.blk)return 0;const m=hit.blk?'metal':matter(b),k=set.hitstop/100,hard=m==='metal'||m==='stone'&&!i.heavy;const s=W[0]*(i.heavy?1.35:1)*(hard?1.15:1)*k;a.hs=Math.max(a.hs||0,s);if(i.kb!==undefined&&b.push&&!hit.blk)b.push(x*.75+jx*l*.25,z*.75+jz*l*.25,i.kb,i.lift||0);
 if(o.A)o.A.drag=1;const mine=a===G.player;if(mine||b===G.player){G.fx.kick(jx,(p.y-a.pos.y-1)*.2,jz,W[1]*(i.heavy?1.5:1)*(hit.crit?1.3:1)*(mine?.8:1))}
 if(EDGE.has(hit.wt)&&m==='bone')G.fx.burst(p,4,{add:1,c:'#ffe0b0',s:.035,sp:6,l:.2,ty:3,g:8});
 if(hit.blk||m==='stone'&&!i.heavy){sparks(p,-jx,-jz,hit.blk?16:12);if(!i.heavy||hit.blk>1)o.back?.(b)}return d||1}
export function sparks(p,nx,nz,n=12){G.fx.burst(p,n,{add:1,c:'#ffd9a0',s:.028,sp:6.5,l:.32,ty:3,g:12,dx:nx*3,dy:1.5,dz:nz*3});G.fx.burst(p,Math.ceil(n/3),{add:1,c:'#ff9a40',s:.02,sp:3.5,l:.7,ty:3,g:14,dx:nx*2,dy:2.2,dz:nz*2});G.fx.flash(p,'#ffc070',7,.09,5)}
// blade against the world
function wall(a,sw,o){const s=a.pos,y=(A.y+B.y)/2;const ox=s.x,oz=s.z,dx=B.x-ox,dz=B.z-oz,dy=B.y-y,l=Math.hypot(dx,dy,dz);if(l<.3)return;const h=solidRay(ox,y,oz,dx/l,dy/l,dz/l,l,true);
 if(!h){if(!G.indoor&&!sw.g&&B.y<height(B.x,B.z)+.04){sw.g=1;const p=r1.set(B.x,height(B.x,B.z)+.05,B.z);G.fx.burst(p,7,{c:'#8a7050',s:.045,sp:3.4,l:.7,ty:1,g:13,up:1});G.fx.burst(p,3,{c:'#a89878',s:.22,sp:1.2,l:.7,ty:2,gr:1.7,a:.4,up:1});if(a===G.player)G.fx.kick(0,-.5,0,weight(a.wt)[1]*.5);sfx('hammer',{p,v:.2,r:.7})}return}
 const pen=l-h.timeOfImpact;if(pen<.1)return;const n=h.normal,p=r1.set(ox+dx/l*h.timeOfImpact,y+dy/l*h.timeOfImpact,oz+dz/l*h.timeOfImpact),it=h.it,wood=it?.h==='tree'||it?.i?.h==='tree',W=weight(a.wt),fist=a.wt==='none'||a.wt==='claws';
 const into=-(dirV.x*n.x+dirV.y*n.y+dirV.z*n.z);if(wood){G.fx.burst(p,9,{c:'#a5794a',s:.04,sp:4,l:.8,ty:6,g:12,rs:3,dx:n.x*2.4,dy:1,dz:n.z*2.4});sfx('wood',{p,v:.55})}else if(fist)G.fx.burst(p,6,{c:'#a89c88',s:.12,sp:1.4,l:.5,ty:2,gr:1.6,a:.5});else{sparks(p,n.x,n.z,14);G.fx.burst(p,5,{c:'#8f877a',s:.03,sp:3.5,l:.7,ty:1,g:13,dx:n.x*2,dz:n.z*2});sfx('metal',{p,v:.45,r:1.1})}
 sw.w=1;STAT.wall++;const k=set.hitstop/100;a.hs=Math.max(a.hs||0,W[0]*.8*k);if(a===G.player){G.fx.kick(n.x,.1,n.z,W[1]*.7);rumble(.4,.5,90)}
 // the lighter the weapon and the deeper the wall, the more it is thrown back
 if(pen>l*.22&&into>-.02&&!o.i.heavy&&W[0]<.1)o.back?.(null)}
// what the struck one does, for every kind of damage that arrives in one blow (called by hurt)
export function struck(t,dx,dz,i,crit,src){const W=i.w,big=t.boss?.35:t.elite?.6:1;const pw=(W?W[2]:i.heavy?1.4:.7)*(i.heavy?1.35:1)*(crit?1.25:1)*big*(i.blk?.45:1)*(i.noStop?.4:1);const jx=i.jx??dx,jz=i.jz??dz,y=i.at?clamp((i.at.y-t.pos.y)/t.h):.72;if(t.char&&!t.char.rig.rag)jolt(t.char,jx,jz,pw,y);else t.cr?.jolt?.(jx,jz,pw);
 if(i.noStop)return;const k=set.hitstop/100;t.hs=Math.max(t.hs||0,(W?W[0]*1.15:i.heavy?.06:.03)*(i.heavy?1.3:1)*(crit?1.2:1)*k*(t.boss?.5:1)*(t===G.player?.6:1))}
