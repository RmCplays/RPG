import*as T from'three';import{U,GLSL_H,patch}from'./shared.js';import{tiles,arrTex}from'./bmat.js';import{world,HN,GN,CN,height,normal,ctrl}from'../world/gen.js';
const dt=(d,w,h,f,t,srgb,filter=true,mip=false)=>{const x=new T.DataTexture(d,w,h,f,t);x.minFilter=filter?(mip?T.LinearMipmapLinearFilter:T.LinearFilter):T.NearestFilter;x.magFilter=filter?T.LinearFilter:T.NearestFilter;x.generateMipmaps=mip;x.needsUpdate=true;return x};
export async function initTerrainTextures(img,imh,aniso=4,low=false){
 U.uH.value=dt(world.H,HN,HN,T.RedFormat,T.FloatType,0,false);
 const N=new Uint8Array(HN*HN*4),H=world.H;for(let z=0;z<HN;z++)for(let x=0;x<HN;x++){const k=z*HN+x,a=H[k-(x>0)]-H[k+(x<HN-1)],b=H[k-(z>0?HN:0)]-H[k+(z<HN-1?HN:0)],l=Math.sqrt(a*a+16+b*b);N[k*4]=a/l*127+128;N[k*4+1]=b/l*127+128;let c=0;if(x>5&&z>5&&x<HN-6&&z<HN-6)c=(H[k-5]+H[k+5]+H[k-5*HN]+H[k+5*HN])*.25-H[k];N[k*4+2]=Math.max(0,Math.min(255,255-Math.max(0,c)*70));N[k*4+3]=255}
 U.uN.value=dt(N,HN,HN,T.RGBAFormat,T.UnsignedByteType,0,true,true);
 U.uCA.value=dt(world.ctrlA,CN,CN,T.RGBAFormat,T.UnsignedByteType);U.uCB.value=dt(world.ctrlB,CN,CN,T.RGBAFormat,T.UnsignedByteType);U.uTi.value=dt(world.tint,CN,CN,T.RGBAFormat,T.UnsignedByteType);
 const S=low?512:1024,d=new Uint8Array(S*S*48);tiles(img,4,3,S,12,d);tiles(imh,4,3,S,12,d,3);{const a=[0,0,0],L=v=>Math.pow(v/255,2.2);for(let i=0;i<S*S;i+=7)for(let c=0;c<3;c++)a[c]+=L(d[i*4+c]);U.uGAvg.value.setRGB(...a.map(v=>v/Math.ceil(S*S/7)))}U.uGround.value=arrTex(d,S,12,true,aniso)}
