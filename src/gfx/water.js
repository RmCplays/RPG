// Water: rolling waves, river currents, reflections of the scene, refraction with true depth, foam and ripples; seen from above and from below
import*as T from'three';import{U,GLSL_H,SKYFN,AIR}from'./shared.js';import{RIVERS,catmull}from'../world/gen.js';
export const WATER_Y=0;
// waves: direction x, z, length in metres, height; the first three only grow at sea. The same table feeds the shader and the game logic
const WV=[[.80,.60,61,.40],[-.37,.93,36,.25],[.95,-.31,21,.13],[.30,.95,11.5,.050],[-.86,.51,6.7,.030]].map(([x,z,l,a])=>[x*6.2832/l,z*6.2832/l,Math.sqrt(9.81*6.2832/l),a]);
const seaK=(x,z)=>Math.min(1,Math.max(.10,(Math.max(Math.abs(x),Math.abs(z))-1250)/500));
export const waveH=(x,z,t)=>{const r=seaK(x,z);let h=0;for(let i=0;i<5;i++){const w=WV[i],s=Math.sin(x*w[0]+z*w[1]-t*w[2]);h+=(s+.28*(s*s-.5))*w[3]*(i<3?r:.6+.4*r)}return h};
const f=v=>v.toFixed(5);
const WAVE=`vec3 wv(vec2 p,float t){float r=clamp((max(abs(p.x),abs(p.y))-1250.)/500.,.10,1.);vec3 o=vec3(0.);float a,s,c,k;
${WV.map((w,i)=>`a=dot(p,vec2(${f(w[0])},${f(w[1])}))-t*${f(w[2])};s=sin(a);c=cos(a);k=${f(w[3])}*${i<3?'r':'(.6+.4*r)'};o+=vec3(k*c*(1.+.56*s)*vec2(${f(w[0])},${f(w[1])}),k*(s+.28*(s*s-.5)));`).join('\n')}
return o;}`;
// rings on the surface: x, z, birth time, strength
export const RIP=Array.from({length:12},()=>new T.Vector4(0,0,-99,0));let ri=0;
export const ripple=(x,z,k=1)=>{RIP[ri=(ri+1)%12].set(x,z,U.uTime.value,k)};
// tiling picture of small waves: rg slope, b height, a foam
function smallWaves(S=256){const n=new Float32Array(S*S),R=(a=>()=>{a=a*16807%2147483647;return a/2147483647})(77);for(let i=0;i<46;i++){const q=1+Math.floor(Math.pow(R(),1.7)*17),a=R()*6.283,kx=Math.round(Math.cos(a)*q),ky=Math.round(Math.sin(a)*q),l=Math.hypot(kx,ky);if(!l)continue;const am=Math.pow(l,-1.12),ph=R()*6.283,X=new Float32Array(S*2),cx=new Float32Array(S),sx=new Float32Array(S),cy=new Float32Array(S),sy=new Float32Array(S);for(let j=0;j<S;j++){const u=6.2832*kx*j/S+ph,v=6.2832*ky*j/S;cx[j]=Math.cos(u);sx[j]=Math.sin(u);cy[j]=Math.cos(v);sy[j]=Math.sin(v)}for(let y=0;y<S;y++)for(let x=0;x<S;x++){const s=sx[x]*cy[y]+cx[x]*sy[y];n[y*S+x]+=am*(1-Math.abs(s))*1.4}}
 let lo=1e9,hi=-1e9;for(const v of n){if(v<lo)lo=v;if(v>hi)hi=v}for(let i=0;i<n.length;i++)n[i]=(n[i]-lo)/(hi-lo);const d=new Uint8Array(S*S*4),M=S-1;for(let y=0;y<S;y++)for(let x=0;x<S;x++){const k=y*S+x,g=v=>Math.max(0,Math.min(255,127.5+v*1100));d[k*4]=g(n[y*S+(x+M&M)]-n[y*S+(x+1&M)]);d[k*4+1]=g(n[(y+M&M)*S+x]-n[(y+1&M)*S+x]);d[k*4+2]=n[k]*255;const e=Math.max(0,(n[k]-.42)*2.2);d[k*4+3]=Math.min(255,e*e*255)}
 const t=new T.DataTexture(d,S,S,T.RGBAFormat,T.UnsignedByteType);t.wrapS=t.wrapT=T.RepeatWrapping;t.minFilter=T.LinearMipmapLinearFilter;t.magFilter=T.LinearFilter;t.generateMipmaps=true;t.anisotropy=8;t.needsUpdate=true;return t}
