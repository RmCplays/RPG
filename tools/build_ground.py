# Ground material maps -> assets/ground2.webp (colour) and assets/groundh.webp (height), 4x3 grids of 1024 px tiles
import sys,os;sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from texlib import *
from PIL import Image
from multiprocessing import Pool
rnd=lambda n,s:np.random.default_rng(s).random(n).astype(np.float32)
def dirt(seed,a=(82,64,45),b=(128,104,76),peb=1):
    f=fbm(5,7,seed);g=fbm(40,4,seed+3);rgb=mix(a,b,np.clip(f*1.5-.3+.35*(g-.5),0,1));h=f*.4+g*.22
    if peb:
        H,I,n=scatter_stones(900,3,20,seed+9);t=rnd(n,seed+4)[I];sc=mix((104,96,84),(168,156,136),np.clip(t*.8+.3*fbm(60,3,seed+5),0,1));m=sm(.02,.14,H);sh=np.clip(1-gaussian_filter((H>.02).astype(np.float32),5,mode='wrap')*.55,0,1);rgb=mul(rgb,sh+(1-sh)*m);rgb=mix(rgb,mul(sc,.55+.6*H),m);h=np.maximum(h,h*.6+H*.8*m)
    return rgb,np.clip(h,0,1)
def L0():# meadow floor: short grass over soil
    b,_=dirt(3,(66,62,36),(92,86,52),0);rgb,h=strands(26000,26,3.4,[(96,112,46),(112,124,54),(82,100,40),(128,132,64),(104,106,50),(142,136,78),(74,94,42)],2,sp=1.6,base=b);return rgb*(.86+.28*fbm(4,4,5))[...,None],h
def L1():
    rgb,h=dirt(11);H,I,n=scatter_stones(260,5,11,77,.42);t=rnd(n,8)[I];m=sm(.02,.1,H);lf=mix((110,78,40),(150,116,62),t);return mix(rgb,mul(lf,.7+.4*H),m*.8),h
def L2():
    r=np.sin((Y/S*13+1.6*(fbm(3,4,21)-.5)*2+.35*fbm(9,3,22))*2*np.pi)*.5+.5;g=fbm(200,2,23);rgb=mix((186,156,108),(222,194,142),np.clip(.55*r+.45*fbm(12,5,24)+.25*(g-.5),0,1));return rgb,.25+.5*r+.12*g
def L3():
    f=fbm(4,6,31);rgb=mix((206,216,230),(246,249,252),np.clip(f*1.3-.1,0,1));sp=(rnd((S,S),3)>.9985)*20;return rgb+sp[...,None],f*.8+.1*fbm(120,2,33)
def L4():
    h,ix,jo,n=stones(6,7,.95,41,1,1.25,2,26,4,46);st=fbm(3,6,43,fy=22);r1=fbm(7,7,42);cr=np.abs(fbm(5,5,45)-.5);ck=(1-sm(0,.02,cr))*sm(.5,.62,fbm(3,3,48));H=np.clip(h*.5+st*.38+r1*.3-ck*.2,0,1);rgb=mix((92,88,82),(160,152,140),np.clip(H*.9+.35*(rnd(n,44)[ix]-.5)+.1,0,1));li=sm(.56,.66,fbm(9,5,46));rgb=mix(rgb,(142,144,112),li*.45);return mul(rgb,cavity(H,9,1.5)),H
def L5():
    v=fbm(6,7,51);ck=1-sm(0,.035,np.abs(fbm(6,5,55)-.5));H,I,n=scatter_stones(500,3,18,57);h=v*.5-ck*.25;rgb=mix((40,37,37),(86,79,75),np.clip(v*1.3-.15,0,1));m=sm(.02,.14,H);rgb=mix(rgb,mul(mix((60,56,56),(108,100,96),rnd(n,5)[I]),.5+.6*H),m);rgb=rgb*(1-ck*.45)[...,None]+ck[...,None]*col((60,24,10))*.35;return rgb,np.clip(np.maximum(h,H*.8),0,1)
