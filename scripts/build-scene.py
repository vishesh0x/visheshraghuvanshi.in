"""Draws the dithered landscape in public/scene. Needs numpy and pillow. Run it from public/scene."""
import numpy as np
from PIL import Image, ImageDraw
W,H=960,420
rng=np.random.default_rng(7)
B=np.array([[0,8,2,10],[12,4,14,6],[3,11,1,9],[15,7,13,5]])/16+1/32
bay=np.tile(B,(H//4+1,W//4+1))[:H,:W]
X=np.arange(W)
def ridge(base,amp,rough,seed):
    r=np.random.default_rng(seed); y=np.zeros(W)
    for o in range(1,8):
        n=2**o+1; p=r.uniform(-1,1,n); y+=np.interp(X,np.linspace(0,W,n),p)*rough**o
    return base-amp*(y-y.min())/(y.max()-y.min())
def hx(s): return np.array([int(s[i:i+2],16) for i in (0,2,4)],np.uint8)
def shade(top,seed):
    # light from the left: slope of a rough surface decides light and shadow
    r=np.random.default_rng(seed); yy=np.arange(H)[:,None]
    d=yy-top[None,:]
    s=np.zeros((H,W))
    for k,a in ((90,.5),(38,.5),(14,.35),(6,.2)):
        g=r.uniform(-1,1,(H//k+3,W//k+3)); im=Image.fromarray(((g+1)*127).astype(np.uint8)).resize((W,H),Image.BICUBIC)
        # facets slide down and to the right with the slope
        a2=np.asarray(im).astype(float)/127-1
        sh=np.stack([np.roll(a2[i],int(i*.7)) for i in range(H)]); s+=a*sh
    slope=np.gradient(np.convolve(np.pad(top,6,'edge'),np.ones(13)/13,'valid'))
    return d,.5+.32*s-.38*np.clip(slope[None,:],-1,1)*np.exp(-np.clip(d,0,None)/70)
def paint(img,mask,val,dark,light): 
    on=(val>bay); img[mask&on]=(*light,255); img[mask&~on]=(*dark,255)
def scene(p,night):
    sky=np.zeros((H,W,4),np.uint8); yy=np.arange(H)[:,None]*np.ones((1,W))
    t=np.clip((yy-60)/210,0,1)**1.15
    paint(sky,np.ones((H,W),bool),t,hx(p['sky']),hx(p['glow']))
    cx,cy,R=700,120,54
    dist=np.hypot(X[None,:]-cx,yy-cy)
    if night:
        st=rng.random((H,W))>.9988; st&=yy<230; sky[st]=(*hx(p['sun']),255)
        dist=np.hypot(X[None,:]-800,yy-40); moon=(dist<26)&(np.hypot(X[None,:]-812,yy-34)>23); sky[moon]=(*hx(p['sun']),255)
    else:
        halo=np.clip(1.25-dist/R*.62,0,1); m=(halo>bay)&(dist<R*1.75); sky[m]=(*hx(p['sun']),255)
    Image.fromarray(sky).convert('P',palette=Image.ADAPTIVE,colors=8).save(f"sky-{p['n']}.png",optimize=True)
    img=np.zeros((H,W,4),np.uint8)
    far=ridge(268,150,.56,21); d,s=shade(far,1); paint(img,d>=0,s+.18-(d/260),hx(p['far2']),hx(p['far1']))
    snow=(d>=0)&(d<(np.clip(222-far,0,None)*.62+6*np.sin(X/9)*(far<212))[None,:]); paint(img,snow,s+.35,hx(p['far1']),hx(p['snow']))
    mid=ridge(318,95,.52,5); d,s=shade(mid,2); paint(img,d>=0,s-.02,hx(p['mid2']),hx(p['mid1']))
    # viaduct
    dk=hx(p['ink'])
    py=318
    x0,x1=0,W
    im=Image.fromarray(img); dr=ImageDraw.Draw(im); c=(*hx(p['stone']),255)
    dr.rectangle([0,py,W,py+7],fill=c)
    for x in range(-20,W,46): 
        dr.rectangle([x,py,x+9,H],fill=c); 
    img=np.array(im)
    for x in range(-20,W,46):
        cxx=x+27.5; arch=(np.abs(X[None,:]-cxx)<19)&(yy>=py+26)|(np.hypot(X[None,:]-cxx,yy-py-27)<19)&(yy>py+7)
        sp=(np.abs(X[None,:]-cxx)<=23)&(yy>py+6)&(yy<py+27)&~arch; img[sp]=(*hx(p['stone']),255)
    Image.fromarray(img).quantize(16).save(f"back-{p['n']}.png",optimize=True)
    base=Image.fromarray(img); img=np.zeros((H,W,4),np.uint8)
    near=ridge(392,46,.45,11); d,s=shade(near,3); paint(img,d>=0,s-.22-np.clip((yy-372)/40,0,1)*.9,hx(p['ink']),hx(p['near']))
    # trees and flowers
    im=Image.fromarray(img); dr=ImageDraw.Draw(im); r=np.random.default_rng(4)
    for x in sorted(r.integers(0,W,64)):
        if 300<x<640 and r.random()<.75: continue
        h=int(r.integers(16,48)); b=int(near[x])+8
        for k in range(h):
            w=int((k%8)/8*3+k/h*h*.26); dr.line([x-w,b-h+k,x+w,b-h+k],fill=(*hx(p['ink']),255))
    for _ in range(420):
        x=int(r.integers(0,W)); y=int(r.integers(int(near[x])+8,max(int(near[x])+9,H-8)))
        dr.point([x,y],fill=(*hx(p['flower'] if r.random()<.7 else p['sun']),255)); 
        if r.random()<.5: dr.point([min(x+1,W-1),y],fill=(*hx(p['flower']),255))
    im.quantize(8).save(f"front-{p['n']}.png",optimize=True)
scene(dict(n='day',sky='BFD6F2',glow='F6C9DC',sun='FFDf6B',far1='B9B4DC',far2='7F8CCB',snow='F7F8FC',mid1='6F8AD8',mid2='3A5CBC',stone='F3E7F0',near='2F55B8',ink='1B2F7A',flower='F2A3C7'),False)
scene(dict(n='night',sky='0F1738',glow='3A3A7C',sun='FFE58A',far1='5E67AE',far2='333E86',snow='A9B4E6',mid1='33479A',mid2='1D2C6C',stone='8A8FC4',near='22347F',ink='0B1230',flower='D987B1'),True)
# train sprite
T=Image.new('RGBA',(190,17)); d=ImageDraw.Draw(T); 
for i in range(5):
    x=i*37; c=(226,86,132,255) if i<4 else (255,205,74,255); d.rounded_rectangle([x+1,1,x+34,12],2 if i<4 else 5,fill=c); d.rectangle([x+34,9,x+38,10],fill=(27,47,122,255))
    for w in range(5): d.rectangle([x+5+w*6,4,x+8+w*6,7],fill=(247,248,252,255))
    for w in (6,11,24,29): d.rectangle([x+w,13,x+w+3,16],fill=(27,47,122,255))
T.save('train.png',optimize=True)

# dither edge: an alpha ramp used as a mask, so any colour can end in dots
h=24; m=np.zeros((h,8,4),np.uint8); v=(np.arange(h)[:,None]+.5)/h*np.ones((1,8)); m[...,3]=(v>np.tile(B,(6,2))[:h,:8])*255
Image.fromarray(m).save('edge.png',optimize=True)
