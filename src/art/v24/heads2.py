import sys,re,json;sys.path.insert(0,'/home/claude/w')
import numpy as np,cv2
from PIL import Image
from scipy import ndimage as ndi
P='/home/claude/ping-master/img/'
EYE=json.loads(re.search(r'const GEN_EYE=(\{.*?\});',open('/home/claude/v21/70-mix.js').read()).group(1))
EL=lambda n:cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(n,n))
dil=lambda m,n:cv2.dilate(m.astype(np.uint8),EL(n))>0
def big(m):
    l,n=ndi.label(m);return m if n==0 else l==1+int(np.argmax(ndi.sum(m,l,range(1,n+1))))
# 스태프 얼굴: 눈 위치(512 기준)와 목선
SE={'analyst':([229,174,293,170],[(110,0),(380,0),(380,170),(335,180),(318,235),(290,262),(235,265),(180,240),(120,215)]),
 'chairman':([252,183,316,180],[(120,0),(400,0),(400,230),(350,255),(330,285),(290,300),(240,285),(205,255),(170,215),(120,190)]),
 'coach':([219,170,283,170],[(110,0),(390,0),(385,200),(345,220),(318,250),(280,262),(225,250),(175,215),(120,180)]),
 'scout':([216,159,267,159],[(130,0),(380,0),(380,250),(330,240),(275,262),(246,268),(200,235),(150,235)]),
 'sponsor':([223,179,283,174],[(120,0),(380,0),(370,225),(330,232),(285,250),(245,262),(210,235),(150,235)]),
 'trainer':([229,159,293,156],[(120,0),(390,0),(390,195),(345,200),(325,235),(290,262),(255,262),(225,235),(205,200),(130,190)])}
def lab_of(k):
    im=np.array(Image.open(f'{P}pool/{k}_portrait.webp').convert('RGBA'));m=np.round(np.array(Image.open(f'{P}pool/{k}_portrait_m.png').convert('L').resize((512,512),Image.NEAREST))/30).astype(int);return im,m
def head(k,hair=None,h2=None,skin=None):
    """머리만 오려 색을 바꿈 → RGBA(512), 눈 좌표"""
    if k in SE:
        e,poly=SE[k];im=np.array(Image.open(f'{P}staff/{k}.webp').convert('RGBA'));z=np.zeros((512,512),np.uint8);cv2.fillPoly(z,[np.array(poly,np.int32)],255);z=cv2.GaussianBlur(z,(0,0),1);o=im.copy();o[...,3]=np.minimum(o[...,3],z);E=[*map(float,e)]
        q=cv2.cvtColor(o[...,:3],cv2.COLOR_RGB2HSV);sk=(q[...,0]<22)&(q[...,1]>40)&(q[...,2]>110)
        hm=(o[...,3]>60)&~sk&(np.mgrid[0:512,0:512][0]<E[1]+20)&(q[...,1]<120) if k!='scout' else (o[...,3]>60)&~sk&(q[...,1]<120)
        hm&=~((np.abs(np.mgrid[0:512,0:512][1]-(E[0]+E[2])/2)<62)&(np.mgrid[0:512,0:512][0]>E[1]-30))
    else:
        im,m=lab_of(k);E=EYE[k][1];cx,cy,d=(E[0]+E[2])/2,(E[1]+E[3])/2,E[2]-E[0];yy,xx=np.mgrid[0:512,0:512]
        l,n=ndi.label(m==6);j=l[int(cy+d*.5),int(cx)] or l[int(cy+d*.7),int(cx)];face=(l==j)&(yy<cy+d*2.2);hr=(m==1)
        q=cv2.morphologyEx((face|hr).astype(np.uint8),cv2.MORPH_CLOSE,EL(13))>0;q=ndi.binary_fill_holes(big(q));A=im[...,3]>20
        q=(q|(dil(q,9)&(m==0)))&A&~(m==2)&~(m==5);q=big(cv2.morphologyEx(q.astype(np.uint8),cv2.MORPH_OPEN,EL(9))>0)&q|(big(q)&hr);q=big(q);o=im.copy();o[...,3]=np.minimum(o[...,3],cv2.GaussianBlur(q.astype(np.uint8)*255,(0,0),.9));hm=hr;sk=(m==6)
    f=o[...,:3].astype(np.float32);lum=f.max(2)*.5+f.min(2)*.5
    if hair is not None:
        md=np.median(lum[hm]);C=np.array(hair,np.float32);dk=md<110;t=np.where(lum<=md,np.maximum(0,(lum-(12 if dk else 40))/max(1,md-(12 if dk else 40)))*.5,.5+np.minimum(.5,(lum-md)/(95 if dk else 60)*.5))[...,None]
        CC=np.broadcast_to(C,f.shape).copy()
        if h2 is not None:
            ys=np.where(hm)[0];z=np.clip((np.mgrid[0:512,0:512][0]-(ys.min()+np.ptp(ys)*.35))/(np.ptp(ys)*.45),0,1)[...,None];CC=CC+(np.array(h2,np.float32)-CC)*z
        v=np.where(t<.5,CC*(.16+1.68*t),CC+(255-CC)*1.2*(t-.5));w=cv2.GaussianBlur(hm.astype(np.float32),(0,0),.7)[...,None];f=f*(1-w)+v*w
    if skin is not None:
        w=cv2.GaussianBlur((sk&(o[...,3]>0)).astype(np.float32),(0,0),.7)[...,None];f=f*(1-w)+f*np.array(skin,np.float32)*w
    o[...,:3]=np.clip(f,0,255);return o,E,hm&(o[...,3]>30)
if __name__=='__main__':
    ks=list(EYE)+list(SE);W=Image.new('RGB',(9*285,2*285),(120,130,160))
    for i,k in enumerate(ks):
        o,E,_=head(k,(200,90,40) if i%2 else None,None,(.9,.78,.66) if i%3==0 else None);o=o.copy()
        for x,y in ((E[0],E[1]),(E[2],E[3])):cv2.circle(o,(int(x),int(y)),4,(0,255,0,255),-1)
        m=Image.fromarray(o).resize((280,280));W.paste(m,(i%9*285,i//9*285),m)
    W.save('/tmp/h.jpg',quality=88)
