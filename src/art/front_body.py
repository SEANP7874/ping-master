# 생성 선수 앞모습 몸: 능금아(여) · 정밀한(남) 앞모습 80프레임에서 머리를 걷어내고 상의를 색 열쇠로 바꿈
import sys;sys.path.insert(0,'/home/claude/w')
from fr import *
import cv2
from scipy import ndimage as ndi
u8=lambda m:m.astype(np.uint8)
E3=np.ones((3,3),np.uint8);E5=cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(5,5));E7=cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(7,7));E9=cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(9,9))
op=lambda m,k:cv2.morphologyEx(u8(m),cv2.MORPH_OPEN,k)>0
cl=lambda m,k:cv2.morphologyEx(np.pad(u8(m),16),cv2.MORPH_CLOSE,k)[16:-16,16:-16]>0
dil=lambda m,k:cv2.dilate(u8(m),k)>0
def hsv(a):
    h=cv2.cvtColor(a[...,:3],cv2.COLOR_RGB2HSV);return h[...,0].astype(int)*2,h[...,1]/255.,h[...,2].astype(int)
def flat(a):return (a[...,:3]*(a[...,3:]/255.)+np.array([255,0,255])*(1-a[...,3:]/255.)).astype(np.uint8)
def ell(sh,e,add=0):
    m=np.zeros(sh,np.uint8);cx,cy,rx,ry,an=e;cv2.ellipse(m,(int(round(cx*8)),int(round(cy*8))),(int((rx+add)*8),int((ry+add)*8)),an,0,360,1,-1,cv2.LINE_8,3);return m>0
def find(a,tp,rect):
    x0,y0,x1,y1=rect;r=cv2.matchTemplate(flat(a)[y0:y1,x0:x1],tp,cv2.TM_CCOEFF_NORMED);_,v,_,mx=cv2.minMaxLoc(r);return x0+mx[0],y0+mx[1],v
def track(n,ref,box,c,rect,fix={}):
    """얼굴 중심을 프레임마다 추적 (이전 프레임 · 기준 프레임 두 틀 중 잘 맞는 쪽)"""
    F=[flat(np.array(fr(n,'front',i))) for i in range(80)];x0,y0,x1,y1=box;w,h=x1-x0,y1-y0;C={ref:(c[0],c[1],1.)};ox,oy=c[0]-x0,c[1]-y0;rx0,ry0,rx1,ry1=rect
    R=F[ref][y0:y1,x0:x1]
    for rng in (range(ref+1,80),range(ref-1,-1,-1)):
        px,py=c
        prev=ref
        for i in rng:
            best=None
            for tp,bias in ((F[prev][py-oy:py-oy+h,px-ox:px-ox+w],0.0),(R,.03)):
                if tp.shape[:2]!=(h,w):continue
                a0=max(rx0,px-ox-26);b0=max(ry0,py-oy-34);a1=min(rx1,px-ox+w+26);b1=min(ry1,py-oy+h+34);r=cv2.matchTemplate(F[i][b0:b1,a0:a1],tp,cv2.TM_CCOEFF_NORMED);_,v,_,mx=cv2.minMaxLoc(r)
                if best is None or v+bias>best[0]:best=(v+bias,a0+mx[0]+ox,b0+mx[1]+oy)
            if i in fix:best=(1,*fix[i])
            C[i]=(best[1],best[2],best[0]);px,py=best[1],best[2];prev=i
    return C
def largest(m):
    l,n=ndi.label(m,E3)
    if not n:return m
    z=ndi.sum(m,l,range(1,n+1));return l==1+int(np.argmax(z))
SKIN=np.array([251,211,182.])
def finish(a,o,keep,rm):
    """남은 조각 정리: 몸에서 떨어진 가는 잉크선 제거"""
    A=a[...,3]>50;H,S,V=hsv(a);body=keep&~rm
    dist=cv2.distanceTransform(u8(~body),cv2.DIST_L2,5);near=cv2.distanceTransform(u8(~rm),cv2.DIST_L2,5)
    ink=A&~body&(near<26)&(dist>2.1);o[ink,3]=0
    solid=o[...,3]>90;l,n=ndi.label(solid,E3)
    if n>1:
        z=ndi.sum(solid,l,range(1,n+1))
        for j in range(1,n+1):
            if j!=1+int(np.argmax(z)) and z[j-1]<160:o[l==j,3]=0
    return o
