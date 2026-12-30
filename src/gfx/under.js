// Undergrowth: weeds, ferns, wildflowers, saplings and stones scattered around the camera entirely on the graphics card
import*as T from'three';import{U,GLSL_H}from'./shared.js';import{kits}from'../core/assets.js';
const HEAD=GLSL_H+`attribute vec4 seed;uniform float uDist,uSub;uniform vec4 uRule,uBio;uniform vec3 uCam_;uniform sampler2D uCB,uCA,uTi,uMask;
float uh(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float un(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(uh(i),uh(i+vec2(1,0)),f.x),mix(uh(i+vec2(0,1)),uh(i+vec2(1,1)),f.x),f.y);}
vec4 uPl;// xyz position, w scale
mat2 uRo;`;
// rule: x clump frequency, y clump threshold, z liking for street edges, w liking for woods; bio: how much it grows on grass, sand, snow, ash
const PLACE=`{float L=uDist*2.;vec2 w=seed.xy*L;w=uCam_.xz-uDist+mod(w-(uCam_.xz-uDist),L);float d=distance(w,uCam_.xz);vec2 q=(w+2048.)/4096.;vec4 cb=textureLod(uCB,q,0.),ca=textureLod(uCA,q,0.);vec2 mk=textureLod(uMask,q,0.).rg;float sd=(mk.x-.5)*16.,wood=textureLod(uTi,q,0.).a;
 float n=un(w*uRule.x+uRule.w*7.)*.7+un(w*uRule.x*3.1+3.)*.3;float edge=smoothstep(-3.6,-.9,sd)*(1.-smoothstep(-.5,.2,sd));float a=smoothstep(uRule.y,uRule.y+.16,n)+edge*max(uRule.z,0.);a*=mix(1.,smoothstep(.08,.5,wood)*1.5,uRule.w);
 float g=clamp(cb.a*1.25,0.,1.);a*=g*uBio.x+ca.g*uBio.y+ca.b*uBio.z+ca.a*uBio.w;a*=(1.-smoothstep(-.7,.1,sd))*(1.-smoothstep(.12,.5,mk.y))*(1.-smoothstep(.3,.6,cb.b));
 float fade=1.-smoothstep(uDist*.72,uDist*.99,d+seed.z*uDist*.1);float y=terrainH(w);float k=step(seed.w,a)*fade*step(1.05,y);if(uSub>.5){float dp=-y;k=step(seed.w,(smoothstep(uRule.y,uRule.y+.16,n)+edge*0.)*uBio.x)*fade*step(1.1,dp);k*=min(1.,(dp-.45)/uSub);}
 float s=k*mix(.62,1.38,seed.z)*smoothstep(.8,2.4,d+abs(uCam_.y-y-1.2)*.8);float an=seed.w*97.;uRo=mat2(cos(an),-sin(an),sin(an),cos(an));uPl=vec4(w.x,y-.02,w.y,s);}`;
