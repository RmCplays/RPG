// Articulated body physics for anything with a skeleton: rigid parts, joints with limits, muscle tone that fades,
// contacts with the world. Position based (small substeps), so joints never come apart.
//
// A part is described in "rest axes": the pose in which the model was bound has rotation identity for every part,
// whatever the orientation of its bones. That keeps the solver independent of the skeleton in use.
import*as T from'three';import{P,grp,G_STATIC,G_SOLID}from'../world/phys.js';
const V=T.Vector3,Q=T.Quaternion;const G_=-15,va=new V(),vb=new V(),qa=new Q(),qb=new Q(),qc=new Q();
export const LIVE=new Set();// moving or resting bodies
export const PUSH=[];// characters that walk into bodies: {x,y,z,r,h,v}
const cl=(x,a,b)=>x<a?a:x>b?b:x;
class Body{constructor(){this.x=this.y=this.z=0;this.qx=this.qy=this.qz=0;this.qw=1;this.px=this.py=this.pz=0;this.ox=this.oy=this.oz=0;this.ow=1;this.vx=this.vy=this.vz=0;this.wx=this.wy=this.wz=0;this.im=1;this.ii=1;this.m=1;this.S=[];this.a=null;this.b=null;this.r=0;this.A=[0,0,0];this.B=[0,0,0];this.hit=0;this.par=-1;this.j=null}}
// a: body, turn by the small world vector (x,y,z)
function turn(a,x,y,z){const l=Math.sqrt(x*x+y*y+z*z);if(l>.6){const k=.6/l;x*=k;y*=k;z*=k}const X=a.qx,Y=a.qy,Z=a.qz,W=a.qw;x*=.5;y*=.5;z*=.5;let nx=X+x*W+y*Z-z*Y,ny=Y+y*W+z*X-x*Z,nz=Z+z*W+x*Y-y*X,nw=W-x*X-y*Y-z*Z;const k=1/Math.sqrt(nx*nx+ny*ny+nz*nz+nw*nw);a.qx=nx*k;a.qy=ny*k;a.qz=nz*k;a.qw=nw*k}
const R=[0,0,0],R1=[0,0,0],R2=[0,0,0];
function rot(a,p,o){const x=p[0],y=p[1],z=p[2],X=a.qx,Y=a.qy,Z=a.qz,W=a.qw;const tx=2*(Y*z-Z*y),ty=2*(Z*x-X*z),tz=2*(X*y-Y*x);o[0]=x+W*tx+Y*tz-Z*ty;o[1]=y+W*ty+Z*tx-X*tz;o[2]=z+W*tz+X*ty-Y*tx}
// move the points a+ra and b+rb towards each other along (dx,dy,dz)=pb-pa by the fraction k; returns the push applied
function pull(a,ra,b,rb,dx,dy,dz,k){const c=Math.sqrt(dx*dx+dy*dy+dz*dz);if(c<1e-7)return 0;const nx=dx/c,ny=dy/c,nz=dz/c;const ax=ra[1]*nz-ra[2]*ny,ay=ra[2]*nx-ra[0]*nz,az=ra[0]*ny-ra[1]*nx,bx=rb[1]*nz-rb[2]*ny,by=rb[2]*nx-rb[0]*nz,bz=rb[0]*ny-rb[1]*nx;const w=a.im+b.im+(ax*ax+ay*ay+az*az)*a.ii+(bx*bx+by*by+bz*bz)*b.ii;const l=c*k/w;const p=l*a.im,q=l*b.im;a.x+=nx*p;a.y+=ny*p;a.z+=nz*p;b.x-=nx*q;b.y-=ny*q;b.z-=nz*q;const s=l*a.ii,t=l*b.ii;turn(a,ax*s,ay*s,az*s);turn(b,-bx*t,-by*t,-bz*t);return l}
// turn b by the world vector while a takes its share
function twistBy(a,b,x,y,z){const s=1/(a.ii+b.ii),p=a.ii*s,q=b.ii*s;turn(b,x*q,y*q,z*q);turn(a,-x*p,-y*p,-z*p)}
const QF=grp(0xffff,G_SOLID),RF=grp(0xffff,G_STATIC),pt0={x:0,y:0,z:0};let RAY=null;
export class Ragdoll{
 // parts: [{id,par,o:[x,y,z] joint origin (world),q:Quaternion (rest axes -> world),a,b: capsule ends from the origin in rest axes (metres),r,S:[[p,r]..]?,m?,v:[..],w:[..],J:limits,free?}]
 constructor(parts,o={}){this.t=0;this.sleep=0;this.rest=0;this.dead=o.dead!==false;this.tone=o.tone??1;this.B=[];this.size=o.size||1;this.gy=-1e9;this.age=0;let M=0;
  for(const p of parts){const b=new Body();b.id=p.id;b.par=p.par??-1;const c=[(p.a[0]+p.b[0])/2,(p.a[1]+p.b[1])/2,(p.a[2]+p.b[2])/2];b.c=c;b.a=[p.a[0]-c[0],p.a[1]-c[1],p.a[2]-c[2]];b.b=[p.b[0]-c[0],p.b[1]-c[1],p.b[2]-c[2]];b.r=p.r;const L=Math.hypot(p.b[0]-p.a[0],p.b[1]-p.a[1],p.b[2]-p.a[2]);b.m=p.m??Math.PI*p.r*p.r*(L+1.33*p.r)*950;b.L=L;b.I=L*L/12+.4*p.r*p.r;M+=b.m;b.qx=p.q.x;b.qy=p.q.y;b.qz=p.q.z;b.qw=p.q.w;rot(b,c,R);b.x=p.o[0]+R[0];b.y=p.o[1]+R[1];b.z=p.o[2]+R[2];if(p.v){b.vx=p.v[0];b.vy=p.v[1];b.vz=p.v[2]}if(p.w){b.wx=p.w[0];b.wy=p.w[1];b.wz=p.w[2]}b.free=p.free;b.mu=p.mu??.75;b.jo=[-c[0],-c[1],-c[2]];b.org=p.o;b.lim=p.J;
   const S=p.S?p.S.map(([q,r])=>[[q[0]-c[0],q[1]-c[1],q[2]-c[2]],r]):[[b.a,p.r],[b.b,p.r],...(L>p.r*3.4?[[[0,0,0],p.r]]:[])];b.S=S.map(([p,r])=>({p,r,n:0,k:new Float64Array(12)}));this.B.push(b)}
  this.M=M;for(const b of this.B){if(!b.free)b.m=Math.max(b.m,M*.012);b.im=1/b.m;b.ii=1/(b.m*Math.max(b.I,(.05*this.size)**2)*1.25)}
  for(const b of this.B){if(b.par<0)continue;const a=this.B[b.par];qa.set(a.qx,a.qy,a.qz,a.qw).invert();va.set(b.org[0]-a.x,b.org[1]-a.y,b.org[2]-a.z).applyQuaternion(qa);b.ja=[va.x,va.y,va.z];b.r0=qa.multiply(qb.set(b.qx,b.qy,b.qz,b.qw)).clone();b.rt=b.r0.clone();const J=b.lim||(b.lim={});b.w0=(J.w0??11);b.w1=(J.w1??2.2);b.dm=(J.dm??5);if(J.c){const t=va.fromArray(J.t),c=vb.fromArray(J.c).normalize();b.tq=new Q().setFromUnitVectors(t,c).invert()}}
  // parts that can bump into each other: far in the skeleton and apart to begin with
  this.pairs=[];const N=this.B.length,near=(i,j)=>{const a=this.B[i],b=this.B[j];return a.par===j||b.par===i||a.par===b.par&&a.par>=0&&a.lim?.sib!==1||a.par>=0&&this.B[a.par].par===j||b.par>=0&&this.B[b.par].par===i};if(N<=26)for(let i=0;i<N;i++)for(let j=i+1;j<N;j++){const a=this.B[i],b=this.B[j];if(a.free||b.free||near(i,j)||a.r>b.r*6||b.r>a.r*6)continue;this.ends(a);this.ends(b);if(this.gap(a,b)>.004)this.pairs.push([a,b])}
  LIVE.add(this)}
 ends(a){rot(a,a.a,R);a.A[0]=a.x+R[0];a.A[1]=a.y+R[1];a.A[2]=a.z+R[2];rot(a,a.b,R);a.B[0]=a.x+R[0];a.B[1]=a.y+R[1];a.B[2]=a.z+R[2]}
 // distance between two capsules, leaves the closest points in s,t
 gap(a,b){const p=a.A,q=a.B,r=b.A,e=b.B;const ux=q[0]-p[0],uy=q[1]-p[1],uz=q[2]-p[2],vx=e[0]-r[0],vy=e[1]-r[1],vz=e[2]-r[2],wx=p[0]-r[0],wy=p[1]-r[1],wz=p[2]-r[2];const A=ux*ux+uy*uy+uz*uz+1e-9,B=ux*vx+uy*vy+uz*vz,C=vx*vx+vy*vy+vz*vz+1e-9,D=ux*wx+uy*wy+uz*wz,E=vx*wx+vy*wy+vz*wz,F=A*C-B*B;let s=F>1e-9?cl((B*E-C*D)/F,0,1):.5,t=(B*s+E)/C;if(t<0){t=0;s=cl(-D/A,0,1)}else if(t>1){t=1;s=cl((B-D)/A,0,1)}this.s=s;this.u=t;const dx=this.dx=wx+ux*s-vx*t,dy=this.dy=wy+uy*s-vy*t,dz=this.dz=wz+uz*s-vz*t;return this.dl=Math.sqrt(dx*dx+dy*dy+dz*dz)-a.r-b.r}
 // planes around every contact point, refreshed once per frame
 contacts(dt){const W=P.w;if(!RAY)RAY=new P.R.Ray({x:0,y:0,z:0},{x:0,y:-1,z:0});let gy=-1e9;for(const b of this.B){const sp=Math.sqrt(b.vx*b.vx+b.vy*b.vy+b.vz*b.vz)+Math.sqrt(b.wx*b.wx+b.wy*b.wy+b.wz*b.wz)*b.L*.5;const mg=.05+sp*dt*1.3;for(const s of b.S){s.n=0;rot(b,s.p,R);const x=b.x+R[0],y=b.y+R[1],z=b.z+R[2],k=s.k;pt0.x=x;pt0.y=y;pt0.z=z;let inside=false;const add=(nx,ny,nz,d)=>{const i=s.n*4;if(i>8)return;k[i]=nx;k[i+1]=ny;k[i+2]=nz;k[i+3]=d;s.n++};
    const h=W.projectPoint(pt0,false,undefined,QF);if(h){const q=h.point;let dx=x-q.x,dy=y-q.y,dz=z-q.z;const d=Math.sqrt(dx*dx+dy*dy+dz*dz);if(h.isInside){inside=true;if(d>1e-5&&d<1.5){dx/=-d;dy/=-d;dz/=-d;if(dy>-.3)add(dx,dy,dz,dx*q.x+dy*q.y+dz*q.z)}}else if(d<s.r+mg&&d>1e-5){dx/=d;dy/=d;dz/=d;add(dx,dy,dz,dx*q.x+dy*q.y+dz*q.z);if(dy>.6&&q.y>gy)gy=q.y}}
    RAY.origin.x=x;RAY.origin.y=y+1;RAY.origin.z=z;const g=W.castRayAndGetNormal(RAY,1+s.r+mg+.05,true,undefined,RF);if(g){const Y=y+1-g.timeOfImpact,n=g.normal,up=g.collider.shapeType()===7||Y<y+.05;if(up&&!(inside&&Y>y+.05)){const f=n.y<0?-1:1;add(n.x*f,n.y*f,n.z*f,f*(n.x*x+n.y*Y+n.z*z));if(Y>gy)gy=Y}}
    for(const c of PUSH){if(!c.r||y<c.y-.1||y>c.y+c.h||b.free)continue;let dx=x-c.x,dz=z-c.z;const d=Math.sqrt(dx*dx+dz*dz);if(d<c.r+s.r&&d>1e-4){dx/=d;dz/=d;add(dx,0,dz,dx*c.x+dz*c.z+Math.min(c.r,d-s.r+.02+c.v*dt))}}}}if(gy>-1e8)this.gy=gy}
 step(dt){this.age+=dt;if(this.sleep){for(const c of PUSH)if(c.v>.6){for(const b of this.B)if(!b.free&&Math.hypot(b.x-c.x,b.z-c.z)<c.r+b.r+b.L*.5&&b.y<c.y+c.h&&b.y>c.y-.3){this.wake();break}}if(this.sleep)return false}
  const h=1/480;this.acc=Math.min(.03,(this.acc||0)+dt);const n=Math.floor(this.acc/h+.01);if(n<1)return true;this.acc-=n*h;dt=n*h;this.contacts(dt);for(let i=0;i<n;i++)this.sub(h,i);this.t+=dt;
  // settle
  let e=0;for(const b of this.B){const v=b.vx*b.vx+b.vy*b.vy+b.vz*b.vz,w=(b.wx*b.wx+b.wy*b.wy+b.wz*b.wz)*(b.L*b.L*.25+b.r*b.r);e=Math.max(e,v,w)}const lim=this.t>5?.2:this.t>2.5?.09:.05;this.rest=e<lim*lim?this.rest+dt:0;if(this.rest>.35||this.t>14)this.sleep=1;return true}
 wake(){this.sleep=0;this.rest=0;this.t=Math.max(1.2,Math.min(this.t,3))}
 sub(h,it){const B=this.B,N=B.length,t=this.t,ih=1/h;const late=t>2?Math.min(3,(t-2)*1.2):0;const ld=Math.exp(-(.12+late)*h),ad=Math.exp(-(.5+late*1.4)*h);const fall=t<.5?t/.5:1,e=1-(1-fall)*(1-fall);
  for(let i=0;i<N;i++){const b=B[i];b.vy+=G_*h;const cd=b.hit>0?Math.exp(-2.5*h):1;b.vx*=ld;b.vy*=ld;b.vz*=ld;const k=ad*cd;b.wx*=k;b.wy*=k;b.wz*=k;const v=b.vx*b.vx+b.vy*b.vy+b.vz*b.vz;if(v>400){const q=20/Math.sqrt(v);b.vx*=q;b.vy*=q;b.vz*=q}const w=b.wx*b.wx+b.wy*b.wy+b.wz*b.wz;if(w>400){const q=20/Math.sqrt(w);b.wx*=q;b.wy*=q;b.wz*=q}b.px=b.x;b.py=b.y;b.pz=b.z;b.ox=b.qx;b.oy=b.qy;b.oz=b.qz;b.ow=b.qw;b.x+=b.vx*h;b.y+=b.vy*h;b.z+=b.vz*h;turn(b,b.wx*h,b.wy*h,b.wz*h);b.hit=0}
  // joints
  for(let i=0;i<N;i++){const b=B[i];if(b.par<0||!b.ja)continue;const a=B[b.par],J=b.lim;
   // muscles: hold the pose at first, let go little by little, keep some passive stiffness
   const ton=this.tone*Math.exp(-t/(J.tau??.28)),w=b.w0*ton*(1-late*.2)+b.w1,k=Math.min(.35,w*w*h*h);qa.set(a.qx,a.qy,a.qz,a.qw);if(J.rel&&e<1){b.rt.copy(b.r0).slerp(J.rel,e*.8)}qc.copy(qa).multiply(b.rt);qb.set(-b.qx,-b.qy,-b.qz,b.qw);qc.multiply(qb);let s=qc.w<0?-1:1;let l=Math.sqrt(qc.x*qc.x+qc.y*qc.y+qc.z*qc.z);if(l>1e-5){const an=2*Math.atan2(l,qc.w*s)*s*k/l;twistBy(a,b,qc.x*an,qc.y*an,qc.z*an)}
   b.over=0;this.limit(a,b,J,h);
   rot(a,b.ja,R1);rot(b,b.jo,R2);pull(a,R1,b,R2,b.x+R2[0]-a.x-R1[0],b.y+R2[1]-a.y-R1[1],b.z+R2[2]-a.z-R1[2],1)}
  // limbs against the rest of the body
  if(it&1&&this.pairs.length){for(let i=0;i<N;i++)this.ends(B[i]);for(const p of this.pairs){const a=p[0],b=p[1];const dx=a.x-b.x,dy=a.y-b.y,dz=a.z-b.z,q=(a.L+b.L)*.5+a.r+b.r;if(dx*dx+dy*dy+dz*dz>q*q)continue;const g=this.gap(a,b);if(g<0){const s=this.s,u=this.u,l=this.dl+a.r+b.r;if(l<1e-4)continue;const k=Math.min(-g,.5*h*8)/l;R1[0]=a.A[0]+(a.B[0]-a.A[0])*s-a.x;R1[1]=a.A[1]+(a.B[1]-a.A[1])*s-a.y;R1[2]=a.A[2]+(a.B[2]-a.A[2])*s-a.z;R2[0]=b.A[0]+(b.B[0]-b.A[0])*u-b.x;R2[1]=b.A[1]+(b.B[1]-b.A[1])*u-b.y;R2[2]=b.A[2]+(b.B[2]-b.A[2])*u-b.z;pull(a,R1,b,R2,this.dx*k,this.dy*k,this.dz*k,.8);this.ends(a);this.ends(b)}}}
  // the world
  const mx=.8*h;for(let i=0;i<N;i++){const b=B[i];for(let q=0;q<b.S.length;q++){const s=b.S[q],K=s.k;for(let c=0;c<s.n;c++){const o=c*4,nx=K[o],ny=K[o+1],nz=K[o+2];rot(b,s.p,R);let rx=R[0]-nx*s.r,ry=R[1]-ny*s.r,rz=R[2]-nz*s.r;let d=nx*(b.x+rx)+ny*(b.y+ry)+nz*(b.z+rz)-K[o+3];if(d>=0)continue;b.hit=1;
      // speed of the point before the push decides how much is depenetration
      R1[0]=s.p[0];R1[1]=s.p[1];R1[2]=s.p[2];const x=b.qx,y=b.qy,z=b.qz,w=b.qw;b.qx=b.ox;b.qy=b.oy;b.qz=b.oz;b.qw=b.ow;rot(b,R1,R2);b.qx=x;b.qy=y;b.qz=z;b.qw=w;const ox=b.px+R2[0],oy=b.py+R2[1],oz=b.pz+R2[2];const d0=nx*(ox-nx*s.r)+ny*(oy-ny*s.r)+nz*(oz-nz*s.r)-K[o+3];let dep=-d;if(d0<0)dep=Math.min(dep,Math.max(0,d0-d)+mx);
      let ax=ry*nz-rz*ny,ay=rz*nx-rx*nz,az=rx*ny-ry*nx,W=b.im+(ax*ax+ay*ay+az*az)*b.ii,l=dep/W;b.x+=nx*l*b.im;b.y+=ny*l*b.im;b.z+=nz*l*b.im;turn(b,ax*l*b.ii,ay*l*b.ii,az*l*b.ii);
      // friction
      rot(b,s.p,R);let tx=b.x+R[0]-ox,ty=b.y+R[1]-oy,tz=b.z+R[2]-oz;const dn=tx*nx+ty*ny+tz*nz;tx-=nx*dn;ty-=ny*dn;tz-=nz*dn;const T_=Math.sqrt(tx*tx+ty*ty+tz*tz);if(T_>1e-7){tx/=T_;ty/=T_;tz/=T_;rx=R[0]-nx*s.r;ry=R[1]-ny*s.r;rz=R[2]-nz*s.r;ax=ry*tz-rz*ty;ay=rz*tx-rx*tz;az=rx*ty-ry*tx;W=b.im+(ax*ax+ay*ay+az*az)*b.ii;const f=Math.min(T_/W,b.mu*l+T_/W*.02);b.x-=tx*f*b.im;b.y-=ty*f*b.im;b.z-=tz*f*b.im;turn(b,-ax*f*b.ii,-ay*f*b.ii,-az*f*b.ii)}}}}
  // velocities from the change of position
  for(let i=0;i<N;i++){const b=B[i];b.vx=(b.x-b.px)*ih;b.vy=(b.y-b.py)*ih;b.vz=(b.z-b.pz)*ih;const X=-b.ox,Y=-b.oy,Z=-b.oz,W=b.ow,x=b.qx,y=b.qy,z=b.qz,w=b.qw;let ex=w*X+x*W+y*Z-z*Y,ey=w*Y-x*Z+y*W+z*X,ez=w*Z+x*Y-y*X+z*W;const ew=w*W-x*X-y*Y-z*Z,s=(ew<0?-2:2)*ih;b.wx=ex*s;b.wy=ey*s;b.wz=ez*s}
  // joints brake the relative turning, so limbs swing with weight instead of flapping
  for(let i=0;i<N;i++){const b=B[i];if(b.par<0||!b.ja)continue;const a=B[b.par];const k=1-Math.exp(-(b.dm+late*3+(b.over?18:0))*h),s=k/(a.ii+b.ii);const x=(b.wx-a.wx)*s,y=(b.wy-a.wy)*s,z=(b.wz-a.wz)*s;b.wx-=x*b.ii;b.wy-=y*b.ii;b.wz-=z*b.ii;a.wx+=x*a.ii;a.wy+=y*a.ii;a.wz+=z*a.ii}}
 limit(a,b,J,h){const mx=h*(2+Math.hypot(b.wx-a.wx,b.wy-a.wy,b.wz-a.wz));
  if(J.ax){// hinge
   rot(a,J.ax,R1);rot(b,J.ax,R2);let x=R2[1]*R1[2]-R2[2]*R1[1],y=R2[2]*R1[0]-R2[0]*R1[2],z=R2[0]*R1[1]-R2[1]*R1[0];const s=Math.sqrt(x*x+y*y+z*z),c=R1[0]*R2[0]+R1[1]*R2[1]+R1[2]*R2[2];const an=Math.atan2(s,c),ex=an-(J.tol||.1);if(ex>0&&s>1e-5){const k=Math.min(ex,mx)/s;twistBy(a,b,x*k,y*k,z*k)}
   rot(a,J.v,R1);rot(b,J.v,R2);rot(a,J.ax,R);const d1=R2[0]*R[0]+R2[1]*R[1]+R2[2]*R[2];const px=R2[0]-R[0]*d1,py=R2[1]-R[1]*d1,pz=R2[2]-R[2]*d1;const co=px*R1[0]+py*R1[1]+pz*R1[2],si=R[0]*(R1[1]*pz-R1[2]*py)+R[1]*(R1[2]*px-R1[0]*pz)+R[2]*(R1[0]*py-R1[1]*px);let g=Math.atan2(si,co);if(g<-2)g+=Math.PI*2;const e=g<J.lo?J.lo-g:g>J.hi?J.hi-g:0;if(e){b.over=1;const k=cl(e*.5,-mx,mx);twistBy(a,b,R[0]*k,R[1]*k,R[2]*k)}}
  else if(J.c){// ball: cone around a direction plus twist
   rot(a,J.c,R1);rot(b,J.t,R2);let x=R2[1]*R1[2]-R2[2]*R1[1],y=R2[2]*R1[0]-R2[0]*R1[2],z=R2[0]*R1[1]-R2[1]*R1[0];const s=Math.sqrt(x*x+y*y+z*z),c=R1[0]*R2[0]+R1[1]*R2[1]+R1[2]*R2[2],an=Math.atan2(s,c);if(an>J.cone&&s>1e-5){b.over=1;const k=Math.min((an-J.cone)*.4,mx)/s;twistBy(a,b,x*k,y*k,z*k)}
   qa.set(-a.qx,-a.qy,-a.qz,a.qw).multiply(qb.set(b.qx,b.qy,b.qz,b.qw));qa.premultiply(b.tq);let tw=2*Math.atan2(qa.x*J.t[0]+qa.y*J.t[1]+qa.z*J.t[2],qa.w);if(tw>Math.PI)tw-=Math.PI*2;else if(tw<-Math.PI)tw+=Math.PI*2;const e=tw>J.tw?J.tw-tw:tw<-J.tw?-J.tw-tw:0;if(e){rot(b,J.t,R2);const k=cl(e,-mx,mx);twistBy(a,b,R2[0]*k,R2[1]*k,R2[2]*k)}}
  else if(J.a){// free turn around a centre
   qc.set(a.qx,a.qy,a.qz,a.qw);if(J.q)qc.multiply(J.q);qc.multiply(qb.set(-b.qx,-b.qy,-b.qz,b.qw));const s=qc.w<0?-1:1,l=Math.sqrt(qc.x*qc.x+qc.y*qc.y+qc.z*qc.z),an=2*Math.atan2(l,qc.w*s);if(an>J.a&&l>1e-5){b.over=1;const k=Math.min((an-J.a)*.25,mx)*s/l;twistBy(a,b,qc.x*k,qc.y*k,qc.z*k)}}}
 // world position of the joint origin of a part
 origin(i,o){const b=this.B[i];rot(b,b.jo,R);return o.set(b.x+R[0],b.y+R[1],b.z+R[2])}
 quat(i,o){const b=this.B[i];return o.set(b.qx,b.qy,b.qz,b.qw)}
 // a push at a world point (dv in m/s for a body of average weight)
 kick(x,y,z,dx,dy,dz,rad=.7){let any=false;for(const b of this.B){const ex=b.x-x,ey=b.y-y,ez=b.z-z,d=Math.sqrt(ex*ex+ey*ey+ez*ez);const k=Math.max(0,1-d/rad);if(k<=0)continue;any=true;b.vx+=dx*k;b.vy+=dy*k;b.vz+=dz*k;b.wx+=(ey*dz-ez*dy)*k*2;b.wy+=(ez*dx-ex*dz)*k*2;b.wz+=(ex*dy-ey*dx)*k*2}if(any)this.wake();return any}
 end(){LIVE.delete(this)}}
// blows and explosions also move the bodies already on the ground
export function blast(x,y,z,r,pw,dx=0,dz=0){for(const g of LIVE){const b=g.B[0];if(g.age<.25||!g.dead||Math.abs(b.x-x)>r+1.5||Math.abs(b.z-z)>r+1.5||Math.abs(b.y-y)>r+2)continue;let ex=dx,ez=dz;if(!dx&&!dz){ex=b.x-x;ez=b.z-z;const l=Math.hypot(ex,ez)||1;ex/=l;ez/=l}g.kick(b.x-ex*.2,b.y,b.z-ez*.2,ex*pw,pw*.55,ez*pw,1.3*g.size)}}
