// Four-legged locomotion: walk, trot, canter and gallop computed from the real ground speed, with every hoof planted in the world.
// It does not depend on the clips of a model. For a new model it is enough to name its bones in CR (creature.js):
//  rig:{body, hips, torso, shoulders, neck, head, tail:[...], legs:[[root,upper,lower,foot] x4 in the order front left, front right, back left, back right]}
// The foot may be a child of the lower leg or a separate bone (IK style); both work. Units are metres, +Z forward, +X left, Y up.
import*as T from'three';import{clamp,damp,lerp,smooth,TAU,angDiff}from'../core/util.js';
const V=T.Vector3,Q=T.Quaternion;const X=new V(1,0,0),Y=new V(0,1,0),Z=new V(0,0,1);
const a0=new V(),a1=new V(),a2=new V(),a3=new V(),a4=new V(),q0=new Q(),q1=new Q(),m0=new T.Matrix4(),mi=new T.Matrix4();
// Gaits of a horse. v speed, L stride length, d share of the stride with the hoof on the ground, FL/BR/FR when each hoof lands (back left is 0),
// lf/lb how high front and back hooves rise, b1/p1 rise and fall once per stride, b2/p2 twice per stride, pi/pp rocking, dn how much the body lowers, nk neck reach, tl tail lift
const K=['v','L','d','FL','BR','FR','lf','lb','b1','p1','b2','p2','pi','pp','p2i','dn','nk','tl'];
const GA=[
 [0,   1.0, .70,.25,.50,.75, .06,.05, 0,   .95,.004,.37, 0,   .10,.004,.010,0,   0],
 [1.6, 1.75,.62,.25,.50,.75, .13,.10, 0,   .95,.012,.37, 0,   .10,.012,.020,.02, .06],
 [2.7, 2.15,.52,.40,.50,.90, .19,.15, 0,   .95,.024,.44, 0,   .10,.008,.030,.02, .16],
 [4.4, 2.80,.41,.50,.50,1.0, .25,.19, .004,.95,.036,.47, .006,.10,.006,.040,.03, .30],
 [7.2, 3.90,.30,.36,.31,.66, .30,.23, .042,.93,.006,.47, .055,.10,0,   .055,.14, .55],
 [12.5,5.75,.195,.38,.12,.50,.36,.30, .050,.86,0,   .47, .050,.10,0,   .075,.30, .85],
 [19,  7.60,.150,.38,.11,.49,.38,.33, .046,.85,0,   .47, .045,.10,0,   .085,.38, 1.0]];
