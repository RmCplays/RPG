// World generation: heightmap, biomes, rivers, roads, settlements, points of interest. Deterministic (every player shares the same map).
import{Noise,clamp,lerp,smooth,rng,TAU}from'../core/util.js';
export const WS=4096,HN=2049,HC=2,GN=1025,GC=4,CN=1024;// world size, 2m height grid, 4m gen grid, control-map size
export const BIOMES=[
 {id:'plains',x:0,z:330,r:760,base:12,amp:24,fr:1/420,ridge:0,tint:[.98,.97,.86],lvl:[1,10],forest:.40,wild:'common'},
 {id:'forest',x:-1130,z:60,r:660,base:22,amp:44,fr:1/360,ridge:0,tint:[.74,.86,.66],lvl:[8,20],forest:1,wild:'pinecommon'},
 {id:'autumn',x:1080,z:-60,r:620,base:30,amp:52,fr:1/340,ridge:26,tint:[1.28,.96,.55],lvl:[15,28],forest:.78,wild:'twisted'},
 {id:'snow',x:-150,z:-1300,r:760,base:58,amp:60,fr:1/420,ridge:250,tint:[.9,.98,1.0],lvl:[26,42],forest:.66,wild:'pine'},
 {id:'desert',x:980,z:1180,r:640,base:10,amp:18,fr:1/300,ridge:14,tint:[1.3,1.1,.7],lvl:[20,32],forest:.05,wild:'dead'},
 {id:'swamp',x:-1020,z:1180,r:600,base:2.4,amp:6,fr:1/170,ridge:0,tint:[.72,.78,.48],lvl:[30,44],forest:.85,wild:'swamp'},
 {id:'ash',x:1330,z:-1260,r:560,base:46,amp:50,fr:1/320,ridge:210,tint:[.62,.55,.5],lvl:[42,60],forest:.26,wild:'dead'}];
export const TOWNS=[
 {id:'valdoria',x:0,z:300,r:150,kind:'capital',biome:0,h:14,seed:11},
 {id:'portobruma',x:330,z:1655,r:92,kind:'port',biome:0,h:4.2,seed:22},
 {id:'carvalho',x:-1010,z:150,r:84,kind:'village',biome:1,h:24,seed:33},
 {id:'rocharubra',x:1060,z:120,r:92,kind:'town',biome:2,h:36,seed:44},
 {id:'pedranorte',x:-160,z:-1060,r:96,kind:'fort',biome:3,h:86,seed:55},
 {id:'solaria',x:1090,z:1060,r:92,kind:'desert',biome:4,h:13,seed:66},
 {id:'brejofundo',x:-930,z:1060,r:66,kind:'hamlet',biome:5,h:5.5,seed:77},
 {id:'cinzafort',x:1190,z:-1010,r:74,kind:'fort',biome:6,h:66,seed:88},
 {id:'moinhos',x:-420,z:560,r:50,kind:'hamlet',biome:0,h:12,seed:99},
 {id:'ponteal',x:470,z:20,r:50,kind:'hamlet',biome:0,h:15,seed:111}];
export const RIVERS=[
 [[-420,-1000],[-520,-780],[-430,-560],[-560,-330],[-470,-110],[-560,120],[-650,330],[-600,620],[-520,900],[-560,1250],[-500,1700],[-520,2100]],
 [[420,-900],[520,-640],[660,-430],[640,-180],[700,60],[620,300],[560,560],[660,820],[600,1080],[640,1500],[620,2100]]];