// river currents over the whole map: rg direction, b strength
function flowMap(S=512){const d=new Uint8Array(S*S*4),D=new Float32Array(S*S).fill(1e9),px=4096/S;for(let i=0;i<S*S;i++){d[i*4]=d[i*4+1]=128;d[i*4+3]=255}for(const r of RIVERS){const P=catmull(r,20);for(let i=0;i<P.length-1;i++){const a=P[i],b=P[i+1],L=Math.hypot(b[0]-a[0],b[1]-a[1])||1,dx=(b[0]-a[0])/L,dz=(b[1]-a[1])/L,R=48,x0=Math.max(0,Math.floor((Math.min(a[0],b[0])-R+2048)/px)),x1=Math.min(S-1,Math.ceil((Math.max(a[0],b[0])+R+2048)/px)),z0=Math.max(0,Math.floor((Math.min(a[1],b[1])-R+2048)/px)),z1=Math.min(S-1,Math.ceil((Math.max(a[1],b[1])+R+2048)/px));for(let z=z0;z<=z1;z++)for(let x=x0;x<=x1;x++){const X=(x+.5)*px-2048,Z=(z+.5)*px-2048,t=Math.max(0,Math.min(L,(X-a[0])*dx+(Z-a[1])*dz)),q=Math.hypot(X-a[0]-dx*t,Z-a[1]-dz*t),k=z*S+x;if(q<D[k]&&q<R){D[k]=q;d[k*4]=128+dx*127;d[k*4+1]=128+dz*127;const e=Math.min(1,Math.max(0,(R-q)/24)),sea=1-Math.min(1,Math.max(0,(Math.max(Math.abs(X),Math.abs(Z))-1560)/160));d[k*4+2]=255*e*sea}}}}
 const t=new T.DataTexture(d,S,S,T.RGBAFormat,T.UnsignedByteType);t.minFilter=t.magFilter=T.LinearFilter;t.needsUpdate=true;return U.uFlow.value=t}
