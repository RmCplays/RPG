export const clamp=(x,a=0,b=1)=>x<a?a:x>b?b:x;
export const lerp=(a,b,t)=>a+(b-a)*t;
export const smooth=(a,b,x)=>{const t=clamp((x-a)/(b-a));return t*t*(3-2*t)};
export const damp=(a,b,l,dt)=>lerp(a,b,1-Math.exp(-l*dt));
// damp towards a target that moves from b0 to b during the frame: the distance kept does not depend on the frame rate
export const dampTo=(a,b0,b,l,dt)=>{if(!(dt>1e-6))return a;const v=(b-b0)/dt;return Math.abs(b-b0)>3?damp(a,b,l,dt):b-v/l+(a-b0+v/l)*Math.exp(-l*dt)};
export const TAU=Math.PI*2;
export const angDiff=(a,b)=>{let d=(b-a)%TAU;if(d>Math.PI)d-=TAU;if(d<-Math.PI)d+=TAU;return d};
export const dampAng=(a,b,l,dt)=>a+angDiff(a,b)*(1-Math.exp(-l*dt));
export function rng(seed){let s=(seed>>>0)||1;const f=()=>{s|=0;s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};f.range=(a,b)=>a+(b-a)*f();f.int=(a,b)=>Math.floor(a+(b-a+1)*f());f.pick=a=>a[Math.floor(f()*a.length)];f.chance=p=>f()<p;return f}
export function hash(str){let h=2166136261;for(let i=0;i<str.length;i++){h^=str.charCodeAt(i);h=Math.imul(h,16777619)}return h>>>0}
export const hash2=(x,y)=>{let h=Math.imul(x|0,374761393)+Math.imul(y|0,668265263)|0;h=Math.imul(h^h>>>13,1274126177);return((h^h>>>16)>>>0)/4294967296};
// 2D gradient noise
export class Noise{constructor(seed){const r=rng(seed);this.p=new Uint8Array(512);const a=[...Array(256).keys()];for(let i=255;i>0;i--){const j=Math.floor(r()*(i+1));[a[i],a[j]]=[a[j],a[i]]}for(let i=0;i<512;i++)this.p[i]=a[i&255];this.gx=new Float32Array(256);this.gy=new Float32Array(256);for(let i=0;i<256;i++){const t=i/256*TAU;this.gx[i]=Math.cos(t);this.gy[i]=Math.sin(t)}}
 n(x,y){const X=Math.floor(x),Y=Math.floor(y),fx=x-X,fy=y-Y,u=fx*fx*fx*(fx*(fx*6-15)+10),v=fy*fy*fy*(fy*(fy*6-15)+10),p=this.p,xi=X&255,yi=Y&255,a=p[p[xi]+yi],b=p[p[(xi+1)&255]+yi],c=p[p[xi]+((yi+1)&255)],d=p[p[(xi+1)&255]+((yi+1)&255)],gx=this.gx,gy=this.gy;const n0=gx[a]*fx+gy[a]*fy,n1=gx[b]*(fx-1)+gy[b]*fy,n2=gx[c]*fx+gy[c]*(fy-1),n3=gx[d]*(fx-1)+gy[d]*(fy-1);return(n0+(n1-n0)*u+(n2+(n3-n2)*u-(n0+(n1-n0)*u))*v)*1.5}
 fbm(x,y,o){let s=0,a=.5,f=1;for(let i=0;i<o;i++){s+=a*this.n(x*f,y*f);a*=.5;f*=2.03}return s}
 ridge(x,y,o){let s=0,a=.5,f=1,w=1;for(let i=0;i<o;i++){let n=1-Math.abs(this.n(x*f,y*f));n*=n*w;w=clamp(n*1.6);s+=a*n;a*=.5;f*=2.07}return s}}
export class Emitter{constructor(){this.h={}}on(e,f){(this.h[e]||(this.h[e]=[])).push(f);return()=>this.off(e,f)}off(e,f){this.h[e]=(this.h[e]||[]).filter(g=>g!==f)}emit(e,...a){for(const f of this.h[e]||[])f(...a)}}
export const bus=new Emitter();
export const fmt=n=>n>=1e6?(n/1e6).toFixed(1)+'M':n>=1e4?(n/1e3).toFixed(1)+'k':String(Math.round(n));
