// Character/equipment material: vertex coloured PBR with procedural patterns evaluated in rest-pose space
import*as T from'three';
export const PAT={plain:0,skin:1,weave:2,leather:3,chain:4,scale:5,plate:6,quilt:7,fur:8,damask:9,stripes:10,tartan:11,hair:12,wood:13,bone:14,rune:15,lizard:16,gem:17,silk:18,feather:19,stone:20,starry:21,wool:22,strips:23};
const VP=`
#ifdef REST
attribute vec3 aR;
#endif
attribute vec3 aC2;attribute vec4 aM;attribute vec4 aE;varying vec3 vR;varying vec3 vRn;varying vec3 vC2;varying vec4 vM;varying vec4 vE;`;
const VB=`
#ifdef REST
vR=aR;
#else
vR=position;
#endif
vRn=normal;vC2=aC2;vM=aM;vE=aE;`;
const FP=`varying vec3 vR;varying vec3 vRn;varying vec3 vC2;varying vec4 vM;varying vec4 vE;
uniform vec4 uEye,uEye2,uLip,uBrow,uPaint,uSkin2,uFx;uniform vec3 uIris,uLipC,uBrowC,uPaintC,uShadowC,uFxC;uniform vec3 uHead;uniform float uTimeC;
float pH,pE;
float h21(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float vns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y);}
float fbn(vec2 p){return vns(p)*.55+vns(p*2.1+3.)*.3+vns(p*4.3+7.)*.15;}
float ell(vec2 p,vec2 r){return length(p/r);}
void face(inout vec3 c,inout float rg,inout float mt){
 vec3 q=(vR-vec3(0.,1.569,0.))/uHead.x+vec3(0.,1.569,0.);float ax=abs(q.x);float fr=smoothstep(.02,.07,q.z);
 float n=fbn(q.xy*130.);c*=.95+.1*n;
 float bl=exp(-pow(ell(vec2(ax-.052,q.y-(uEye.y-.033)),vec2(.024,.017)),2.))*fr;c=mix(c,c*vec3(1.18,.72,.66),bl*uSkin2.x*.7);c=mix(c,c*vec3(1.1,.84,.8),exp(-pow(ell(vec2(ax,q.y-(uEye.y-.043)),vec2(.02,.014)),2.))*fr*.45);
 if(uSkin2.y>0.){float f=smoothstep(.72,.8,vns(q.xy*420.))*exp(-pow(ell(vec2(ax-.03,q.y-(uEye.y-.03)),vec2(.04,.02)),2.));c*=1.-f*.4*uSkin2.y*fr;}
 if(uSkin2.z>0.){float w=fbn(vec2(ax*90.,q.y*260.));float a=smoothstep(.03,.0,abs(q.y-uEye.y-.036))*fr;c*=1.-uSkin2.z*(.22*smoothstep(.55,.75,w)*fr+a*.18*step(.5,fract(q.y*150.)));}
 // stubble / beard shadow
 float my=uLip.x;float bd=smoothstep(.016,-.004,q.y-(my+.012)+max(0.,ax-.03)*-.75)*smoothstep(1.535,1.56,q.y)*fr;bd=max(bd,smoothstep(.0,.006,.0075-abs(q.y-my-.0125))*smoothstep(.034,.024,ax)*fr);c=mix(c,uBrowC*.8,bd*uSkin2.w*(.30+.22*vns(q.xy*520.)+.14*fbn(q.xy*70.)));
 // paint and tattoos
 float P=uPaint.x;float pm=0.;vec2 e=vec2(ax-uEye.x,q.y-uEye.y);
 if(P>.5){if(P<1.5)pm=smoothstep(.014,.011,abs(q.y-uEye.y+.002));else if(P<2.5)pm=smoothstep(.006,.0045,abs(ax-uEye.x))*step(q.y,uEye.y+.045)*step(uEye.y-.06,q.y);else if(P<3.5)pm=smoothstep(.004,.003,abs(fract((q.y-uEye.y)*55.+ax*18.)-.5)*.018)*step(q.y,uEye.y-.012)*step(uEye.y-.05,q.y)*step(.03,ax);else if(P<4.5)pm=step(0.,q.x)*fr;else if(P<5.5)pm=smoothstep(1.,.92,ell(e,vec2(.032,.022)));else if(P<6.5){float a=atan(e.y,e.x),r=length(e);pm=smoothstep(.0035,.002,abs(r-.026-.007*sin(a*3.+1.)))*step(-.5,sin(a*2.));}else if(P<7.5)pm=smoothstep(.007,.005,ax)*step(uEye.y+.012,q.y)+smoothstep(.0035,.002,abs(length(vec2(ax,q.y-uEye.y-.05))-.014));else if(P<8.5)pm=smoothstep(.5,.6,vns(q.xy*70.+3.))*.9;else if(P<9.5)pm=smoothstep(.005,.0035,ax)*step(q.y,my-.006);else pm=max(smoothstep(1.,.9,ell(e+vec2(0.,.004),vec2(.024,.02))),smoothstep(.004,.003,abs(fract(ax*70.)-.5)*.014)*step(abs(q.y-my),.012)*step(ax,.04));pm*=fr*uPaint.y;c=mix(c,uPaintC*(.85+.3*n),pm*.92);pE+=pm*uPaint.w;}
 float S=uPaint.z;if(S>.5){vec2 s;if(S<1.5)s=vec2(q.x-uEye.x-.002+(q.y-uEye.y)*.18,q.y-uEye.y);else if(S<2.5)s=vec2(q.y-(uEye.y-.028)-(q.x+.05)*.35,q.x+.052);else if(S<3.5)s=vec2(q.y-(uEye.y-.012)-q.x*.12,q.x);else s=vec2(q.x+.018+(q.y-my)*.3,q.y-my);float L=S<1.5?.05:S<2.5?.026:S<3.5?.05:.018;float k=smoothstep(.0022,.0006,abs(s.x+.001*sin(s.y*400.)))*smoothstep(L,L*.8,abs(s.y))*fr;c=mix(c,c*vec3(1.05,.62,.58),k*.8);pH-=k*.0009;}
 // eyebrows
 {vec2 b=vec2(ax-uBrow.w,q.y-uBrow.x);float t=clamp((b.x+.02)/.04,0.,1.);float arch=uBrow.z*(sin(t*3.14)*.006)+(t-.35)*uLip.w*.012;float th=uBrow.y*.0052*(1.-t*.62)*(smoothstep(0.,.12,t));float d=abs(b.y-arch);float m=step(.0004,th)*smoothstep(th+1e-5,th*.35,d)*step(-.021,b.x)*step(b.x,.021);float hair=.6+.4*vns(vec2(q.x*1500.+q.y*600.,q.y*350.));c=mix(c,uBrowC*(.7+.5*hair),m*fr*step(.01,uBrow.y)*.93);}
 // modelling of the sockets, nose and mouth area, so the face holds up in flat light
 {vec2 e=vec2(ax-uEye.x,q.y-uEye.y);float so=exp(-pow(ell(e-vec2(-.001,.006),vec2(.024,.0105)),2.));c=mix(c,c*vec3(.70,.56,.52),so*.62*fr);float in2=exp(-pow(ell(vec2(ax-.0165,q.y-uEye.y-.002),vec2(.006,.013)),2.));c=mix(c,c*vec3(.72,.58,.54),in2*.5*fr);float ub=exp(-pow(ell(e+vec2(.0,.0125),vec2(.018,.0045)),2.));c=mix(c,c*vec3(.86,.74,.74),ub*.5*fr);
  float ns=exp(-pow(ell(vec2(ax-.0145,q.y-uEye.y+.026),vec2(.0045,.022)),2.));c*=1.-.16*ns*fr;float nw=exp(-pow(ell(vec2(ax-.0062,q.y-uEye.y+.0555),vec2(.0042,.0026)),2.));c=mix(c,c*vec3(.34,.22,.2),nw*.85*fr);float nl=exp(-pow((ax-.021-(uEye.y-.050-q.y)*.38)/.0028,2.))*smoothstep(.052,.058,uEye.y-q.y)*smoothstep(.082,.068,uEye.y-q.y);c*=1.-.13*nl*fr;
  float hl=exp(-pow(ax/.0045,2.))*smoothstep(.045,.03,uEye.y-q.y)*step(q.y,uEye.y+.01);c*=1.+.10*hl*fr;c=mix(c,c*vec3(1.06,.86,.80),smoothstep(.03,.0,abs(q.y-uEye.y+.047))*smoothstep(.024,.006,ax)*.5*fr);}
 // eyes
 {vec2 p=vec2(ax-uEye.x,q.y-uEye.y);p.y-=p.x*uEye.w*.35;p/=uEye.z;float w=.0165;float t=clamp(p.x/w,-1.,1.);float up=.0070*(1.-pow(abs(t+.08),2.2))*uEye2.x,lo=-.0056*(1.-t*t)*(.4+.6*uEye2.x);float in_=step(abs(p.x),w)*smoothstep(-.0004,.0006,up-p.y)*smoothstep(-.0004,.0006,p.y-lo);in_*=fr;
  float sg=q.x>0.?1.:-1.;vec2 ip=vec2(p.x-uEye2.y*sg*.004+.0006,p.y-.0008-uEye2.z*.003);float r=length(ip);
  vec3 sc=vec3(.60,.575,.55)*(1.-.55*smoothstep(-.002,.007,p.y+.001))*(1.-.35*smoothstep(w*.55,w,abs(p.x)));float ir=.0064;float an=atan(ip.y,ip.x);vec3 ic=mix(uIris,vec3(dot(uIris,vec3(.33))),.22)*(.38+.55*smoothstep(.0,ir,r))*(.8+.35*sin(an*22.+sin(an*7.)*2.));ic*=1.+.9*smoothstep(.0,-.005,ip.y);ic=mix(ic,uIris*.12,smoothstep(ir*.78,ir,r));
  float pr=uEye2.w>.5?ell(ip,vec2(.0013,.0056)):r/.0031;ic=mix(vec3(.01),ic,smoothstep(.85,1.05,pr));vec3 ec=mix(ic,sc,smoothstep(ir*.95,ir*1.08,r));if(uSkin2.x<-.5)ec=uIris;ec+=vec3(.75)*smoothstep(.0014,.0008,length(ip-vec2(-.002*sg,.0028)))*.9;
  float lid=smoothstep(.0021,.0004,abs(p.y-up))*step(abs(p.x),w*1.06);float wing=smoothstep(.0017,.0004,abs(p.y-(p.x-w)*.55-.0006))*step(w*.8,p.x)*step(p.x,w*1.35);float crease=smoothstep(.0016,.0002,abs(p.y-up-.0042))*step(abs(p.x),w);float sh=smoothstep(.013,.002,p.y-up)*step(up,p.y)*smoothstep(w*1.35,w*.7,abs(p.x));
  c=mix(c,uShadowC,sh*uLip.z*fr*.75);c*=1.-crease*.28*fr;c=mix(c,vec3(.035,.025,.022),max(lid,wing*uFx.w)*fr*.93);c*=1.-.25*smoothstep(.0014,.0003,abs(p.y-lo))*step(abs(p.x),w*.95)*fr;
  c=mix(c,ec,in_);rg=mix(rg,.08,in_);pE+=in_*uFx.z*smoothstep(ir*1.05,ir*.9,r);pH+=in_*.0006;}
 // lips
 {float w=.0235*uLip.y;float t=clamp(ax/w,0.,1.);float up=(.0062*(1.-pow(t,1.6))-.0022*smoothstep(.22,0.,t))*uBrow.z*0.+(.0058*(1.-pow(t,1.7))-.002*exp(-t*t*40.))*uHead.y,lo=-.0078*(1.-t*t)*uHead.y;float y=q.y-my-t*t*uHead.z*.004;float m=smoothstep(-.0006,.0008,up-y)*smoothstep(-.0008,.0012,y-lo)*step(ax,w)*fr;c=mix(c,mix(uLipC,c,.38)*(.86+.22*smoothstep(0.,-.006,y)),m*.80);rg=mix(rg,.46,m);float ln=smoothstep(.0013,.0003,abs(y))*step(ax,w*1.04)*fr;c=mix(c,uLipC*.16,ln*.92);rg=mix(rg,1.,ln);pH+=m*.0008*(1.-smoothstep(.0,.0045,abs(abs(y)-.003)));c*=1.-.16*exp(-pow(ell(vec2(ax,q.y-my+.0135),vec2(.014,.0035)),2.))*fr;}
}
float crease(vec2 p){vec2 q=vec2(p.x*7.+p.y*3.,p.y*13.-p.x*4.);q+=vns(p*9.)*1.4;float a=1.-abs(2.*vns(q)-1.);return a*a*a*smoothstep(.25,.75,vns(p*5.+9.));}
void pattern(inout vec3 c,inout float rg,inout float mt){pH=0.;pE=0.;vec3 an=abs(vRn);float id=vM.x;float ax=abs(vR.x);bool arm=ax>.2&&vR.y>1.25;vec2 u;if(arm)u=an.y>an.z?vR.xz:vR.xy;else if(an.y>.8)u=vR.xz;else u=an.z>an.x?vR.xy:vR.zy;
 float tm=vE.y>0.?smoothstep(vE.y,vE.y*.86,vE.x):0.;float w=fbn(u*22.);
 if(id<.5){c*=.93+.14*w;}
 else if(id<1.5){float n=fbn(u*60.);c*=.95+.1*n;c=mix(c,c*vec3(1.1,.86,.82),smoothstep(.5,.8,fbn(u*7.+2.))*.35);{float ay=abs(vR.y-1.441);float rd=arm?max(exp(-pow((ax-.46)/.03,2.))*smoothstep(.0,-.6,vRn.z),smoothstep(.76,.86,ax)*.8):max(exp(-pow((vR.y-.53)/.05,2.))*smoothstep(0.,.7,vRn.z),smoothstep(.09,.02,vR.y));rd=max(rd,smoothstep(.078,.09,ax)*step(1.6,vR.y)*step(ax,.14));c=mix(c,c*vec3(1.08,.76,.68),rd*.55);c*=1.-.10*smoothstep(.55,.85,fbn(u*19.));float ln=fbn(vec2(u.x*300.,u.y*300.));pH=ln*.0003;rg=.52+.14*n;}if(vR.y>1.52*1.&&ax<.14)face(c,rg,mt);else if(uPaint.x>5.5&&uPaint.x<7.5&&uPaint.y>0.){float s=sin(u.y*70.+sin(u.x*60.)*2.6)*sin(u.x*44.+u.y*20.);float m=smoothstep(.12,.05,abs(s))*step(.22,ax);c=mix(c,uPaintC,m*.7*uPaint.y);pE+=m*uPaint.w;}}
 else if(id<2.5){vec2 g=u*430.;float a=sin(g.x)*sin(g.y);float cr=crease(u);c*=.80+.22*w+.07*a+.06*cr;pH=a*.00016+w*.0012+cr*.0024;rg=.93;c=mix(c,vC2*(.8+.25*w),tm);pH+=tm*.0014;c*=1.-.35*smoothstep(.0035,.0,abs(vE.x-vE.y))*step(.001,vE.y);}
 else if(id<3.5){float n=fbn(u*48.),k=vns(u*180.),b=fbn(u*11.+4.),cr=crease(u*.8+3.);c*=.58+.34*n+.42*b;c=mix(c,c*vec3(1.35,1.18,.98)+.012,smoothstep(.56,.78,b)*.55);c*=1.-.25*smoothstep(.62,.8,k)*n;float sc=smoothstep(.985,1.,vns(vec2(u.x*34.+u.y*9.,u.y*210.)));c+=c*sc*.5;pH=n*.0016+k*.0003+cr*.0016;rg=.46+.3*n;if(vE.x<1.)c=mix(c,c*1.5+.02,smoothstep(.007,.001,vE.x)*(.35+.4*n));c=mix(c,vC2*(.85+.3*n),tm);if(vE.y>0.){float st=smoothstep(.0018,.0009,abs(vE.x-vE.y*1.35))*step(.45,fract((u.x+u.y)*70.));c=mix(c,vC2*.6+c*.9,st*.6);pH+=tm*.002+st*.0008;}}
 else if(id<4.5){vec2 g=u*vec2(118.,102.);g.x+=.5*mod(floor(g.y),2.);vec2 f=fract(g)-.5;float r=length(f*vec2(1.,1.12));float ring=smoothstep(.16,.02,abs(r-.36));vec2 fg=fwidth(u*vec2(118.,102.));ring=mix(ring,.40+.22*vns(u*70.),smoothstep(.55,1.15,max(fg.x,fg.y))*.85);c*=(.17+.95*ring)*(.76+.5*w);pH=ring*.0022;mt=.85*ring;rg=.42;c=mix(c,vC2,tm*.95);if(tm>.5){mt=vM.y;}}
 else if(id<5.5){vec2 g=u*vec2(34.,26.);float row=floor(g.y);g.x+=.5*mod(row,2.);vec2 f=vec2(fract(g.x)-.5,fract(g.y));float d=length(vec2(f.x,f.y-.62)*vec2(1.,.82));float s=smoothstep(.56,.46,d)*step(f.y,.62)+step(.62,f.y);float e=smoothstep(.40,.54,d)*step(f.y,.62);float v=h21(vec2(floor(g.x),row));c*=(.62+.5*f.y)*(.86+.28*v);c*=1.-.5*e;pH=(1.-f.y)*.004*s-e*.002;c=mix(c,vC2,tm);}
 else if(id<6.5){float n=fbn(u*16.),s=vns(vec2(u.x*600.,u.y*22.));c*=.84+.2*n+.06*s;rg=clamp(vM.z+.16*(n-.5)+.1*s,.05,1.);float l=smoothstep(.0026,.0009,abs(vE.x-vE.y*1.0));c=mix(c,vC2,tm);pH=tm*.003-l*.002;c*=1.-l*.5;if(vE.y>0.){float d=vE.x-vE.y*2.1;float g=smoothstep(.0011,.0004,abs(d));c*=1.-g*.3;pH-=g*.0008;}c*=1.-.35*smoothstep(.62,.85,fbn(u*34.+9.))*vE.z;}
 else if(id<7.5){vec2 g=mat2(.707,.707,-.707,.707)*u*19.;vec2 f=abs(fract(g)-.5);float d=min(f.x,f.y);float e=1.-smoothstep(0.,.09,.5-max(f.x,f.y));float q_=1.-max(f.x,f.y)*2.;c*=(.62+.42*smoothstep(0.,.55,q_)+.16*(w-.5))*(1.-.28*(1.-smoothstep(.0,.05,q_)));pH=sqrt(max(q_,0.))*.0085;rg=.9;c=mix(c,vC2*(.8+.3*w),tm);if(vM.y>.1){float st=smoothstep(.10,.07,length(.5-f));c=mix(c,vC2,st);mt=mix(0.,vM.y,st);rg=mix(rg,.35,st);pH+=st*.003;}else mt=0.;}
 else if(id<8.5){float a=vns(vec2(u.x*260.,u.y*46.)),b=vns(vec2(u.x*120.+7.,u.y*26.));c*=.55+.75*(a*.6+b*.4);pH=a*.004+b*.005;rg=.95;}
 else if(id<9.5){vec2 g=u*13.;vec2 f=fract(g+vec2(.5*mod(floor(g.y),2.),0.))-.5;float r=length(f),a=atan(f.y,f.x);float m=smoothstep(.03,.0,r-.28-.12*cos(a*4.))*(1.-smoothstep(.03,.0,r-.12-.05*cos(a*4.+3.14)))+smoothstep(.02,.0,abs(r-.44))*.7;c=mix(c*(.80+.26*w),vC2,m*.42);rg=mix(.8,.55,m);pH=m*.0008+w*.0008;c=mix(c,vC2,tm);pH+=tm*.0015;}
 else if(id<10.5){float s=smoothstep(.42,.5,abs(fract((arm?vR.x:u.x)*11.)-.5)*2.);c=mix(c,vC2,step(.5,s))*(.88+.2*w);pH=w*.001;rg=.85;c=mix(c,vC2,tm);}
 else if(id<11.5){vec2 g=u*8.;vec2 b=step(.55,fract(g)),l=smoothstep(.03,.015,abs(fract(g+.2)-.5));c=mix(c,c*.45,b.x*.5+b.y*.5);c=mix(c,vC2,max(l.x,l.y)*.75);c*=.9+.12*sin((u.x+u.y)*1500.);rg=.92;pH=w*.0008;}
 else if(id<12.5){vec2 h=vE.zw;float u_=fract(h.x),sd=floor(h.x),lit=1.;
  if(vE.x<0.){float k=u_*17.+sd*3.7,si=floor(k),rs=h21(vec2(si,sd)),f=abs(fract(k)-.5)*2.,fw=fwidth(k);float eg=min(u_,1.-u_);float len=(.58+.42*rs)*smoothstep(-.12,.2,eg)+.02;if(h.y>len||h.y<.05*fract(rs*7.))discard;float gap=mix(1.2,.30,smoothstep(.25,1.,h.y/len));if(f>max(gap,min(fw*1.4,1.)))discard;lit=.72+.5*rs;lit*=mix(.62,1.12,smoothstep(0.,.55,h.y));}
  else{float k=h.x*34.,rs=h21(vec2(floor(k),3.));if(vE.x<.02&&vE.y<=0.&&vE.x<.009*rs*rs+.0008)discard;float r2=h21(vec2(floor(h.x*70.),5.));lit=vE.x<1.?.6+.22*rs:.62+.5*r2;}
  float s=vns(vec2(h.x*34.,h.y*3.)),s2=vns(vec2(h.x*110.+3.,h.y*4.));c*=(.55+.42*s+.36*s2)*lit;c=mix(c,vC2,smoothstep(.35,1.,h.y)*.65);rg=.62;}
 else if(id<13.5){float n=vns(vec2(vE.z*46.,vE.w*7.)),r=vns(vec2(vE.z*140.,vE.w*12.));c*=.66+.42*n+.2*r;pH=n*.0016+r*.0008;rg=.7;}
 else if(id<14.5){float n=fbn(u*40.);c*=.78+.34*n;c*=1.-.35*smoothstep(.55,.75,fbn(u*13.+5.));pH=n*.003;rg=.6;}
 else if(id<15.5){vec2 g=u*26.;vec2 i=floor(g),f=fract(g);float k=h21(i);float m=step(abs(f.x-.5),.06)*step(abs(f.y-.5),.36)+step(abs(f.y-.3-.4*k),.06)*step(abs(f.x-.5),.24)+step(abs(f.x-f.y+.3*k),.07)*step(abs(f.y-.5),.3);m=min(m,1.)*step(.25,k);c=mix(c*(.85+.2*w),vC2,m*.9);pE+=m*(.7+.3*sin(uTimeC*2.+k*30.));rg=vM.z;}
 else if(id<16.5){vec2 g=u*vec2(62.,50.);g.x+=.5*mod(floor(g.y),2.);vec2 f=fract(g)-.5;float d=length(f);c*=.7+.45*smoothstep(.55,.1,d);c=mix(c,vC2,smoothstep(.55,.8,fbn(u*9.))*.5);pH=smoothstep(.55,.1,d)*.0024;rg=.45;if(vR.y>1.52&&ax<.14)face(c,rg,mt);}
 else if(id<17.5){float f=pow(1.-abs(dot(normalize(vNormal),normalize(vViewPosition))),2.);c=mix(c*.55,c*1.5+.15,f);rg=.06;pE+=.25+.35*f;}
 else if(id<18.5){float s=vns(vec2(u.x*16.,u.y*5.));c*=.78+.4*s;rg=.34;mt=max(mt,.08);pH=s*.002;c=mix(c,vC2,tm);pH+=tm*.0012;}
 else if(id<19.5){vec2 g=u*vec2(26.,14.);g.x+=.5*mod(floor(g.y),2.);vec2 f=fract(g)-.5;c*=.62+.6*(f.y+.5);c*=1.-.35*smoothstep(.05,.0,abs(f.x));pH=(.5-abs(f.x))*.004;c=mix(c,vC2,smoothstep(.1,-.4,f.y)*.6);}
 else if(id<20.5){float n=fbn(u*18.);c*=.6+.6*n;pH=n*.006;rg=.9;}
 else if(id>21.5&&id<22.5){float a=vns(u*vec2(330.,330.)),b=vns(u*vec2(90.,210.)),d=fbn(u*9.+2.),cr=crease(u*.9+7.);c*=.60+.22*a+.18*b+.30*d+.07*cr;pH=a*.0011+b*.0007+cr*.003;rg=.97;c=mix(c,vC2*(.75+.35*a),tm);pH+=tm*.002;}
 else if(id>22.5){vec2 q=vE.zw;float n=fbn(vR.xy*52.+vR.z*31.),b=fbn(vR.xy*13.+vR.z*17.+4.);float ed=min(q.x,1.-q.x);c*=.55+.36*n+.42*b;c*=.62+.38*smoothstep(.0,.16,ed);c=mix(c,c*1.55+.015,smoothstep(.07,.03,ed)*n*.8);rg=.5+.25*n;vec2 g=vec2(q.x*2.,q.y*46.);g.x+=.0;vec2 f=(fract(g)-.5)*vec2(1.3,1.);float d=length(f);float st=smoothstep(.27,.22,d)*vM.y;c*=1.-.45*smoothstep(.42,.24,d)*(1.-st)*step(.01,vM.y);c=mix(c,vC2,st);mt=st*.9;rg=mix(rg,.34,st);pH=n*.0015+st*sqrt(max(0.,1.-d*d*13.))*.0035;}
 else {float n=fbn(u*12.+uTimeC*.03);c=mix(c,vC2,n*n);float s=step(.985,h21(floor(u*210.)));pE+=s*(.6+.4*sin(uTimeC*3.+u.x*90.))*1.5;c+=s;rg=.5;}
 // worn and lived in: darker in the hollows, dust and mud toward the ground
 if(id>1.5&&id<11.5||id>17.5&&id<18.5||id>21.5){float k=fbn(vR.xy*5.+vR.z*3.);c*=.84+.3*k;float md=smoothstep(.42,.02,vR.y+.10*(k-.5))*(mt>.5?.35:.62);c=mix(c,vec3(.10,.072,.047)*(.7+.6*w),md);rg=mix(rg,.95,md);}}
`;
const FC=`float pRg=vM.z,pMt=vM.y;vec3 pC=diffuseColor.rgb;pattern(pC,pRg,pMt);if(uFx.y>0.){float dn=fbn(vR.xy*38.+vR.z*21.);if(dn<uFx.y)discard;if(dn<uFx.y+.05)pE+=3.;}diffuseColor.rgb=pC;`;
const FN=`{vec3 sx=dFdx(-vViewPosition),sy=dFdy(-vViewPosition);vec3 R1=cross(sy,normal),R2=cross(normal,sx);float dt=dot(sx,R1)*(gl_FrontFacing?1.:-1.);vec2 dh=vec2(dFdx(pH),dFdy(pH));float fw=length(fwidth(vR));dh*=clamp(.006/(fw+1e-5),0.,1.);vec3 g=sign(dt)*(dh.x*R1+dh.y*R2);vec3 q_=abs(dt)*normal-g;float ql=dot(q_,q_);if(ql>1e-18)normal=q_*inversesqrt(ql);}`;
const FE=`if(vM.x>11.5&&vM.x<12.5){
#if NUM_DIR_LIGHTS>0
vec3 px=dFdx(-vViewPosition),py=dFdy(-vViewPosition);float vx=dFdx(vE.w),vy=dFdy(vE.w),ux=dFdx(vE.z),uy=dFdy(vE.z);vec3 tg=px*uy-py*ux;float tl=length(tg);if(tl>1e-9){tg/=tl;vec3 H_=normalize(directionalLights[0].direction+normalize(vViewPosition));float sh=fbn(vec2(vE.z*40.,2.))-.5;float td=dot(normalize(tg+normal*sh*.35),H_);float sp=pow(max(0.,1.-td*td),36.)*max(0.,dot(normal,directionalLights[0].direction)*.8+.2);totalEmissiveRadiance+=(pC*.55+.035)*directionalLights[0].color*sp*.16;}
#endif
}
totalEmissiveRadiance+=(vM.x>14.5&&vM.x<15.5||vM.x>20.5&&vM.x<21.5?vC2:pC)*vM.w*(vM.x>14.5&&vM.x<15.5?pE:1.)*1.6+pC*(vM.x>16.5&&vM.x<17.5||vM.x>20.5&&vM.x<21.5?pE:0.);if(vM.x<1.5||vM.x>15.5&&vM.x<16.5)totalEmissiveRadiance+=pC*pE*1.4;if(uFx.y>0.)totalEmissiveRadiance+=uFxC*max(0.,pE-2.)*2.;totalEmissiveRadiance+=uFxC*uFx.x;float rm_=pow(1.-max(dot(normalize(vViewPosition),normal),0.),3.);totalEmissiveRadiance+=diffuseColor.rgb*(rm_*1.2+.62+.40*max(normal.y,0.))*uRimI+vec3(.010,.011,.014)*uRimI*(rm_*2.+.35);`;
export const timeC={value:0};export const rim={value:.22};
export function defaultFace(){return{uEye:new T.Vector4(.037,1.681,1,.1),uEye2:new T.Vector4(1,0,0,0),uLip:new T.Vector4(1.606,1,0,0),uBrow:new T.Vector4(1.699,1,1,.037),uPaint:new T.Vector4(0,1,0,0),uSkin2:new T.Vector4(.3,0,0,0),uFx:new T.Vector4(0,0,0,0),uIris:new T.Color(.25,.4,.6),uLipC:new T.Color(.6,.3,.28),uBrowC:new T.Color(.2,.12,.08),uPaintC:new T.Color(.6,.1,.1),uShadowC:new T.Color(.3,.15,.3),uFxC:new T.Color(1,1,1),uHead:new T.Vector3(1,1,0)}}
export function charMat(face=defaultFace(),side=T.FrontSide,rest=0){const m=new T.MeshStandardMaterial({vertexColors:true,roughness:.8,metalness:0,side});m.userData.u=face;if(rest)m.defines={...m.defines,REST:1};m.envMapIntensity=1.25;
 m.onBeforeCompile=s=>{for(const k in face)s.uniforms[k]={value:face[k]};s.uniforms.uTimeC=timeC;s.uniforms.uRimI=rim;
  s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\n'+VP).replace('#include <begin_vertex>','#include <begin_vertex>\n'+VB);
  s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nuniform float uRimI;').replace('#include <clipping_planes_pars_fragment>','#include <clipping_planes_pars_fragment>\n'+FP).replace('#include <alphatest_fragment>',FC+'\n#include <alphatest_fragment>').replace('#include <normal_fragment_maps>',FN).replace('#include <roughnessmap_fragment>','float roughnessFactor=clamp(pRg,.05,1.);').replace('#include <metalnessmap_fragment>','float metalnessFactor=clamp(pMt,0.,1.);').replace('#include <emissivemap_fragment>',FE)};
 m.customProgramCacheKey=()=>'char'+side+rest;return m}

// hair ribbons are lit by the shape of the head, so in the shadow map they sit a little inside it (no striped self shadow)
export const hairDepth=()=>{const m=new T.MeshDepthMaterial({depthPacking:T.RGBADepthPacking});m.onBeforeCompile=s=>{s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nattribute vec4 aM;attribute vec4 aE;').replace('#include <begin_vertex>','vec3 transformed=position;if(aM.x>11.5&&aM.x<12.5)transformed-=normal*(aE.x<0.?.030:.016);')};m.customProgramCacheKey=()=>'hairDepth';return m};
