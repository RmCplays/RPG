// Runtime mesh builder: morphs the human base mesh and grows clothing, armour, hair from it (all in rest pose)
import*as T from'three';import{clamp,lerp,smooth,TAU,rng}from'../core/util.js';import{fetchBin}from'../core/assets.js';import{PAT}from'./mat.js';
export const BODY={bones:[],mesh:{}};export const BI={};
const V=T.Vector3,Q=T.Quaternion;
export async function loadBody(on){const b=await fetchBin('body.bin',on);const n=new DataView(b).getUint32(0,true),j=JSON.parse(new TextDecoder().decode(new Uint8Array(b,4,n))),o=4+n;
 BODY.bones=j.bones;j.bones.forEach((x,i)=>{BI[x.n]=i;const p=x.p>=0?j.bones[x.p]:null;const t=new V(...x.t),r=new Q(...x.r);if(p){t.applyQuaternion(p.wq).add(p.wp);r.premultiply(p.wq)}x.wp=t;x.wq=r;x.iq=r.clone().invert()});
 for(const k in j.mesh){const m=j.mesh[k],f=(C,a,s)=>new C(b.slice(o+a[0],o+a[0]+a[1]*s));const p=f(Float32Array,m.p,4),i=f(Uint16Array,m.i,2);const si=f(Uint8Array,m.si,1),sw=f(Uint8Array,m.sw,1);BODY.mesh[k]={p,i,si,sw,nv:m.n}}for(const k of['male','female'])BODY.mesh[k+2]=refine(BODY.mesh[k+1])}
// The base body has very few rings on the torso, arms and legs. Split those faces along a curved patch (point-normal triangles) so they read round, and leave face, hands and feet alone.
function refine(m){const{p,i:I,si,sw,nv}=m,n=normals(p,I);const reg=new Uint8Array(nv);for(let v=0;v<nv;v++){const x=Math.abs(p[v*3]),y=p[v*3+1];reg[v]=y>.12&&(y<1.55||x>.13)&&!(y>1.2&&x>.735)?1:0}const P=[...p],S=[...si],W=[...sw],E=new Map();let c=nv;
 const mid=(a,b)=>{if(!reg[a]||!reg[b])return-1;const k=a<b?a*65536+b:b*65536+a;let v=E.get(k);if(v!==undefined)return v;const A=a*3,B=b*3;const d=[p[B]-p[A],p[B+1]-p[A+1],p[B+2]-p[A+2]];const u=d[0]*n[A]+d[1]*n[A+1]+d[2]*n[A+2],w=-(d[0]*n[B]+d[1]*n[B+1]+d[2]*n[B+2]);for(let z=0;z<3;z++)P.push((p[A+z]+p[B+z])/2-(u*n[A+z]+w*n[B+z])/8*1.15);const acc={};for(const q of[a,b])for(let z=0;z<4;z++)if(sw[q*4+z])acc[si[q*4+z]]=(acc[si[q*4+z]]||0)+sw[q*4+z]/2;const t=Object.entries(acc).sort((x,y)=>y[1]-x[1]).slice(0,4);let sm=0;for(const x of t)sm+=x[1];let left=255;for(let z=0;z<4;z++){const e=t[z];S.push(e?+e[0]:0);const q=e?Math.min(left,Math.round(e[1]/sm*255)):0;W.push(q);left-=q}if(left>0)W[W.length-4]+=left;E.set(k,c);return c++};
 const O=[];for(let t=0;t<I.length;t+=3){const a=I[t],b=I[t+1],q=I[t+2],x=mid(a,b),y=mid(b,q),z=mid(q,a),k=(x>=0)+(y>=0)+(z>=0);if(k===3)O.push(a,x,z,x,b,y,z,y,q,x,y,z);else if(k===0)O.push(a,b,q);else{const poly=[a];if(x>=0)poly.push(x);poly.push(b);if(y>=0)poly.push(y);poly.push(q);if(z>=0)poly.push(z);// fan from a split vertex
   const s0=poly.findIndex(v=>v>=nv);const r=poly.slice(s0).concat(poly.slice(0,s0));for(let j=1;j<r.length-1;j++)O.push(r[0],r[j],r[j+1])}}
 return{p:new Float32Array(P),i:new Uint16Array(O),si:new Uint8Array(S),sw:new Uint8Array(W),nv:c}}
