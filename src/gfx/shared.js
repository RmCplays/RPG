import*as T from'three';
// uniforms shared by every custom material
export const U={uTime:{value:0},uWind:{value:new T.Vector3(.8,.3,.6)},uSunDir:{value:new T.Vector3(.4,.8,.3)},uSunCol:{value:new T.Color(1,1,1)},uSky:{value:new T.Color(.5,.7,1)},uHorizon:{value:new T.Color(.7,.8,.9)},uAmb:{value:new T.Color(.4,.45,.5)},uGroundC:{value:new T.Color(.3,.25,.2)},uCam:{value:new T.Vector3()},uPlayer:{value:new T.Vector3()},uWet:{value:0},uNight:{value:0},uSnowC:{value:0},
 uH:{value:null},uN:{value:null},uCA:{value:null},uCB:{value:null},uTi:{value:null},uGround:{value:null},uMask:{value:null},uPlz:{value:[]},uNoise:{value:null},uFlow:{value:null},uSmall:{value:null},uCanopy:{value:null},uGAvg:{value:new T.Color(.09,.12,.04)},uShd:{value:70},uLod:{value:new T.Vector2(36,9)}};
export const GLSL_H=`uniform highp sampler2D uH;
float hAt(ivec2 p){return texelFetch(uH,clamp(p,ivec2(0),ivec2(2048)),0).r;}
float terrainH(vec2 w){vec2 f=clamp((w+2048.)*.5,vec2(0.),vec2(2047.99));ivec2 i=ivec2(f);vec2 t=f-vec2(i);float a=hAt(i),b=hAt(i+ivec2(1,0)),c=hAt(i+ivec2(0,1)),d=hAt(i+ivec2(1,1));return t.x+t.y<=1.?a+(b-a)*t.x+(c-a)*t.y:d+(c-d)*(1.-t.x)+(b-d)*(1.-t.y);}
`;
// one tiling noise picture shared by clouds, water and mist: r soft billows, g cellular puffs, b fine grain, a large patches
export function makeNoise(S=512){const d=new Uint8Array(S*S*4),R=(sd=>()=>{sd=sd+0x6D2B79F5|0;let t=Math.imul(sd^sd>>>15,1|sd);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296})(99);
 const val=(f,o,gain)=>{const out=new Float32Array(S*S);let a=1,n=0;for(let k=0;k<o;k++,f*=2,a*=gain){n+=a;const g=new Float32Array(f*f).map(R),ia=new Int32Array(S),ib=new Int32Array(S),w=new Float32Array(S);for(let i=0;i<S;i++){const x=i*f/S,j=x|0,t=x-j;ia[i]=j;ib[i]=(j+1)%f;w[i]=t*t*t*(t*(t*6-15)+10)}for(let y=0;y<S;y++){const r0=ia[y]*f,r1=ib[y]*f,v=w[y];for(let x=0;x<S;x++){const q=ia[x],e=ib[x],u=w[x],A=g[r0+q],B=g[r1+q];out[y*S+x]+=a*((A+(g[r0+e]-A)*u)*(1-v)+(B+(g[r1+e]-B)*u)*v)}}}for(let i=0;i<out.length;i++)out[i]/=n;return out};
 const wor=f=>{const px=new Float32Array(f*f).map(R),py=new Float32Array(f*f).map(R),out=new Float32Array(S*S);for(let y=0;y<S;y++){const Y=y*f/S,j=Y|0;for(let x=0;x<S;x++){const X=x*f/S,i=X|0;let m=9;for(let b=-1;b<2;b++)for(let a=-1;a<2;a++){const k=((j+b+f)%f)*f+(i+a+f)%f,dx=i+a+px[k]-X,dy=j+b+py[k]-Y,q=dx*dx+dy*dy;if(q<m)m=q}out[y*S+x]=1-Math.min(1,Math.sqrt(m))}}return out};
 const st=(a)=>{let lo=1e9,hi=-1e9;for(const v of a){if(v<lo)lo=v;if(v>hi)hi=v}const k=255/(hi-lo);return a.map(v=>(v-lo)*k)};
 const r=st(val(4,7,.52)),w1=wor(8),w2=wor(16),w3=wor(32),g=st(w1.map((v,i)=>v*.55+w2[i]*.3+w3[i]*.15)),b=st(val(48,3,.6)),c=st(val(3,4,.45));for(let i=0;i<S*S;i++){d[i*4]=r[i];d[i*4+1]=g[i];d[i*4+2]=b[i];d[i*4+3]=c[i]}
 const t=new T.DataTexture(d,S,S,T.RGBAFormat,T.UnsignedByteType);t.wrapS=t.wrapT=T.RepeatWrapping;t.minFilter=T.LinearMipmapLinearFilter;t.magFilter=T.LinearFilter;t.generateMipmaps=true;t.anisotropy=4;t.needsUpdate=true;U.uNoise.value=t;return t}
