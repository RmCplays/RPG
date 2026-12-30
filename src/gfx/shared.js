import*as T from'three';
// uniforms shared by every custom material
export const U={uTime:{value:0},uWind:{value:new T.Vector3(.8,.3,.6)},uSunDir:{value:new T.Vector3(.4,.8,.3)},uSunCol:{value:new T.Color(1,1,1)},uSky:{value:new T.Color(.5,.7,1)},uHorizon:{value:new T.Color(.7,.8,.9)},uAmb:{value:new T.Color(.4,.45,.5)},uGroundC:{value:new T.Color(.3,.25,.2)},uCam:{value:new T.Vector3()},uPlayer:{value:new T.Vector3()},uWet:{value:0},uNight:{value:0},uSnowC:{value:0},
 uH:{value:null},uN:{value:null},uCA:{value:null},uCB:{value:null},uTi:{value:null},uGround:{value:null},uMask:{value:null},uPlz:{value:[]}};
export const GLSL_H=`uniform highp sampler2D uH;
float hAt(ivec2 p){return texelFetch(uH,clamp(p,ivec2(0),ivec2(2048)),0).r;}
float terrainH(vec2 w){vec2 f=clamp((w+2048.)*.5,vec2(0.),vec2(2047.99));ivec2 i=ivec2(f);vec2 t=f-vec2(i);float a=hAt(i),b=hAt(i+ivec2(1,0)),c=hAt(i+ivec2(0,1)),d=hAt(i+ivec2(1,1));return t.x+t.y<=1.?a+(b-a)*t.x+(c-a)*t.y:d+(c-d)*(1.-t.x)+(b-d)*(1.-t.y);}
`;
// aerial fog: denser near the ground, tinted by the sun
T.ShaderChunk.fog_pars_fragment=`#ifdef USE_FOG
uniform vec3 fogColor;varying float vFogDepth;uniform float fogDensity;
#endif`;
T.ShaderChunk.fog_fragment=`if(!(gl_FragColor.r+gl_FragColor.g+gl_FragColor.b<1e4))gl_FragColor.rgb=vec3(.1);
#ifdef USE_FOG
float fogFactor=1.-exp(-pow(vFogDepth*fogDensity,1.35));gl_FragColor.rgb=mix(gl_FragColor.rgb,fogColor,clamp(fogFactor,0.,1.));
#endif`;
export function patch(m,{key,uniforms={},vpars='',vbegin='',vnormal='',fpars='',fcolor='',fnormal='',frough='',femis='',fend='',vworld=''}){m.onBeforeCompile=s=>{for(const k in uniforms)s.uniforms[k]=uniforms[k];
 s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\n'+vpars).replace('#include <beginnormal_vertex>','#include <beginnormal_vertex>\n'+vnormal).replace('#include <begin_vertex>','#include <begin_vertex>\n'+vbegin).replace('#include <fog_vertex>','#include <fog_vertex>\n'+vworld);
 s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\n'+fpars).replace('#include <alphatest_fragment>',fcolor+'\n#include <alphatest_fragment>').replace('#include <normal_fragment_maps>','#include <normal_fragment_maps>\n'+fnormal).replace('#include <metalnessmap_fragment>','#include <metalnessmap_fragment>\n'+frough).replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\n'+femis).replace('#include <opaque_fragment>','#include <opaque_fragment>\n'+fend)};m.customProgramCacheKey=()=>key;return m}