export const LAKES=[[-250,40,95],[250,760,70],[-1300,420,80],[900,480,60],[-880,1330,120],[-1180,1180,90],[-60,-820,60]];
// hostile / discovery points
export const POIS=[];
const addPoi=(kind,x,z,r,h)=>POIS.push({id:kind+POIS.length,kind,x,z,r,h});
[['bandit',300,420],['bandit',-260,820],['bandit',780,-380],['bandit',-820,-260],['bandit',760,1360],['goblin',-330,-190],['goblin',-1330,-220],['goblin',-760,420],['goblin',180,-260],['orc',1330,330],['orc',860,-690],['orc',-500,-1330],['skeleton',-1240,820],['skeleton',420,-480],['skeleton',1330,-740],['cult',1380,-1340],['cult',-800,1480],
['ruin',120,900],['ruin',-740,700],['ruin',1360,760],['ruin',-1450,250],['ruin',260,-1150],['ruin',820,160],
['dungeon',-150,980],['dungeon',-1180,-430],['dungeon',1250,-330],['dungeon',160,-1420],['dungeon',1360,1060],['dungeon',-1230,1000],['dungeon',1440,-1080],
['shrine',-60,-60],['shrine',-720,-620],['shrine',760,560],['shrine',-660,1420],['shrine',330,-820],['shrine',1440,120],['shrine',620,-1300],
['boss',-1500,-90],['boss',1260,1300],['boss',-540,-1560],['boss',1180,-1440],['plot',150,560],['plot',-200,330],['plot',-1090,330],['plot',900,250],['plot',470,1480],['plot',-330,-960],['plot',1210,980],['farm',-150,640],['farm',210,130],['farm',-380,420],['farm',330,620],['windmill',-470,640],['tower',-80,620],['tower',560,-180],['tower',-880,380],['tower',900,-160],['tower',1000,860],['tower',-330,-780]].forEach(([k,x,z])=>addPoi(k,x,z,{bandit:26,goblin:24,orc:30,skeleton:26,cult:28,ruin:24,dungeon:20,shrine:9,boss:34,plot:26,farm:34,windmill:12,tower:9}[k]));
const seedN=new Noise(1337),n2=new Noise(4242),n3=new Noise(777);
export const world={H:null,ctrlA:null,ctrlB:null,tint:null,roads:[],bridges:[],ready:false};
const wt=new Float32Array(7);
export function biomeWeights(x,z,out=wt){const wx=x+120*n2.fbm(x/380,z/380,3),wz=z+120*n2.fbm(x/380+50,z/380+9,3);let s=0;for(let i=0;i<7;i++){const b=BIOMES[i],d=Math.hypot(wx-b.x,wz-b.z)/b.r;const w=Math.exp(-d*d*5.2);out[i]=w;s+=w}for(let i=0;i<7;i++)out[i]/=s||1;return out}
export function biomeAt(x,z){const w=biomeWeights(x,z);let m=0;for(let i=1;i<7;i++)if(w[i]>w[m])m=i;return m}
const segD=(px,pz,ax,az,bx,bz)=>{const dx=bx-ax,dz=bz-az,t=clamp(((px-ax)*dx+(pz-az)*dz)/(dx*dx+dz*dz||1));return[Math.hypot(px-ax-dx*t,pz-az-dz*t),t]};
export function catmull(P,step){const o=[];for(let i=0;i<P.length-1;i++){const a=P[Math.max(0,i-1)],b=P[i],c=P[i+1],d=P[Math.min(P.length-1,i+2)],n=Math.ceil(Math.hypot(c[0]-b[0],c[1]-b[1])/step);for(let k=0;k<n;k++){const t=k/n,t2=t*t,t3=t2*t;o.push([0,1].map(j=>.5*(2*b[j]+(c[j]-a[j])*t+(2*a[j]-5*b[j]+4*c[j]-d[j])*t2+(3*b[j]-a[j]-3*c[j]+d[j])*t3)))}}o.push(P[P.length-1]);return o}
// poiH: fixed heights of the points of interest, so bases already built on plots stay on the ground when the relief changes
export async function generate(progress=()=>{},poiH=null){
 const G=new Float32Array(GN*GN),half=WS/2;const rivD=new Float32Array(GN*GN).fill(1e9);
 const riv=RIVERS.map(r=>catmull(r,20));
 for(const r of riv)for(let i=0;i<r.length-1;i++){const[a,b]=[r[i],r[i+1]];const R=130,x0=Math.max(0,Math.floor((Math.min(a[0],b[0])-R+half)/GC)),x1=Math.min(GN-1,Math.ceil((Math.max(a[0],b[0])+R+half)/GC)),z0=Math.max(0,Math.floor((Math.min(a[1],b[1])-R+half)/GC)),z1=Math.min(GN-1,Math.ceil((Math.max(a[1],b[1])+R+half)/GC));for(let z=z0;z<=z1;z++)for(let x=x0;x<=x1;x++){const d=segD(x*GC-half,z*GC-half,a[0],a[1],b[0],b[1])[0];const k=z*GN+x;if(d<rivD[k])rivD[k]=d}}
 const flats=[...TOWNS.map(t=>({x:t.x,z:t.z,r:t.r+10,h:t.h,b:t.r*.75+30})),...POIS.map((p,i)=>({x:p.x,z:p.z,r:p.r,h:poiH?poiH[i]:null,b:p.r*.9+(poiH?34:10),p})),{x:-64,z:492,r:50,h:13.3,b:34}];
 const w=new Float32Array(7);
 for(let z=0;z<GN;z++){for(let x=0;x<GN;x++){const X=x*GC-half,Z=z*GC-half;biomeWeights(X,Z,w);let h=0;const f1=seedN.fbm(X/420,Z/420,5),dt=n3.fbm(X/60,Z/60,3);let rd=-1;
   for(let i=0;i<7;i++){if(w[i]<.004)continue;const b=BIOMES[i];let e=b.base+b.amp*(f1*1.5+.12)*(420*b.fr)+dt*(b.amp*.09);if(b.ridge){if(rd<0)rd=seedN.ridge(X/620+3,Z/620+7,5);e+=b.ridge*Math.pow(clamp(rd*1.25-.28),1.65)*1.25}else if(i<2)e+=(i?12:15)*smooth(.02,.42,n3.fbm(X/230+31,Z/230,3));h+=e*w[i]}
   // coast
   const cr=Math.hypot(X,Z)/half+.34*n2.fbm(X/640+20,Z/640,5);const cx=Math.max(Math.abs(X),Math.abs(Z))/half;const m=1-smooth(.83,.94,Math.max(cr*.93,cx*1.03+.10*n2.fbm(X/330,Z/330+40,4)));h=lerp(-22,h,m);if(m<1&&m>0)h=lerp(h,Math.min(h,3),(1-m)*.75);
   for(const[lx,lz,lr]of LAKES){const d=Math.hypot(X-lx,Z-lz)*(1+.18*n2.n(X/40,Z/40));if(d<lr*1.9)h=lerp(-5*(1-smooth(0,lr,d))-.2,h,smooth(lr*.8,lr*1.9,d))}
   const k=z*GN+x,d=rivD[k];if(d<130&&h>-4.2){const wd=15+5*n2.n(X/90,Z/90);const bk=lerp(38,120,clamp((h-10)/90));h=lerp(d<wd?-4.2*(1-smooth(wd*.2,wd,d))-.15:-.1,h,smooth(wd*.9,wd+bk,d))}
   G[k]=h}if(z%128==0){progress(z/GN*.4);await 0;}}
 const gAt=(X,Z)=>G[clamp(Math.round((Z+half)/GC),0,GN-1)*GN+clamp(Math.round((X+half)/GC),0,GN-1)];
 // flatten settlements / POIs
 for(const f of flats){if(f.h!=null&&f.p)f.p.h=f.h;if(f.h==null){let s=0,n=0;for(let a=0;a<12;a++){s+=gAt(f.x+Math.cos(a/12*TAU)*f.r*.5,f.z+Math.sin(a/12*TAU)*f.r*.5);n++}f.h=Math.max(2.6,s/n);f.p.h=f.h}
  const R=f.r+f.b,x0=Math.max(0,Math.floor((f.x-R+half)/GC)),x1=Math.min(GN-1,Math.ceil((f.x+R+half)/GC)),z0=Math.max(0,Math.floor((f.z-R+half)/GC)),z1=Math.min(GN-1,Math.ceil((f.z+R+half)/GC));for(let z=z0;z<=z1;z++)for(let x=x0;x<=x1;x++){const d=Math.hypot(x*GC-half-f.x,z*GC-half-f.z);if(d>R)continue;const k=z*GN+x;const t=smooth(f.r,R,d);if(G[k]<-.5&&d>f.r*.9)continue;G[k]=lerp(f.h,G[k],t)}}
 progress(.45);await 0;
 // roads via A* on 32m grid
 const AN=129,AC=32,nodeH=(i,j)=>gAt(i*AC-half,j*AC-half);
 const used=new Uint8Array(AN*AN);
 const astar=(A,B)=>{const si=Math.round((A.x+half)/AC),sj=Math.round((A.z+half)/AC),ei=Math.round((B.x+half)/AC),ej=Math.round((B.z+half)/AC);const g=new Float32Array(AN*AN).fill(1e9),from=new Int32Array(AN*AN).fill(-1),open=[[0,sj*AN+si]];g[sj*AN+si]=0;const done=new Uint8Array(AN*AN);while(open.length){let bi=0;for(let i=1;i<open.length;i++)if(open[i][0]<open[bi][0])bi=i;const[,c]=open[bi];open[bi]=open[open.length-1];open.pop();if(done[c])continue;done[c]=1;const ci=c%AN,cj=(c/AN)|0;if(ci==ei&&cj==ej)break;const ch=nodeH(ci,cj);for(let dj=-1;dj<=1;dj++)for(let di=-1;di<=1;di++){if(!di&&!dj)continue;const i=ci+di,j=cj+dj;if(i<2||j<2||i>AN-3||j>AN-3)continue;const n=j*AN+i;if(done[n])continue;const L=Math.hypot(di,dj),h=nodeH(i,j);let c2=L*(1+Math.pow(Math.abs(h-ch)/AC*3.2,2)*3);if(h<1.2)c2+=7*L;if(used[n])c2*=.45;for(const t of TOWNS)if(t!==A&&t!==B&&Math.hypot(i*AC-half-t.x,j*AC-half-t.z)<t.r)c2+=2;if(g[c]+c2<g[n]){g[n]=g[c]+c2;from[n]=c;open.push([g[n]+Math.hypot(i-ei,j-ej)*.8,n])}}}
  const p=[];let c=ej*AN+ei;while(c>=0){p.push([c%AN*AC-half,((c/AN)|0)*AC-half]);used[c]=1;c=from[c]}p.reverse();p[0]=[A.x,A.z];p[p.length-1]=[B.x,B.z];return p};
 const T=Object.fromEntries(TOWNS.map(t=>[t.id,t]));
 const links=[['valdoria','portobruma'],['valdoria','moinhos'],['valdoria','ponteal'],['moinhos','carvalho'],['ponteal','rocharubra'],['valdoria','pedranorte'],['rocharubra','cinzafort'],['rocharubra','solaria'],['portobruma','solaria'],['moinhos','brejofundo'],['carvalho','pedranorte'],['carvalho','brejofundo'],['pedranorte','cinzafort']];
 const roads=links.map(([a,b])=>({pts:astar(T[a],T[b]),w:4.2}));
 for(const p of POIS)if(['farm','plot','dungeon','ruin','tower','windmill'].includes(p.kind)){let best=null,bd=1e9;for(const r of roads.slice(0,links.length))for(const q of r.pts){const d=Math.hypot(q[0]-p.x,q[1]-p.z);if(d<bd){bd=d;best=q}}if(best&&bd<420&&bd>20)roads.push({pts:astar({x:best[0],z:best[1]},p),w:2.2})}
 const roadD=new Float32Array(GN*GN).fill(1e9),roadH=new Float32Array(GN*GN),roadW=new Float32Array(GN*GN);
 for(const r of roads){// smooth polyline
  let P=r.pts.map((p,i)=>i&&i<r.pts.length-1?[p[0]+9*n2.n(p[0]/50,p[1]/50),p[1]+9*n2.n(p[1]/50,p[0]/50+9)]:p);P=catmull(P,8);
  let hs=P.map(p=>gAt(p[0],p[1]));for(let k=0;k<14;k++)hs=hs.map((h,i)=>(hs[Math.max(0,i-1)]+h*1.2+hs[Math.min(hs.length-1,i+1)])/3.2);
  r.pts=P;r.h=hs;
  // bridges
  let s=-1;for(let i=0;i<P.length;i++){const wet=gAt(P[i][0],P[i][1])<1.3;if(wet&&s<0)s=i;if((!wet||i==P.length-1)&&s>=0){const a=P[Math.max(0,s-1)],b=P[Math.min(P.length-1,i)];const L=Math.hypot(b[0]-a[0],b[1]-a[1]);if(L>10&&L<150&&!world.bridges.some(q=>Math.hypot(q.x-(a[0]+b[0])/2,q.z-(a[1]+b[1])/2)<26))world.bridges.push({x:(a[0]+b[0])/2,z:(a[1]+b[1])/2,L:L+10,a:Math.atan2(b[0]-a[0],b[1]-a[1]),w:r.w>3?6:4});s=-1}}
  const R=r.w+12;for(let i=0;i<P.length-1;i++){const a=P[i],b=P[i+1],x0=Math.max(0,Math.floor((Math.min(a[0],b[0])-R+half)/GC)),x1=Math.min(GN-1,Math.ceil((Math.max(a[0],b[0])+R+half)/GC)),z0=Math.max(0,Math.floor((Math.min(a[1],b[1])-R+half)/GC)),z1=Math.min(GN-1,Math.ceil((Math.max(a[1],b[1])+R+half)/GC));for(let z=z0;z<=z1;z++)for(let x=x0;x<=x1;x++){const[d,t]=segD(x*GC-half,z*GC-half,a[0],a[1],b[0],b[1]);const k=z*GN+x;if(d<roadD[k]){roadD[k]=d;roadH[k]=lerp(hs[i],hs[i+1],t);roadW[k]=r.w}}}}
 for(let k=0;k<GN*GN;k++){const d=roadD[k];if(d<18&&G[k]>1){const wd=roadW[k];const t=smooth(wd+.5,wd+12,d);if(roadH[k]>1.4)G[k]=lerp(roadH[k],G[k],t)}}
 // keep towns perfectly flat in the core
 for(const f of flats){const R=f.r;const x0=Math.floor((f.x-R+half)/GC),x1=Math.ceil((f.x+R+half)/GC),z0=Math.floor((f.z-R+half)/GC),z1=Math.ceil((f.z+R+half)/GC);for(let z=z0;z<=z1;z++)for(let x=x0;x<=x1;x++)if(Math.hypot(x*GC-half-f.x,z*GC-half-f.z)<R*.96&&G[z*GN+x]>-.5)G[z*GN+x]=f.h}
 {const X0=0,Z0=196;for(let z=0;z<GN;z++)for(let x=0;x<GN;x++){const d=Math.hypot(x*GC-half-X0,z*GC-half-Z0);if(d<46)G[z*GN+x]+=6.5*(1-smooth(19,42,d))}}
 world.roads=roads;progress(.55);await 0;
 world.G=G;upsample();
 const gv=(x,z)=>G[clamp(z,0,GN-1)*GN+clamp(x,0,GN-1)];
 // control maps
 const A=new Uint8Array(CN*CN*4),B=new Uint8Array(CN*CN*4),Ti=new Uint8Array(CN*CN*4),FD=new Uint8Array(CN*CN);
 for(let z=0;z<CN;z++){for(let x=0;x<CN;x++){const X=(x+.5)*4-half,Z=(z+.5)*4-half,k=z*CN+x,g=z*GN+x;biomeWeights(X,Z,w);const h=G[g];const n=n3.fbm(X/70,Z/70,4),sl=Math.hypot(gv(x+1,z)-h,gv(x,z+1)-h)/4;
   let sand=w[4],snow=w[3]*smooth(.25,.6,w[3]),ash=w[6]*smooth(.2,.55,w[6]),dirt=.0;
   snow=smooth(.38,.62,snow+n*.35+clamp((h-70)/160)*.5);snow=Math.max(snow,smooth(150,200,h));sand=smooth(.4,.6,sand+n*.3);ash=smooth(.35,.6,ash+n*.3);
   const beach=h<3.2?1-smooth(1.6,3.1,h+n*1.5):0;sand=Math.max(sand,beach*(w[5]>.5?.2:1));dirt=clamp(w[1]*.55*smooth(-.15,.35,n)+w[5]*.6*smooth(-.3,.3,n)+w[2]*.25*smooth(0,.4,n)+(w[5]>.4&&h<2?1:0));
   let road=0,cob=0,farm=0;const rd=roadD[g];if(rd<9&&h>.6)road=1-smooth(roadW[g]*.55,roadW[g]+1.6,rd+n*1.2);
   let fd=0;for(let i=0;i<7;i++)fd+=w[i]*BIOMES[i].forest;
   fd=clamp(fd*(.26+1.95*smooth(-.06,.24,n3.fbm(X/170+7,Z/170,4)))-.03);
   for(const t of TOWNS){const d=Math.hypot(X-t.x,Z-t.z);if(d<t.r+34){const inside=1-smooth(t.r-6,t.r+3,d+n*4);if(t.kind=='hamlet'||t.kind=='village');else cob=Math.max(cob,inside);fd*=smooth(t.r+3,t.r+22,d);snow*=1-inside*.75;sand*=1-inside*.6}}
   for(const p of POIS){const d=Math.hypot(X-p.x,Z-p.z);if(d<p.r+16){const i=1-smooth(p.r-3,p.r+3,d);if(p.kind=='farm')farm=Math.max(farm,d>11?i:0);else if(p.kind!='plot')dirt=Math.max(dirt,i*.8);fd*=smooth(p.r,p.r+14,d)}}
   if(rd<8)fd*=smooth(2.5,7,rd);if(h<1.6||sl>.75)fd=0;
   A[k*4]=dirt*255;A[k*4+1]=sand*255;A[k*4+2]=snow*255;A[k*4+3]=Math.max(1,ash*255);B[k*4]=road*255;B[k*4+1]=cob*255;B[k*4+2]=farm*255;
   const grass=clamp((1-sand)*(1-snow)*(1-ash)*(1-farm)*(1-dirt*.45)*(h>1.4?1:0)*(1-smooth(.5,.85,sl)));B[k*4+3]=grass*255;
   for(let c=0;c<3;c++){let t=0;for(let i=0;i<7;i++)t+=w[i]*BIOMES[i].tint[c];Ti[k*4+c]=clamp(t*(1+n*.16)/1.6)*255}Ti[k*4+3]=clamp(fd)*255;FD[k]=clamp(fd)*255}
  if(z%256==0){progress(.7+z/CN*.3);await 0}}
 world.ctrlA=A;world.ctrlB=B;world.tint=Ti;world.ready=true;progress(1)}