def ghosts(o,a,near_rm):
    solid=o[...,3]>90;d=cv2.distanceTransform(u8(~solid),cv2.DIST_L2,5);o[(d>1.3)&near_rm,3]=0;return o
def noball(o,a,foot):
    H,S,V=hsv(a);h,w=V.shape;yy=np.mgrid[0:h,0:w][0];wh=(a[...,3]>120)&(S<.17)&(V>196)&(yy<foot-92);l,n=ndi.label(op(wh,E5),E3)
    for j,sl in enumerate(ndi.find_objects(l)):
        m=l==j+1;z=m.sum();bh=sl[0].stop-sl[0].start;bw=sl[1].stop-sl[1].start
        if not(38<z<260) or max(bh,bw)>1.7*min(bh,bw) or z/(bh*bw)<.6:continue
        md=dil(m,E7);ring=dil(md,E5)&~md
        if (o[...,3][ring]<60).mean()>.42:o[dil(md,E3)&((a[...,3]<250)|md),3]=0
        else:
            rgb=np.clip(o[...,:3],0,255).astype(np.uint8);o[...,:3]=cv2.inpaint(rgb,u8(md&(o[...,3]>0)),3,cv2.INPAINT_TELEA)
    return o
def skintone(o,sk,base):
    f=o[...,:3];g=SKIN/np.array(base,float);f[sk]=np.clip(f[sk]*g,0,255);return o
