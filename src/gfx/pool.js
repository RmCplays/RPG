// Small still water (fountains, wells) and the thin curtains that fall into it
import*as T from'three';import{U,patch}from'./shared.js';
const W=`{vec4 wq=vec4(transformed,1.);
#ifdef USE_INSTANCING
wq=instanceMatrix*wq;
#endif
vPl=(modelMatrix*wq).xyz;vPu=uv;}`;
let pm=null,fm=null;
// stir: how much falling water moves the surface
export function poolMat(){if(pm)return pm;pm=new T.MeshStandardMaterial({color:0x1b3a3c,roughness:.05,metalness:.0});pm.name='pool';pm.envMapIntensity=1.6;return patch(pm,{key:'pool',uniforms:{uTime:U.uTime,uSmall:U.uSmall,uHorizon:U.uHorizon,uNight:U.uNight},vpars:'varying vec3 vPl;varying vec2 vPu;',vworld:W,
 fpars:'varying vec3 vPl;varying vec2 vPu;uniform sampler2D uSmall;uniform float uTime,uNight;uniform vec3 uHorizon;vec4 pw;',
 fcolor:'{vec2 p=vPl.xz;vec4 a=texture2D(uSmall,p*.19+vec2(uTime*.05,uTime*.03)),b=texture2D(uSmall,p.yx*.43-vec2(uTime*.07,-uTime*.05));pw=vec4((a.xy-.5)*1.2+(b.xy-.5)*.9,a.z*b.z,a.a*b.a);float c=smoothstep(.55,1.05,a.z+b.z*.72);diffuseColor.rgb*=.75+c*1.5;}',
 fnormal:'normal=normalize((viewMatrix*vec4(-pw.x*.55,1.,-pw.y*.55,0.)).xyz);',
 fend:'{vec3 V=normalize(cameraPosition-vPl);float fr=.03+.97*pow(1.-clamp(V.y,0.,1.),5.);gl_FragColor.rgb=mix(gl_FragColor.rgb,uHorizon*(.62+.5*pw.z),fr*.55);}'})}
export function fallMat(){if(fm)return fm;fm=new T.MeshStandardMaterial({color:0xcfe2ea,roughness:.25,transparent:true,depthWrite:false,side:T.DoubleSide});fm.name='fall';return patch(fm,{key:'fall',uniforms:{uTime:U.uTime,uNoise:U.uNoise},vpars:'varying vec3 vPl;varying vec2 vPu;',vworld:W,fpars:'varying vec3 vPl;varying vec2 vPu;uniform sampler2D uNoise;uniform float uTime;',
 fcolor:'{float a=texture2D(uNoise,vec2(vPu.x*6.,vPu.y*.35+uTime*.55)).g,b=texture2D(uNoise,vec2(vPu.x*13.+.3,vPu.y*.6+uTime*.9)).b;float k=smoothstep(.38,.85,a*.6+b*.55);diffuseColor.a=k*.62*smoothstep(0.,.06,vPu.y);}'})}