export function upsample(){const G=world.G,H=new Float32Array(HN*HN);const cr=(a,b,c,d)=>(-a+9*b+9*c-d)/16;const X=(i)=>i<0?0:i>GN-1?GN-1:i;const mid=new Float32Array(GN*HN);
 for(let z=0;z<GN;z++){const o=z*GN;for(let x=0;x<HN;x++){const i=x>>1;mid[z*HN+x]=x&1?cr(G[o+X(i-1)],G[o+i],G[o+X(i+1)],G[o+X(i+2)]):G[o+i]}}
 for(let z=0;z<HN;z++){const j=z>>1,o=z*HN;if(z&1){const a=X(j-1)*HN,b=j*HN,c=X(j+1)*HN,d=X(j+2)*HN;for(let x=0;x<HN;x++)H[o+x]=cr(mid[a+x],mid[b+x],mid[c+x],mid[d+x])}else for(let x=0;x<HN;x++)H[o+x]=mid[j*HN+x]}world.H=H}
// load the pre-baked world (tools/bake_world.mjs)
export async function load(buf){const h=new DataView(buf).getUint32(0,true),m=JSON.parse(new TextDecoder().decode(new Uint8Array(buf,4,h)));let o=4+h;const N=GN*GN,q=new Uint8Array(buf,o,N*2);o+=N*2;const G=new Float32Array(N);let acc=0;for(let i=0;i<N;i++){acc=(acc+((q[i]|q[N+i]<<8)<<16>>16))<<16>>16;G[i]=acc/64}world.G=G;const C=CN*CN*4;const un=()=>{const s=new Uint8Array(buf,o,C),d=new Uint8Array(C);o+=C;const M=CN*CN;for(let c=0;c<4;c++){let a=0;for(let i=0;i<M;i++){a=a+s[c*M+i]&255;d[i*4+c]=a}}return d};world.ctrlA=un();world.ctrlB=un();world.tint=un();world.roads=m.roads;world.bridges=m.bridges;m.poiH.forEach((h,i)=>POIS[i].h=h);upsample();world.ready=true}
export function height(x,z){const H=world.H,fx=clamp((x+WS/2)/HC,0,HN-1.001),fz=clamp((z+WS/2)/HC,0,HN-1.001),i=fx|0,j=fz|0,u=fx-i,v=fz-j,k=j*HN+i;const a=H[k],b=H[k+1],c=H[k+HN],d=H[k+HN+1];return u+v<=1?a+(b-a)*u+(c-a)*v:d+(c-d)*(1-u)+(b-d)*(1-v)}
export function normal(x,z,o){const e=1.2,a=height(x-e,z)-height(x+e,z),b=height(x,z-e)-height(x,z+e),l=Math.hypot(a,2*e,b);o.x=a/l;o.y=2*e/l;o.z=b/l;return o}
export function ctrl(arr,x,z,c){const i=clamp(((x+WS/2)/4)|0,0,CN-1),j=clamp(((z+WS/2)/4)|0,0,CN-1);return arr[(j*CN+i)*4+c]/255}
export function drawMap(cv,size,opt={}){cv.width=cv.height=size;const g=cv.getContext('2d'),im=g.createImageData(size,size),d=im.data;const col=[[126,146,74],[78,112,58],[176,122,58],[214,224,234],[218,188,126],[92,100,62],[92,80,76]];const w=new Float32Array(7);
 for(let y=0;y<size;y++)for(let x=0;x<size;x++){const X=(x+.5)/size*WS-WS/2,Z=(y+.5)/size*WS-WS/2,h=height(X,Z),k=(y*size+x)*4;let r,G_,b;if(h<0){const t=clamp(-h/16);r=lerp(120,46,t);G_=lerp(168,92,t);b=lerp(178,124,t)}else{biomeWeights(X,Z,w);r=G_=b=0;for(let i=0;i<7;i++){r+=w[i]*col[i][0];G_+=w[i]*col[i][1];b+=w[i]*col[i][2]}const e=WS/size;const s=clamp(.86+(height(X-e,Z-e)-height(X+e,Z+e))/e*.5,.5,1.35);const f=1-ctrl(world.tint,X,Z,3)*.28;r*=s*f;G_*=s*f;b*=s*f;const rd=ctrl(world.ctrlB,X,Z,0),cb=ctrl(world.ctrlB,X,Z,1);if(rd>.4){r=lerp(r,226,.75);G_=lerp(G_,204,.75);b=lerp(b,158,.75)}if(cb>.4){r=lerp(r,178,.45);G_=lerp(G_,158,.45);b=lerp(b,124,.45)}}d[k]=r;d[k+1]=G_;d[k+2]=b;d[k+3]=255}
 g.putImageData(im,0,0);return cv}