const gp={};function gaitAt(v){let i=0;while(i<GA.length-2&&v>GA[i+1][0])i++;const A=GA[i],B=GA[i+1],t=clamp((v-A[0])/(B[0]-A[0]));for(let k=0;k<K.length;k++)gp[K[k]]=lerp(A[k],B[k],t);return gp}
const L0=.96;// leg length the table was written for
const fr=x=>x-Math.floor(x);
export class Gait{
 // sc: skinned scene, root: the object that carries it (its local space is the animal's space), c: names of the bones
 constructor(sc,root,c){this.root=root;this.ok=false;const B=this.B=[],ix=new Map();root.updateWorldMatrix(true,true);sc.traverse(o=>{if(o.isBone){ix.set(o,B.length);B.push({o,p:ix.has(o.parent)?ix.get(o.parent):-1,lq:new Q(),lp:new V(),q:new Q(),x:new V(),d:null,s:null})}});
  const f=n=>n?B.findIndex(b=>b.o.name===n):-1;const top=B[0]?.o.parent;if(!top)return;mi.copy(root.matrixWorld).invert().multiply(top.matrixWorld);this.bp=new V();this.bq=new Q();const s=new V();mi.decompose(this.bp,this.bq,s);this.k=s.x;
  this.body=f(c.body);this.hips=f(c.hips);this.torso=f(c.torso);this.sh=f(c.shoulders);this.neck=f(c.neck);this.head=f(c.head);this.tail=(c.tail||[]).map(f).filter(i=>i>=0);this.legs=c.legs.map(([r,u,l,t],i)=>({r:f(r),u:f(u),l:f(l),f:f(t),fore:i<2,i}));if(this.body<0||this.legs.some(l=>l.u<0||l.l<0||l.f<0))return;
  this.sv=B.map(b=>[b.o.quaternion.clone(),b.o.position.clone()]);this.read();this.fk();
  for(const o of[0,2])if(this.B[this.legs[o].u].x.x<this.B[this.legs[o+1].u].x.x){const g=this.legs[o],e=this.legs[o+1];this.legs[o]=e;this.legs[o+1]=g;e.i=o;g.i=o+1}
  let h=0;for(const g of this.legs){const U=B[g.u],W=B[g.l],F=B[g.f];g.N=F.x.clone();g.a=U.x.distanceTo(W.x);g.b=W.x.distanceTo(F.x);h+=U.x.y/4;g.fq=F.q.clone();g.free=F.p!==g.l;
   // which way the joint folds: measured from the pose, or knees forward and hocks backward when the leg is straight
   a0.subVectors(F.x,U.x);const t=clamp(a1.subVectors(W.x,U.x).dot(a0)/a0.lengthSq());const e=W.x.z-(U.x.z+a0.z*t);g.pole=Math.abs(e)>.03*(g.a+g.b)?Math.sign(e):g.fore?1:-1;
   g.w=new V();g.S=new V();g.tg=new V();g.gy=0;g.t=-1;g.t0=0;g.pit=0;g.lift=0;g.gt=0}
  // stand square: left and right hooves level with each other
  for(const o of[0,2]){const a=this.legs[o].N,b=this.legs[o+1].N;const z=(a.z+b.z)/2,x=(Math.abs(a.x)+Math.abs(b.x))/2,c=(a.x+b.x)/2;a.z=b.z=z;a.x=c+x;b.x=c-x}
  this.l=h;this.r=h/L0;this.off=[.25,.75,0,.5];this.ph=Math.random();this.v=0;this.vel=new V();this.yr=0;this.acc=0;this.go=0;this.air=0;this.airW=0;this.up=0;this.P=new V();this.yaw=0;this.first=1;this.nod=0;this.ny=0;this.tp=0;this.tpv=0;this.ty=0;this.tyv=0;this.brk=0;this.bd=new V();this.bdq=new Q();this.bO=B[this.body].x.clone();this.cy=0;this.cyv=0;this.t=Math.random()*9;this.ok=true}
 read(){for(let i=0;i<this.B.length;i++){const b=this.B[i];b.lq.copy(b.o.quaternion);b.lp.copy(b.o.position)}}
 // the mixer only writes what changed, so its own pose has to be back in the bones before it runs
 before(){const B=this.B,S=this.sv;for(let i=0;i<B.length;i++){B[i].o.quaternion.copy(S[i][0]);B[i].o.position.copy(S[i][1])}}
 after(){const B=this.B,S=this.sv;for(let i=0;i<B.length;i++){S[i][0].copy(B[i].o.quaternion);S[i][1].copy(B[i].o.position)}}
 fk(){const B=this.B,k=this.k;for(const b of B){if(b.p<0){b.q.multiplyQuaternions(this.bq,b.lq);b.x.copy(b.lp).multiplyScalar(k).applyQuaternion(this.bq).add(this.bp)}else{const p=B[b.p];b.q.multiplyQuaternions(p.q,b.lq);b.x.copy(b.lp).multiplyScalar(k).applyQuaternion(p.q).add(p.x)}if(b.s)b.x.add(b.s);if(b.d)b.q.premultiply(b.d)}}
 turn(i,x,y=0,z=0){if(i<0)return;const b=this.B[i];(b.d||(b.d=new Q())).setFromAxisAngle(X,x);if(y)b.d.premultiply(q0.setFromAxisAngle(Y,y));if(z)b.d.premultiply(q0.setFromAxisAngle(Z,z))}
 reset(){this.first=1}
 // when the pose starts to come from somewhere else (a clip, or back from it) the last one shown melts into it
 hold(){this.sn=this.B.map(b=>[(b.sq||b.o.quaternion).clone(),(b.sx||b.o.position).clone()]);this.sw=1}
 ease(dt){const e=this.sw>0?(this.sw=Math.max(0,this.sw-dt/.2)):0,k=e*e*(3-2*e);this.B.forEach((b,i)=>{if(k>0){b.o.quaternion.slerp(this.sn[i][0],k);b.o.position.lerp(this.sn[i][1],k)}(b.sq||(b.sq=new Q())).copy(b.o.quaternion);(b.sx||(b.sx=new V())).copy(b.o.position)})}
 // dt, ground(x,z,y) height of the ground in the world, air: off the ground, vy: vertical speed, step(leg,x,y,z,v): a hoof landed
 update(dt,{ground=null,air=0,vy=0,step=null}={}){const root=this.root,r=this.r,L=this.legs;root.updateWorldMatrix(true,false);const MB=root.matrixWorld,M=root.parent?root.parent.matrixWorld:MB;/* M moves over the ground; MB also has the lunge of an attack, which the planted feet must not follow */a0.setFromMatrixPosition(M);const yaw=Math.atan2(M.elements[8],M.elements[10]);
  if(this.first||Math.hypot(a0.x-this.P.x,a0.z-this.P.z)>35*dt+.4||Math.abs(a0.y-this.P.y)>4){this.first=0;this.P.copy(a0);this.yaw=yaw;this.vel.set(0,0,0);this.v=0;this.yr=0;for(const g of L){g.w.copy(g.N).applyMatrix4(M);g.gy=g.w.y;g.t=-1}}
  // speed measured from what the animal really did
  const iv=1/dt;a1.subVectors(a0,this.P).multiplyScalar(iv);a1.y=0;if(a1.length()>30)a1.setLength(30);const k9=1-Math.exp(-14*dt);const ov=this.v;this.vel.lerp(a1,k9);this.yr=damp(this.yr,clamp(angDiff(this.yaw,yaw)*iv,-6,6),12,dt);this.P.copy(a0);this.yaw=yaw;const sp=Math.hypot(this.vel.x,this.vel.z);this.v=sp;this.acc=damp(this.acc,clamp((sp-ov)*iv,-20,20),5,dt);
  const fw=this.vel.x*Math.sin(yaw)+this.vel.z*Math.cos(yaw);const eff=sp+Math.abs(this.yr)*.55*this.l;const vs=eff/Math.sqrt(r);// same dynamics at another size
  if(this.go?vs<.16:vs>.32){this.go=this.go?0:1;if(this.go){if(!L.some(g=>g.t>=0))this.ph=(this.yr>0?.5:0)+.66;for(const g of L)g.t=-1}else for(const g of L)if(g.t>=0){g.t=0;g.S.copy(g.w);g.lift=Math.min(g.lift,.06*r)}}
  const G_=gaitAt(Math.min(vs,22));const O=this.off,ko=1-Math.exp(-4*dt);O[0]+=(G_.FL-O[0])*ko;O[1]+=(G_.FR-O[1])*ko;O[3]+=(G_.BR-O[3])*ko;
  const rate=Math.max(eff/(G_.L*r),.62/Math.sqrt(r));if(this.go&&!air)this.ph+=rate*dt;if(this.airWas&&!air)this.ph=Math.floor(this.ph)+O[1]+.03;const ph=this.ph;const T_=1/rate;this.rate=this.go?rate:0;this.airW=damp(this.airW,air?1:0,air?9:14,dt);const mv=this.mv=damp(this.mv||0,this.go?1:0,7,dt);
  // ---- hooves ----
  const near=(g,x,z)=>{const y=ground?ground(x,z,a0.y):a0.y;return Number.isFinite(y)?clamp(y,a0.y-.55*r,a0.y+.5*r):a0.y};
  if(!this.go&&!air&&!L.some(g=>g.t>=0)){// standing: gather the hooves under the body, one at a time
   let w=null,wd=.085*r;for(const g of L){a1.copy(g.N).applyMatrix4(M);const d=Math.hypot(a1.x-g.w.x,a1.z-g.w.z);if(d>wd){wd=d;w=g}}if(w){w.t=0;w.t0=0;w.sv=0;w.S.copy(w.w);w.lift=(.05+.1*Math.min(1,wd/r))*r;w.gt=0}}
  for(const g of L){const d=G_.d*(g.fore?.95:1.04);const Tst=d*T_,Tsw=(1-d)*T_;
   if(air){// legs folded while going up, reaching for the ground while coming down
    const u=clamp(vy*.13+.35),fo=g.fore;const z=g.N.z+(fo?lerp(.34,.10,u):lerp(.26,-.42,u))*r+(g.i&1?.07:-.07)*r,y=(fo?lerp(.10,.40,u):lerp(.16,.20,u))*r;a1.copy(g.w).applyMatrix4(m0.copy(M).invert());a1.x=damp(a1.x,g.N.x,8,dt);a1.y=damp(a1.y,y,9,dt);a1.z=damp(a1.z,z,8,dt);g.w.copy(a1).applyMatrix4(M);g.pit=damp(g.pit,fo?lerp(-.1,1.1,u):lerp(.1,.7,u),9,dt);g.t=-1;g.was=1;continue}
   const p=fr(ph-O[g.i]);
   if(this.go){if(p>=d){const t=(p-d)/(1-d);if(g.t<0){g.t0=Math.min(t,.9);g.S.copy(g.w);g.sv=g.was?1:0;g.was=0;g.gt=0;g.lift=(g.fore?G_.lf:G_.lb)*r}g.t=clamp((t-g.t0)/(1-g.t0))}else if(g.t>=0){g.t=-1;g.hit=1}}
   else if(g.t>=0){g.t+=dt/(.34*Math.sqrt(r));if(g.t>=1){g.t=-1;g.hit=1}}
   if(g.t>=0){const t=g.t;const tr=this.go?(1-t)*(1-g.t0)*Tsw:0,ah=this.go?tr+Tst*.5:0;// where the body will be in the middle of the next support
    const y1=yaw+clamp(this.yr*ah,-.9,.9),ym=yaw+clamp(this.yr*ah*.5,-.45,.45);a2.copy(g.N);const c=Math.cos(y1),s=Math.sin(y1);const vx=fw*Math.sin(ym),vz=fw*Math.cos(ym);g.tg.set(a0.x+a2.x*c+a2.z*s+vx*ah,0,a0.z-a2.x*s+a2.z*c+vz*ah);
    g.gt-=dt;if(g.gt<=0){g.gt=.05;g.gq=near(g,g.tg.x,g.tg.z)}g.gy=damp(g.gy,g.gq??g.gy,24,dt);const e=t*t*(3-2*t);g.w.x=lerp(g.S.x,g.tg.x,e);g.w.z=lerp(g.S.z,g.tg.z,e);if(g.sv&&this.go){/* landing: the leg was already travelling with the body */const h=t*(1-t)*(1-t)*(1-g.t0)*Tsw;g.w.x+=this.vel.x*h;g.w.z+=this.vel.z*h}const base=lerp(g.S.y,g.gy+g.N.y,smooth(0,.75,t));const hp=Math.sin(Math.PI*Math.pow(t,g.fore?.82:.72));g.lift=damp(g.lift,this.go?(g.fore?G_.lf:G_.lb)*r:g.lift,6,dt);g.w.y=Math.max(base,g.S.y*(1-t)+(g.gy+g.N.y)*t)+hp*g.lift;
    const fold=Math.min(1.25,g.lift/r*4.2);g.pit=damp(g.pit,t<.72?fold*Math.sin(Math.PI*Math.min(1,t/.8+.12)):-.12*mv,26,dt)}
   else{if(g.hit){g.hit=0;g.was=0;if(this.go&&step)step(g.i,g.w.x,g.gy,g.w.z,sp)}else if(g.was){g.was=0;g.gy=near(g,g.w.x,g.w.z);if(step)step(g.i,g.w.x,g.gy,g.w.z,8)}
    // planted; the heel leaves the ground first at the end of the support
    const h=this.go?smooth(.68,1,p/d):0;g.w.y=damp(g.w.y,g.gy+g.N.y+h*.035*r,30,dt);g.pit=damp(g.pit,h*.55,24,dt)}}
  // ---- body ----
  this.t+=dt;const c1=(p)=>Math.cos(TAU*(ph-p)),c2=(p)=>Math.cos(2*TAU*(ph-p));const w=mv*(1-this.airW);const Bd=this.B[this.body];
  let by=(G_.b1*c1(G_.p1)+G_.b2*c2(G_.p2))*w*r-G_.dn*w*r;let bx=(G_.pi*c1(G_.pp)+G_.p2i*c2(.12))*w;const roll=(1-smooth(2,4.5,vs))*.022*Math.sin(TAU*(ph-.1))*w,syaw=(1-smooth(2.4,5,vs))*.03*Math.sin(TAU*(ph-.25))*w;
  this.brk=damp(this.brk,clamp(this.acc*.012,-.07,.05),5,dt);bx+=this.brk*(1-this.airW);
  // the legs give when it lands and push back
  if(this.airWas&&!air){this.cyv-=clamp(this.fv*.13,0,1.5)*r}this.airWas=air;this.fv=air?Math.max(0,-vy):0;this.cyv+=(-this.cy*190-this.cyv*20)*Math.min(dt,.03);this.cy=clamp(this.cy+this.cyv*Math.min(dt,.03),-.2*r,.06*r);by+=this.cy;
  // hooves out of reach on uneven ground: lower the body a little instead of stretching the leg
  mi.copy(MB).invert();let low=0;if(!air)for(const g of L){g.m=(g.m||new V()).copy(g.w).applyMatrix4(mi);if(g.t<0)low=Math.min(low,g.m.y-g.N.y)}this.up=damp(this.up,clamp(low*.6,-.22*r,0),9,dt);by+=this.up;if(air)for(const g of L)g.m=(g.m||new V()).copy(g.w).applyMatrix4(mi);if(root.position.z||root.position.y)for(const g of L){/* an attack throws the front feet forward with the body */g.m.z+=root.position.z*(g.fore?.9:.35);g.m.y+=root.position.y*(g.fore?1:.2)}
  Bd.s=(Bd.s||new V()).set(0,by,0);this.turn(this.body,-bx,syaw,roll);
  const flex=smooth(5,11,vs)*w;this.turn(this.hips,-.10*flex*c1(.93)-.02*flex);this.turn(this.torso,.05*flex*c1(.93));
  const nodT=((1-smooth(2.2,4,vs))*.055*c2(.30)*smooth(.3,1.2,vs)+smooth(5,8,vs)*.075*c1(.62)+smooth(2.5,4,vs)*(1-smooth(5,7,vs))*.018*c2(.2))*w;this.nod=damp(this.nod,G_.nk*w+clamp(this.acc*.012,-.16,.10)*w,3.5,dt);this.ny=damp(this.ny,clamp(this.yr*.26,-.42,.42),4.5,dt);
  this.turn(this.sh,(this.nod+nodT)*.45+bx*.4,this.ny*.3);this.turn(this.neck,(this.nod+nodT)*.55+bx*.4,this.ny*.4);this.turn(this.head,-this.nod*.62-nodT*.55,this.ny*.35);
  // tail: hangs, lifts with speed, swings behind the turns
  {const h=Math.min(dt,.03);const tt=G_.tl*mv+this.airW*.5,yt=clamp(-this.yr*.22,-.6,.6)+Math.sin(this.t*1.3)*.07+Math.sin(this.t*.47+1)*.06+Math.sin(TAU*ph)*.10*w*(1-smooth(4,7,vs));this.tpv+=((tt-this.tp)*60-this.tpv*9-(this.cyv+(by-(this.by||by))*iv)*3.2/r)*h;this.tp+=this.tpv*h;this.tyv+=((yt-this.ty)*46-this.tyv*7)*h;this.ty+=this.tyv*h;this.by=by;const n=this.tail.length;for(let i=0;i<n;i++){const u=(i+1)/n;this.turn(this.tail[i],this.tp*(i===0?.62:.16)*1.0+Math.sin(TAU*(ph*(vs>5?1:2)-.18*i))*.06*w*(i?1:.4),-this.ty*(.35+.5*u),this.ty*(.35+.5*u))}}
  // legs swing from the shoulder and the hip too
  for(const g of L){const b=this.B[g.r>=0?g.r:g.u];const ex=clamp(g.m.z-g.N.z,-.9*r,.9*r);(b.s||(b.s=new V())).set(0,Math.abs(ex)*-.05,ex*(g.fore?.27:.30))}
  this.read();this.fk();
  for(const g of L)this.leg(g);
  // back to the bones
  const B=this.B;for(const b of B){if(b.d||b.s||b.t){if(b.p<0)b.o.quaternion.copy(q0.copy(this.bq).invert().multiply(b.q));else b.o.quaternion.copy(q0.copy(B[b.p].q).invert().multiply(b.q))}if(b.s||b.mv){const p=b.p<0?null:B[b.p];a1.copy(b.x).sub(p?p.x:this.bp).applyQuaternion(q0.copy(p?p.q:this.bq).invert()).multiplyScalar(1/this.k);b.o.position.copy(a1)}}
  // what a rider or a saddle has to follow
  this.bdq.copy(Bd.d);this.bd.set(0,by,0)}
 // where a point fixed to the back goes, in the animal's space
 carry(x,y,z,out){return out.set(x,y,z).sub(this.bO).applyQuaternion(this.bdq).add(this.bO).add(this.bd)}
 leg(g){const B=this.B,U=B[g.u],W=B[g.l],F=B[g.f];const tg=a1.copy(g.m);a2.subVectors(tg,U.x);let d=a2.length();const mx=(g.a+g.b)*.9985,mn=Math.abs(g.a-g.b)*1.05+.02;if(d>mx){a2.multiplyScalar(mx/d);d=mx}else if(d<mn){a2.multiplyScalar(mn/d);d=mn}tg.copy(U.x).add(a2);a2.divideScalar(d);
  const ca=clamp((g.a*g.a+d*d-g.b*g.b)/(2*g.a*d),-1,1),sa=Math.sqrt(1-ca*ca);a3.set(0,0,g.pole).addScaledVector(a2,-a2.z*g.pole).normalize();a4.copy(U.x).addScaledVector(a2,ca*g.a).addScaledVector(a3,sa*g.a);// the joint
  const fo=a0.subVectors(F.x,W.x).applyQuaternion(q1.copy(W.q).invert());// foot seen from the lower leg
  a2.subVectors(W.x,U.x).normalize();a3.subVectors(a4,U.x).normalize();q0.setFromUnitVectors(a2,a3);U.q.premultiply(q0);W.q.premultiply(q0);W.x.copy(a4);
  a2.copy(fo).applyQuaternion(W.q).normalize();a3.subVectors(tg,a4).normalize();q0.setFromUnitVectors(a2,a3);W.q.premultiply(q0);F.x.copy(tg);F.q.setFromAxisAngle(X,g.pit).multiply(g.fq);U.t=W.t=F.t=1;if(g.free)F.mv=1}
}