# ---------- 능금아 ----------
GK={14:(155,136,22,23,15),15:(165,128.5,22,23,15),16:(162.5,139,22,22,15),17:(156,160,22,23,15),23:(114,177.5,9,28,25),24:(128.5,166.5,12,26,22),25:(128.5,175,13,25,22),26:(122.5,183.5,14,25,20),27:(113,192.5,13,25,15),32:(142.5,160,18,26,22),33:(162.5,154,22,23,15),34:(158.5,163.5,22,23,15),35:(140,182.5,21,24,15)}
GR={58:(80,241,18,11,-25),59:(124,281,21,21,0),60:(142,284,21,21,0),61:(145,274,21,21,0),62:(137,262,22,21,0),63:(99,249,14,22,5),64:(63,240,7,22,15)}
def girl(i,T):
    a=np.array(fr('neunggeum','front',i));h,w=a.shape[:2];yy,xx=np.mgrid[0:h,0:w];H,S,V=hsv(a);A=a[...,3]>50
    fx,fy,v=T[i]
    red=A&((H<14)|(H>346))
    yel=A&(H>=14)&(H<60)&(S>.52)&(V>150)
    skin=A&((H<44)|(H>350))&(S>.08)&(S<.52)&(V>165)
    inh=(np.abs(xx-fx)<84)&(yy<fy+46)&(yy>fy-100)
    tor=(yy>fy+36)&(np.abs(xx-fx)<43)&(yy<fy+128);sh=(red&(S>=.70)&(V>95))|yel|(red&tor&(S>.47)&(V>78))
    low=yy>fy+20
    RR=ell((h,w),GR[i],2) if i in GR else np.zeros((h,w),bool);sh&=~RR
    core=op(sh&low&~((yy<fy+30)&(np.abs(xx-fx)>50)),E5)
    core=largest(cl(core,E5))|0
    # 소매가 팔에 가려 떨어진 경우 포함
    l,n=ndi.label(op(sh&low,E3),E3);z=ndi.sum(sh,l,range(1,n+1)) if n else []
    for j in range(1,n+1):
        m=l==j;cy=yy[m].mean()
        if (z[j-1]>150 and cy>fy+30 and (yel&m).sum()>20) or (z[j-1]>60 and i>9 and cy>fy+22 and abs(xx[m].mean()-fx)<46 and (S[m].mean()>.58)):core|=m
    shirt=(sh&dil(core,E5)&(yy>fy+17))|(sh&tor&(i>9 or np.abs(xx-fx)<30));shirt&=yy<fy+142
    # 라켓: 두꺼운 검은 덩어리 · 빨간 면
    dk=op(A&(V<72)&(S<.5)&(yy<h*.86),E7);nav=op(A&(H>205)&(H<250)&(S>.2)&(V<110)&(yy>fy+95),E5)
    l,n=ndi.label(dk&~nav,E3);rk=np.zeros_like(A)
    for j in range(1,n+1):
        m=l==j;s=m.sum()
        if s>130 and yy[m].mean()<h*.72:rk|=m
    if i in GK:
        e=ell((h,w),GK[i],3)&A;q=op(e&(V<82)&(S<.62),E3);q=largest(q);ys,xs=np.where(q);hu=np.zeros((h,w),np.uint8);cv2.fillConvexPoly(hu,cv2.convexHull(np.stack([xs,ys],1).astype(np.int32)),1);rk=hu>0
        rk|=dil(rk,E5)&e&~(red&(S>.5))
    else:rk|=dil(rk,E7)&A&~(red&(S>.55)&(V>90))
    rk|=RR&A;shirt&=~rk
    hair=red&(S<.74)&(S>.3)&(V<235)&inh&~shirt&~dil(rk,E3)&~((yy>fy+34)&(np.abs(xx-fx)<40))
    hair|=yel&inh&(yy<fy+6)&(np.abs(xx-fx-16)<24)&~dil(rk,E3)      # 불꽃 머리핀
    face=((np.abs((xx-fx)/34.)**2.4+np.abs((yy-(fy+8))/34.)**2.4<1)&~((yy>fy+30)&(np.abs(xx-fx)>24)))&~rk&~shirt
    neck=(np.abs(xx-fx)<14)&(yy>fy+30)&(yy<fy+45)&~shirt&~rk
    hand=np.zeros_like(A)
    if rk.any():
        nr=dil(rk,np.ones((21,21),np.uint8))&skin&(yy>fy+20);hand=op(nr,E3)&~(((xx-fx)/30.)**2+((yy-(fy+6))/33.)**2<1)
    rm=(hair|face|neck)&~rk&~hand&~shirt
    rm|=dil(op(hair,E3),E3)&A&~shirt&~rk&~hand&~(skin&(yy>fy+30))&inh
    keep=shirt|skin|rk|hand|(A&(yy>fy+46))|(yel&(yy>fy+20))|(A&~inh)
    o=a.astype(np.float32);o[rm,3]=0
    o=finish(a,o,keep,rm);o=ghosts(o,a,inh&(yy<fy+60))
    # 상의: 불꽃무늬를 지워 단색으로
    body=cl(shirt,E9);warm=A&((H<62)|(H>340))&(S>.36)&(V>84)&~((H>8)&(H<44)&(S<.5));body=(body|(dil(body,E5)&warm))&A&~rk&(yy>fy+17)&~(skin&~dil(yel,E3)&(S<.5))&~hand
    line=body&(V<74)
    val=np.where(yel|((H>=8)&(H<60)&(S>.5)),np.clip(V/245.,.62,1.02),V/226.)
    blr=cv2.GaussianBlur((shirt&red&(S>.7)).astype(np.float32)*(V/226.).astype(np.float32),(0,0),5)/np.maximum(.02,cv2.GaussianBlur((shirt&red&(S>.7)).astype(np.float32),(0,0),5))
    s=np.where(yel,.55*np.clip(blr,.6,1.05)+.45*np.clip(val,.6,1.02),val);fl=dil(yel,E5)|(S<.6)|((H>10)&(H<62));s=np.where(fl,np.clip(blr,.62,1.04),s);p=body&~line&((H<66)|(H>330)|(S<.3));q=dil(p,E3)&A&~p&(H>8)&(H<66)&(S>.45)&(V>110)&~hand;s=np.where(q,.62,s);p|=q;p&=yy<fy+150
    o[p,0]=0;o[p,2]=0;o[p,1]=np.clip(165*s[p],35,235)
    # 옷깃 배색
    nk=skin&(np.abs(xx-fx)<20)&(yy>fy+36)&(yy<fy+66)&~hand;nk=dil(op(nk,E3),E3)
    tr=p&dil(nk,E7)&(yy<fy+68)&(yy>fy+34);o[tr,1]=0;tv=np.clip(170*s[tr],30,230);o[tr,0]=tv;o[tr,2]=tv
    sk=skin&(o[...,3]>0)&~p;o=skintone(o,sk,(243,197,170));o=noball(o,a,mot['neunggeum']['front']['foot'])
    return np.clip(o,0,255).astype(np.uint8),(fx,fy,v)
