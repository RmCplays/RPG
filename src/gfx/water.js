import*as T from'three';import{U,GLSL_H}from'./shared.js';
export const WATER_Y=0;
export const waveH=(x,z,t)=>{const r=Math.min(1,Math.max(.12,(Math.max(Math.abs(x),Math.abs(z))-1250)/500));return(Math.sin(x*.045+t*.9)*.28+Math.sin(z*.06-t*1.1+x*.02)*.22)*r+Math.sin(x*.21+z*.17+t*1.7)*.05};
export class Water{constructor(scene){const g=new T.BufferGeometry(),p=[],ix=[];const R=[0];let r=2;while(r<4200){R.push(r);r*=1.13}const S=64;for(const q of R)for(let i=0;i<S;i++){const a=i/S*Math.PI*2;p.push(Math.cos(a)*q,0,Math.sin(a)*q)}for(let k=0;k<R.length-1;k++)for(let i=0;i<S;i++){const a=k*S+i,b=k*S+(i+1)%S,c=a+S,d=b+S;ix.push(a,b,c,b,d,c)}g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setIndex(ix);
  this.mat=new T.ShaderMaterial({transparent:true,depthWrite:true,fog:false,defines:{WQ:2},uniforms:{...U,fogColor:{value:new T.Color()},fogDensity:{value:.001},uIndoor:{value:0}},
   vertexShader:GLSL_H+`uniform float uTime;varying vec3 vW;varying float vH;
   float wv(vec2 p,float t){float r=clamp((max(abs(p.x),abs(p.y))-1250.)/500.,.12,1.);return(sin(p.x*.045+t*.9)*.28+sin(p.y*.06-t*1.1+p.x*.02)*.22)*r+sin(p.x*.21+p.y*.17+t*1.7)*.05;}
   void main(){vec4 w=modelMatrix*vec4(position,1.);float d=length(position.xz);float h=wv(w.xz,uTime)*smoothstep(700.,100.,d);w.y+=h;vH=h;vW=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}`,
   fragmentShader:`precision highp float;`+GLSL_H+`uniform float uTime,uNight,fogDensity;uniform vec3 uCam,uSunDir,uSunCol,uSky,uHorizon,fogColor;varying vec3 vW;varying float vH;
   vec2 h22(vec2 p){p=vec2(dot(p,vec2(127.1,311.7)),dot(p,vec2(269.5,183.3)));return -1.+2.*fract(sin(p)*43758.5453);}
   float gn(vec2 p){vec2 i=floor(p),f=fract(p),u=f*f*(3.-2.*f);return mix(mix(dot(h22(i),f),dot(h22(i+vec2(1,0)),f-vec2(1,0)),u.x),mix(dot(h22(i+vec2(0,1)),f-vec2(0,1)),dot(h22(i+vec2(1,1)),f-vec2(1,1)),u.x),u.y);}
   float hh(vec2 p){float t=uTime;float s=gn(p*.16+vec2(t*.22,t*.13))*1.1+gn(p*.42-vec2(t*.33,-t*.21))*.5;
   #if WQ>0
   s+=gn(p*1.1+vec2(-t*.6,t*.5))*.2;
   #endif
   #if WQ>1
   s+=gn(p*2.7+vec2(t*.9,t*.7))*.08;
   #endif
   return s;}
   void main(){float dist=length(uCam-vW);float dep=vW.y-terrainH(vW.xz);if(any(greaterThan(abs(vW.xz),vec2(2047.))))dep=22.;if(dep<-.02)discard;float e=.12+dist*.006;float a=hh(vW.xz),b=hh(vW.xz+vec2(e,0)),c=hh(vW.xz+vec2(0,e));float k=.34/(1.+dist*.012);vec3 N=normalize(vec3(-(b-a)/e*k,1.,-(c-a)/e*k));vec3 V=normalize(uCam-vW);
   float fr=.03+.97*pow(1.-max(dot(N,V),0.),5.);vec3 R=reflect(-V,N);R.y=abs(R.y);vec3 sky=mix(uHorizon,uSky,1.-pow(1.-R.y,3.));float sp=pow(max(dot(R,uSunDir),0.),260.)*3.2+pow(max(dot(R,uSunDir),0.),40.)*.12;
   vec3 lit=uSunCol*.17+uSky*.35;vec3 deep=vec3(.012,.085,.13)*lit*2.2,shal=vec3(.10,.42,.40)*lit*1.25;float dd=1.-exp(-dep*.34);vec3 col=mix(shal,deep,dd);col+=vec3(.05,.22,.18)*lit*clamp(vH*1.4+.2,0.,1.)*.5;col=mix(col,sky,fr*.82);col+=uSunCol*sp*.35*(1.-uNight*.7);
   float fl=gn(vW.xz*.9+uTime*.25)*.5+gn(vW.xz*2.3-uTime*.35)*.4;float edge=smoothstep(.95,.05,dep+fl*.5);float ring=smoothstep(.35,.0,abs(fract(dep*.9-uTime*.16+fl*.35)-.5)-.12)*smoothstep(1.9,.3,dep);float foam=clamp(edge*.75+ring*.32*step(.0,fl+.1),0.,1.);foam+=smoothstep(.34,.55,vH+fl*.12)*.35*smoothstep(400.,60.,dist);col=mix(col,vec3(.92,.96,.97)*(lit*1.5+.05),foam*.8);
   float al=mix(.42,.96,dd);al=max(al,fr);al=max(al,foam*.9);al*=smoothstep(-.02,.12,dep);float ff=1.-exp(-pow(dist*fogDensity,1.35));col=mix(col,fogColor,ff);gl_FragColor=vec4(col,al);
   #include <tonemapping_fragment>
   #include <colorspace_fragment>
   }`});
  this.mesh=new T.Mesh(g,this.mat);this.mesh.frustumCulled=false;this.mesh.renderOrder=5;scene.add(this.mesh)}
 update(cam,fog){this.mesh.position.set(Math.round(cam.x/4)*4,WATER_Y,Math.round(cam.z/4)*4);this.mat.uniforms.fogColor.value.copy(fog.color);this.mat.uniforms.fogDensity.value=fog.density}}
