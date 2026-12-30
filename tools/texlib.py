# Tileable procedural material maps (numpy). Every map is S x S and wraps on both axes.
import numpy as np
from scipy.spatial import cKDTree
from scipy.ndimage import gaussian_filter,map_coordinates
S=1024
Y,X=np.mgrid[0:S,0:S].astype(np.float32)
def noise(fx,seed,fy=None):
    fy=fy or fx;g=np.random.default_rng(seed).random((fy,fx)).astype(np.float32)
    def ax(n,f):
        x=np.arange(S)*f/S;i=np.floor(x).astype(int);t=x-i;t=t*t*t*(t*(t*6-15)+10);return i%f,(i+1)%f,t.astype(np.float32)
    a,b,t=ax(S,fx);c,d,u=ax(S,fy);r0=g[c][:,a]*(1-t)+g[c][:,b]*t;r1=g[d][:,a]*(1-t)+g[d][:,b]*t;return r0*(1-u[:,None])+r1*u[:,None]
def fbm(fx,o,seed,p=.5,fy=None):
    s=0;a=1;n=0;fy=fy or fx
    for i in range(o):
        if fx*2**i>S//2 and i: break
        s=s+a*noise(fx*2**i,seed+i*7,fy*2**i);n+=a;a*=p
    return s/n
def sm(a,b,x): t=np.clip((x-a)/(b-a),0,1);return t*t*(3-2*t)
def warp(m,dx,dy): return map_coordinates(m,[(Y+dy)%S,(X+dx)%S],order=1,mode='wrap')
def col(c): return np.array(c,np.float32)[None,None]
def mix(a,b,t):
    a=col(a) if np.ndim(a)==1 or isinstance(a,tuple) else a;b=col(b) if isinstance(b,tuple) else b;t=t[...,None] if np.ndim(t)==2 else t;return a*(1-t)+b*t
def mul(rgb,m): return rgb*m[...,None]
def cells(pts,sx=1,sy=1,wx=0,wy=0,k=2):
    # pts in pixels; anisotropic metric (sx,sy); domain warp arrays; returns d1,d2,index
    P=np.concatenate([pts+np.array([i*S,j*S]) for i in(-1,0,1) for j in(-1,0,1)]);n=len(pts);m=(P[:,0]>-200)&(P[:,0]<S+200)&(P[:,1]>-200)&(P[:,1]<S+200);ix=np.arange(len(P))%n;P=P[m];ix=ix[m]
    t=cKDTree(P*[sx,sy]);q=np.stack([(X+wx)*sx,(Y+wy)*sy],-1).reshape(-1,2);d,i=t.query(q,k=k,workers=-1);return[d[:,j].reshape(S,S).astype(np.float32) for j in range(k)]+[ix[i[:,0]].reshape(S,S),P[i[:,0]].reshape(S,S,2)]
def jit(nx,ny,j,seed,off=.5):
    r=np.random.default_rng(seed);p=np.stack(np.meshgrid(np.arange(nx),np.arange(ny)),-1).astype(float);p[...,0]+=off*(np.arange(ny)%2)[:,None];p+=.5+(r.random(p.shape)-.5)*j;p[...,0]*=S/nx;p[...,1]*=S/ny;return p.reshape(-1,2)%S
def edge(d1,d2): return d2-d1
def stones(nx,ny,j,seed,sx=1,sy=1,gap=6,rnd=14,wf=5,wa=10,off=.5):
    # rounded irregular stones: returns height 0..1, cell id, mortar mask (1 = joint)
    w1=(fbm(wf,3,seed+90)-.5)*2*wa;w2=(fbm(wf,3,seed+91)-.5)*2*wa;f1=(fbm(28,2,seed+92)-.5)*8;f2=(fbm(28,2,seed+93)-.5)*8
    p=jit(nx,ny,j,seed,off);d1,d2,ix,P=cells(p,sx,sy,w1+f1,w2+f2);e=edge(d1,d2);r=np.random.default_rng(seed+5);n=len(p)
    dome=np.clip((e-gap)/rnd,0,1);dome=np.sqrt(1-(1-dome)**2);jo=1-sm(gap*.5,gap*1.5,e)
    tx=(r.random(n)-.5)[ix];ty=(r.random(n)-.5)[ix];lv=r.random(n)[ix];cx=(X+w1+f1-P[...,0])/S*nx;cy=(Y+w2+f2-P[...,1])/S*ny
    h=dome*(.62+.22*lv+.35*(tx*cx+ty*cy));return np.clip(h,0,1),ix,jo,n