# ---------- 정밀한 ----------
RM={16:(98.5,88.5,20,22,10),25:(116,105,15,26,20),26:(114,92,13,27,22),27:(115,92,13,27,22),28:(118,105,18,27,18),29:(116.5,116,22,26,20),43:(97,82,20,7,-28),44:(99,42,23,11,-38),45:(99,8,20,20,0),46:(99,8,20,20,0),47:(96,24,23,13,-40),48:(93,62,23,9,-42),49:(91,97,24,9,-46),54:(83.5,102.5,14,23,12),55:(84.5,105,14,22,10),56:(86.5,108.5,13,22,10),57:(94,121.5,15,23,14),76:(107.5,121,21,25,15),77:(107.5,108.5,21,24,15),78:(107,110,21,24,15),79:(107.5,120,21,24,15)}
FC={43:(96,53),44:(97,37),45:(99,31),46:(98,31),47:(100,38),48:(99,60),49:(97,73)}
def boy(i,T):
    a=np.array(fr('jeongmil','front',i));h,w=a.shape[:2];yy,xx=np.mgrid[0:h,0:w];H,S,V=hsv(a);A=a[...,3]>50
    fx,fy,v=T[i]
    pur=A&(H>240)&(H<290)&(S>.28)&(V>70)
    skin=A&((H<44)|(H>345))&(S>.08)&(S<.55)&(V>150)
    # 라켓 (보라 면): 잉크선으로 닫힌 둥근 덩어리
    l,n=ndi.label(op(pur&(V>86)&(H>=263)&(S>.47),E5));rp=np.zeros_like(A)
    for j,sl in enumerate(ndi.find_objects(l)):
        m=l==j+1;z=m.sum()
        if z<330 or z>1900:continue
        ys,xs=np.where(m);hu=cv2.convexHull(np.stack([xs,ys],1).astype(np.int32));q=np.zeros((h,w),np.uint8);cv2.fillConvexPoly(q,hu,1);(_,_),(p1,p2),_=cv2.minAreaRect(hu)
        if z/q.sum()>.86 and min(p1,p2)/max(p1,p2)>.45:rp|=q>0
    rk=dil(rp,E5)
    inh=(np.abs(xx-fx-3)<44)&(yy<fy+38)&(yy>fy-62)
    dk=op(A&(V<66)&(S<.55)&~inh&(yy<fy+190),E7);nav=op(A&(H>205)&(H<250)&(S>.25)&(V<120)&(yy>fy+105),E5);l,n=ndi.label(dk&~nav,E3)
    for j in range(1,n+1):
        m=l==j
        if m.sum()>140:rk|=dil(m,E7)
    if i in RM:
        e=ell((h,w),RM[i],1.5)&A;rk=e if i not in (16,) else rk|e
        if i==16:rp|=e
    rk&=A
    hd=((((xx-fx)/33.)**2+((yy-(fy-14))/41.)**2<1)|(((xx-fx)/21.)**2+((yy-(fy+6))/29.)**2<1));shirt=pur&~rk&(yy>fy+8)&~(hd&(yy<fy+14));shirt&=dil(op(shirt,E3),E5)
    trim=A&(H>170)&(H<222)&(S>.2)&(V>120)&(yy>fy+15)&~rk;trim|=A&(H>=200)&(H<240)&(V>122)&(S>.1)&dil(trim,E3)&(yy>fy+18)&~rk;shirt&=~trim
    hand=np.zeros_like(A)
    if rk.any():
        nr=dil(rk,np.ones((23,23),np.uint8))&skin;hand=op(nr,E3)&~(((xx-fx)/22.)**2+((yy-fy+2)/31.)**2<1)
        if i in RM and i>=43:hand|=op(skin&dil(rk,np.ones((27,27),np.uint8))&(np.abs(xx-fx)>17),E3)
    dark=A&(V<118)&(S<.7)
    hd=((((xx-fx)/33.)**2+((yy-(fy-14))/41.)**2<1)|(((xx-fx)/21.)**2+((yy-(fy+6))/29.)**2<1)|((xx>fx+14)&(xx<fx+46)&(yy<fy+20)&(yy>fy-50)))
    neck=(np.abs(xx-fx)<14)&(yy>fy+16)&(yy<fy+34)&~shirt&~trim
    arm=op(skin&~hd,E5)&~neck
    rm=((hd&~(skin&dil(arm,E3)&(np.abs(xx-fx)>24)))|neck)&~rk&~hand&~shirt&~trim
    keep=shirt|trim|(skin&~hd)|rk|hand|(A&(yy>fy+46))|(A&~inh)
    o=a.astype(np.float32);o[rm,3]=0
    o=finish(a,o,keep,rm);o=ghosts(o,a,inh&(yy<fy+50))
    s=V/178.;o[shirt,0]=0;o[shirt,2]=0;o[shirt,1]=np.clip(165*s[shirt],35,235)
    tv=np.clip(170*(V/228.),40,215);o[trim,0]=tv[trim];o[trim,2]=tv[trim];o[trim,1]=0
    pp=dil(rp,E3)&A&(H>235)&(H<310)&(S>.25);k=(V/150.)[...,None]*np.array([200,34,48.]);o[pp,:3]=np.clip(k[pp],0,255)
    sk=skin&(o[...,3]>0);o=skintone(o,sk,(240,192,158));o=noball(o,a,mot['jeongmil']['front']['foot'])
    return np.clip(o,0,255).astype(np.uint8),(fx,fy,v)
