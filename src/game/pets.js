// Companions: follow the player, fetch dropped items and give a small bonus while they are out
import*as T from'three';import{G}from'./ctx.js';import{Creature}from'../char/creature.js';import{PETS}from'../data/defs.js';import{pick}from'./world.js';import{groundY}from'../world/phys.js';import{steps}from'./engine.js';import{bus,damp,dampAng,TAU}from'../core/util.js';import{sfx,synth}from'../core/audio.js';import{t}from'../core/i18n.js';import{toast}from'../ui/hud.js';
const live=new Map();const v=new T.Vector3();
class Buddy{constructor(k,o){this.k=k;this.D=PETS[k];this.o=o;this.c=new Creature(G.scene,this.D.c,this.D.s);if(this.D.tn)this.c.tint(this.D.tn);this.pos=new T.Vector3().copy(o.pos);this.yaw=o.yaw;this.sp=0;this.side=Math.random()<.5?-1:1;this.gy=o.pos.y;this.t=Math.random()*9;this.hop=0;this.snap()}
 snap(){const o=this.o;this.pos.set(o.pos.x-Math.sin(o.yaw+.8*this.side)*1.5,o.pos.y,o.pos.z-Math.cos(o.yaw+.8*this.side)*1.5);this.gy=o.pos.y}
 fetch(){if(this.o!==G.player||G.player.dead||G.combat>3)return null;if(this.L&&G.loot.includes(this.L)&&!(this.L.no>G.time))return this.L;this.L=null;let bd=11;for(const L of G.loot){if(L.t<1.2||L.no>G.time)continue;const d=Math.hypot(L.x-this.o.pos.x,L.z-this.o.pos.z);if(d<bd&&Math.abs(L.y-this.o.pos.y)<2.5){bd=d;this.L=L}}return this.L}
 update(dt){const o=this.o,D=this.D,p=this.pos;this.t+=dt;const fast=o.mode==='ride'||o.mode==='glide'||o.mode==='swim'&&!D.fly;const vis=!fast&&(o.pos.y>-500);this.c.g.visible=vis;if(!vis){this.snap();return}
  let tx,tz,stop=.35;const L=this.fetch();if(L){tx=L.x;tz=L.z}else{const a=o.yaw+(1.9+.25*Math.sin(this.t*.3))*this.side+Math.PI*.12;const r=1.5+(D.s>1?.5:0);tx=o.pos.x+Math.sin(a+Math.PI*.15*this.side)*r;tz=o.pos.z+Math.cos(a+Math.PI*.15*this.side)*r;stop=this.sp>.3?.35:1.3}
  const dx=tx-p.x,dz=tz-p.z,d=Math.hypot(dx,dz);if(Math.hypot(o.pos.x-p.x,o.pos.z-p.z)>22||Math.abs(o.pos.y-p.y)>9){this.snap();G.fx.burst({x:p.x,y:p.y+.4,z:p.z},8,{add:1,c:'#ffe8a0',s:.1,sp:1.5,l:.5});return}
  const want=d>stop?Math.min(L?7.5:Math.max(1.6,d*2.4),11):0;this.sp=damp(this.sp,want,8,dt);if(this.sp>.08&&d>.05){this.yaw=dampAng(this.yaw,Math.atan2(dx,dz),9,dt);const k=Math.min(this.sp*dt,d)/d;p.x+=dx*k;p.z+=dz*k}else if(!L)this.yaw=dampAng(this.yaw,o.yaw,1.2,dt);
  this.gt=(this.gt||0)-dt;if(this.gt<0){this.gt=.1;const g=groundY(p.x,p.z,Math.max(p.y,o.pos.y)+1.1,8);this.gy=g<-500||g<o.pos.y-6?o.pos.y:g}const fy=D.fly?1.45+Math.sin(this.t*1.7)*.16:0;p.y=damp(p.y,(L&&D.fly?this.gy+.4:Math.max(this.gy,0)+fy),D.fly?5:14,dt);
  if(L&&d<.7){if(pick(L)){G.loot.splice(G.loot.indexOf(L),1);synth('click');this.L=null}else{L.no=G.time+12;this.L=null}}
  this.c.sp=this.sp/Math.max(.35,Math.min(1,D.s*.9));this.c.g.position.copy(p);this.c.g.rotation.y=this.yaw;if(p.distanceTo(G.cam.position)<60)this.c.update(dt)}
 dispose(){this.c.dispose()}}
export const petPrice=k=>PETS[k].g;
export function callPet(k){const c=G.char;c.pet=k||null;G.player.refresh();if(k){synth('quest');toast(t('pet.'+k)+' ♥')}G.save?.()}
export function buyPet(k){const c=G.char;c.pets=c.pets||[];if(c.pets.includes(k)){callPet(k);return true}if(c.gold<PETS[k].g){synth('deny');bus.emit('toast',{k:'nogold'});return false}c.gold-=PETS[k].g;sfx('coin',{v:.8});bus.emit('gold',0);c.pets.push(k);callPet(k);return true}
steps.push(dt=>{if(!G.player||G.state!=='play'||!dt){if(live.size&&G.state==='menu'){for(const b of live.values())b.dispose();live.clear()}return}const W=[[G.player,G.char.pet]];if(G.net?.on)for(const r of G.net.players())W.push([r,r.I?.pet]);for(const[o,b]of live)if(!W.some(w=>w[0]===o&&w[1]===b.k)){b.dispose();live.delete(o)}for(const[o,k]of W){if(!k||!PETS[k])continue;let b=live.get(o);if(!b)live.set(o,b=new Buddy(k,o));b.update(dt)}});
G.pets=live;
