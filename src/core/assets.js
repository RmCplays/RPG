import*as T from'three';import{GLTFLoader}from'three/addons/loaders/GLTFLoader.js';import{MeshoptDecoder}from'three/addons/libs/meshopt_decoder.module.js';import{U,patch}from'../gfx/shared.js';
export const kits={};export const A={creatures:{},mats:{}};
const base=new URL('assets/',document.baseURI).href;export const url=p=>base+p;
const gltf=new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
export const loadGLB=p=>gltf.loadAsync(url(p));
export async function fetchBin(p,on){const r=await fetch(url(p));if(!r.ok)throw Error(p+' '+r.status);const len=+r.headers.get('content-length')||0;if(!r.body||!len)return r.arrayBuffer();const rd=r.body.getReader(),c=[];let n=0;for(;;){const{done,value}=await rd.read();if(done)break;c.push(value);n+=value.length;on&&on(n/len)}const o=new Uint8Array(n);let k=0;for(const x of c){o.set(x,k);k+=x.length}return o.buffer}
export const gunzip=async b=>new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
const toF=(a,n)=>{const c=a.count,o=new Float32Array(c*n);for(let i=0;i<c;i++)for(let k=0;k<n;k++)o[i*n+k]=a.getComponent(i,k);return new T.BufferAttribute(o,n)};
export const SNOW={uniforms:{uAmb:U.uAmb,uCA:U.uCA,uWet:U.uWet,uTime:U.uTime,uWind:U.uWind,uSunDir:U.uSunDir,uSunCol:U.uSunCol},
 vpars:'varying vec3 vWp;varying vec3 vWn;uniform float uTime;uniform vec3 uWind;',
 vbegin:`vec4 wp_=vec4(transformed,1.);vec3 wn_=objectNormal;
 #ifdef USE_INSTANCING
 wp_=instanceMatrix*wp_;wn_=mat3(instanceMatrix)*wn_;
 #endif
 wp_=modelMatrix*wp_;vWp=wp_.xyz;vWn=normalize(mat3(modelMatrix)*wn_);`,
 fpars:'uniform sampler2D uCA;uniform float uWet,uTime;uniform vec3 uSunDir,uSunCol;varying vec3 vWp;varying vec3 vWn;float snowA;'};
