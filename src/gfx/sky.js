import*as T from'three';import{U}from'./shared.js';import{clamp,lerp,smooth}from'../core/util.js';
const SKY=`uniform vec3 uSunDir,uSunCol,uSky,uHorizon;uniform float uNight,uTime,uCloud,uStorm;varying vec3 vD;
float h2(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y);}
float fb(vec2 p){float s=0.,a=.5;for(int i=0;i<OCT;i++){s+=a*vn(p);p=p*2.03+17.3;a*=.5;}return s;}
vec3 skyCol(vec3 d){float y=max(d.y,0.);vec3 c=mix(uHorizon,uSky,1.-pow(1.-y,3.2));float s=max(dot(d,uSunDir),0.);c+=uSunCol*(pow(s,6.)*.10+pow(s,48.)*.22)*(1.-uNight*.85);if(d.y<0.)c=mix(uHorizon,uHorizon*.55,smoothstep(0.,-.4,d.y));return c;}
void main(){vec3 d=normalize(vD);vec3 c=skyCol(d);float s=max(dot(d,uSunDir),0.);c+=uSunCol*smoothstep(.99935,.9997,s)*14.*(1.-uNight)*(1.-uStorm);
#ifdef FULL
if(uNight>.01&&d.y>0.){vec3 q=d*170.;vec3 iq=floor(q);float r=fract(sin(dot(iq,vec3(12.98,78.23,37.71)))*43758.54);vec3 fq=fract(q)-.5;float tw=.6+.4*sin(uTime*2.+r*80.);c+=vec3(.9,.95,1.)*step(.9965,r)*smoothstep(.32,.0,length(fq))*uNight*tw*2.2*smoothstep(0.,.2,d.y);
vec3 md=normalize(vec3(-uSunDir.x,-uSunDir.y,-uSunDir.z+.25));float m=dot(d,md);float disc=smoothstep(.99885,.9991,m);vec2 mp=(d.xz-md.xz)*42.;c=mix(c,vec3(.92,.95,1.)*(1.35-.45*vn(mp*2.6)),disc*uNight);c+=vec3(.35,.45,.7)*pow(max(m,0.),160.)*.5*uNight;}
if(d.y>.015){vec2 p=d.xz/(d.y+.12);float cov=mix(.60,.30,uCloud);vec2 w=vec2(uTime*.004,uTime*.0022);float n=fb(p*1.15+w)+.0;float n2=fb(p*1.15+w+uSunDir.xz*.16);float a=smoothstep(cov,cov+.24,n);float lit=clamp((n-n2)*3.2+.62,0.,1.);vec3 dk=mix(uSky,uHorizon,.55)*mix(.72,.42,uStorm);vec3 lt=mix(vec3(1.)*(uSunCol*.62+uHorizon*.45),vec3(.13,.15,.22),uNight);vec3 cc=mix(dk,lt,lit);c=mix(c,cc,a*smoothstep(.015,.2,d.y)*.92);}
#endif
gl_FragColor=vec4(c,1.);
#include <tonemapping_fragment>
#include <colorspace_fragment>
}`;
const K=[// h, zenith, horizon, sun, sunI, amb
[-1,0x14224e,0x2c4070,0x9ab8ff,1.9,1.7],[-.18,0x182856,0x3a4a78,0x9ab4f4,1.7,1.6],[-.04,0x2a4078,0xc9785a,0xff9a6c,1.1,1.1],[.06,0x3d64a6,0xf0a878,0xff9a52,2.4,.75],[.2,0x3f7cc4,0xd8d3c4,0xffd29a,3.6,.95],[.5,0x3578c8,0xb4d0e6,0xffefd2,4.3,1.05],[1,0x2f70c4,0xaccde8,0xfff5e2,4.6,1.1]].map(k=>[k[0],new T.Color(k[1]),new T.Color(k[2]),new T.Color(k[3]),k[4],k[5]]);
export class Sky{constructor(scene,r){this.scene=scene;this.r=r;this.time=9;this.cloud=.35;this.storm=0;this.wx={rain:0,snow:0,fog:0};
  const u=this.u={uSunDir:U.uSunDir,uSunCol:{value:new T.Color()},uSky:U.uSky,uHorizon:U.uHorizon,uNight:U.uNight,uTime:U.uTime,uCloud:{value:.35},uStorm:{value:0}};
  const vs=`varying vec3 vD;void main(){vD=position;vec4 p=projectionMatrix*mat4(mat3(modelViewMatrix))*vec4(position,1.);gl_Position=p.xyww;}`;
  this.mesh=new T.Mesh(new T.SphereGeometry(1,32,20),new T.ShaderMaterial({uniforms:u,vertexShader:vs,fragmentShader:SKY,defines:{OCT:5,FULL:1},side:T.BackSide,depthWrite:false,depthFunc:T.LessEqualDepth,toneMapped:true}));this.mesh.frustumCulled=false;this.mesh.renderOrder=1000;scene.add(this.mesh);
  this.sun=new T.DirectionalLight(0xffffff,4);this.sun.castShadow=true;scene.add(this.sun,this.sun.target);this.hemi=new T.HemisphereLight(0xffffff,0x665544,1);scene.add(this.hemi);
  scene.fog=new T.FogExp2(0xaaccee,.0011);
  this.pm=new T.PMREMGenerator(r);this.es=new T.Scene();this.es.add(new T.Mesh(new T.SphereGeometry(10,24,16),new T.ShaderMaterial({uniforms:u,vertexShader:`varying vec3 vD;void main(){vD=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,fragmentShader:SKY,defines:{OCT:2},side:T.BackSide,toneMapped:false})));this.lastE=-9;this.dir=new T.Vector3();this.view=1;this.setShadow(2048,70)}
 setShadow(size,dist){const s=this.sun.shadow;this.sun.castShadow=size>0;if(size){s.mapSize.set(size,size);if(s.map){s.map.dispose();s.map=null}const c=s.camera;c.left=c.bottom=-dist;c.right=c.top=dist;c.near=1;c.far=420;c.updateProjectionMatrix();s.bias=-.0004;s.normalBias=.06*dist/60;s.radius=2.2;this.sd=dist}}
 update(dt,cam,focus,indoor=0){const t=this.time/24*Math.PI*2-Math.PI/2;const el=Math.sin(t);const d=this.dir.set(Math.cos(t)*.86,Math.sin(t),.34+.2*Math.cos(t)).normalize();
  let i=0;while(i<K.length-2&&el>K[i+1][0])i++;const a=K[i],b=K[i+1],f=clamp((el-a[0])/(b[0]-a[0]));const st=this.storm,gr=st*.75;
  U.uSky.value.copy(a[1]).lerp(b[1],f);U.uHorizon.value.copy(a[2]).lerp(b[2],f);const sc=this.sun.color.copy(a[3]).lerp(b[3],f);let I=lerp(a[4],b[4],f)*(1-gr*.85);const am=lerp(a[5],b[5],f);const night=smooth(.04,-.16,el);U.uNight.value=night;
  if(gr>0){const g=.42*(1-night*.75);const G=this._g||(this._g=new T.Color());G.setRGB(g*.86,g*.92,g);U.uSky.value.lerp(G,gr);G.multiplyScalar(1.12);U.uHorizon.value.lerp(G,gr)}
  const nightDir=el<-.03;U.uSunDir.value.copy(d);this.u.uSunCol.value.copy(sc).multiplyScalar(Math.min(1,I*.4));this.u.uCloud.value=this.cloud;this.u.uStorm.value=st;
  const L=this._l||(this._l=new T.Vector3());L.copy(d);if(nightDir){L.negate();L.z+=.25;L.normalize()}if(L.y<.12){L.y=.12;L.normalize()}
  I*=smooth(0,.05,Math.abs(el+.03));this.sun.intensity=I*(1-indoor);U.uSunCol.value.copy(sc).multiplyScalar(I);
  const D=this.sd||70,tx=2*D/(this.sun.shadow.mapSize.x||2048);const fw=this._f||(this._f=new T.Vector3());cam.getWorldDirection(fw);fw.y=0;fw.normalize();const c=this._c||(this._c=new T.Vector3());c.copy(focus).addScaledVector(fw,D*.45);// texel snapping in light space
  const q=this._q||(this._q=new T.Matrix4());q.lookAt(L,new T.Vector3(),new T.Vector3(0,1,0));const inv=this._i||(this._i=new T.Matrix4());inv.copy(q).invert();c.applyMatrix4(inv);c.x=Math.round(c.x/tx)*tx;c.y=Math.round(c.y/tx)*tx;c.applyMatrix4(q);
  this.sun.position.copy(c).addScaledVector(L,210);this.sun.target.position.copy(c);this.sun.target.updateMatrixWorld();
  this.hemi.color.copy(U.uSky.value).lerp(U.uHorizon.value,.72).multiplyScalar(1);this.hemi.groundColor.setRGB(.36,.30,.22).multiplyScalar(.6+.4*(1-night));this.hemi.intensity=am*1.15+.12+.24*smooth(.22,-.05,el)+.75*Math.exp(-Math.pow((el+.06)/.17,2));{const h=this.hemi.color,g=(h.r*.35+h.g*.45+h.b*.2),k=.62*smooth(.4,.1,el)*(1-.55*smooth(-.2,-.5,el));h.r+=(g*.98-h.r)*k;h.g+=(g-h.g)*k;h.b+=(g*1.12-h.b)*k;h.multiplyScalar(Math.max(1,(.60-.34*smooth(-.12,-.45,el))/Math.max(.05,g)))}this.hemi.intensity*=1+.26*(1-night);if(this.room){const k=this.room;this.hemi.intensity*=1-.38*k*(1-night*.6);this.hemi.color.lerp(this._w||(this._w=new T.Color(.95,.78,.60)),.45*k)}if(indoor>.5){this.hemi.color.setRGB(.62,.56,.55);this.hemi.groundColor.setRGB(.4,.33,.28);this.hemi.intensity=1.5}U.uAmb.value.copy(this.hemi.color).multiplyScalar(this.hemi.intensity);
  const fg=this.scene.fog;fg.color.copy(U.uHorizon.value).lerp(U.uSky.value,.34);fg.density=(.00098+this.wx.fog*.006+this.wx.rain*.0012+this.wx.snow*.0022+night*.0002)/this.view;if(indoor>.01){fg.color.lerp(this._k||(this._k=new T.Color(.012,.011,.014)),indoor);fg.density=lerp(fg.density,.018,indoor)}
  this.mesh.visible=indoor<.98;this.mesh.position.copy(cam.position);
  if(Math.abs(el-this.lastE)>.045||Math.abs(st-(this.lastS||0))>.2){this.lastE=el;this.lastS=st;const o=this.rt;this.rt=this.pm.fromScene(this.es,0,.1,50,{size:64});this.scene.environment=this.rt.texture;if(o)o.dispose()}this.scene.environmentIntensity=.42*(1-indoor*.75)*(1-.45*(this.room||0))}
 get isNight(){return U.uNight.value>.5}}