export class Under{constructor(scene){this.scene=scene;this.L=[];this.g=new T.Group();this.g.matrixAutoUpdate=false;scene.add(this.g);this.mats=new Map()}
 mat(src,rule,bio,ud,sub=0){const m=src.clone();const ob=src.onBeforeCompile,key=src.customProgramCacheKey?.()||src.name;m.onBeforeCompile=(s,r)=>{ob.call(src,s,r);Object.assign(s.uniforms,{uDist:ud,uSub:{value:sub},uRule:{value:rule},uBio:{value:bio},uCam_:U.uCam,uCB:U.uCB,uCA:U.uCA,uTi:U.uTi,uMask:U.uMask});if(!s.vertexShader.includes('uniform highp sampler2D uH'))s.uniforms.uH=U.uH;
   s.vertexShader=s.vertexShader.replace('void main() {',HEAD+'\nvoid main() {\n'+PLACE).replace('#include <beginnormal_vertex>','#include <beginnormal_vertex>\nobjectNormal.xz=uRo*objectNormal.xz;').replace('#include <begin_vertex>','#include <begin_vertex>\ntransformed.xz=uRo*transformed.xz;transformed*=uPl.w;transformed+=uPl.xyz;')};
  m.defines={...(m.defines||{}),UNDER:1};m.customProgramCacheKey=()=>'under'+key;return m}
 add(name,rule,bio,per,dist,sc=1,sub=0){this.L.push({name,rule:new T.Vector4(...rule),bio:new T.Vector4(...bio),per,dist,sc,sub})}
 set(density,dist){for(const m of[...this.g.children]){m.geometry.dispose();m.material.dispose();this.g.remove(m)}if(density<=0)return;for(const l of this.L){const D=l.dist*dist,N=Math.floor(Math.sqrt(l.per*density*D*D*4/100));if(N<2)continue;const f=new Float32Array(N*N*4);let sd=[...l.name].reduce((a,c)=>a*31+c.charCodeAt(0)|0,7);const rr=()=>{sd=sd+0x6D2B79F5|0;let t=Math.imul(sd^sd>>>15,1|sd);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};for(let i=0;i<N*N;i++){f[i*4]=(i%N+rr())/N;f[i*4+1]=(Math.floor(i/N)+rr())/N;f[i*4+2]=rr();f[i*4+3]=rr()}const sa=new T.InstancedBufferAttribute(f,4),ud={value:D};
   for(const p of kits.nature[l.name]){const g=new T.InstancedBufferGeometry();const s=l.sc;const P=p.geo.attributes.position,a=new Float32Array(P.count*3);for(let i=0;i<P.count;i++){a[i*3]=P.getX(i)*s;a[i*3+1]=P.getY(i)*s;a[i*3+2]=P.getZ(i)*s}g.setAttribute('position',new T.BufferAttribute(a,3));for(const k of['normal','uv','color','lay'])if(p.geo.attributes[k])g.setAttribute(k,p.geo.attributes[k]);if(p.geo.index)g.setIndex(p.geo.index);g.setAttribute('seed',sa);g.instanceCount=N*N;const m=new T.Mesh(g,this.mat(p.mat,l.rule,l.bio,ud,l.sub));m.frustumCulled=false;m.receiveShadow=true;m.castShadow=false;m.matrixAutoUpdate=false;m.userData.sub=l.sub;this.g.add(m)}}}}

export function addUnder(U_){const A=(...a)=>U_.add(...a);
 // under water: kelp, eelgrass, red weed and stones; the last number is how tall the plant is, so none sticks out of the surface
 A('Kelp',[.045,.50,0,0],[1,0,0,0],14,1,1,3.4);A('Eelgrass',[.07,.40,0,0],[1,0,0,0],55,.75,1,.9);A('Redweed',[.06,.56,0,0],[1,0,0,0],16,.8,1,.8);A('Stone_1',[.05,.50,0,0],[.8,0,0,0],6,.8,1.6,.5);A('Stone_2',[.04,.62,0,0],[.7,0,0,0],2,1,2,.8);
 A('Weed_1',[.11,.42,.95,0],[1,0,0,0],30,1);A('Weed_2',[.075,.52,.9,0],[1,.0,0,0],13,1.15);A('Weed_3',[.052,.46,.5,0],[.8,.3,.04,.12],16,1);
 A('Bloom_1',[.047,.60,.10,0],[1,0,0,0],13,1);A('Bloom_2',[.061,.58,.16,0],[1,0,0,0],13,1);A('Bloom_3',[.039,.60,.10,0],[1,0,0,0],12,1);A('Bloom_4',[.083,.60,.16,0],[1,0,0,0],10,1);
 A('Fern_S',[.09,.30,.0,1],[1.2,0,0,0],20,1.15);A('Bush_Common_L1',[.036,.50,.22,.45],[1,0,0,0],2.6,1.5,.62);A('Stone_1',[.06,.60,.55,0],[.8,.5,.3,1],9,1);A('Stone_2',[.045,.66,.30,0],[.7,.4,.3,1],3,1.3)}