const col=new T.Color();export const C=(h)=>{const c=new T.Color(h);return[c.r,c.g,c.b]};
export function normals(p,idx){const n=new Float32Array(p.length);for(let i=0;i<idx.length;i+=3){const a=idx[i]*3,b=idx[i+1]*3,c=idx[i+2]*3;const x1=p[b]-p[a],y1=p[b+1]-p[a+1],z1=p[b+2]-p[a+2],x2=p[c]-p[a],y2=p[c+1]-p[a+1],z2=p[c+2]-p[a+2];const x=y1*z2-z1*y2,y=z1*x2-x1*z2,z=x1*y2-y1*x2;for(const k of[a,b,c]){n[k]+=x;n[k+1]+=y;n[k+2]+=z}}for(let i=0;i<n.length;i+=3){const l=Math.hypot(n[i],n[i+1],n[i+2])||1;n[i]/=l;n[i+1]/=l;n[i+2]/=l}return n}
const g2=(x,r)=>Math.exp(-(x*x)/(r*r));
// look sliders are all 0..1 with .5 as neutral
export function morph(look,lod=1){const f=look.sex===1,m=BODY.mesh[(f?'female':'male')+lod];const p=new Float32Array(m.p),n0=m.n||(m.n=normals(m.p,m.i));const S=k=>((look[k]??.5)-.5)*2;const race=look.race||'human';
 const mus=S('muscle')+(race==='orc'?.7:race==='dwarf'?.5:race==='elf'||race==='delf'?-.25:race==='drac'?.5:0),fat=S('weight')+(race==='dwarf'?.35:race==='halfling'?.2:0),sh=S('shoulders')+(race==='orc'?.6:race==='dwarf'?.5:0),wa=S('waist'),hi=S('hips'),ch=S('chest'),lg=S('thighs');
 const eyY=f?1.687:1.681,moY=f?1.614:1.606;
 const jaw=S('jaw')+(race==='orc'?.7:race==='elf'||race==='delf'?-.35:race==='dwarf'?.35:0),chin=S('chin'),cheek=S('cheek')+(race==='elf'||race==='delf'?.4:0),nw=S('noseW')+(race==='orc'?.9:race==='dwarf'?.5:0),nl=S('noseL')+(race==='dwarf'?.4:race==='orc'?-.5:race==='halfling'?-.2:0),nb=S('noseB'),nt=S('noseT'),br=S('brow')+(race==='orc'?.9:0),hw=S('headW'),hh=S('headH'),es=S('earS'),lp=S('lipF'),ck=S('cheekF')+fat*.4;
 const point=race==='elf'?1:race==='delf'?1:race==='orc'?.55:race==='tief'?.75:race==='halfling'?.4:race==='vamp'?.35:0;
 for(let i=0;i<p.length;i+=3){let x=p[i],y=p[i+1],z=p[i+2];const nx=n0[i],ny=n0[i+1],nz=n0[i+2],ax=Math.abs(x),s=x<0?-1:1;let d=0;
  if(y<1.54||ax>.2){
   const arm=smooth(.19,.24,ax)*(y>1.2?1:0);
   if(arm>0){const b=g2(ax-.34,.11),fo=g2(ax-.55,.1);d+=arm*(mus*(.013*b+.008*fo)+fat*(.009*b+.005*fo));}
   const t=1-arm;if(t>0){if(y>.95){const be=g2(y-1.1,.12)*(ax<.25?1:0);d+=t*fat*be*(nz>0?.05+.03*nz:.022);d+=t*(mus*.012*g2(y-1.36,.1)*(z>0?1.1:.8)+ (f?ch*.028*g2(y-1.315,.06)*Math.max(0,nz)*g2(ax-.085,.08):ch*.016*g2(y-1.35,.09)*Math.max(0,nz)));x+=s*ax*(-0+wa*.13)*g2(y-1.1,.1);x+=s*ax*(hi*.12+fat*.08)*g2(y-.93,.12);d+=t*fat*.012*g2(y-1.35,.12)}
    else{const th=g2(y-.72,.2),ca=g2(y-.38,.11);d+=th*(mus*.009+fat*.014+lg*.014)+ca*(mus*.007+fat*.006+lg*.004)}}
   if(ax>.1&&y>1.25){const w=smooth(.1,.2,ax)*(1-smooth(.24,.45,ax)*.0);y+=0;d+=sh*.012*g2(ax-.2,.07)}
   // sculpted forms on top of the base: trapezius, deltoids, chest, lats, abdomen, spine, limbs
   {const mu=clamp(1.15+mus*1.1-fat*.7,.15,2.6)*(f?.38:1),up=y>1.2;
    if(ax<.2){const T_=1-smooth(.15,.2,ax);y+=(f?.012:.022)*g2(ax-.085,.05)*smooth(1.42,1.48,y)*T_;
     if(nz>0){d+=mu*.012*g2(y-1.355,.05)*g2(ax-.085,.065)*(f?0:1);d-=mu*.006*g2(ax,.012)*smooth(1.24,1.30,y)*(1-smooth(1.40,1.44,y))*(f?0:1);d-=mu*.005*g2(y-1.285,.016)*g2(ax-.08,.06)*(f?0:1);
      const ab=smooth(1.0,1.05,y)*(1-smooth(1.22,1.27,y));d+=ab*mu*.0045*(g2(ax-.035,.022)*(.6+.4*Math.cos((y-1.05)*88)));d-=ab*mu*.004*g2(ax,.008);d-=.007*g2(ax-.112,.018)*smooth(1.41,1.45,y)*(1-smooth(1.47,1.49,y));d+=.007*g2(y-1.462,.012)*smooth(.02,.05,ax)*(1-smooth(.15,.19,ax))}
     else{d-=mu*.007*g2(ax,.016)*smooth(1.0,1.06,y)*(1-smooth(1.42,1.48,y));d+=mu*.006*g2(ax-.04,.025)*g2(y-1.12,.12);d+=mu*.010*g2(ax-.10,.045)*g2(y-1.36,.07);d+=mu*.006*g2(ax-.12,.04)*g2(y-1.24,.07)}
     if(y>.95&&!f){x+=s*ax*(.055*g2(y-1.31,.09)-.075*g2(y-1.08,.07))}else if(f&&y>.95)x+=-s*ax*.05*g2(y-1.12,.07)}
    if(up&&ax>.17){d+=mu*.011*g2(ax-.245,.05)*Math.max(.25,ny*.6+.5);const bi=g2(ax-.345,.05),tr=g2(ax-.33,.065);d+=mu*(bi*.008*Math.max(0,nz)+tr*.008*Math.max(0,-nz));d-=mu*.003*g2(ax-.27,.016)*Math.max(0,Math.abs(nz));d+=mu*.007*g2(ax-.53,.05);d-=.003*g2(ax-.455,.02)}
    if(y<.95){d+=mu*(.008*g2(y-.70,.10)*Math.max(0,nz)+.007*g2(y-.60,.05)*g2(ax-.065,.02)*Math.max(0,nz)+.007*g2(y-.72,.11)*Math.max(0,-nz)+.013*g2(y-.385,.06)*Math.max(0,-nz)+.003*g2(y-.36,.09)*Math.max(0,nz));d+=.004*g2(y-.525,.025)*Math.max(0,nz)*g2(ax-.092,.03);if(nz<0)d+=.012*g2(y-.91,.05)*g2(ax-.075,.05)}}
   x+=nx*d;y+=ny*d;z+=nz*d}
  else{// head
   const face=smooth(.0,.06,z);const jw=g2(y-1.585,.035)*smooth(.02,.06,ax);x+=s*jw*jaw*.011;z+=jw*jaw*.002;
   if(face>0){// planes of the face: sockets, brow ridge, cheekbones, bridge, philtrum, jaw line
    const so=g2(y-(eyY+.001),.013)*g2(ax-.036,.020)*face;z-=so*(f?.0036:.0048);const so2=g2(y-(eyY+.004),.012)*g2(ax-.017,.008)*face;z-=so2*.0042;
    z+=g2(y-(eyY+.019),.009)*g2(ax-.030,.026)*face*(f?.0012:.0036);const cb0=g2(y-(eyY-.030),.012)*g2(ax-.054,.018)*face;x+=s*cb0*.0032;z+=cb0*.0036;
    const hol=g2(y-(moY+.012),.018)*g2(ax-.056,.014)*face;x-=s*hol*(f?.0030:.0038);z-=hol*.003;
    const brd=g2(y-(eyY-.010),.022)*g2(ax,.0085)*smooth(.09,.13,z);z+=brd*.0042;const al=g2(y-(eyY-.050),.008)*g2(ax-.014,.007)*smooth(.10,.13,z);x+=s*al*.0012;
    const jl=g2(y-1.566,.014)*g2(ax-.045,.022)*face;x+=s*jl*(f?.001:.0045);y-=jl*.002;const cn=g2(y-1.566,.013)*g2(ax,.018)*face;z+=cn*(f?.002:.0045)}
   const c=g2(y-1.572,.02)*g2(ax,.035)*face;y-=c*chin*.009;z+=c*(chin*.006+jaw*.003);
   const cb=g2(y-(eyY-.035),.02)*g2(ax-.058,.02)*face;x+=s*cb*cheek*.005;z+=cb*cheek*.004;
   const cf=g2(y-(moY+.012),.028)*g2(ax-.055,.024)*face;x+=s*cf*ck*.007;z+=cf*ck*.004;
   const no=g2(y-(eyY-.046),.019)*g2(ax,.021)*smooth(.10,.135,z);x+=x*no*nw*.42;z+=no*nl*.010;y+=no*nt*.006;
   const bg=g2(y-(eyY-.016),.016)*g2(ax,.013)*smooth(.1,.13,z);z+=bg*nb*.007;
   const bw=g2(y-(eyY+.021),.012)*g2(ax-.028,.03)*face;z+=bw*br*.006;
   const li=g2(y-moY,.012)*g2(ax,.022)*face;z+=li*lp*.0035;
   if(race==='drac'){const m1=g2(y-(moY+.012),.036)*g2(ax,.05)*smooth(.02,.09,z);z+=m1*.052;y+=m1*.004;x*=1-m1*.05}
   if(race==='cat'){const m1=g2(y-(moY+.012),.022)*g2(ax,.03)*smooth(.05,.11,z);z+=m1*.012}
   const top=smooth(1.70,1.80,y);y+=top*hh*.012;x*=1+hw*.05;
   if(ax>.082&&y>1.625&&y<1.715&&z<.08&&z>-.01){const w=smooth(.080,.089,ax);const k=1+es*.28*w;y=1.668+(y-1.668)*k;z=.03+(z-.03)*k;x=s*(.083+(ax-.083)*k*(1+hw*.05));if(point){const t=smooth(1.678,1.705,y)*w;const e=(.03+.022*(look.earL??.5))*point;y+=t*e*.95;z-=t*e*.75;x+=s*t*e*.45}}
  }
  p[i]=x;p[i+1]=y;p[i+2]=z}
 const n=normals(p,m.i);return{p,n,i:m.i,si:m.si,sw:m.sw,nv:m.nv,f,eyY,moY}}
