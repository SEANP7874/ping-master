import sys,os;sys.path.insert(0,'/home/claude/fb');sys.path.insert(0,'/home/claude/v24')
from fbody import *
import cv2
from sr6 import up
SRC='/home/claude/sr/mot_src/';_p={}
def src(n,i):
    k=(n,i//50)
    if k not in _p:_p[k]=np.array(Image.open(f'{SRC}{n}_front_{i//50}.webp').convert('RGBA'))
    d=mot[n]['front'];q=i%50;y,x=q//10*d['fh'],q%10*d['fw'];return _p[k][y:y+d['fh'],x:x+d['fw']]
os.makedirs('/tmp/hdc',exist_ok=True)
def hd(n,i):
    f=f'/tmp/hdc/{n}_{i}.npy'
    if os.path.exists(f):return np.load(f)
    a=src(n,i).copy();a[...,3]=np.minimum(a[...,3],cv2.dilate(np.array(fr(n,'front',i))[...,3],E3));o=up(a,2);np.save(f,o);return o
gf=cv2.ximgproc.guidedFilter
def ups(m,sz,soft=.8):
    return cv2.resize(cv2.GaussianBlur(m.astype(np.float32),(0,0),soft),sz,interpolation=cv2.INTER_CUBIC)
def despill(o,w=8):
    a=o[...,3];ins=cv2.distanceTransform((np.pad(a,1)>120).astype(np.uint8),cv2.DIST_L2,3)[1:-1,1:-1];f=o[...,:3].astype(np.int16);m=np.maximum(f[...,0],f[...,2]);s=(ins<w)&(f[...,1]>m);o[...,1][s]=m[s].astype(np.uint8);return o
def build(n,fn,T,i,ref):
    """1배 분할(fbody)을 길잡이로 2배 선화에서 부위 경계를 다시 잡고 색 열쇠를 입힘"""
    a1=np.array(fr(n,'front',i)).astype(np.int16);o1,(fx,fy,_)=fn(i,T);o1=o1.astype(np.int16);H=despill(hd(n,i).copy());h,w=H.shape[:2];sz=(w,h)
    al=o1[...,3]>90;r,g,b=o1[...,0],o1[...,1],o1[...,2];sh=al&(r==0)&(b==0)&(g>0);tr=al&(g==0)&(r==b)&(r>0);rm=(a1[...,3]>120)&~al
    diff=np.abs(o1[...,:3]-a1[...,:3]).max(2);sk=al&~sh&~tr&(a1[...,0]>150)&(a1[...,0]>a1[...,1])&(a1[...,1]>a1[...,2])&(a1[...,0]-a1[...,2]<120)&(a1[...,0]-a1[...,2]>25)
    pp=al&~sh&~tr&(a1[...,2]-a1[...,1]>30)&(o1[...,0]-o1[...,2]>30)&(diff>40) if n=='jeongmil' else np.zeros_like(al)
    pt=al&~sh&~tr&~pp&~sk&(diff>30);ot=al&~sh&~tr&~pp&~pt
    G=(H[...,:3].astype(np.float32)/255);G=(G*(H[...,3:]/255.)).astype(np.float32)
    L=[]
    for m in (ot,sh,tr,pp,pt,rm):
        L.append(gf(G,ups(m,sz),5,2e-3) if m.any() else np.zeros((h,w),np.float32))
    L=np.stack(L);lab=L.argmax(0);A=H[...,3].astype(np.float32)
    # 지울 곳(머리)은 부드러운 경계로
    rmv=L[5]/(L.sum(0)+1e-4);ra=np.clip((.5-rmv)*5+.5,0,1);A=A*ra
    HS=cv2.cvtColor(H[...,:3],cv2.COLOR_RGB2HSV);V=HS[...,2].astype(np.float32);hu=HS[...,0]*2;S=HS[...,1]/255.
    out=H[...,:3].astype(np.float32)
    # 상의에 붙은 어두운 선도 상의로 묶음
    S1=lab==1;near=dil(S1,np.ones((7,7),np.uint8))&(V<95)&(lab==0)&(S>.3)&~((hu>200)&(hu<250) if n=='neunggeum' else np.zeros_like(S1));S1|=near
    k=178. if n=='jeongmil' else 226.;s=V/k*165
    if n=='neunggeum':
        s1=cv2.resize(cv2.inpaint(np.clip(g,0,255).astype(np.uint8),(~(sh&(g>70))).astype(np.uint8),4,cv2.INPAINT_TELEA),sz,interpolation=cv2.INTER_CUBIC).astype(np.float32)
        Y0=np.mgrid[0:h,0:w][0]
        s1=cv2.GaussianBlur(cv2.medianBlur(np.clip(s1,0,255).astype(np.uint8),21).astype(np.float32),(0,0),3)
        warm=(hu>=13)&(hu<66)&(V>95);fl=dil(cl(op(warm&S1,E3),np.ones((13,13),np.uint8)),np.ones((13,13),np.uint8))&S1
        # 불꽃무늬 자리: 자잘한 선을 모두 지우고 외곽 가까운 선만 남김
        dst=cv2.distanceTransform(cv2.morphologyEx(S1.astype(np.uint8),cv2.MORPH_CLOSE,np.ones((5,5),np.uint8)),cv2.DIST_L2,5)
        w1=cv2.GaussianBlur(fl.astype(np.float32),(0,0),1.8);ink=np.clip((112-V)/46,0,1)*np.clip((7-dst)/3,0,1);s=s*(1-w1)+(s1*(1-ink)+V/226*165*ink)*w1
    m=S1;out[m]=0;out[...,1][m]=np.clip(s[m],14,238)
    m=(lab==2);tv=np.clip(V/228*170,20,228);out[m,1]=0;out[m,0]=tv[m];out[m,2]=tv[m]
    m=(lab==3);out[m]=np.clip((V/150.)[...,None]*np.array([200,34,48.]),0,255)[m]
    if n=='jeongmil':  # 라켓 가장자리에 남은 보라
        m=dil(lab==3,np.ones((9,9),np.uint8))&(lab!=3)&(hu>235)&(hu<310)&(S>.25)&(lab!=1);out[m]=np.clip((V/150.)[...,None]*np.array([200,34,48.]),0,255)[m]
    m=(lab==4);q=cv2.resize(np.clip(o1[...,:3],0,255).astype(np.uint8),sz,interpolation=cv2.INTER_CUBIC);out[m]=q[m]
    m=(lab==0)&(hu<44)&(S>.08)&(S<.56)&(V>120);base=np.array((243,197,170) if n=='neunggeum' else (240,192,158),np.float32);out[m]*=SKIN/base
    o=np.dstack([np.clip(out,0,255),np.clip(A,0,255)]).astype(np.uint8)
    l,c=ndi.label(o[...,3]>90,E3)
    if c>1:
        z=ndi.sum(o[...,3]>90,l,range(1,c+1))
        for j in range(1,c+1):
            if z[j-1]<500:o[dil(l==j,E5),3]=0
    return o,(fx,fy)
if __name__=='__main__':
    R=[];w0=dict(neunggeum=(girl,TG),jeongmil=(boy,TB))
    for n in ('neunggeum','jeongmil'):
        for i in (0,12,40,42,45,48,50,62):
            o,_=build(n,*w0[n],i,0);d=decode(o);h=700;b=(d[...,:3]*(d[...,3:]/255.)+np.array([150,160,190])*(1-d[...,3:]/255.)).astype(np.uint8);R.append(cv2.resize(b,(b.shape[1]*h//b.shape[0],h)))
    Image.fromarray(np.vstack([np.hstack([cv2.resize(x,(390,700)) for x in R[k*8:k*8+8]]) for k in (0,1)])).save('/tmp/f.jpg',quality=92)