const ih=(x,z)=>{let h=(Math.imul(x+32768,374761393)+Math.imul(z+32768,668265263))|0;h=Math.imul(h^(h>>>13),1274126177);h^=h>>>16;return(h&65535)/65535},vi=(x,z)=>{const i=Math.floor(x),j=Math.floor(z);let a=x-i,b=z-j;a=a*a*(3-2*a);b=b*b*(3-2*b);return(ih(i,j)*(1-a)+ih(i+1,j)*a)*(1-b)+(ih(i,j+1)*(1-a)+ih(i+1,j+1)*a)*b},ss=(a,b,x)=>{x=Math.max(0,Math.min(1,(x-a)/(b-a)));return x*x*(3-2*x)},n_=new T.Vector3();
// how much lava shows at a point, 0 to 1 (mirrors the ground shader)
export function lavaAt(x,z){const a=ctrl(world.ctrlA,x,z,3);if(a<.6)return 0;let lm=ss(.52,.66,vi(x*.019+9.3,z*.019+9.3))*ss(.6,.9,a);if(lm<.01)return 0;normal(x,z,n_);lm*=(1-ss(.1,.22,1-n_.y))*(1-ss(.34,.62,ctrl(world.ctrlB,x,z,0)))*(1-ss(.4,.6,ctrl(world.ctrlB,x,z,1)))*ss(1.1,1.9,height(x,z));return lm*ss(.03,.006,Math.abs(vi(x*.11,z*.11)*.7+vi(x*.41,z*.41)*.3-.5))}
export class Terrain{constructor(scene,q){this.group=new T.Group();scene.add(this.group);this.levels=[];
  this.mat=patch(new T.MeshStandardMaterial({roughness:.95,metalness:0}),{key:'terrain',uniforms:{uH:U.uH,uN:U.uN,uCA:U.uCA,uCB:U.uCB,uTi:U.uTi,uGround:U.uGround,uMask:U.uMask,uPlz:U.uPlz,uWet:U.uWet,uSmall:U.uSmall,uCanopy:U.uCanopy,uShd:U.uShd,uTime:U.uTime,uSunDir:U.uSunDir},
   vpars:GLSL_H+`attribute float skirt;varying vec3 vW;`,
   vnormal:`vec4 wp0=modelMatrix*vec4(position,1.);objectNormal=vec3(0.,1.,0.);`,
   vbegin:`float s_=length(modelMatrix[0].xyz);float hh=hAt(ivec2(round((wp0.xz+2048.)*.5)));if(any(greaterThan(abs(wp0.xz),vec2(2048.))))hh=-22.;transformed=vec3(position.x,(hh-skirt*s_*1.6-modelMatrix[3].y)/modelMatrix[1].y,position.z);vW=vec3(wp0.x,hh,wp0.z);`,
   fpars:`precision highp sampler2DArray;uniform sampler2D uSmall,uCanopy;uniform float uShd;
#define uCamY cameraPosition.y
uniform sampler2D uN,uCA,uCB,uTi,uMask;uniform vec4 uPlz[10];uniform sampler2DArray uGround;uniform float uWet,uTime;uniform vec3 uSunDir;varying vec3 vW;float gRough,gLava;vec3 gN;
    float h21(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
    float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y);}
    float ih(vec2 p){uvec2 q=uvec2(ivec2(p)+32768);uint h=q.x*374761393u+q.y*668265263u;h=(h^(h>>13u))*1274126177u;h^=h>>16u;return float(h&65535u)/65535.;}
    float vi(vec2 p){vec2 i=floor(p),f=p-i;f=f*f*(3.-2.*f);return mix(mix(ih(i),ih(i+vec2(1,0)),f.x),mix(ih(i+vec2(0,1)),ih(i+vec2(1,1)),f.x),f.y);}
    vec4 gt(vec2 uv,float l){return texture(uGround,vec3(uv,l));}`,
   fcolor:`{vec2 uv=(vW.xz+2048.)/4096.;vec4 nt=texture2D(uN,(vW.xz+2049.)/4098.);vec3 N=vec3((nt.x*255.-128.)/127.,0.,(nt.y*255.-128.)/127.);N.y=sqrt(max(.02,1.-N.x*N.x-N.z*N.z));gN=N;
    float jn=vn(vW.xz*.55)*.6+vn(vW.xz*1.9)*.4-.5;vec2 juv=uv+vec2(jn,vn(vW.zx*.6)-.5)*.0009;vec4 a=texture2D(uCA,juv),b=texture2D(uCB,juv);vec4 ti=texture2D(uTi,uv);float dist=length(vViewPosition);float far=smoothstep(30.,160.,dist);
    float slope=1.-N.y;float rock=smoothstep(.16,.30,slope+jn*.07)*(1.-a.g*.8);rock=max(rock,smoothstep(.34,.42,slope));
    float wg=1.,wd=smoothstep(.12,.62,a.r+jn*.45),ws=smoothstep(.3,.7,a.g+jn*.3),wn=smoothstep(.3,.65,a.b+jn*.35),wa=smoothstep(.3,.7,a.a+jn*.3),wr=0.,wc=0.,wp=0.,wf=smoothstep(.4,.6,b.b+jn*.15);
    vec2 mk=texture2D(uMask,uv).rg;float sd=(mk.x-.5)*16.,jn2=vn(vW.xz*.33)-.5;float st=smoothstep(-.55,.45,sd+jn*1.5+jn2*1.3),core=smoothstep(.0,1.6,sd+jn*.8);float pav=smoothstep(.35,.6,b.g);
    if(pav>.01)for(int i=0;i<10;i++){vec4 p=uPlz[i];if(p.z>0.){float d=p.z-length(vW.xz-p.xy)+jn*.5;wp=max(wp,smoothstep(-.2,.3,d));}}
    wc=pav*max(smoothstep(-.2,.35,sd+jn*.7),wp)*(1.-wp);wr=st*(1.-pav);float yard=max(smoothstep(.15,.75,mk.y+jn*.5),smoothstep(-2.6,.2,sd+jn*2.2)*.75*pav);yard=max(yard,pav*smoothstep(.50,.72,vn(vW.xz*.075)+jn*.35)*.9);wd=max(wd,yard);wd*=1.-max(st,wp);float dry=smoothstep(.46,.70,vn(vW.xz*.031+4.)+jn*.22)*(1.-wd),lit=smoothstep(.18,.55,ti.a+jn*.3)*(1.-pav);
    vec4 c=gt(vW.xz*.21,0.);c=mix(c,gt(vW.xz*.047,0.),.35+.4*far);{vec3 av=textureLod(uGround,vec3(vW.xz*.05,0.),6.).rgb;c.rgb=mix(av,c.rgb,.42);c.a=mix(.5,c.a,.55);}vec3 tint=ti.rgb*vec3(1.50,1.46,2.05);float mv=vn(vW.xz*.021)*.6+vn(vW.xz*.09)*.4;c.rgb*=tint*(.80+.42*mv);
    float dl=0.,ds=.21;
    #define LAY(w,l,s) if(w>.004){vec4 t=gt(vW.xz*s,l);if(far>.01)t=mix(t,gt(vW.xz*s*.23,l),far*.6);float k=clamp((w*1.6+(t.a-c.a)*.9*(1.-w)-.3)*2.2,0.,1.)*step(.004,w);k=mix(w,k,.65*(1.-far));c=mix(c,t,k);if(k>.5){dl=l;ds=s;}}
    LAY(dry,11.,.18) LAY(lit,10.,.17) if(lit>.01)c.rgb*=1.+.28*lit; LAY(wd,1.,.19) LAY(ws,2.,.11) LAY(wa,5.,.09) LAY(wr,9.,.20) LAY(wf,7.,.16)
    if(rock>.004){vec3 bw=pow(abs(N),vec3(3.));bw/=bw.x+bw.y+bw.z;vec4 r=gt(vW.zy*.10,4.)*bw.x+gt(vW.xz*.10,4.)*bw.y+gt(vW.xy*.10,4.)*bw.z;vec4 r2=gt(vW.zy*.027,4.)*bw.x+gt(vW.xz*.027,4.)*bw.y+gt(vW.xy*.027,4.)*bw.z;r=mix(r,r2,.22+.6*far);float nr=1.-smoothstep(14.,46.,dist);if(nr>.01){vec4 r3=gt(vW.zy*.37+.3,4.)*bw.x+gt(vW.xz*.37+.3,4.)*bw.y+gt(vW.xy*.37+.3,4.)*bw.z;r=mix(r,vec4(r.rgb*(.45+r3.rgb/max(vec3(.12),textureLod(uGround,vec3(0.,0.,4.),9.).rgb)*.55),mix(r.a,r3.a,.5)),nr*.85);}{vec3 av=textureLod(uGround,vec3(vW.xz*.02,4.),7.).rgb;r.rgb=mix(av*1.12,r.rgb,.55+.3*nr);float st=vn(vec2(vW.y*.55+vn(vW.xz*.05)*5.,(vW.x+vW.z)*.012));r.rgb*=.89+.22*smoothstep(.25,.75,st);r.rgb*=.97+.06*smoothstep(.45,.55,vn(vec2(vW.y*1.7+vn(vW.xz*.11)*4.,(vW.x-vW.z)*.03)));}r.rgb*=mix(vec3(.92,.88,.82),vec3(1.12,.86,.66),clamp(a.g*1.4+(ti.r-ti.b)*1.1,0.,1.));r.rgb*=mix(1.,.5,wa);r.rgb*=.85+.3*vn(vec2(vW.y*.35,vW.x*.02+vW.z*.02));float k=clamp((rock*1.5+(r.a-c.a)*.7-.25)*2.,0.,1.);k=mix(rock,k,.7);c=mix(c,r,k);if(k>.5)dl=-1.;}
    wn*=1.-smoothstep(.24,.42,slope);LAY(wn,3.,.08)
    LAY(wc,6.,.36) LAY(wp,8.,.31) c.rgb*=mix(1.,.80,max(wc,wp)); {float g=smoothstep(.55,.78,vn(vW.xz*.45)*.6+vn(vW.xz*1.7)*.4)*max(wc,wp)*(1.-core*.75);c.rgb=mix(c.rgb,c.rgb*vec3(.62,.78,.42),g);c.rgb*=mix(1.,.80+.34*vn(vW.xz*.19),max(wc,max(wp,wr)));}
    c.rgb*=1.-.42*smoothstep(.45,1.,mk.y)*(1.-max(wc,wp)*.4);
    float pud=(1.-smoothstep(.20,.27,vn(vW.xz*.13+2.)+jn*.10+slope*3.-uWet*.22))*max(wr,wc*.5*uWet)*core*(1.-far*.6);
    float sh=smoothstep(2.2,.4,vW.y);c.rgb*=mix(1.,.62,sh);if(vW.y<0.){c.rgb*=mix(vec3(1.),vec3(.62,.80,.78),smoothstep(0.,-9.,vW.y));if(uCamY<0.){float c1=texture2D(uSmall,vW.xz*.17+uTime*.035).z,c2=texture2D(uSmall,vW.zx*.21-uTime*.029).z;c.rgb*=.86+smoothstep(.55,1.05,c1+c2*.72)*2.6*exp(vW.y*.11)*(1.-smoothstep(18.,60.,dist));}}
    c.rgb*=mix(1.,.72,uWet*(1.-wn));gRough=mix(.96,.45,uWet*(1.-wn)*.8);gRough=mix(gRough,.55,sh*.8);gRough=mix(gRough,.72,wn);if(pud>.01){float wet=smoothstep(.0,.5,pud);c.rgb*=mix(1.,.50,wet);gRough=mix(gRough,.10,smoothstep(.35,.8,pud));}
    c.rgb*=mix(.62,1.,nt.z);c.rgb*=1.-.30*ti.a*far;diffuseColor.rgb=c.rgb;
    {float lm=smoothstep(.52,.66,vi(vW.xz*.019+9.3))*smoothstep(.6,.9,a.a)*(1.-smoothstep(.10,.22,slope))*(1.-wr)*(1.-wc)*smoothstep(1.1,1.9,vW.y);gLava=0.;if(lm>.01){float q=abs(vi(vW.xz*.11)*.7+vi(vW.xz*.41)*.3-.5);gLava=lm*smoothstep(.030,.006,q);diffuseColor.rgb*=1.-.55*lm*smoothstep(.09,.03,q);}}
    #ifdef TBUMP
    if(dl>=0.){vec2 u0=vW.xz*ds;const float o=4./512.;float h0=gt(u0,dl).a;vec2 gr=(vec2(gt(u0+vec2(o,0.),dl).a,gt(u0+vec2(0.,o),dl).a)-h0)*ds/o;gN=normalize(N-vec3(gr.x,0.,gr.y)*(dl<.5?.03:dl>2.5&&dl<3.5?.04:.085)*(1.-far)*(1.-smoothstep(.2,.7,pud)));}else{
    float e=c.a;vec3 dpx=dFdx(vW),dpy=dFdy(vW);float hx=dFdx(e),hy=dFdy(e);vec3 r1=cross(dpy,N),r2_=cross(N,dpx);float det=dot(dpx,r1);vec3 g=sign(det)*(hx*r1+hy*r2_);vec3 q_=abs(det)*N-g*.07*(1.-far);float ql=dot(q_,q_);gN=ql>1e-18?q_*inversesqrt(ql):N;}
    #endif
    }`,
   fnormal:`normal=normalize((viewMatrix*vec4(gN,0.)).xyz);`,
   flight:`{float d_=length(vViewPosition),k_=smoothstep(uShd*.72,uShd*1.15,d_);if(k_>.01){vec2 o_=uSunDir.xz/max(uSunDir.y,.16),q_=(vW.xz+2048.)/4096.;float s_=(texture2D(uCanopy,q_+o_*5./4096.).r*.6+texture2D(uCanopy,q_+o_*9.5/4096.).r*.75);s_=max(s_,max(texture2D(uCanopy,q_+o_*2.5/4096.).g,texture2D(uCanopy,q_+o_*6./4096.).g));reflectedLight.directDiffuse*=1.-min(s_,.92)*k_;}}`,frough:`roughnessFactor=gRough;`,femis:`totalEmissiveRadiance+=vec3(3.2,.62,.06)*gLava*(.75+.25*sin(uTime*1.1+vW.x*.3+vW.z*.21));`});
  this.setQuality(q||{})}
 setQuality({levels=7,seg=64,bump=true}={}){this.mat.defines={...(this.mat.defines||{})};if(bump)this.mat.defines.TBUMP=1;else delete this.mat.defines.TBUMP;this.mat.needsUpdate=true;if(this.levels.length)return;
  // nested grids: each level = 4x4 blocks of B quads; inner 2x2 is skipped for outer levels
  const B=32;const mk=(x0,x1,z0,z1)=>{const g=new T.BufferGeometry(),p=[],s=[],ix=[];const W=x1-x0+1,I=(x,z)=>(z-z0)*W+x-x0;const V=(x,z,k)=>{p.push(x,0,z);s.push(k);return p.length/3-1};for(let z=z0;z<=z1;z++)for(let x=x0;x<=x1;x++)V(x,z,0);for(let z=z0;z<z1;z++)for(let x=x0;x<x1;x++){const a=I(x,z),b=a+1,c=a+W,d=c+1;ix.push(a,c,b,b,c,d)}
   const ed=(f,n,flip)=>{let pr=-1,po=-1;for(let i=0;i<=n;i++){const[x,z]=f(i);const o=I(x,z),q=V(x,z,1);if(i){flip?ix.push(po,pr,o,o,pr,q):ix.push(po,o,pr,o,q,pr)}pr=q;po=o}};ed(i=>[x0+i,z0],x1-x0,false);ed(i=>[x0+i,z1],x1-x0,true);ed(i=>[x0,z0+i],z1-z0,true);ed(i=>[x1,z0+i],z1-z0,false);
   g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('skirt',new T.Float32BufferAttribute(s,1));g.setAttribute('normal',new T.Float32BufferAttribute(new Float32Array(p.length).map((_,i)=>i%3==1?1:0),3));g.setIndex(ix);g.boundingSphere=new T.Sphere(new T.Vector3(B/2,0,B/2),1);return g};
  const gs={},E=2,gf=(i,j)=>{const a=i==0?-E:0,b=i==3?B+E:B,c=j==0?-E:0,d=j==3?B+E:B,k=[a,b,c,d].join();return gs[k]||(gs[k]=mk(a,b,c,d))};this.B=B;for(let l=0;l<levels;l++){const s=2*2**l,bl=[];for(let j=0;j<4;j++)for(let i=0;i<4;i++){if(l&&i>0&&i<3&&j>0&&j<3)continue;const m=new T.Mesh(gf(i,j),this.mat);m.scale.set(s,s,s);m.receiveShadow=l<3;m.castShadow=false;m.matrixAutoUpdate=false;m.frustumCulled=false;m.userData={i,j};this.group.add(m);bl.push(m)}this.levels.push({s,bl})}
  this.fr=new T.Frustum();this.box=new T.Box3()}
 update(cam,fr){const B=this.B;let ix=0;for(let l=0;l<this.levels.length;l++){const{s,bl}=this.levels[l];const sn=s*2;const ox=Math.floor(cam.x/sn+.5)*sn,oz=Math.floor(cam.z/sn+.5)*sn;
   for(const m of bl){const{i,j}=m.userData;const x=ox+(i-2)*B*s,z=oz+(j-2)*B*s;let sz=s;// bounds
    const cx=x+B*s/2,cz=z+B*s/2,h=(Math.abs(cx)<2048&&Math.abs(cz)<2048)?height(cx,cz):-22;const rad=B*s*.5;this.box.min.set(x,h-rad*1.1-20,z);this.box.max.set(x+B*s,h+rad*1.1+20,z+B*s);m.visible=(Math.max(Math.abs(cx),Math.abs(cz))-B*s<2300)&&fr.intersectsBox(this.box);if(m.position.x!==x||m.position.z!==z||!m.userData.k){m.position.set(x,0,z);m.updateMatrix();m.updateMatrixWorld(true);m.userData.k=1}
   }
   // fill gap between this level's inner hole and previous level is guaranteed by overlap: hole is 2x2 blocks = 64*s = 2*(prev half size)
  }}}
