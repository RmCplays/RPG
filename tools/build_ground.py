# Procedural tileable stylised ground textures -> 512x(512*8) strip (rgb + height in alpha)
import numpy as np
from PIL import Image,ImageDraw,ImageFilter
S=512;rg=np.random.default_rng(7)
def noise(f,seed):
    r=np.random.default_rng(seed);g=r.random((f,f));x=np.arange(S)*f/S;i=np.floor(x).astype(int);t=x-i;t=t*t*t*(t*(t*6-15)+10);a=i%f;b=(i+1)%f
    gx=lambda gg:gg[:,a]*(1-t)+gg[:,b]*t
    r0=gx(g[a]);r1=gx(g[b]);return r0*(1-t[:,None])+r1*t[:,None]
def fbm(f,o,seed,p=.5):
    s=0;a=1;n=0
    for i in range(o): s=s+a*noise(f*2**i,seed+i);n+=a;a*=p
    return s/n
def vor(n,seed,jit=1):
    r=np.random.default_rng(seed);k=int(np.sqrt(n));c=np.stack(np.meshgrid(np.arange(k),np.arange(k)),-1).reshape(-1,2)+.5+(r.random((k*k,2))-.5)*jit*.85
    c[:,0]+=.5*(np.floor(c[:,1])%2);c=c/k*S;Y,X=np.mgrid[0:S,0:S];d1=np.full((S,S),1e9);d2=d1.copy();idx=np.zeros((S,S),int)
    for j,(cx,cy) in enumerate(c):
        dx=np.abs(X-cx%S);dx=np.minimum(dx,S-dx);dy=np.abs(Y-cy%S);dy=np.minimum(dy,S-dy);d=np.hypot(dx,dy)
        m=d<d1;d2=np.where(m,d1,np.minimum(d2,d));idx=np.where(m,j,idx);d1=np.where(m,d,d1)
    return d1,d2,idx,len(c)
def mix(a,b,t): return np.array(a)[None,None]*(1-t[...,None])+np.array(b)[None,None]*t[...,None]
def pack(rgb,h): return Image.fromarray(np.dstack([np.clip(rgb,0,255),np.clip(h*255,1,255)]).astype(np.uint8),'RGBA')
def strokes(base,cols,n,L,w,seed,vert=True):
    r=np.random.default_rng(seed);K=2;im=Image.fromarray(np.clip(base,0,255).astype(np.uint8)).resize((S*K,S*K));hi=Image.new('L',im.size,60);d=ImageDraw.Draw(im);dh=ImageDraw.Draw(hi)
    for i in range(n):
        x,y=r.random(2)*S*K;a=(r.normal(-np.pi/2,.75) if vert else r.random()*6.28);l=L*K*(.5+r.random());c=np.array(cols[r.integers(len(cols))],float)*(.8+.3*i/n+.12*r.random());c=tuple(int(min(255,v)) for v in c);ex,ey=x+np.cos(a)*l,y+np.sin(a)*l;p=(np.cos(a+1.57)*w*K/2,np.sin(a+1.57)*w*K/2);h=int(80+150*i/n+20*r.random())
        for ox in(-S*K,0,S*K):
            for oy in(-S*K,0,S*K):
                if -60*K<x+ox<S*K+60*K and -60*K<y+oy<S*K+60*K:
                    P=[(x+ox-p[0],y+oy-p[1]),(x+ox+p[0],y+oy+p[1]),(ex+ox,ey+oy)];d.polygon(P,fill=c);dh.polygon(P,fill=h)
    return np.array(im.resize((S,S),Image.LANCZOS),float),np.array(hi.resize((S,S),Image.LANCZOS),float)/255
L=[]
b=mix((92,112,48),(120,138,62),fbm(4,4,1));g,h=strokes(b,[(108,136,54),(126,152,62),(92,122,48),(142,162,74),(84,112,46)],15000,15,3.2,2);n=fbm(3,3,5)[...,None];L.append(pack(g*(.86+.28*n),h))
f=fbm(6,6,11);d1,d2,ix,N=vor(400,12);pe=np.clip(1-d1/(6+8*np.random.default_rng(1).random(N)[ix]),0,1)*(np.random.default_rng(2).random(N)[ix]>.55);rgb=mix((112,84,56),(150,118,82),f);rgb=rgb*(1-pe[...,None]*.6)+np.array((168,152,130))*pe[...,None]*.6;L.append(pack(rgb*(.9+.2*fbm(24,3,13))[...,None],f*.55+pe*.4))
yy=np.arange(S)[:,None]/S*2*np.pi*10;rp=.5+.5*np.sin(yy+3.2*(fbm(4,3,21)*2-1)*2);rgb=mix((206,176,122),(232,206,154),.6*rp+.4*fbm(16,4,22));L.append(pack(rgb,.3+.4*rp))
s=fbm(5,5,31);rgb=mix((214,224,238),(250,252,255),s);sp=(np.random.default_rng(3).random((S,S))>.9985)*30;L.append(pack(rgb+sp[...,None],s))
d1,d2,ix,N=vor(36,41);r1=fbm(5,6,42);cr=np.clip((d2-d1)/16,0,1)**.5;tone=np.random.default_rng(4).random(N)[ix];h=cr*(.55+.25*tone)+.25*r1;rgb=mix((92,90,88),(158,154,146),np.clip(.25*tone+.75*r1,0,1));rgb=rgb*(.55+.45*cr)[...,None];L.append(pack(rgb,h))
v=fbm(7,6,51);cr=np.abs(fbm(6,5,55)*2-1);cr=np.clip(1-cr*7,0,1)*(v>.45);rgb=mix((44,40,40),(84,76,72),v);rgb=rgb*(1-cr[...,None]*.5)+np.array((120,60,30))*cr[...,None]*.25;L.append(pack(rgb,v*.8))
d1,d2,ix,N=vor(144,61,.75);e=np.clip((d2-d1)/11,0,1);dome=e**.45;tone=np.random.default_rng(6).random(N)[ix];rgb=mix((126,118,108),(176,168,154),np.clip(tone*.8+.35*fbm(12,4,62)-.1,0,1));rgb=rgb*(.35+.65*dome)[...,None]*(.92+.16*fbm(30,2,63))[...,None];mo=np.clip((1-e)*1.4-.4,0,1)*(fbm(4,3,64)>.5);rgb=rgb*(1-mo[...,None]*.4)+np.array((86,98,52))*mo[...,None]*.4;L.append(pack(rgb,dome*.9))
x=np.arange(S)[None,:]/S*2*np.pi*6;fr=.5+.5*np.cos(x+.5*(fbm(5,3,71)*2-1));rgb=mix((78,54,36),(132,98,64),.65*fr+.35*fbm(14,4,72));L.append(pack(rgb,fr*.8))
im=Image.new('RGBA',(S,S*8))
for i,t in enumerate(L): im.paste(t,(0,i*S))
im.save('/home/user/rpg/assets/ground.webp',quality=82,alpha_quality=70,exact=True)
p=Image.new('RGB',(S*4,S*2))
for i,t in enumerate(L): p.paste(t.convert('RGB'),((i%4)*S,(i//4)*S))
p.resize((1024,512)).save('/tmp/ground.png')
