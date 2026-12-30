# Building material maps -> assets/walls.webp (colour, 4x4 grid of 1024 px) and assets/wallsn.webp (normal xy + roughness, 512 px tiles)
import sys,os;sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from texlib import *
from PIL import Image,ImageDraw,ImageFilter
from multiprocessing import Pool
rnd=lambda n,s:np.random.default_rng(s).random(n).astype(np.float32)
one=np.ones((S,S),np.float32)
def rubble(nx,ny,seed,a,b,mo,gap=7,rn=22,wa=12):
    h,ix,jo,n=stones(nx,ny,.7,seed,1,1.35,gap,rn,5,wa);t=rnd(n,seed+1)[ix];u=rnd(n,seed+2)[ix];mi=fbm(40,5,seed+3);bg=fbm(9,4,seed+4);H=np.clip(h*(.86+.3*(mi-.5))-.12*sm(.6,.72,fbm(70,3,seed+5))*h,0,1);rgb=mix(a,b,np.clip(t*.7+.6*(mi-.5)+.15+.3*(bg-.5),0,1));rgb=rgb*(1+(u-.5)[...,None]*col((.16,.03,-.10)));rgb=mul(rgb,.55+.52*H**.6)
    m=mix(mo,tuple(min(255,c*1.25) for c in mo),fbm(80,3,seed+6));rgb=mix(rgb,m,np.clip(jo*1.15,0,1));H=np.maximum(H,jo*.16+.1*mi*jo);gr=sm(.54,.72,fbm(4,5,seed+7))*.28;rgb=mix(rgb,mul(mix((88,92,58),(120,118,80),mi),one),gr*(.4+.6*(1-h)));return mul(rgb,cavity(H,7,.9)),H,.9
def W0(): return rubble(7,11,201,(122,108,86),(188,170,138),(104,92,72))
def W1():# lime plaster, stained and hand trowelled
    f=fbm(3,6,211);g=fbm(24,4,212);sw=fbm(6,3,213,fy=14);H=f*.35+g*.3+sw*.35;rgb=mix((186,168,134),(226,212,180),np.clip(f*1.1+.4*(g-.5)-.05,0,1));dr=sm(.56,.8,fbm(26,4,214,fy=2))*.22;rgb=mix(rgb,(150,128,92),dr);ck=(1-sm(0,.012,np.abs(fbm(4,6,215)-.5)))*sm(.52,.64,fbm(3,3,216));rgb=rgb*(1-ck*.22)[...,None];h,ix,jo,n=stones(9,14,.7,217,1,1.35,6,16);pm=sm(.70,.735,fbm(4,5,218)+.04*(g-.5));st=mul(mix((124,106,82),(172,152,120),rnd(n,219)[ix]),.55+.5*h);st=mix(st,(110,96,74),jo);rgb=mix(rgb,st,pm);return rgb,np.clip(H*(1-pm)*.5+.5*(1-pm)+pm*h*.45,0,1),.94
def wood(seed,fx,fy,a,b,kn=5):# grain runs along Y
    w=(fbm(3,3,seed,fy=2)-.5)*60;r=np.random.default_rng(seed)
    for i in range(kn):
        x,y=r.random(2)*S;dx=(X-x+S/2)%S-S/2;dy=(Y-y+S/2)%S-S/2;w=w+np.sign(dx)*26*np.exp(-(dx/34)**2-(dy/70)**2)
    g=np.zeros((S,S),np.float32)
    for f,k in((fx,.5),(fx*3,.3),(fx*8,.2)): n=noise(min(f,340),seed+f,fy);g+=k*warp(n,w,0*w)
    fi=noise(300,seed+77,6);H=np.clip(g*.8+fi*.25,0,1);return mix(a,b,np.clip((H-.5)*2.1+.5,0,1)),H
def W2():# dark oak beams, checked with cracks
    rgb,H=wood(221,14,2,(54,38,26),(120,90,60));ck=sm(.74,.80,warp(noise(90,225,4),(fbm(3,3,226)-.5)*50,0*X))*sm(.45,.6,fbm(5,3,227));rgb=rgb*(1-.62*ck)[...,None];wt=sm(.5,.8,fbm(4,5,228))*.35;return mix(rgb,(128,116,100),wt),np.clip(H-.5*ck,0,1),.86