def cob(nx,ny,j,seed,gap,rn,a,b,dirtc=(74,64,48),moss=.5,wa=9,sx=1,sy=1):
    h,ix,jo,n=stones(nx,ny,j,seed,sx,sy,gap,rn,5,wa);t=rnd(n,seed+1)[ix];u=rnd(n,seed+2)[ix];mi=fbm(48,4,seed+3);pit=sm(.60,.75,fbm(90,2,seed+4));H=np.clip(h-.10*pit*h+.07*(mi-.5),0,1);rgb=mix(a,b,np.clip(t*.75+.45*(mi-.5)+.12+.25*(fbm(4,4,seed+6)-.5),0,1));rgb=rgb*(1+(u-.5)[...,None]*col((.13,.02,-.10)));rgb=mul(rgb,.52+.56*H**.7)
    ds=mix(dirtc,(112,96,70),fbm(60,3,seed+7));rgb=mix(rgb,ds,np.clip(jo*1.1,0,1));mo=jo*sm(.46,.62,fbm(5,4,seed+8))*moss;rgb=mix(rgb,mul(mix((62,76,34),(98,110,52),fbm(120,2,seed+9)),np.ones((S,S),np.float32)),mo);dr=sm(.58,.78,fbm(4,5,seed+10))*(1-h*.8);rgb=mix(rgb,(118,100,74),dr*.45);return rgb,H
def L6(): return cob(11,14,.62,61,6,20,(106,98,88),(172,160,142),moss=.75)
def L7():
    fr=.5+.5*np.cos((X/S*7+.22*(fbm(4,4,71)-.5)*2)*2*np.pi);c=fbm(30,5,72);rgb=mix((66,47,32),(126,98,66),np.clip(.6*fr+.6*(c-.5)+.18,0,1));return rgb,np.clip(fr*.7+(c-.5)*.5+.1,0,1)
def L8(): return cob(5,6,.55,81,5,15,(126,117,104),(186,174,154),moss=.55,wa=16)
def L9():# cart track: packed mud with embedded stones
    rgb,h=dirt(91,(84,66,46),(134,110,80),0);H,I,n=scatter_stones(170,14,52,93,.7);H2,I2,n2=scatter_stones(900,3,13,94);t=rnd(n,95)[I];m=sm(.03,.16,H);mi=fbm(50,4,97);sc=mul(mix((108,100,88),(176,164,144),np.clip(t*.7+.5*(mi-.3),0,1)),.5+.62*H);ao=np.clip(1-gaussian_filter((H>.03).astype(np.float32),8,mode='wrap')*.6,0,1);rgb=mul(rgb,ao+(1-ao)*m);t2=rnd(n2,96)[I2];m2=sm(.02,.12,H2);rgb=mix(rgb,mul(mix((112,102,86),(168,154,132),t2),.6+.7*H2),m2*.9);rgb=mix(rgb,sc,m);return rgb,np.clip(np.maximum(h*.55,np.maximum(H*.95,H2*.7)),0,1)
def L10():# forest floor: leaf litter, needles, moss
    b,_=dirt(101,(56,44,30),(88,70,46),0);rgb,h=strands(5200,17,9,[(118,84,44),(96,66,36),(142,108,58),(84,62,38),(128,92,42),(108,98,52)],102,sp=9,base=b);r2,h2=strands(6000,30,1.8,[(92,70,46),(122,98,64)],103,sp=9,base=rgb,hb=.1);m=sm(.55,.68,fbm(5,5,104));mo=mix((58,74,30),(100,114,50),fbm(90,3,105));rgb=mix(r2,mo,m*.85);return rgb,np.clip(h*.7+m*.2,0,1)
def L11():# trodden, patchy dry grass
    b,h0=dirt(111,(94,78,54),(132,112,78));rgb,h=strands(9000,26,3.2,[(138,132,74),(116,120,58),(156,142,88),(100,108,50)],112,sp=1.6,base=b);m=sm(.4,.56,fbm(6,5,113));return mix(b,rgb,m),h0*(1-m)+h*m
def go(i): r,h=globals()['L%d'%i]();return np.clip(r,0,255).astype(np.uint8),np.clip(h*255,0,255).astype(np.uint8)
if __name__=='__main__':
    with Pool(4) as p: L=p.map(go,range(12),chunksize=1)
    A=np.zeros((S*3,S*4,3),np.uint8);H=np.zeros((S*3,S*4),np.uint8)
    for i,(r,h) in enumerate(L): y,x=i//4*S,i%4*S;A[y:y+S,x:x+S]=r;H[y:y+S,x:x+S]=h
    R=os.path.join(os.path.dirname(os.path.abspath(__file__)),'../assets/');Image.fromarray(A).save(R+'ground2.webp',quality=80,method=6);Image.fromarray(H).resize((S*2,S*3//2),Image.LANCZOS).save(R+'groundh.webp',quality=78,method=6);Image.fromarray(A).resize((1600,1200),Image.LANCZOS).save('/tmp/ground.png');print([round(r.mean()) for r,_ in L],os.path.getsize(R+'ground2.webp'),os.path.getsize(R+'groundh.webp'))