def normal(h,s):
    gx=(np.roll(h,-1,1)-np.roll(h,1,1))*s;gy=(np.roll(h,-1,0)-np.roll(h,1,0))*s;l=np.sqrt(gx*gx+gy*gy+1);return np.stack([-gx/l*.5+.5,gy/l*.5+.5,1/l*.5+.5],-1)
def cavity(h,r,k): return np.clip(1+(h-gaussian_filter(h,r,mode='wrap'))*k,.35,1.35)
def strands(n,L,w,cols,seed,ang=-np.pi/2,sp=.6,base=None,taper=True,hb=.2):
    # thousands of thin blades/straws drawn back to front
    from PIL import Image,ImageDraw
    r=np.random.default_rng(seed);K=2;im=Image.fromarray(np.clip(base,0,255).astype(np.uint8)).resize((S*K,S*K));hi=Image.new('L',im.size,int(hb*255));d=ImageDraw.Draw(im);dh=ImageDraw.Draw(hi);C=np.array(cols,float)
    for i in range(n):
        x,y=r.random(2)*S*K;a=r.normal(ang,sp);l=L*K*(.45+r.random());f=i/n;c=C[r.integers(len(C))]*(.62+.45*f+.14*r.random());c=tuple(int(min(255,max(0,v))) for v in c);b=r.normal(0,.35);mx,my=x+np.cos(a)*l*.5,y+np.sin(a)*l*.5;ex,ey=mx+np.cos(a+b)*l*.5,my+np.sin(a+b)*l*.5;q=w*K/2*(.7+.6*r.random());px,py=np.cos(a+1.57)*q,np.sin(a+1.57)*q;g=int(60+170*f+20*r.random());tp=.05 if taper else 1
        for ox in(-S*K,0,S*K):
            if not -L*3<x+ox<S*K+L*3: continue
            for oy in(-S*K,0,S*K):
                if not -L*3<y+oy<S*K+L*3: continue
                P=[(x+ox-px,y+oy-py),(x+ox+px,y+oy+py),(mx+ox+px*.8,my+oy+py*.8),(ex+ox+px*tp,ey+oy+py*tp),(ex+ox-px*tp,ey+oy-py*tp),(mx+ox-px*.8,my+oy-py*.8)];d.polygon(P,fill=c);dh.polygon(P,fill=g)
    return np.asarray(im.resize((S,S),Image.LANCZOS),np.float32),np.asarray(hi.resize((S,S),Image.LANCZOS),np.float32)/255
def scatter_stones(n,rmin,rmax,seed,sq=.75):
    # loose pebbles: height and id (0 = none)
    r=np.random.default_rng(seed);H=np.zeros((S,S),np.float32);I=np.zeros((S,S),int);wx=(fbm(24,3,seed+1)-.5)*.9
    for i in range(n):
        x,y=r.random(2)*S;q=rmin*(rmax/rmin)**(r.random()**2.2);a=r.random()*np.pi;R=int(q*1.5)+2;yy,xx=np.mgrid[-R:R+1,-R:R+1];u=(xx*np.cos(a)+yy*np.sin(a))/q;v=(-xx*np.sin(a)+yy*np.cos(a))/q/(sq+.25*r.random());iy=(yy+int(y))%S;ixx=(xx+int(x))%S;p=1.7+1.3*r.random();d=(np.abs(u)**p+np.abs(v)**p)**(1/p)+wx[iy,ixx];h=np.sqrt(np.clip(1-d*d,0,1))*(.35+.65*q/rmax);m=h>H[iy,ixx];H[iy[m],ixx[m]]=h[m];I[iy[m],ixx[m]]=i+1
    return H,I,n+1