def planks(n,seed,a,b,gap=5,nail=True):
    rgb,H=wood(seed,18,2,a,b,8);w=S/n;k=(X//w).astype(int);r=np.random.default_rng(seed);off=(r.random(n)*S)[k];f=(X%w);yy=((Y+off)%S).astype(int);rgb=rgb[yy,X.astype(int)];H=H[yy,X.astype(int)];rgb=mul(rgb,.74+.5*r.random(n)[k]);e=np.minimum(f,w-f);j=1-sm(gap*.4,gap*1.4,e+3*(fbm(60,2,seed+4)-.5));rgb=rgb*(1-.8*j)[...,None];H=np.clip(.25+.55*H,0,1)*(1-j)+.15*np.clip(e/14,0,1)*(1-j)
    if nail:
        for yc in(S*.12,S*.62):
            d=np.hypot(np.minimum(np.abs(f-w*.25),np.abs(f-w*.75)),Y-yc);rgb=rgb*(1-.6*(1-sm(4,7,d)))[...,None]
    return rgb,H
def W3(): r,h=planks(7,231,(84,62,42),(150,118,82));return r,h,.85
def W4():# thatch: layered straw courses
    n=4;t=(Y/S*n)%1;b=mix((74,58,34),(120,98,60),fbm(60,3,241));rgb,h=strands(30000,62,3.2,[(158,138,98),(138,118,82),(176,156,114),(118,102,74),(146,134,106),(104,92,70)],242,ang=np.pi/2,sp=.16,base=b,taper=False);ed=sm(0,.10,(t+.05*(fbm(40,2,243)-.5))%1);ls=.62+.5*t;rgb=mul(rgb,(ls*.55+.5)*(.5+.5*ed));gr=sm(.5,.72,fbm(4,5,244));rgb=mix(rgb,mul(mix((92,90,62),(120,116,84),h),one),gr*.45);return rgb,np.clip(h*.4+t*.5*ed,0,1),.97
def tiles(nx,ny,seed,a,b,round_=0,gap=4,skew=.25,moss=.4):
    y=Y/S*ny;j=np.floor(y).astype(int);fy=y-j;r=np.random.default_rng(seed);x=X/S*nx+.5*(j%2)+(r.random(ny)-.5)[j]*.2+.02*(fbm(20,2,seed+1)-.5);i=np.floor(x).astype(int)%nx;fx=x-np.floor(x);k=j*nx+i;n=nx*ny;t=r.random(n)[k];u=r.random(n)[k];lo=(r.random(n)*.14)[k];ty=fy+lo-.07;W=S/nx;ex=np.minimum(fx,1-fx)*W;jo=1-sm(gap*.4,gap*1.2,ex);lip=sm(0,.09,ty)*(1-sm(.93,1.0,ty));H=(.25+.65*ty)*(1-jo)
    if round_: H=H*(.45+.55*np.sin(np.pi*fx)**.7)
    H=np.clip(H+(u-.5)*.16*(fx-.5)*2*skew,0,1)*(.35+.65*lip);g=fbm(50,4,seed+3);rgb=mix(a,b,np.clip(t*.8+.5*(g-.5)+.1,0,1));rgb=mul(rgb,(.50+.5*lip)*(1-.6*jo)*(.76+.32*ty));mo=sm(.52,.7,fbm(4,5,seed+4))*moss;rgb=mix(rgb,mul(mix((74,80,46),(112,112,70),g),one),mo*(1-.5*ty));return rgb,H
def W5():
    gr=noise(260,251,8);r,h=tiles(9,8,252,(74,62,52),(142,122,100),0,5,.6,.35);return mul(r,.78+.42*gr),np.clip(h+.10*(gr-.5),0,1),.9
def W6(): r,h=tiles(12,8,261,(118,58,38),(186,106,72),1,3,.2,.32);return r,h,.82
def W7():# dressed stone blocks
    ny=8;y=Y/S*ny+.04*(fbm(6,3,271)-.5);j=np.floor(y).astype(int)%ny;fy=y-np.floor(y);r=np.random.default_rng(272);nx=4;x=X/S*nx+(r.random(ny))[j]+.02*(fbm(8,3,273)-.5);i=np.floor(x).astype(int)%nx;fx=x-np.floor(x);k=j*nx+i;sp=(r.random(32)<.4)[k];fx2=np.where(sp,(fx*2)%1,fx);W=S/nx*np.where(sp,.5,1);e=np.minimum(np.minimum(fx2,1-fx2)*W,np.minimum(fy,1-fy)*S/ny)+5*(fbm(50,3,274)-.5);d=np.clip((e-3)/12,0,1);d=np.sqrt(1-(1-d)**2);t=r.random(64)[k*2+np.where(sp,(fx*2).astype(int),0)];g=fbm(36,5,275);H=np.clip(d*(.7+.22*t+.4*(g-.5)),0,1);rgb=mix((116,110,100),(180,172,154),np.clip(t*.55+.7*(g-.5)+.25,0,1));rgb=mix((98,90,78),rgb,sm(0,.35,d));st=sm(.52,.8,fbm(16,5,276,fy=3))*.35;rgb=mix(rgb,(92,90,76),st);return rgb,H,.88
def W8():# leaded window with frame (not tiled)
    im=Image.new('RGB',(S,S),(0,0,0));d=ImageDraw.Draw(im);hi=Image.new('L',(S,S),90);dh=ImageDraw.Draw(hi);r=np.random.default_rng(281);n=8;q=S/n
    for a in range(-1,n+1):
        for b in range(-1,2*n+1):
            cx=(a+.5*(b%2)+.25)*q;cy=(b*.5+.25)*q;c=np.array((196,160,96))*(.55+.6*r.random())+r.normal(0,8,3);P=[(cx,cy-q*.5),(cx+q*.5,cy),(cx,cy+q*.5),(cx-q*.5,cy)];d.polygon(P,fill=tuple(int(np.clip(v,0,255)) for v in c));d.line(P+[P[0]],fill=(34,30,26),width=11);dh.line(P+[P[0]],fill=150,width=11)
    f=70
    for box in((0,0,S,f),(0,S-f,S,S),(0,0,f,S),(S-f,0,S,S),(S/2-f*.42,0,S/2+f*.42,S),(0,S*.5-f*.3,S,S*.5+f*.3)): d.rectangle(box,fill=(66,46,30));dh.rectangle(box,fill=235)
    a=np.asarray(im.filter(ImageFilter.GaussianBlur(1.5)),np.float32);H=np.asarray(hi.filter(ImageFilter.GaussianBlur(3)),np.float32)/255;w,_=wood(285,12,2,(48,33,22),(106,78,52));m=(H>.75)[...,None];a=np.where(m,w,a*(.75+.45*fbm(6,4,286))[...,None]);return a,H,.3
def W9():# wattle: woven hazel rods
    ny=26;nx=6;y=Y/S*ny;j=np.floor(y).astype(int);fy=y-j;ph=X/S*nx*np.pi+(j%2)*np.pi;z=.5+.5*np.sin(ph);r=np.random.default_rng(291);t=r.random(ny)[j];ro=np.sqrt(np.clip(1-(fy*2-1)**2,0,1));H=ro*(.35+.6*z);g=noise(12,292,220);sx=np.abs(((X/S*nx+.0)%1)-.5);st=1-sm(.05,.09,sx);sh=np.sqrt(np.clip(1-(sx/.08)**2,0,1))*.62;m=(sh>H)*st;H=np.where(m>0,sh,H);rgb=mix((92,70,46),(156,128,90),np.clip(t*.6+.5*(g-.2),0,1));rgb=np.where(m[...,None]>0,rgb*.8,rgb);return mul(rgb,.2+.95*H),H,.9
def W10():# rug
    a=np.zeros((S,S,3),np.float32);u=np.abs(X/S*2-1);v=np.abs(Y/S*2-1);a[:]=(126,34,30);m=np.maximum(u,v);a[(m>.80)]=(38,44,66);a[(m>.83)&(m<.86)]=(206,170,96);a[(m>.93)&(m<.96)]=(206,170,96);di=np.abs((u*4)%1-.5)+np.abs((v*4)%1-.5);k=(m<.78);a[k&(np.abs(di-.42)<.05)]=(206,170,96);a[k&(di<.2)]=(44,62,84);c=u+v;a[(np.abs(c-.62)<.035)&k]=(220,196,140);a[(c<.3)&k]=(44,62,84);a[(c<.18)&k]=(206,170,96);we=.8+.2*np.sin(X*np.pi/2.5)*np.sin(Y*np.pi/2.5);a=mul(a,we*(.8+.35*fbm(8,5,301)));return a,we*.5,.98
def W11(): return rubble(5,8,311,(104,100,94),(170,164,152),(80,76,66),5,30,18)
def W12():# bark: deep vertical plates
    w1=(fbm(6,4,321)-.5)*70;p=jit(16,5,.9,322);d1,d2,ix,P=cells(p,1,.22,w1,0*X);e=edge(d1,d2);r=np.clip(e/20,0,1)**.6;g=fbm(20,5,323,fy=5);H=np.clip(r*(.6+.5*(g-.3)),0,1);rgb=mix((54,44,35),(134,118,98),np.clip(H*1.1+.3*(g-.5),0,1));mo=sm(.55,.72,fbm(4,5,324))*.5;return mix(rgb,mul(mix((66,78,38),(108,118,64),g),one),mo*(.4+.6*H)),H,.96
def W13():# plain woven cloth, tinted per object
    we=.5+.25*np.sin(X*np.pi/4)+.25*np.sin(Y*np.pi/4);f=fbm(5,5,331);fo=fbm(3,3,332,fy=1);rgb=mix((176,172,164),(236,232,224),np.clip(.3*we+.5*f+.4*(fo-.3),0,1));return rgb,np.clip(we*.25+fo*.7,0,1),.95
def W14():# loose hay
    rgb,h=strands(17000,70,4,[(176,148,88),(150,124,72),(196,170,110),(130,108,64)],341,sp=9,base=mix((70,54,30),(92,74,42),fbm(20,3,342)),taper=False);return rgb,h,.98
def W15():# worn stone floor slabs
    h,ix,jo,n=stones(4,4,.45,351,1,1,5,10,5,10,.5);t=rnd(n,352)[ix];g=fbm(30,5,353);H=np.clip(h*(.8+.25*(g-.5)),0,1);rgb=mix((112,102,88),(162,150,130),np.clip(t*.7+.6*(g-.5)+.15,0,1));rgb=mix(rgb,(66,56,44),np.clip(jo*1.1,0,1));return rgb,H,.8
def go(i): r,h,ro=globals()['W%d'%i]();K={0:7,1:2.2,2:4,3:4,4:5,5:6,6:7,7:6,8:3,9:6,10:1.5,11:8,12:8,13:2,14:4,15:4}[i];n=normal(gaussian_filter(h,1,mode='wrap'),K*S/1024*1.0);n=n*255;n[...,2]=np.clip(255*(ro+(.5-h)*.12),0,255);return np.clip(r,0,255).astype(np.uint8),np.clip(n,0,255).astype(np.uint8)
if __name__=='__main__':
    with Pool(4) as p: L=p.map(go,range(16),chunksize=1)
    A=np.zeros((S*4,S*4,3),np.uint8);N=A.copy()
    for i,(r,n) in enumerate(L): y,x=i//4*S,i%4*S;A[y:y+S,x:x+S]=r;N[y:y+S,x:x+S]=n
    R=os.path.join(os.path.dirname(os.path.abspath(__file__)),'../assets/');Image.fromarray(A).save(R+'walls.webp',quality=80,method=6);Image.fromarray(N).resize((S*2,S*2),Image.LANCZOS).save(R+'wallsn.webp',quality=88,method=6);Image.fromarray(A).resize((1600,1600),Image.LANCZOS).save('/tmp/walls.png');print(os.path.getsize(R+'walls.webp'),os.path.getsize(R+'wallsn.webp'))
