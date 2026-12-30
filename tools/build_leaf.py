# Foliage atlas -> assets/leaf.webp (2x2: broadleaf spray, small-leaf spray, conifer branch, broad herb leaves), RGBA
import os,numpy as np
from PIL import Image,ImageDraw,ImageFilter
N=512;K=4;A=Image.new('RGBA',(N*2,N*2))
def leaf(d,x,y,a,L,w,c,seg=7,rib=True):
    up=[];dn=[]
    for i in range(seg+1):
        t=i/seg;q=w*np.sin(np.pi*min(1,t*.93+.05))**.8*(1-.25*t);cx=x+np.cos(a)*L*t;cy=y+np.sin(a)*L*t;nx,ny=-np.sin(a),np.cos(a);up.append((cx+nx*q,cy+ny*q));dn.append((cx-nx*q,cy-ny*q))
    e=(x+np.cos(a)*L,y+np.sin(a)*L);h=lambda k:tuple(int(np.clip(v*k,0,255)) for v in c)+(255,)
    d.polygon(up+dn[::-1],fill=h(1.06));d.polygon([(x,y)]+up+[e],fill=h(.86))
    if rib: d.line([(x,y),e],fill=h(1.3),width=max(1,int(K*.8)))
def spray(seed,n,L,w,cols,tw,spread,lo=.05):
    r=np.random.default_rng(seed);im=Image.new('RGBA',(N*K,N*K),(0,0,0,0));d=ImageDraw.Draw(im);S=N*K;c=S/2;tips=[]
    for b in range(tw):# twigs radiate from the centre
        a=b/tw*6.283+r.normal(0,.25);x,y=c,c;R=S*.42*(.75+.3*r.random());P=[(x,y)]
        for i in range(8): a+=r.normal(0,.16);x+=np.cos(a)*R/8;y+=np.sin(a)*R/8;P.append((x,y));tips.append((x,y,a,(i+1)/8))
        d.line(P,fill=(72,56,38,255),width=int(K*2.2))
    L_=[]
    for i in range(n):
        x,y,a,t=tips[r.integers(len(tips))];L_.append((r.random()+.25*t,x+r.normal(0,S*.012),y+r.normal(0,S*.012),a+r.choice([-1,1])*r.uniform(.25,spread)))
    L_.sort()
    for i,(q,x,y,a) in enumerate(L_):
        f=i/len(L_);k=.58+.5*f;col=np.array(cols[r.integers(len(cols))])*k*(.92+.16*r.random());l=L*K*(.7+.5*r.random());ex,ey=x+np.cos(a)*l,y+np.sin(a)*l
        if min(ex,ey)<S*.01 or max(ex,ey)>S*.99: continue
        leaf(d,x,y,a,l,w*K*(.8+.4*r.random()),col)
    return im
def pine(seed):
    r=np.random.default_rng(seed);S=N*K;im=Image.new('RGBA',(S,S),(0,0,0,0));d=ImageDraw.Draw(im);G=[(58,82,48),(70,96,56),(48,70,42),(84,108,64)]
    def twig(x,y,a,L,lv):
        n=int(L/(K*2.6));P=[]
        for i in range(n):
            t=i/n;px=x+np.cos(a)*L*t;py=y+np.sin(a)*L*t+L*.10*t*t;P.append((px,py))
        d.line(P,fill=(74,56,38,255),width=int(K*(3 if lv==0 else 1.6)))
        if lv==0:
            for i in range(13):
                for s in(-1,1): t=.04+.9*i/13;twig(x+np.cos(a)*L*t,y+np.sin(a)*L*t+L*.10*t*t,a+s*(.95-.35*t),L*.46*(1-t*.72),1)
        for i,(px,py) in enumerate(P):
            t=i/n
            for s in(-1,1):
                l=K*(17 if lv else 14)*(1-.4*t)*(.8+.4*r.random());b=a+s*(.75+r.normal(0,.16));k=.62+.5*r.random();c=np.array(G[r.integers(4)])*k;d.line([(px,py),(px+np.cos(b)*l,py+np.sin(b)*l)],fill=tuple(int(v) for v in c)+(255,),width=int(K*2.3))
    twig(S*.03,S*.46,0,S*.93,0);return im
def herb(seed):
    r=np.random.default_rng(seed);S=N*K;im=Image.new('RGBA',(S,S),(0,0,0,0));d=ImageDraw.Draw(im)
    for i in range(46):
        a=-np.pi/2+r.normal(0,.62);x=S*.5+r.normal(0,S*.10);l=S*(.32+.55*r.random())*(1-.25*abs(a+np.pi/2));l=min(l,S*.9);k=.55+.55*i/46;c=np.array([(92,118,56),(110,132,64),(80,104,50)][r.integers(3)])*k;P=[(x+np.cos(a)*l*t+np.sign(np.cos(a))*S*.10*t*t,S*.995-np.abs(np.sin(a))*l*t+S*.06*t*t) for t in np.linspace(0,1,9)];d.line(P,fill=tuple(int(v*.8) for v in c)+(255,),width=int(K*1.8))
        for j in range(2,9):
            for s in(-1,1): leaf(d,*P[j],a+s*(.9+r.normal(0,.2)),K*(34-2*j)*(.8+.4*r.random()),K*8,c*(.9+.25*r.random()))
    return im
T=[spray(1,430,46,11.5,[(92,112,48),(106,126,54),(80,100,44),(118,132,62),(98,108,44)],13,1.15),spray(2,620,30,8,[(110,128,58),(124,142,66),(96,114,50),(138,148,74)],14,1.2),pine(3),herb(4)]
for i,t in enumerate(T):
    t=t.resize((N,N),Image.LANCZOS);a=np.asarray(t).astype(np.float32);al=a[...,3:]/255;bg=np.asarray(t.filter(ImageFilter.GaussianBlur(14))).astype(np.float32);avg=a[...,:3][a[...,3]>200].mean(0);rgb=a[...,:3]*np.minimum(1,al*1.0)+avg*(1-al);o=np.dstack([rgb,a[...,3]]).clip(0,255).astype(np.uint8);A.paste(Image.fromarray(o,'RGBA'),((i%2)*N,(i//2)*N));print(i,round(al.mean(),2),avg)
R=os.path.join(os.path.dirname(os.path.abspath(__file__)),'../assets/');A.save(R+'leaf.webp',quality=84,alpha_quality=80,exact=True,method=6);b=Image.new('RGB',A.size,(150,170,190));b.paste(A,(0,0),A);b.save('/tmp/leaf.png');print(os.path.getsize(R+'leaf.webp'))