def setup(n,i,box,c):
    a=np.array(fr(n,'front',i));x0,y0,x1,y1=box;return {'tp':flat(a)[y0:y1,x0:x1],'cx':c[0]-x0,'cy':c[1]-y0}
TG=track('neunggeum',20,(76,96,140,150),(107,130),(20,10,215,220));TB=track('jeongmil',10,(78,34,120,78),(99,58),(20,0,190,180),FC)
def decode(o,c1=(47,143,232),c2=(22,36,94)):
    o=o.astype(np.float32);r,g,b=o[...,0],o[...,1],o[...,2];s=np.maximum(0,g-np.maximum(r,b));t=np.maximum(0,np.minimum(r,b)-g);s[s<7]=0;t[t<14]=0;R=np.stack([r-t,g-s,b-t],-1)
    def col(c,q):q=(q/165.)[...,None];c=np.array(c,np.float32);return np.where(q<=1,c*q,c+(255-c)*(q-1)*.45)
    return np.dstack([np.clip(R+col(c1,s)*(s>0)[...,None]+col(c2,t)*(t>0)[...,None],0,255),o[...,3]]).astype(np.uint8)
def sheet(fn,f,T,fs,H=250,n=10):
    from PIL import ImageDraw
    R=[f(i,T) for i in fs];w=R[0][0].shape[1];W=Image.new('RGB',(n*w,((len(fs)+n-1)//n)*H),(150,160,180));d=ImageDraw.Draw(W)
    for k,((o,q),i) in enumerate(zip(R,fs)):
        im=Image.fromarray(decode(o)).crop((0,0,w,H));x,y=k%n*w,k//n*H;W.paste(im,(x,y),im);d.text((x+3,y+3),f'{i} {q[2]:.2f}',fill='yellow');d.ellipse((x+q[0]-2,y+q[1]-2,x+q[0]+2,y+q[1]+2),fill='white')
    W.save(fn)
if __name__=='__main__':
    fs=list(range(0,80,2))
    sheet('/tmp/g1.png',girl,TG,fs,300);sheet('/tmp/b1.png',boy,TB,fs,260)
    print([TG[i][:2]+(round(float(TG[i][2]),2),) for i in range(80)]);print([TB[i][:2]+(round(float(TB[i][2]),2),) for i in range(80)])
