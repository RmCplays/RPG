// The drawn map: painted relief for the baked picture (tools/bake_map.mjs) and the sharp close-up tiles drawn in the game (src/ui/mapdraw.js).
// Everything comes from the world data, so the map always shows the real land
import{Noise,clamp,lerp,smooth}from'../core/util.js';import{WS,CN,world,height,biomeWeights,biomeAt}from'./gen.js';
const nz=new Noise(9091);const hs=(a,b,k)=>{let h=Math.imul(a*374761393+b*668265263+k*974634777|0,1274126177);h^=h>>>15;h=Math.imul(h,2246822519);h^=h>>>13;return(h>>>0)/4294967296};
// smooth value of one channel of a 4 m control map
export function smp(A,x,z,c){const fx=clamp((x+WS/2)/4-.5,0,CN-1.001),fz=clamp((z+WS/2)/4-.5,0,CN-1.001),i=fx|0,j=fz|0,u=fx-i,v=fz-j,k=(j*CN+i)*4+c,n=CN*4;return((A[k]*(1-u)+A[k+4]*u)*(1-v)+(A[k+n]*(1-u)+A[k+n+4]*u)*v)/255}
// trees drawn on the map: one try per 7 m cell where the land is wooded. kind: 0 leaf, 1 pine, 2 autumn, 3 snowy pine, 4 bare, 5 swamp
const TK=[0,1,2,3,4,5,4],TC=7;
export function treesIn(x0,z0,x1,z1,f){for(let j=Math.floor(z0/TC);j<=z1/TC;j++)for(let i=Math.floor(x0/TC);i<=x1/TC;i++){const x=(i+.15+.7*hs(i,j,1))*TC,z=(j+.15+.7*hs(i,j,2))*TC,d=smp(world.tint,x,z,3);if(hs(i,j,3)>d*1.05-.04)continue;let k=TK[biomeAt(x+hs(i,j,6)*60-30,z+hs(i,j,7)*60-30)];if(k===1&&hs(i,j,5)<.35)k=0;f(x,z,2.3+hs(i,j,4)*2.5,k,hs(i,j,8))}}
export const TREE=[[[72,92,44],[116,134,70]],[[44,70,48],[84,108,70]],[[150,84,36],[204,138,62]],[[92,108,104],[222,230,234]],[[92,76,60],[134,116,94]],[[72,80,44],[112,116,66]]];
const GR=[[136,139,80],[92,109,62],[158,121,68],[152,153,140],[198,167,112],[99,102,66],[106,95,86]],SAND=[214,190,140],SNOW=[230,234,237],ASH=[82,75,73],DIRT=[132,106,75],ROCK=[126,117,106],COB=[170,157,134];
const mix=(o,c,t)=>{if(t<=0)return;o[0]+=(c[0]-o[0])*t;o[1]+=(c[1]-o[1])*t;o[2]+=(c[2]-o[2])*t};
// the land is stored in steps of a few metres: a small average gives clean shores
const hgt=(x,z)=>(height(x,z)*2+height(x+2.6,z+1.1)+height(x-2.6,z-1.1)+height(x-1.1,z+2.6)+height(x+1.1,z-2.6)+height(x+3.4,z-3.4)*.5+height(x-3.4,z+3.4)*.5+height(x+3.4,z+3.4)*.5+height(x-3.4,z-3.4)*.5)/8;
// rows y0..y1 of a size x size picture of the whole world, RGB
export function paintRows(size,y0,y1){const px=WS/size,out=new Uint8Array(size*(y1-y0)*3),w=new Float32Array(7),o=[0,0,0];
 // biome weights change slowly: worked out every 8 m and blended between
 const B=WS/8+2,wt=new Map();const bw=(i,j)=>{const k=j*B+i;let a=wt.get(k);if(!a){a=new Float32Array(3);biomeWeights(i*8-WS/2,j*8-WS/2,w);for(let q=0;q<7;q++)for(let c=0;c<3;c++)a[c]+=w[q]*GR[q][c];wt.set(k,a)}return a};
 for(let y=y0;y<y1;y++){if(y%64===0)wt.clear();for(let x=0;x<size;x++){const X=(x+.5)*px-WS/2,Z=(y+.5)*px-WS/2,h=hgt(X,Z),k=((y-y0)*size+x)*3;const e=2,hx=hgt(X+e,Z)-hgt(X-e,Z),hz=hgt(X,Z+e)-hgt(X,Z-e),gr=Math.hypot(hx,hz)/(2*e);const mot=nz.fbm(X/26,Z/26,3),fin=nz.n(X/3.1,Z/3.1);
  /* share of land in this pixel, for smooth shores */const cov=clamp(.5+h/(gr*px+.03));let wa=0,wb=0,wc=0;if(cov<1){const d=Math.max(0,-h),t=smooth(0,15,d);o[0]=lerp(118,40,t);o[1]=lerp(154,74,t);o[2]=lerp(152,94,t);const s=1+mot*.05;o[0]*=s;o[1]*=s;o[2]*=s;mix(o,[196,214,206],.55*(1-smooth(0,.38,d)));/* lines following the shore */for(const q of[1.1,2.3,4,6.5]){const l=Math.abs(d-q)/(gr*px+.02);if(l<1)mix(o,[176,204,200],.16*(1-l)*(1-q/9))}wa=o[0];wb=o[1];wc=o[2]}
  if(cov>0){const fx=(X+WS/2)/8,fz=(Z+WS/2)/8,i=fx|0,j=fz|0,u=fx-i,v=fz-j,a=bw(i,j),b=bw(i+1,j),c=bw(i,j+1),d=bw(i+1,j+1);for(let q=0;q<3;q++)o[q]=(a[q]*(1-u)+b[q]*u)*(1-v)+(c[q]*(1-u)+d[q]*u)*v;
   const A=world.ctrlA,C=world.ctrlB;const fd=smp(world.tint,X,Z,3);mix(o,DIRT,smp(A,X,Z,0)*.5);mix(o,SAND,smp(A,X,Z,1)*.8);mix(o,ASH,smp(A,X,Z,3)*.6);const farm=smp(C,X,Z,2);if(farm>.02){const st=.5+.5*Math.sin((X*.8+Z*.35)*1.9);mix(o,st>.5?[182,154,86]:[142,117,66],farm*.8)}mix(o,COB,smp(C,X,Z,1)*.6);mix(o,ROCK,smooth(.55,1.15,gr+mot*.2)*.8);mix(o,SNOW,smp(A,X,Z,2)*.9*(1-smooth(.8,1.5,gr)*.6));o[0]*=1-fd*.2;o[1]*=1-fd*.14;o[2]*=1-fd*.2;
   const R=14,bx=height(X+R,Z)-height(X-R,Z),bz=height(X,Z+R)-height(X,Z-R);let s=.98-(hx+hz)/(2*e)*.36-(bx+bz)/(2*R)*.62;const R2=34,oc=(height(X+R2,Z)+height(X-R2,Z)+height(X,Z+R2)+height(X,Z-R2))/4-h;s-=clamp(oc/60,-.14,.2);s=clamp(s,.42,1.32)*(1+mot*.07+fin*.035);if(s<1){const q=1-s;o[0]*=s;o[1]*=s+q*.04;o[2]*=s+q*.13}else{o[0]=Math.min(255,o[0]*s);o[1]=Math.min(255,o[1]*(s-.01));o[2]=Math.min(255,o[2]*(s-.05))}
   if(h>3&&gr>.02){for(const[q,al]of[[10,.11],[50,.17]]){const f=h/q,l=Math.abs(f-Math.round(f))*q/(gr*px+1e-4);if(l<.8)mix(o,[52,38,26],al*(1-l/.8))}}
   mix(o,[60,48,36],.6*(1-clamp(h/(Math.max(gr,.05)*px*1.8+.02))));if(cov<1)mix(o,[wa,wb,wc],1-cov)}
  out[k]=clamp(o[0],0,255);out[k+1]=clamp(o[1],0,255);out[k+2]=clamp(o[2],0,255)}}
 // woods: a small round crown with its shadow
 const put=(cx,cz,r,c,al)=>{const x=(cx+WS/2)/px,y=(cz+WS/2)/px,q=r/px,a=Math.max(0,Math.floor(x-q-1)),b=Math.min(size-1,Math.ceil(x+q+1)),t0=Math.max(y0,Math.floor(y-q-1)),t1=Math.min(y1-1,Math.ceil(y+q+1));for(let j=t0;j<=t1;j++)for(let i=a;i<=b;i++){const m=clamp(q+.5-Math.hypot(i+.5-x,j+.5-y))*al;if(m<=0)continue;const k=((j-y0)*size+i)*3;for(let n=0;n<3;n++)out[k+n]+=(c[n]-out[k+n])*m}};
 treesIn(-WS/2,y0*px-WS/2-8,WS/2-1,y1*px-WS/2+8,(x,z,r,k,v)=>{const[a,b]=TREE[k],q=.86+v*.28,m=c=>c.map(n=>n*q);put(x+r*.35,z+r*.4,r*1.05,[30,28,24],.42);put(x,z,r,m(a),.95);put(x-r*.25,z-r*.28,r*.58,m(b),.75)});return out}
