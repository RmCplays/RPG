// The body gives way to a blow: the spine bends away from it, the head whips after, the hips are driven off
// and the knees take the weight while the feet stay where they stand. Springs, so blows add up and settle by themselves.
import*as T from'three';import{clamp}from'../core/util.js';
const X=new T.Vector3(),Y=new T.Vector3(0,1,0),F=[new T.Vector3(),new T.Vector3()],P=new T.Vector3(),LEG=[[33,34,35],[37,38,39]];
const spring=(s,k,c,dt)=>{for(let n=Math.max(1,Math.ceil(dt/.012)),h=dt/n;n--;){s.v+=(-k*s.x-c*s.v)*h;s.x+=s.v*h}};
// dx,dz: push in world space; pw about 1 for a sword blow; y: height of the blow, 0 feet to 1 head
export function jolt(c,dx,dz,pw,y=.7){const j=c.jl||(c.jl={a:{x:0,v:0},b:{x:0,v:0},ha:{x:0,v:0},hb:{x:0,v:0},t:{x:0,v:0},d:{x:0,v:0},on:0});const r=c.g.rotation.y,s=Math.sin(r),q=Math.cos(r);const lx=dx*q-dz*s,lz=dx*s+dz*q;const hi=clamp((y-.35)*1.8,-.35,1);const k=5.2*Math.min(2.2,pw);
 j.a.v+=lz*k*hi;j.b.v+=lx*k*hi;j.ha.v-=lz*k*.55;j.hb.v-=lx*k*.55;j.t.v+=lx*k*.9*(lz<0?1:-1);j.d.v+=Math.min(1.6,pw)*1.5;j.dx=lx;j.dz=lz;j.on=1.1}
export function react(r,c,dt){const j=c.jl;if(!j?.on)return;j.on-=dt;if(j.on<=0){j.on=0;for(const k of['a','b','ha','hb','t','d'])j[k].x=j[k].v=0;return}
 dt=Math.min(dt,.06);spring(j.a,190,15,dt);spring(j.b,190,15,dt);spring(j.t,230,16,dt);spring(j.d,150,17,dt);
 // the head lags behind the chest and then overtakes it
 j.ha.v+=j.a.v*dt*7;j.hb.v+=j.b.v*dt*7;spring(j.ha,260,15,dt);spring(j.hb,260,15,dt);
 const e=clamp(j.on*4),a=clamp(j.a.x,-.75,.75)*e,b=clamp(j.b.x,-.75,.75)*e,t=clamp(j.t.x,-.6,.6)*e,d=clamp(j.d.x,0,.13)*e;
 for(let i=0;i<2;i++)F[i].copy(r.mp[LEG[i][2]]);
 const ox=clamp(j.b.x*.22,-.13,.13)*e,oz=clamp(j.a.x*.22,-.15,.15)*e;for(let i=1;i<41;i++){const m=r.mp[i];m.x+=ox;m.z+=oz;m.y-=d}
 for(const[i,w]of[[2,.3],[3,.38],[4,.32]]){const l=Math.hypot(a,b);if(l>.002)r.rot(i,X.set(a/l,0,-b/l),l*w);if(t)r.rot(i,Y,t*w)}
 const ha=clamp(j.ha.x,-.5,.5)*e,hb=clamp(j.hb.x,-.5,.5)*e,h=Math.hypot(ha,hb);if(h>.002){X.set(ha/h,0,-hb/h);r.rot(5,X,h*.4);r.rot(6,X,h*.6)}
 if(!c.rideW&&!c.climbW)for(let i=0;i<2;i++){const f=F[i];r.ik(...LEG[i],f,P.set(f.x,f.y+.5,f.z+1.5),1)}}
