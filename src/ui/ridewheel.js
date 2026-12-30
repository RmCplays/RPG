// Ride wheel: the mount key opens four sectors (horse, cart, boat, glider). The mouse stays captured and its movement points at a sector.
// While it is open G.wheel exists: the engine calls G.wheel.step() right after reading the input, which takes every press, so the game sees none.
import{G}from'../game/ctx.js';import{h,root,UI}from'./core.js';import{icon}from'./icons.js';import{t,itemName}from'../core/i18n.js';import{ITEMS}from'../data/items.js';import{RIDE,rides,equipRide}from'../game/inv.js';import{canRide,byWater}from'../game/mounts.js';import{input,is,hit,rel,actKey,lock}from'../core/input.js';import{bus}from'../core/util.js';import{synth}from'../core/audio.js';
const NS='http://www.w3.org/2000/svg',DIR=[[0,-1],[1,0],[0,1],[-1,0]],DIRK=['fwd','right','back','left'];
const pt=(r,a)=>(Math.sin(a)*r).toFixed(2)+' '+(-Math.cos(a)*r).toFixed(2);
function sector(i){const m=i*Math.PI/2,R=98,r=39,o=Math.PI/4-.017,q=Math.PI/4-.042;const p=document.createElementNS(NS,'path');p.setAttribute('d',`M${pt(R,m-o)}A${R} ${R} 0 0 1 ${pt(R,m+o)}L${pt(r,m+q)}A${r} ${r} 0 0 0 ${pt(r,m-q)}Z`);return p}
class Wheel{
 constructor(){const p=G.player,c=G.char;this.t=0;this.hold=is('mount')&&input.device!=='touch';this.vx=this.vy=0;this.ix={};p.auto=false;p.blocking=p.aiming=false;p.bow=0;p.sprintOn=false;if(G.build)import('../game/build.js').then(m=>m.stopBuild());
  this.L=RIDE.map(k=>rides(k));const near=(p.mode==='swim'||p.pos.y<2.2)&&byWater(p.pos);const last=RIDE.indexOf(c.lastRide);this.sel=near&&this.L[2].length?2:last>=0&&this.L[last].length&&last!==2?last:0;
  const sv=document.createElementNS(NS,'svg');sv.setAttribute('viewBox','-100 -100 200 200');this.P=RIDE.map((k,i)=>{const e=sector(i);sv.append(e);return e});
  this.S=RIDE.map((k,i)=>h('button.rs.rs'+i,{type:'button','aria-label':t('sl.'+k)}));this.C=h('div.rc',{'aria-live':'polite'});
  this.el=h('div.rw',{role:'dialog','aria-label':t('x.ridew')},h('div.rr',sv,this.S,this.C),h('p',t('x.rideh')));
  const at=(x,y)=>{const r=this.el.firstChild.getBoundingClientRect();return[(x-r.x-r.width/2)/r.width*2,(y-r.y-r.height/2)/r.height*2]};const pick=e=>{const[x,y]=at(e.clientX,e.clientY),d=Math.hypot(x,y);return d<.39||d>1?-1:this.aim(x,y)};
  this.el.addEventListener('pointermove',e=>{if(input.locked||e.pointerType==='touch')return;const i=pick(e);if(i>=0)this.pick(i)});
  this.el.addEventListener('pointerdown',e=>{if(input.locked)return;e.preventDefault();e.stopPropagation();this.rl=e.pointerType!=='touch';if(e.button===2){this.close();return}if(e.button)return;const b=e.target.closest('.rn');if(b){this.pick(+b.dataset.i);this.turn(1);return}const[x,y]=at(e.clientX,e.clientY),d=Math.hypot(x,y);if(d>1){this.close();return}const i=pick(e);if(i>=0)this.pick(i);this.want=1});
  this.el.addEventListener('contextmenu',e=>e.preventDefault());
  root().append(this.el);this.check();this.draw()}
 item(i){return this.L[i][this.ix[i]||0]}
 aim(x,y){return Math.abs(x)>Math.abs(y)?(x>0?1:3):y>0?2:0}
 pick(i){if(i===this.sel)return;this.sel=i;synth('click');this.draw()}
 turn(n){const l=this.L[this.sel].length;if(l<2)return;this.ix[this.sel]=((this.ix[this.sel]||0)+n+l)%l;synth('click');this.check();this.draw()}
 check(){this.no=RIDE.map((k,i)=>canRide(k,this.item(i)?.i))}
 draw(){RIDE.forEach((k,i)=>{const e=this.item(i),I=e&&ITEMS[e.i],n=this.L[i].length,on=i===this.sel,no=this.no[i];this.P[i].setAttribute('class',(on?'on ':'')+(no?'no':''));const b=this.S[i];b.className='rs rs'+i+(on?' on':'')+(no?' no':'');b.textContent='';const ic=h('span.ic');if(I)icon(I,ic);b.append(ic,h('b',h('kbd',String(i+1)),t('sl.'+k)),no?h('small.bad',t(no)):h('small.c'+I.rar,itemName(I)));if(n>1)b.append(h('span.rn',{'data-i':i},(this.ix[i]||0)+1+'/'+n+' ⟳'))});
  const e=this.item(this.sel),I=e&&ITEMS[e.i];this.C.textContent='';this.C.append(I?h('b.c'+I.rar,itemName(I)):h('b.mut',t('sl.'+RIDE[this.sel])),I?h('span',t('st.mspeed')+' ×'+I.st.mspeed):'',this.no[this.sel]?h('small.bad',t(this.no[this.sel])):I?h('kbd',input.device==='pad'?'A':input.device==='touch'?'✓':actKey('interact')):null)}
 // use the chosen one; when it can't be used say why and stay open (or close, when the key was held)
 go(shut){const i=this.sel,k=RIDE[i],e=this.item(i);this.check();if(this.no[i]){synth('deny');bus.emit('toast',{x:this.no[i]});this.draw();const P=this.P[i];P.classList.remove('sh');void P.getBoundingClientRect();P.classList.add('sh');if(shut)this.close();return}
  if(G.char[k]!==e.i)equipRide(e);G.char.lastRide=k;this.close();G.player.mountUp(k)}
 close(){if(G.wheel!==this)return;G.wheel=null;this.el.remove();if(this.rl&&!input.ui&&!input.noLock)lock();for(const a of['attack','heavy','block','interact','mount','jump','dodge'])rel(a);input.up.clear();for(const a of['fwd','back','left','right'])input.hit.delete(a)}
 step(raw){const p=G.player;if(G.state!=='play'||!p||p.dead||p.mode==='rag'||p.mode==='ride'||p.scr||p.ex||G.indoor||input.ui||G.paused||UI.modals.length){this.close();return}
  if(this.dev!==input.device){this.dev=input.device;this.draw()}
  this.t+=raw;if((this.ct=(this.ct||0)+raw)>.5){this.ct=0;const o=this.no.join();this.check();if(o!==this.no.join())this.draw()}
  const pad=input.device==='pad';
  if(pad){const a=input.pad?.axes||[],f=(x,y)=>Math.hypot(x,y)>.5&&(this.pick(this.aim(x,y)),1);f(a[2]||0,a[3]||0)||f(a[0]||0,a[1]||0)}
  else{DIRK.forEach((k,i)=>hit(k)&&this.pick(i));if(input.locked&&(input.mx||input.my)){this.vx+=input.mx;this.vy+=input.my;const l=Math.hypot(this.vx,this.vy);if(l>70){this.vx*=70/l;this.vy*=70/l}if(l>26)this.pick(this.aim(this.vx,this.vy))}}
  if(input.wheel)this.turn(Math.sign(input.wheel));if(pad&&hit('lock'))this.turn(1);
  let go=this.want||hit('interact')||hit('attack')||pad&&hit('jump'),shut=0;this.want=0;if(!pad)for(let i=0;i<4;i++)if(hit('skill'+(i+1))){this.pick(i);go=1}
  const no=hit('mount')||hit('block')||hit('dodge');
  if(this.hold&&!is('mount')){this.hold=false;if(this.t>.25){go=1;shut=1}}
  input.hit.clear();input.mx=input.my=input.wheel=input.ax=input.ay=0;if(no)this.close();else if(go)this.go(shut)}}
bus.on('ridewheel',()=>{if(G.indoor){synth('deny');bus.emit('toast',{x:'x.ridein'});return}if(!G.wheel&&!input.ui&&!UI.modals.length)G.wheel=new Wheel()});bus.on('uisync',a=>a&&G.wheel?.close());bus.on('tomenu',()=>G.wheel?.close());bus.on('lang',()=>G.wheel?.close());