// sky dome colours and clouds, used by the sky itself and by the reflections in the water
export const SKYFN=`
vec3 skyBase(vec3 d,vec3 sunD,vec3 sunC,vec3 zen,vec3 hor,float nt){float y=max(d.y,0.);float k=1.-pow(1.-y,3.4);vec3 c=mix(hor,zen,k);c=mix(c,hor*1.06,exp(-y*9.)*.55);float s=max(dot(d,sunD),0.);c+=sunC*(pow(s,5.)*.085+pow(s,28.)*.15+pow(s,220.)*.25)*(1.-nt*.85);return c;}
float cloudD(sampler2D n,vec2 p,float cov,float t,float lod){vec2 w=vec2(t*.0011,t*.0006);vec4 a=textureLod(n,p*.045+w,lod);float big=a.a*.55+a.r*.45;vec4 b=textureLod(n,p*.135+w*1.9+a.r*.05,lod);float e=b.g*.6+textureLod(n,p*.41+w*3.1,lod).r*.4;float v=big*.80+b.r*.20-(1.-cov)*.98;return clamp((v+(e-.62)*.30)*3.1,0.,1.);}
vec4 clouds(sampler2D n,vec3 d,vec3 sunD,vec3 sunC,vec3 zen,vec3 hor,float nt,float storm,float cloud,float t,float lod){if(d.y<.012)return vec4(0.);vec2 p=d.xz/(d.y+.09)*2.1;float cov=mix(.30,.80,cloud);float a=cloudD(n,p,cov,t,lod);if(a<.004)return vec4(0.);
 vec2 L=normalize(sunD.xz+1e-4)*mix(1.1,.35,clamp(sunD.y,0.,1.));float s1=cloudD(n,p+L*.32,cov,t,lod+.5),s2=cloudD(n,p+L*.85,cov,t,lod+1.);float shade=exp(-(s1*1.05+s2*.75+a*.45));float s=max(dot(d,sunD),0.);
 vec3 lt=(sunC*.92+hor*.34)*(1.+.75*pow(s,9.)*(1.-a*.65)),dk=mix(zen,hor,.62)*mix(.80,.42,storm)+sunC*.06;vec3 c=mix(dk,lt,clamp(shade*1.35,0.,1.));c=mix(c,vec3(.055,.068,.105)+vec3(.05,.06,.09)*shade,nt*.94);float h=smoothstep(.012,.20,d.y);c=mix(hor,c,mix(.35,1.,h));return vec4(c,smoothstep(0.,.62,a)*h);}
`;
// air between the eye and things: distance haze, a mist that lies low in the valleys and the glow around the sun
export const AIR=`
vec3 airFog(vec3 c,vec3 rd,float dist,float camY,vec3 fc,float dn,vec3 sd,vec3 sc){float f=exp(-pow(dist*dn,1.35));float y=max(camY,0.),e=clamp(rd.y*dist,-y-6.,400.)/34.;float g=abs(e)<.01?1.:(1.-exp(-e))/e;f*=exp(-min(exp(-y/34.)*g,3.)*dist*dn*.42);float s=max(dot(rd,sd),0.);fc+=sc*(pow(s,3.)*.030+pow(s,14.)*.055);return mix(fc,c,f);}
`;
T.ShaderChunk.fog_pars_fragment=`#ifdef USE_FOG
uniform vec3 fogColor;varying float vFogDepth;uniform float fogDensity;
${AIR}
#endif`;
T.ShaderChunk.fog_fragment=`if(!(gl_FragColor.r+gl_FragColor.g+gl_FragColor.b<1e4))gl_FragColor.rgb=vec3(.1);
#ifdef USE_FOG
#if defined(STANDARD) && NUM_DIR_LIGHTS>0
{float fd_=length(vViewPosition);vec3 rv_=-vViewPosition/max(fd_,1e-4);gl_FragColor.rgb=airFog(gl_FragColor.rgb,(vec4(rv_,0.)*viewMatrix).xyz,fd_,cameraPosition.y,fogColor,fogDensity,vec3(0.),vec3(0.));float s_=max(dot(rv_,directionalLights[0].direction),0.),k_=1.-exp(-pow(fd_*fogDensity,1.35));gl_FragColor.rgb+=directionalLights[0].color*(pow(s_,3.)*.030+pow(s_,14.)*.055)*k_;}
#else
gl_FragColor.rgb=mix(gl_FragColor.rgb,fogColor,1.-exp(-pow(vFogDepth*fogDensity,1.35)));
#endif
#endif`;
export function patch(m,{key,uniforms={},vpars='',vbegin='',vnormal='',fpars='',fcolor='',fnormal='',frough='',femis='',fend='',vworld='',flight=''}){m.onBeforeCompile=s=>{for(const k in uniforms)s.uniforms[k]=uniforms[k];
 s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\n'+vpars).replace('#include <beginnormal_vertex>','#include <beginnormal_vertex>\n'+vnormal).replace('#include <begin_vertex>','#include <begin_vertex>\n'+vbegin).replace('#include <fog_vertex>','#include <fog_vertex>\n'+vworld);
 s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\n'+fpars).replace('#include <alphatest_fragment>',fcolor+'\n#include <alphatest_fragment>').replace('#include <normal_fragment_maps>','#include <normal_fragment_maps>\n'+fnormal).replace('#include <metalnessmap_fragment>','#include <metalnessmap_fragment>\n'+frough).replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\n'+femis).replace('#include <lights_fragment_end>','#include <lights_fragment_end>\n'+flight).replace('#include <opaque_fragment>','#include <opaque_fragment>\n'+fend)};m.customProgramCacheKey=()=>key;return m}