export class MB{constructor(){this.pos=[];this.nrm=[];this.col=[];this.c2=[];this.mat=[];this.ex=[];this.si=[];this.sw=[];this.idx=[];this.n=0}
 // push a vertex ; m = {pat,metal,rough,emis,c,c2}
 v(px,py,pz,nx,ny,nz,m,e0,e1,e2,e3,si,sw){this.pos.push(px,py,pz);this.nrm.push(nx,ny,nz);const c=m.c,d=m.c2||c;this.col.push(c[0],c[1],c[2]);this.c2.push(d[0],d[1],d[2]);this.mat.push(m.pat,m.metal,m.rough,m.emis);this.ex.push(e0,e1,e2,e3);this.si.push(si[0],si[1],si[2],si[3]);this.sw.push(sw[0],sw[1],sw[2],sw[3]);return this.n++}
 // surface grown from the body. keep: array of f(x,y,z)->signed distance (keep >0). off: number|fn(x,y,z,nx,ny,nz)
 shell(b,keep,off,m,o={}){const{p,n,i:I,si,sw}=b;const K=keep.length,nv=b.nv;const vals=new Float32Array(nv*K);const mn=new Float32Array(nv);for(let v=0;v<nv;v++){let q=9;for(let k=0;k<K;k++){const x=keep[k](p[v*3],p[v*3+1],p[v*3+2]);vals[v*K+k]=x;if(x<q)q=x}mn[v]=q}
  const map=new Int32Array(nv).fill(-1);const tw=o.trim||0;const of=typeof off==='function'?off:()=>off;const S=this;const fold=o.fold||0;
  const mk=(x,y,z,nx,ny,nz,e,bi,bw)=>{let d=of(x,y,z,nx,ny,nz);if(fold){d+=fold*(Math.sin(y*46+x*30)*.5+Math.sin(x*70+y*22+z*40)*.5)*(.4+.6*Math.min(1,Math.abs(ny)+.4))}const L=Math.hypot(nx,ny,nz)||1;let yy=y+ny/L*d;if(o.minY!==undefined)yy=Math.max(o.minY,yy);return S.v(x+nx/L*d,yy,z+nz/L*d,nx/L,ny/L,nz/L,o.paint?o.paint(x,y,z,m):m,e,tw,0,0,bi,bw)};
  const vert=v=>{if(map[v]>=0)return map[v];const a=v*3;return map[v]=mk(p[a],p[a+1],p[a+2],n[a],n[a+1],n[a+2],mn[v],[si[v*4],si[v*4+1],si[v*4+2],si[v*4+3]],[sw[v*4]/255,sw[v*4+1]/255,sw[v*4+2]/255,sw[v*4+3]/255])};
  const edge=new Map();const rim=[];
  for(let t=0;t<I.length;t+=3){const a=I[t],q=I[t+1],c=I[t+2];if(mn[a]>=0&&mn[q]>=0&&mn[c]>=0){this.idx.push(vert(a),vert(q),vert(c));continue}let out=false;for(let k=0;k<K;k++)if(vals[a*K+k]<0&&vals[q*K+k]<0&&vals[c*K+k]<0){out=true;break}if(out)continue;
   let poly=[a,q,c].map(v=>({w:v===a?[1,0,0]:v===q?[0,1,0]:[0,0,1],f:vals.subarray(v*K,v*K+K),cut:-1}));for(let k=0;k<K&&poly.length;k++){const r=[];for(let j=0;j<poly.length;j++){const A=poly[j],B=poly[(j+1)%poly.length],fa=A.f[k],fb=B.f[k];if(fa>=0)r.push(A);if((fa>=0)!==(fb>=0)){const s=fa/(fa-fb);const f=new Float32Array(K);for(let z=0;z<K;z++)f[z]=lerp(A.f[z],B.f[z],s);f[k]=0;r.push({w:[0,1,2].map(z=>lerp(A.w[z],B.w[z],s)),f,cut:k})}}poly=r}
   if(poly.length<3)continue;const tri=[a,q,c];const ids=poly.map(P=>{if(P.w[0]===1)return vert(a);if(P.w[1]===1)return vert(q);if(P.w[2]===1)return vert(c);const zz=[0,0,0,0,0,0];for(let j=0;j<3;j++)for(let z=0;z<3;z++){zz[z]+=p[tri[j]*3+z]*P.w[j];zz[z+3]+=n[tri[j]*3+z]*P.w[j]}const key=Math.round(zz[0]*2e4)+','+Math.round(zz[1]*2e4)+','+Math.round(zz[2]*2e4);if(edge.has(key))return edge.get(key);const acc={};for(let j=0;j<3;j++)for(let z=0;z<4;z++){const w=sw[tri[j]*4+z]/255*P.w[j];if(w>0){const b=si[tri[j]*4+z];acc[b]=(acc[b]||0)+w}}const top=Object.entries(acc).sort((x,y)=>y[1]-x[1]).slice(0,4);const bs=[0,0,0,0],ws=[0,0,0,0];let sm=0;top.forEach(([b,w],z)=>{bs[z]=+b;ws[z]=w;sm+=w});for(let z=0;z<4;z++)ws[z]/=sm;const id=mk(zz[0],zz[1],zz[2],zz[3],zz[4],zz[5],Math.max(0,Math.min(...P.f)),bs,ws);edge.set(key,id);return id});
   for(let j=1;j<ids.length-1;j++)this.idx.push(ids[0],ids[j],ids[j+1]);for(let j=0;j<poly.length;j++){const A=poly[j],B=poly[(j+1)%poly.length];if(A.f.some((f,k)=>f===0&&B.f[k]===0))rim.push(ids[j],ids[(j+1)%poly.length])}}
  // hem thickness
  const th=o.rim??.012;if(th>0){const P=this.pos,N=this.nrm;const dm={...m,pat:0,metal:m.metal*.5,rough:.9,emis:0,c:(m.c2&&tw?m.c2:m.c).map(x=>x*.62)};const im=new Map();const inner=v=>{let k=im.get(v);if(k===undefined){const a=v*3,s=v*4;k=[this.v(P[a],P[a+1],P[a+2],N[a],N[a+1],N[a+2],dm,0,0,0,0,this.si.slice(s,s+4),this.sw.slice(s,s+4)),this.v(P[a]-N[a]*th,P[a+1]-N[a+1]*th,P[a+2]-N[a+2]*th,N[a],N[a+1],N[a+2],dm,0,0,0,0,this.si.slice(s,s+4),this.sw.slice(s,s+4))];im.set(v,k)}return k};for(let j=0;j<rim.length;j+=2){const A=inner(rim[j]),B=inner(rim[j+1]);this.idx.push(A[0],A[1],B[0],B[0],A[1],B[1],A[0],B[0],A[1],B[0],B[1],A[1])}}
  (this.covers||(this.covers=[])).push(o.cover===false?null:mn);return this}
 body(b,m,drop=[],minY){// exposed skin, minus covered triangles
  const{p,n,i:I,si,sw}=b;const map=new Int32Array(b.nv).fill(-1);const D=drop.filter(Boolean);const vert=v=>{if(map[v]>=0)return map[v];const a=v*3,s=v*4;return map[v]=this.v(p[a],p[a+1],p[a+2],n[a],n[a+1],n[a+2],m,9,0,0,0,[si[s],si[s+1],si[s+2],si[s+3]],[sw[s]/255,sw[s+1]/255,sw[s+2]/255,sw[s+3]/255])};
  o:for(let t=0;t<I.length;t+=3){const a=I[t],q=I[t+1],c=I[t+2];const nk=p[a*3+1]>1.462&&p[a*3+1]<1.60&&Math.abs(p[a*3])<.098;// the neck stays, one can look down into a collar
   if(!nk)for(const d of D)if(d[a]>.012&&d[q]>.012&&d[c]>.012)continue o;this.idx.push(vert(a),vert(q),vert(c))}return this}
 // rigid geometry (THREE.BufferGeometry in rest space or with matrix) bound to one bone or weight fn
 rigid(g,mtx,bone,m,o={}){const P=g.attributes.position,N=g.attributes.normal,UV=g.attributes.uv;const nm=new T.Matrix3();if(mtx)nm.getNormalMatrix(mtx);const a=new V(),b=new V(),base=this.n;const fn=typeof bone==='function'?bone:null,si=[fn?0:bone,0,0,0],sw=[1,0,0,0];const det=mtx?mtx.determinant()<0:false;
  for(let i=0;i<P.count;i++){a.fromBufferAttribute(P,i);b.fromBufferAttribute(N,i);if(mtx){a.applyMatrix4(mtx);b.applyMatrix3(nm).normalize()}let s=si,w=sw;if(fn){[s,w]=fn(a)}const mm=o.paint?o.paint(a.x,a.y,a.z,m):m;this.v(a.x,a.y,a.z,b.x,b.y,b.z,mm,o.e?o.e(a,UV?UV.getX(i):0,UV?UV.getY(i):0):9,o.trim||0,UV?UV.getX(i)*(o.us||1):0,UV?UV.getY(i)*(o.vs||1):0,s,w)}
  const ix=g.index?g.index.array:[...Array(P.count).keys()];for(let i=0;i<ix.length;i+=3)det?this.idx.push(base+ix[i],base+ix[i+2],base+ix[i+1]):this.idx.push(base+ix[i],base+ix[i+1],base+ix[i+2]);if(o.dbl)for(let i=0;i<ix.length;i+=3)this.idx.push(base+ix[i],base+ix[i+2],base+ix[i+1]);return this}
 // skirt/robe: rings of ellipse from y0 to y1. r(θ,t)->[rx,rz] etc
 skirt(o,m){const{y0,y1,a0,b0,a1,b1,cz=0,cz1=cz,seg=36,rows=9,fold=.02,folds=9,open=0,back=1,trim=.03,ragged=0}=o;const base=this.n;const st=open*Math.PI,en=TAU-open*Math.PI;for(let r=0;r<=rows;r++){const t=r/rows;for(let s=0;s<=seg;s++){const u=s/seg,th=st+(en-st)*u;const sx=Math.sin(th),cz_=Math.cos(th);let y=lerp(y0,y1,t);const k=Math.pow(t,o.curve||.85);let A=lerp(a0,a1,k),B=lerp(b0,b1,k);const f=1+Math.sin(th*folds+Math.sin(th*3))*fold*t/((A+B)*.5)+Math.sin(th*folds*2.3+1)*fold*.3*t/((A+B)*.5);A*=f;B*=f;if(ragged&&r===rows)y+=ragged*Math.abs(Math.sin(th*7.3)*Math.cos(th*3.1+1));const x=sx*A,z=lerp(cz,cz1,t)+cz_*B*(cz_<0?back:1);const[si,sw]=o.wt?o.wt({x,y,z}):[[1,0,0,0],[1,0,0,0]];const slope=(A-a0)/(Math.abs(y0-y)+.2);const L=Math.hypot(sx,slope*.5,cz_);this.v(x,y,z,sx/L,slope*.5/L,cz_/L,m,Math.abs(y-y1)*1+(open?Math.min(1,Math.min(u,1-u)*(en-st)*A)*0:0),trim,u*8,t,si,sw)}}
  const W=seg+1;for(let r=0;r<rows;r++)for(let s=0;s<seg;s++){const a=base+r*W+s,b=a+1,c=a+W,d=c+1;this.idx.push(a,c,b,b,c,d,a,b,c,b,d,c)}return this}
 // tube along points with radii; used for hair locks, horns, tails, straps
 tube(pts,rad,bone,m,o={}){const n=pts.length,k=o.seg||5,base=this.n;const T0=new V(),N=new V(),B=new V(),up=o.up||(()=>{const d=pts[n-1].clone().sub(pts[0]).normalize();return Math.abs(d.z)>.85?new V(0,1,0):new V(0,0,1)})();const fn=typeof bone==='function'?bone:null;const cv=o.c2t;for(let i=0;i<n;i++){const a=pts[Math.max(0,i-1)],b=pts[Math.min(n-1,i+1)];T0.subVectors(b,a).normalize();N.copy(o.nrm?o.nrm[i]:up).addScaledVector(T0,-T0.dot(o.nrm?o.nrm[i]:up)).normalize();if(N.lengthSq()<.5)N.set(1,0,0).addScaledVector(T0,-T0.x).normalize();if(N.lengthSq()<.5)N.set(0,1,0);B.crossVectors(T0,N);const R=typeof rad==='function'?rad(i/(n-1)):rad,fl=o.flat||1;for(let s=0;s<k;s++){const t=s/k*TAU,c=Math.cos(t),q=Math.sin(t);const px=pts[i].x+N.x*c*R*fl+B.x*q*R,py=pts[i].y+N.y*c*R*fl+B.y*q*R,pz=pts[i].z+N.z*c*R*fl+B.z*q*R;let nx=N.x*c+B.x*q*fl,ny=N.y*c+B.y*q*fl,nz=N.z*c+B.z*q*fl;const l=Math.hypot(nx,ny,nz)||1;const[si,sw]=fn?fn({x:px,y:py,z:pz}):[[bone,0,0,0],[1,0,0,0]];this.v(px,py,pz,nx/l,ny/l,nz/l,m,9,0,(o.u0||0)+(s<k/2?s:k-s)/k*(o.us||1),i/(n-1)*(o.vs||1),si,sw)}}
  for(let i=0;i<n-1;i++)for(let s=0;s<k;s++){const a=base+i*k+s,b=base+i*k+(s+1)%k,c=a+k,d=b+k;this.idx.push(a,b,c,b,d,c)}if(o.cap!==false){const a=base+(n-1)*k;for(let s=1;s<k-1;s++)this.idx.push(a,a+s,a+s+1)}if(o.cap0){for(let s=1;s<k-1;s++)this.idx.push(base,base+s+1,base+s)}return this}
 geometry(skinned=true){const g=new T.BufferGeometry();const f=(a,k)=>new T.BufferAttribute(new Float32Array(a),k);g.setAttribute('position',f(this.pos,3));g.setAttribute('normal',f(this.nrm,3));g.setAttribute('color',f(this.col,3));g.setAttribute('aC2',f(this.c2,3));g.setAttribute('aM',f(this.mat,4));g.setAttribute('aE',f(this.ex,4));if(skinned){g.setAttribute('skinIndex',new T.BufferAttribute(new Uint8Array(this.si),4));g.setAttribute('skinWeight',f(this.sw,4))}g.setIndex(this.n>65535?new T.BufferAttribute(new Uint32Array(this.idx),1):new T.BufferAttribute(new Uint16Array(this.idx),1));g.computeBoundingSphere();return g}}
export const M=(pat,c,o={})=>({pat:PAT[pat],metal:o.metal??0,rough:o.rough??.8,emis:o.emis??0,c:typeof c==='number'||typeof c==='string'?C(c):c,c2:o.c2!==undefined?(typeof o.c2==='number'||typeof o.c2==='string'?C(o.c2):o.c2):null});
export const mtx=(x,y,z,rx=0,ry=0,rz=0,sx=1,sy=sx,sz=sx)=>new T.Matrix4().compose(new V(x,y,z),new Q().setFromEuler(new T.Euler(rx,ry,rz,'YXZ')),new V(sx,sy,sz));
