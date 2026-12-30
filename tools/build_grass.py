# Meadow grass cards -> assets/grass.webp (4 tiles side by side: meadow, seeding, short with clover, tall and dry), RGBA.
# Colours are relative (0.5 = the colour the meadow has at that spot), so the grass always matches the ground under it.
import os,numpy as np
from PIL import Image,ImageDraw,ImageFilter
N=512;K=3;S=N*K
def blade(d,x,a,L,w,c,bend,hook=0,seg=12):
    # grows from the bottom edge, thins to a point and bends over under its own weight; the two halves catch light differently
    P=[];px,py=x,S*1.0;an=a
    for i in range(seg+1):
        P.append((px,py));t=i/seg;an+=bend/seg*(.35+1.5*t)+hook*max(0,t-.6)/seg;px+=np.sin(an)*L/seg;py-=np.cos(an)*L/seg
    up=[];dn=[];md=[]
    for i,(x_,y_) in enumerate(P):
        t=i/seg;q=w*(1-t**2.2)*(.75+.5*min(1,t*3))+.35*K;j=min(i,seg-1);dx,dy=P[j+1][0]-P[j][0],P[j+1][1]-P[j][1];l=np.hypot(dx,dy) or 1;nx,ny=-dy/l,dx/l;up.append((x_+nx*q,y_+ny*q));dn.append((x_-nx*q,y_-ny*q));md.append((x_,y_))
    for i in range(seg):
        t=i/seg;k=.52+.55*t**.8
        h=lambda m:tuple(int(np.clip(v*k*m*255,0,255)) for v in c)+(255,)
        d.polygon([up[i],up[i+1],md[i+1],md[i]],fill=h(1.10));d.polygon([md[i],md[i+1],dn[i+1],dn[i]],fill=h(.86))
    return P
GR=[(.47,.52,.44),(.52,.54,.46),(.43,.48,.42),(.56,.55,.44),(.40,.46,.40)];DRY=[(.78,.66,.50),(.70,.60,.46),(.84,.73,.58)]
def tuft(seed,n,h0,h1,w,lean,bend,dry,seeds=0,clover=0):
    r=np.random.default_rng(seed);im=Image.new('RGBA',(S,S),(0,0,0,0));d=ImageDraw.Draw(im)
    def cl(m):
        for _ in range(m):
            x=S*(.08+.84*r.random());y=S-S*(.05+.20*r.random());z=S*(.018+.012*r.random());k=.72+.5*r.random();d.line([(x,S),(x,y)],fill=(90,100,84,255),width=K)
            for j in range(3):
                a=j*2.09+r.random();cx,cy=x+np.cos(a)*z*.8,y+np.sin(a)*z*.5;c=tuple(int(v*k*255) for v in (.40,.50,.42))+(255,);d.ellipse([cx-z*.8,cy-z*.55,cx+z*.8,cy+z*.55],fill=c)
    cl(clover//2)
    for i in range(n):
        f=i/n;x=S*(.5+(r.random()-.5)*.80);o=(x/S-.5)*2;L=S*(h0+(h1-h0)*r.random()**1.3)*(1-.28*o*o);a=o*lean*.6+r.normal(0,lean*.5);s=np.sign(a+r.normal(0,.12)) or 1
        c=np.array(DRY[r.integers(3)] if r.random()<dry else GR[r.integers(5)])*(.72+.42*f)*(.9+.2*r.random());blade(d,x,a,L,w*K*(.7+.6*r.random()),c,s*bend*(.3+r.random()),s*r.random()*1.2)
    for i in range(seeds):
        x=S*(.5+(r.random()-.5)*.6);a=r.normal(0,.10);L=S*(.70+.22*r.random());c=np.array((.70,.62,.48))*(.85+.3*r.random());P=blade(d,x,a,L,.9*K,c,r.normal(0,.35))
        for j in range(26):
            t=.72+.28*j/26;q=t*12;i0=min(11,int(q));u=q-i0;px=P[i0][0]*(1-u)+P[i0+1][0]*u;py=P[i0][1]*(1-u)+P[i0+1][1]*u;b=a+(-1)**j*.55+r.normal(0,.15);l=K*(9-6*(t-.72)/.28);kk=.8+.4*r.random();d.line([(px,py),(px+np.sin(b)*l,py-np.cos(b)*l)],fill=tuple(int(np.clip(v*kk*255,0,255)) for v in c)+(255,),width=int(K*1.7))
    cl(clover-clover//2);return im
T=[tuft(1,120,.34,.80,2.6,.30,.75,.07),tuft(2,90,.30,.72,2.4,.28,.65,.16,seeds=9),tuft(3,130,.18,.50,2.8,.45,.9,.05,clover=46),tuft(4,84,.45,.95,3.2,.24,1.0,.30,seeds=4)]
A=Image.new('RGBA',(N*4,N))
for i,t in enumerate(T):
    t=t.resize((N,N),Image.LANCZOS);a=np.asarray(t).astype(np.float32);al=a[...,3:]/255;w=np.asarray(t.filter(ImageFilter.GaussianBlur(10))).astype(np.float32);avg=a[...,:3][a[...,3]>200].mean(0);rgb=np.where(al>.02,a[...,:3],avg);rgb=rgb*al+avg*(1-al) if False else rgb
    o=np.dstack([rgb,a[...,3]]);o[:,:3,3]=0;o[:,-3:,3]=0;o[:2,:,3]=0;A.paste(Image.fromarray(o.clip(0,255).astype(np.uint8),'RGBA'),(i*N,0));print(i,round(float(al.mean()),2),avg/255)
R=os.path.join(os.path.dirname(os.path.abspath(__file__)),'../assets/');A.save(R+'grass.webp',quality=82,alpha_quality=80,exact=True,method=6);b=Image.new('RGB',A.size,(60,70,50));b.paste(A,(0,0),A);b.save('/tmp/s/grass.png');print(os.path.getsize(R+'grass.webp'))