const FRAG=`precision highp float;
#include <common>
${GLSL_H}
uniform float uTime,uNight,fogDensity,uWet,uNear,uFar,uCloud,uStorm;uniform vec3 uCam,uSunDir,uSunCol,uSky,uHorizon,uAmb,fogColor;uniform sampler2D tW,uFlow,uNoise,uCanopy;uniform vec4 uRip[12];varying vec3 vW;varying float vH;
#ifdef SCENE
uniform sampler2D tCol,tDep;uniform vec2 uRes;uniform mat4 uProj;
float linZ(float d){float z=d*2.-1.;return 2.*uNear*uFar/(uFar+uNear-z*(uFar-uNear));}
#endif
${SKYFN}${AIR}${WAVE}
vec3 tw(vec2 u){vec4 t=texture2D(tW,u);return vec3(t.xy*2.-1.,t.z);}
float h1(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
void main(){vec3 E=vW-uCam;float dist=length(E);vec3 V=-E/dist;float bed=terrainH(vW.xz);if(any(greaterThan(abs(vW.xz),vec2(2047.))))bed=-22.;float dep=vW.y-bed;bool up=uCam.y>vW.y-.02;if(dep<-.25)discard;
 vec2 p=vW.xz;vec4 fl=texture2D(uFlow,(p+2048.)/4096.);vec2 fd=(fl.xy*2.-1.)*fl.z;float run=length(fd);float sea=clamp((max(abs(p.x),abs(p.y))-1250.)/500.,0.,1.);
 // surface slope: big waves, two layers of drifting ripples, the current of the rivers, rings and rain
 vec3 w0=wv(p,uTime);vec2 g=w0.xy*smoothstep(900.,120.,dist);float dt=1./(1.+dist*.018),calm=mix(.55,1.,texture2D(uNoise,p*.0021+uTime*.0012).a)*mix(.62,1.,sea);
 vec3 a1=tw(p*.052+vec2(uTime*.021,uTime*.013)),a2=tw(p.yx*.121-vec2(uTime*.030,-uTime*.024)),a3=tw(p*.33+vec2(-uTime*.05,uTime*.043));vec2 r1=(a1.xy*.60+a2.xy*.52+a3.xy*.34*dt)*calm;float hz=a1.z*.5+a2.z*.35+a3.z*.15;
 if(run>.02){float q=uTime*.34,f0=fract(q),f1=fract(q+.5),bl=abs(1.-2.*f0);vec2 st=fd*4.6;vec3 b0=tw((p-st*(f0-.5))*.098),b1=tw((p-st*(f1-.5))*.098+.37),c0=tw((p-st*(f0-.5))*.27+.2),c1=tw((p-st*(f1-.5))*.27+.71);vec3 fb_=mix(b0,b1,bl),fc_=mix(c0,c1,bl);r1=mix(r1,fb_.xy*.85+fc_.xy*.62*dt,min(1.,run*1.2));hz=mix(hz,fb_.z*.6+fc_.z*.4,run);}
 g+=r1*mix(.23,.34,max(run,sea));
 if(dist<46.){for(int i=0;i<12;i++){vec4 q=uRip[i];float ag=uTime-q.z;if(ag>3.2||ag<0.)continue;vec2 dv=p-q.xy;float l=length(dv)+1e-3,x=l-ag*1.75-.12;g-=dv/l*sin(x*9.5)*exp(-x*x*3.2)*exp(-ag*1.25)*q.w*.62;}
  if(uWet>.25&&dist<34.){for(int k=0;k<2;k++){vec2 q=p*(1.7+float(k)*.9)+float(k)*7.3,c=floor(q),o=fract(q)-.5;float r=h1(c),ag=fract(uTime*1.3+r*9.);vec2 dv=o-(vec2(h1(c+3.1),h1(c+8.7))-.5)*.5;float l=length(dv)+1e-3,x=l-ag*.42;g-=dv/l*sin(x*46.)*exp(-x*x*190.)*(1.-ag)*.42*uWet;}}}
 vec3 N=normalize(vec3(-g.x,1.,-g.y));if(!up)N=-N;float nv=clamp(dot(N,V),0.,1.);
 float day=1.-uNight;vec3 lit=uSunCol*(.16+.34*max(uSunDir.y,0.))+uAmb*.42;
 float murk=smoothstep(760.,420.,length(p-vec2(-1010.,1180.)));vec3 ab=mix(mix(vec3(.42,.115,.135),vec3(.34,.085,.062),sea),vec3(.62,.50,.95),murk),sc=mix(mix(vec3(.020,.056,.043),vec3(.008,.053,.068),sea),vec3(.050,.052,.018),murk);
 float shade=1.;vec3 col;vec2 uvS=vec2(0.);float vz=1.,sdep=dep;
#ifdef SCENE
 uvS=gl_FragCoord.xy/uRes;vz=linZ(gl_FragCoord.z);
 if(up){float z0=linZ(texture2D(tDep,uvS).x);vec2 off=(viewMatrix*vec4(N.x,0.,N.z,0.)).xy*clamp((z0-vz)*.35,0.,1.)*.16/(1.+vz*.045);vec2 u1=clamp(uvS+off,.001,.999);float z1=linZ(texture2D(tDep,u1).x);if(z1<vz+.02){u1=uvS;z1=z0;}
  float path=max(0.,(z1/vz-1.)*dist);sdep=max(0.,vW.y-(uCam.y+E.y*(z0/vz)));if(z0>uFar*.9)sdep=dep;vec3 bg=texture2D(tCol,u1).rgb;float down=max(0.,vW.y-(uCam.y+E.y*(z1/vz)));vec3 tr=exp(-ab*(path*.55+down*.9));
  // light dancing on the bottom
  float ca=1.;if(down<7.&&dist<70.){vec2 q=(uCam+E*(z1/vz)).xz;float c1=texture2D(tW,q*.17+uTime*.035).z,c2=texture2D(tW,q.yx*.21-uTime*.029).z;ca=1.+(smoothstep(.55,1.05,c1+c2*.72)*1.9-.35)*smoothstep(0.,.5,down)*exp(-down*.35)*day*(1.-uStorm)*smoothstep(70.,30.,dist);}
  col=bg*ca*tr+sc*lit*(1.-tr)*2.6;}
 else{vec2 u1=clamp(uvS+(viewMatrix*vec4(N.x,0.,N.z,0.)).xy*.22,.001,.999);col=texture2D(tCol,u1).rgb;}
#else
 {float tr=exp(-dep*.42);vec3 bt=vec3(.30,.27,.19)*lit*1.5;col=mix(sc*lit*2.6,bt,tr*.8);if(!up)col=skyBase(vec3(0.,.8,.6),uSunDir,uSunCol*.2,uSky,uHorizon,uNight);}
#endif
 if(!up){// from below: a bright window straight up, a dark mirror around it
  float c=clamp(dot(-N,normalize(-V)),0.,1.);c=abs(dot(N,V));float win=smoothstep(.60,.78,c+g.x*.5);vec3 deep=sc*lit*1.5;vec3 o=mix(deep,col*vec3(.72,.94,.95)+uSunCol*pow(max(dot(normalize(-V+N*.0+vec3(g.x,0.,g.y)*.8),uSunDir),0.),60.)*.8,win);float fg=1.-exp(-dist*.075);gl_FragColor=vec4(mix(o,fogColor,fg),1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
  return;}
 // light passing through the tops of the waves
 col+=sc*uSunCol*pow(max(dot(normalize(V*vec3(1.,0.,1.)+1e-4),-normalize(uSunDir*vec3(1.,0.,1.)+1e-4)),0.),3.)*clamp(vH*1.3+hz*.5,0.,1.)*1.1*sea;
 float fr=.021+.979*pow(1.-nv,5.);fr*=mix(1.,.72,smoothstep(40.,500.,dist));vec3 R=reflect(-V,N);if(R.y<.02)R=normalize(vec3(R.x,.02+abs(R.y)*.4,R.z));
 vec3 rc=skyBase(R,uSunDir,uSunCol*.55,uSky,uHorizon,uNight);
#if WQ>0
 {vec4 k=clouds(uNoise,R,uSunDir,uSunCol,uSky,uHorizon,uNight,uStorm,uCloud,uTime,1.5);rc=mix(rc,k.rgb,k.a*.9);}
#endif
#if defined(SCENE) && WQ>1
 if(fr>.028){vec3 rv=(viewMatrix*vec4(R,0.)).xyz,o=(viewMatrix*vec4(vW,1.)).xyz;float j=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));float st=.35+dist*.022,t=st*(.35+j),pt=0.;float hit=0.;vec2 hu=vec2(0.);
  for(int i=0;i<18;i++){vec3 q=o+rv*t;if(q.z>-.1)break;vec4 c=uProj*vec4(q,1.);vec2 u=c.xy/c.w*.5+.5;if(any(greaterThan(abs(u-.5),vec2(.5))))break;float z=linZ(textureLod(tDep,u,0.).x),dz=-q.z-z;if(dz>0.){float a=pt,b=t;for(int k=0;k<4;k++){float m=(a+b)*.5;q=o+rv*m;c=uProj*vec4(q,1.);u=c.xy/c.w*.5+.5;z=linZ(textureLod(tDep,u,0.).x);if(-q.z>z)b=m;else a=m;}q=o+rv*b;if(-q.z-z<.5+b*.10&&z<uFar*.8){hu=u;hit=1.;}else{pt=t;t+=st;st*=1.28;continue;}break;}pt=t;t+=st;st*=1.28;}
  if(hit>0.){vec2 e=smoothstep(vec2(.5),vec2(.40),abs(hu-.5));rc=mix(rc,min(textureLod(tCol,hu,0.).rgb,vec3(6.)),e.x*e.y);}}
#endif
 col=mix(col,rc,fr);
 // sun glitter, wider with distance because the small waves blur together
 {vec3 H=normalize(V+uSunDir);float nh=max(dot(N,H),0.),ro=mix(420.,70.,smoothstep(10.,260.,dist));col+=uSunCol*pow(nh,ro)*(ro*.0065)*(.03+.97*pow(1.-max(dot(H,V),0.),5.))*smoothstep(-.02,.06,uSunDir.y)*(1.-uStorm*.9)*4.;}
 // foam: along every edge, on small breakers that run up the beach, in fast water and on the crests of the sea
 {float ft=texture2D(tW,p*.42+a1.xy*.03-fd*uTime*.10).a,fn=texture2D(tW,p*.13+uTime*.012).a,n2=texture2D(uNoise,p*.031+uTime*.004).r;float ed=min(sdep,dep);float edge=smoothstep(.42,.02,ed+n2*.16-.06);float ph=dep*.95+uTime*mix(.26,.42,sea)+n2*1.5;float br=pow(1.-abs(fract(ph)*2.-1.),7.)*smoothstep(mix(.9,2.3,sea),.12,dep)*(.35+.65*sea);float rap=run*smoothstep(1.7,.35,dep)*.55;float cr=smoothstep(.30,.62,w0.z)*sea*.55*smoothstep(700.,60.,dist);
  float tx=clamp(ft*1.5+fn*.7,0.,1.4);float fo=clamp(edge*(.35+tx)+br*(.2+tx*1.2)+(rap+cr)*tx*1.1,0.,1.);fo*=mix(1.,.75,smoothstep(30.,200.,dist));col=mix(col,vec3(.80,.85,.86)*(uSunCol*.30*max(uSunDir.y,.12)+uAmb*.62+.02),fo*.86);}
 float al=smoothstep(-.02,.05,dep);
 col=airFog(col,-V,dist,uCam.y,fogColor,fogDensity,uSunDir,uSunCol);
#ifdef SCENE
 if(al<1.)col=mix(texture2D(tCol,uvS).rgb,col,al);gl_FragColor=vec4(col,.5);
#else
 gl_FragColor=vec4(col,al*mix(.55,1.,clamp(1.-exp(-dep*.9)+fr,0.,1.)));
#endif
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
}`;
export class Water{constructor(scene,sky){const g=new T.BufferGeometry(),p=[],ix=[];const R=[0];let r=.7;while(r<4300){R.push(r);r=r*1.062+.12}const S=112;for(const q of R)for(let i=0;i<S;i++){const a=i/S*Math.PI*2;p.push(Math.cos(a)*q,0,Math.sin(a)*q)}for(let k=0;k<R.length-1;k++)for(let i=0;i<S;i++){const a=k*S+i,b=k*S+(i+1)%S,c=a+S,d=b+S;ix.push(a,b,c,b,d,c)}g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setIndex(ix);flowMap();
  this.mat=new T.ShaderMaterial({transparent:true,depthWrite:true,side:T.DoubleSide,forceSinglePass:true,fog:false,defines:{WQ:2},uniforms:{...U,uCloud:sky.u.uCloud,uStorm:sky.u.uStorm,uSunCol:U.uSunCol,fogColor:{value:new T.Color()},fogDensity:{value:.001},tW:(U.uSmall.value=smallWaves(),U.uSmall),uRip:{value:RIP},tCol:{value:null},tDep:{value:null},uRes:{value:new T.Vector2(1,1)},uProj:{value:new T.Matrix4()},uNear:{value:.1},uFar:{value:6000}},
   vertexShader:`${WAVE}uniform float uTime;varying vec3 vW;varying float vH;void main(){vec4 w=modelMatrix*vec4(position,1.);float d=length(position.xz);vH=wv(w.xz,uTime).z*smoothstep(900.,120.,d);w.y+=vH;vW=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}`,fragmentShader:FRAG});
  const m=this.mesh=new T.Mesh(g,this.mat);m.frustumCulled=false;m.renderOrder=5;scene.add(m);this.rt=null;
  // a copy of everything drawn so far (colour and depth) lets the water bend and mirror it
  m.onBeforeRender=(R,sc,cam)=>{const u=this.mat.uniforms;u.uProj.value.copy(cam.projectionMatrix);u.uNear.value=cam.near;u.uFar.value=cam.far;const src=R.getRenderTarget();if(!this.mat.defines.SCENE||!src)return;let rt=this.rt;const dt=src.depthTexture;if(!rt||rt.width!==src.width||rt.height!==src.height||this.src!==src){rt?.dispose();rt?.depthTexture?.dispose();rt=this.rt=new T.WebGLRenderTarget(src.width,src.height,{type:src.texture.type,format:src.texture.format,colorSpace:src.texture.colorSpace,minFilter:T.LinearFilter,magFilter:T.LinearFilter,depthBuffer:true,stencilBuffer:src.stencilBuffer});rt.depthTexture=new T.DepthTexture(src.width,src.height,dt?dt.type:T.UnsignedIntType);rt.depthTexture.format=dt?dt.format:T.DepthFormat;this.src=src;R.initRenderTarget(rt);R.setRenderTarget(src)}
   const G=R.getContext(),a=R.properties.get(src).__webglFramebuffer,b=R.properties.get(rt).__webglFramebuffer;G.bindFramebuffer(G.READ_FRAMEBUFFER,a);G.bindFramebuffer(G.DRAW_FRAMEBUFFER,b);G.blitFramebuffer(0,0,src.width,src.height,0,0,src.width,src.height,G.COLOR_BUFFER_BIT|G.DEPTH_BUFFER_BIT,G.NEAREST);G.bindFramebuffer(G.FRAMEBUFFER,a);u.tCol.value=rt.texture;u.tDep.value=rt.depthTexture;u.uRes.value.set(src.width,src.height)}}
 quality(q,post){const d=this.mat.defines;d.WQ=q;if(post&&q>0)d.SCENE=1;else delete d.SCENE;this.mat.blending=d.SCENE?T.NoBlending:T.NormalBlending;this.mat.needsUpdate=true}
 update(cam,fog){this.mesh.position.set(cam.x,WATER_Y,cam.z);this.mat.uniforms.fogColor.value.copy(fog.color);this.mat.uniforms.fogDensity.value=fog.density}}