export const snowF=k=>`{vec2 u=(vWp.xz+2048.)/4096.;snowA=(abs(vWp.x)<2048.&&vWp.y>-50.)?smoothstep(.35,.7,texture2D(uCA,u).b)*smoothstep(${k},.85,normalize(vWn).y):0.;diffuseColor.rgb=mix(diffuseColor.rgb*mix(1.,.78,uWet),vec3(.86,.91,.97),snowA);}`;
const ROCKF=`{vec4 q_=texture2D(uCA,(vWp.xz+2048.)/4096.);float l_=dot(diffuseColor.rgb,vec3(.3,.5,.2));vec3 g_=mix(vec3(l_),diffuseColor.rgb,.3)*vec3(1.06,1.,.93)*2.1+.012;g_=mix(g_,(l_*1.6+.10)*vec3(1.3,.98,.62)*1.5,smoothstep(.3,.7,q_.g));g_=mix(g_,(l_*1.2+.015)*vec3(1.05,.9,.86),smoothstep(.3,.7,q_.a));float ms=smoothstep(.55,.95,normalize(vWn).y)*(1.-smoothstep(.2,.5,q_.g+q_.a+q_.b));diffuseColor.rgb=mix(g_,vec3(.13,.19,.05)*(.7+l_*4.),ms*.55);}`;
const BARK='{float l_=dot(diffuseColor.rgb,vec3(.4,.45,.15));diffuseColor.rgb=mix(vec3(l_)*vec3(1.25,.95,.7),diffuseColor.rgb,.35)*1.45;}';
export function kitMat(m){const bk=/Bark/.test(m.name),rk=m.name==='Rocks';m.envMapIntensity=1;if(m.name.includes('RoundTiles'))m.roughness=.85;m.side=T.FrontSide;return patch(m,{key:rk?'rock':bk?'bark':m.userData.tl?'kittl':'kit',...SNOW,...(m.userData.tl?{fpars:SNOW.fpars+'uniform vec3 uAmb;',femis:'totalEmissiveRadiance+=diffuseColor.rgb*(uSunCol*.14+uAmb*.35);'}:{}),fcolor:(rk?ROCKF:bk?BARK:'{float l_=dot(diffuseColor.rgb,vec3(.35,.5,.15));diffuseColor.rgb=mix(vec3(l_)*vec3(1.06,1.,.90),diffuseColor.rgb,.68)*.86;}')+snowF('.45')})}
const leafTint={};
const LV={...SNOW,uniforms:{...SNOW.uniforms,uAmb:U.uAmb},vpars:SNOW.vpars+'varying float vIH;',fpars:SNOW.fpars+'uniform vec3 uAmb;varying float vIH;'};
export function leafMat(m,bark){const tw=m.name.includes('Twisted'),pi=m.name.includes('Pine'),nt=m.name.includes('NormalTree')||m.name==='Leaves';m.side=T.DoubleSide;m.transparent=false;m.alphaTest=.42;m.depthWrite=true;m.roughness=.82;m.metalness=0;
 return patch(m,{key:'leaf'+m.name,...LV,vbegin:`{float sw=clamp(transformed.y*.09,0.,1.6);vec3 ip=vec3(0.);
 #ifdef USE_INSTANCING
 ip=instanceMatrix[3].xyz;
 #endif
 vIH=fract(sin(floor(ip.x*3.)*12.9898+floor(ip.z*3.)*78.233)*43758.5453);
 float ph=ip.x*.13+ip.z*.17;transformed.x+=sin(uTime*1.3+ph)*.05*sw*sw*uWind.x+sin(uTime*4.1+transformed.y*2.+transformed.x*3.+ph)*.03*uWind.z;transformed.z+=cos(uTime*1.1+ph)*.04*sw*sw*uWind.x+cos(uTime*3.7+transformed.z*3.+ph)*.025*uWind.z;}`+SNOW.vbegin,fcolor:(tw?'{float l_=dot(diffuseColor.rgb,vec3(.6,.3,.1));vec3 h_=vIH<.4?mix(vec3(1.5,.62,.10),vec3(1.7,.95,.14),vIH*2.5):vIH<.75?vec3(1.6,.42,.08):vec3(1.35,.20,.09);diffuseColor.rgb=h_*l_*1.55;}':nt?'diffuseColor.rgb*=mix(vec3(1.02,1.12,.85),vec3(1.55,1.30,.72),vIH*vIH);':pi?'diffuseColor.rgb*=mix(vec3(1.25,1.35,1.15),vec3(1.6,1.5,1.05),vIH);':'')+`diffuseColor.rgb*=.82+.36*fract(sin(floor(vWp.x*.07)*12.9+floor(vWp.z*.07)*78.2)*4375.5);`+snowF('.1'),
 fend:`{vec3 V=normalize(cameraPosition-vWp);float b=pow(max(dot(-V,uSunDir),0.),3.);gl_FragColor.rgb+=diffuseColor.rgb*uSunCol*b*.22*(1.-snowA);gl_FragColor.rgb+=diffuseColor.rgb*uAmb*${pi?.3:tw?.22:.18}*(1.-snowA);}`})}
function harvest(scene,kind){const o={};for(const top of scene.children.slice()){top.updateMatrixWorld(true);const parts=[];top.traverse(m=>{if(!m.isMesh)return;const g=new T.BufferGeometry();const s=m.geometry;g.setAttribute('position',toF(s.attributes.position,3));g.setAttribute('normal',toF(s.attributes.normal,3));if(s.attributes.uv)g.setAttribute('uv',toF(s.attributes.uv,2));else g.setAttribute('uv',new T.BufferAttribute(new Float32Array(s.attributes.position.count*2),2));g.setIndex(new T.BufferAttribute(new Uint32Array(s.index.array),1));g.applyMatrix4(m.matrixWorld);g.computeBoundingSphere();g.computeBoundingBox();parts.push({geo:g,mat:m.material})});o[top.name.replace('@','')]=parts}return o}
export async function loadKits(on){const names=['village','nature','props'];let n=0;await Promise.all(names.map(async k=>{const g=await loadGLB(k+'.glb');const seen=new Set();g.scene.traverse(m=>{if(m.isMesh&&!seen.has(m.material)){seen.add(m.material);const mt=m.material;mt.vertexColors=false;for(const t of[mt.map,mt.normalMap,mt.roughnessMap])if(t){t.anisotropy=4}const nm=mt.name;if(k==='nature'&&!/Bark|Rock|Path|Mush/.test(nm))leafMat(mt);else kitMat(mt);A.mats[nm]=A.mats[nm]||mt}});kits[k]=harvest(g.scene,k);on&&on(++n/3)}));
 const w=A.mats.MI_WindowGlass;if(w){w.emissive=new T.Color(1,.62,.25);w.emissiveIntensity=0;w.roughness=.15;w.metalness=.4}}
export function part(kit,name){const p=kits[kit][name];if(!p)console.warn('missing part',kit,name);return p||[]}
export async function loadCreature(n){if(A.creatures[n])return A.creatures[n];return A.creatures[n]=loadGLB('creatures/'+n+'.glb')}