// softer skin over shoulders and rump: spreads the bone weights between neighbouring vertices, leaving hooves and head as they are
export function softSkin(m,c,it=6){const g=m.geometry,P=g.attributes.position,SI=g.attributes.skinIndex,SW=g.attributes.skinWeight,I=g.index;if(!I||g.userData.soft)return;g.userData.soft=1;const n=P.count,nb=m.skeleton.bones.length,id=new Int32Array(n),map=new Map();let k=0;for(let i=0;i<n;i++){const s=P.getX(i).toFixed(3)+','+P.getY(i).toFixed(3)+','+P.getZ(i).toFixed(3);let j=map.get(s);if(j===undefined)map.set(s,j=k++);id[i]=j}
 const keep=new Set([c.head,...c.legs.map(l=>l[3])]);const hard=m.skeleton.bones.map(b=>keep.has(b.name));let W=new Float32Array(k*nb);const fix=new Float32Array(k);for(let i=0;i<n;i++){const o=id[i]*nb;for(let j=0;j<nb;j++)W[o+j]=0;for(let q=0;q<4;q++){const w=SW.getComponent(i,q),b=SI.getComponent(i,q);W[o+b]+=w}}for(let v=0;v<k;v++){let f=0;for(let j=0;j<nb;j++)if(hard[j])f+=W[v*nb+j];fix[v]=1-Math.min(1,f*2)}
 const nx=Array.from({length:k},()=>new Set());for(let i=0;i<I.count;i+=3){const a=id[I.getX(i)],b=id[I.getX(i+1)],d=id[I.getX(i+2)];nx[a].add(b).add(d);nx[b].add(a).add(d);nx[d].add(a).add(b)}
 for(let t=0;t<it;t++){const N=new Float32Array(W);for(let v=0;v<k;v++){const f=.6*fix[v];if(!f||!nx[v].size)continue;const e=f/nx[v].size;for(let j=0;j<nb;j++){let s=0;for(const u of nx[v])s+=W[u*nb+j];N[v*nb+j]=W[v*nb+j]*(1-f)+s*e}}W=N}
 const si=new Uint16Array(n*4),sw=new Float32Array(n*4);const ord=[];for(let i=0;i<n;i++){const o=id[i]*nb;ord.length=0;for(let j=0;j<nb;j++)if(W[o+j]>.001)ord.push(j);ord.sort((a,b)=>W[o+b]-W[o+a]);let s=0;for(let q=0;q<4&&q<ord.length;q++)s+=W[o+ord[q]];for(let q=0;q<4&&q<ord.length;q++){si[i*4+q]=ord[q];sw[i*4+q]=W[o+ord[q]]/s}}
 g.setAttribute('skinIndex',new T.BufferAttribute(si,4));g.setAttribute('skinWeight',new T.BufferAttribute(sw,4))}
