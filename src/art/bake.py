import sys;sys.path.insert(0,'/home/claude/w')
from fr import *
import cv2
from scipy import ndimage as ndi
PT,PS=78,26; SC=.9
def hsv(a): 
    h=cv2.cvtColor(a[...,:3],cv2.COLOR_RGB2HSV);return h[...,0].astype(int)*2,h[...,1]/255.,h[...,2].astype(int)
def pad(im):
    a=np.array(im);H,W=a.shape[:2];o=np.zeros((H+PT,W+2*PS,4),np.uint8);o[PT:,PS:PS+W]=a;return o
def big(m,ov=None,minA=0):
    l,n=ndi.label(m)
    if n==0:return m
    s=ndi.sum(m,l,range(1,n+1));return l==(1+int(np.argmax(s)))
CFG={
 # head: idle(3) 프레임 기준 머리 타원(cx,cy,rx,ry), neck(y of collar), 원본 좌표
 'jm':dict(n='jeongmil',head=(127,58,46,50),neck=(134,90)),
 'yb':dict(n='yoonbi',head=(139,62,46,56),neck=(140,112),mir=1),
 'mp':dict(n='mapado',head=(152,90,46,42),neck=(153,122)),
 'bc':dict(n='baekcut',head=(152,102,42,40),neck=(150,136)),
 'hg':dict(n='hangang',head=(124,92,40,44),neck=(116,134)),
}
def classes(k,a):
    H,S,V=hsv(a);A=a[...,3]>40
    if k=='jm':
        sh=A&(H>235)&(H<285)&(S>.3)&(V>60); tr=A&(H>165)&(H<200)&(S>.3)&(V>110)
    elif k=='yb':
        sh=A&(H>198)&(H<226)&(S>.62)&(V>92); tr=A&(H>38)&(H<58)&(S>.45)&(V>150)
    elif k=='mp':
        sh=A&(H>195)&(H<222)&(((S>.42)&(V>128))|((S>.62)&(V>84))); tr=np.zeros_like(A)
    elif k=='bc':
        sh=A&(H>130)&(H<172)&(S>.35)&(V>45); tr=A&(H>8)&(H<32)&(S>.62)&(V>120)
    else:
        sh=A&(H>192)&(H<212)&(S>.4)&(V>95); tr=np.zeros_like(A)
    return sh,tr
def shift(t,ref,cx,cy,sr=60):
    return
MED=dict(jm=95,yb=88,mp=118,bc=128,hg=160)
def run(k,frames=range(80),dbg=False):
    c=CFG[k];n=c['n'];F=[pad(fr(n,'back',i)) for i in frames]
    ref=pad(fr(n,'back',3)).astype(np.float32);hx,hy,rx,ry=c['head'];hx+=PS;hy+=PT
    comp=lambda a:(a[...,:3].astype(np.float32)*(a[...,3:]/255.)+np.array([255,0,255],np.float32)*(1-a[...,3:]/255.))
    R=comp(ref);y0,y1,x0,x1=int(hy-ry*.55),int(hy+ry+16),int(hx-rx-4),int(hx+rx+4);T=R[y0:y1,x0:x1].astype(np.uint8)
    out=[];anc=[]
    for i,a in zip(frames,F):
        C=comp(a).astype(np.uint8);sx0,sy0=max(0,x0-55),max(0,y0-75);reg=C[sy0:y1+70,sx0:x1+55]
        r=cv2.matchTemplate(reg,T,cv2.TM_SQDIFF_NORMED);_,_,mn,_=cv2.minMaxLoc(r);dx,dy=sx0+mn[0]-x0,sy0+mn[1]-y0
        nx,ny=c['neck'][0]+PS+dx,c['neck'][1]+PT+dy;cx,cy=hx+dx,hy+dy
        h,w=a.shape[:2];yy,xx=np.mgrid[0:h,0:w]
        H,S,V=hsv(a);A=a[...,3]>40
        sh,tr=classes(k,a)
        l,nn=ndi.label(sh)
        if nn:
            sz=ndi.sum(sh,l,range(1,nn+1));keep=[j+1 for j in range(nn) if sz[j]>60];cen=ndi.center_of_mass(sh,l,keep) if keep else []
            tors=1+int(np.argmax(sz));td=ndi.binary_dilation(l==tors,iterations=7)
            sh2=np.zeros_like(sh);
            for j in range(1,nn+1):
                m=l==j
                if j==tors or (k=='hg' and sz[j-1]>25 and cen_y(m)<ny+110) or (td&m).any() and not(k in('jm','yb') and sz[j-1]>120 and _round(m)): sh2|=m
            if k=='bc':sh2=sh.copy()
            rk=sh&~sh2;sh=sh2
            if k in('jm','yb'):
                rk=rk&(yy<np.where(l==tors)[0].max()-12)
            else:rk=np.zeros_like(rk)
            ty=np.where(l==tors)[0];wy=np.percentile(ty,99.2)+3
        if nn and k!='bc':sh[int(wy):]=False
        else: rk=np.zeros_like(sh)
        b=a.copy().astype(np.float32);L=(a[...,:3]@np.array([.3,.59,.11])).astype(np.float32)
        # 라켓 색 정리: 유니폼과 같은 색이던 고무면 → 빨강
        if rk.any():
            rk=ndi.binary_dilation(rk,iterations=6)&A&((k=='yb')&(H>185)&(H<228)&(S>.4)&(V>60))|rk
            v=(V/ max(1,np.median(V[rk])));b[rk,0]=np.clip(205*v[rk],0,255);b[rk,1]=np.clip(40*v[rk],0,255);b[rk,2]=np.clip(48*v[rk],0,255)
        ell=((xx-cx)/rx)**2+((yy-cy)/ry)**2<1
        med=MED[k]
        val=np.clip(165*(L/med),30,235)
        if k=='mp':
            # 세일러 깃 · 흰 줄 · 넥타이 정리
            ys,xs=np.where(l==tors);hull=cv2.convexHull(np.stack([xs,ys],1).astype(np.int32));hz=np.zeros((h,w),np.uint8);cv2.fillConvexPoly(hz,hull,1);hz=hz>0
            skn=(H<34)&(S>.2)&(S<.62)&(V>120)&(yy>ny+2);skn=ndi.binary_dilation(ndi.binary_opening(skn,iterations=2),iterations=4)&((H<40)|(L<60))
            Z=hz&A&(np.abs(xx-nx)<86)&(yy>ny-6)&(yy<ny+84)&~skn
            inn=ndi.binary_erosion(hz&A,iterations=3);Z&=(L>34)|inn
            base=cv2.GaussianBlur(np.where(sh,np.clip(L,100,135),118).astype(np.float32),(0,0),9)
            grad=np.clip((yy-ny)/84.,0,1);val=np.where(Z,165*(base/med)*(.9+.1*grad),val);sh=sh|Z
            wy=np.percentile(ys,99);sh|=A&(H>188)&(H<230)&(S>.13)&(L>42)&(yy<wy-3)&(yy>ny)&ndi.binary_dilation(sh,iterations=9)
        if k=='yb':
            wy=np.percentile(np.where(sh)[0],99);sh|=A&(H>188)&(H<230)&(S>.2)&(L>30)&(yy<wy-3)&(yy>ny-4)&ndi.binary_dilation(sh,iterations=6)
        if k=='hg':
            # 긴 머리 걷어내고 등판 채우기
            hair=A&(V<95)&(S<.55)&(yy<ny+125)&(np.abs(xx-nx)<62);hc=hair&~((H>205)&(H<240)&(S>.35)&(V>45)&(yy>ny+85))
            op=ndi.binary_opening(hc,iterations=2);l2,n2=ndi.label(op)
            seed=l2[int(cy)-10:int(cy)+22,int(cx)-14:int(cx)+15];ids=[u for u in np.unique(seed) if u]
            hm=np.isin(l2,ids) if ids else op;hm=ndi.binary_dilation(hm,iterations=3)&(hc|(A&(V<150)&(S<.4)))
            hm=ndi.binary_closing(hm,iterations=3)&~sh
            ys,xs=np.where(sh);pts=np.stack([xs,ys],1)
            ap=(H<40)&(S>.12)&(V>150)&(yy>ny+14)&(yy<ny+78)&(np.abs(xx-nx)>24)&(np.abs(xx-nx)<74)&ndi.binary_dilation(hm,iterations=11);ay,ax=np.where(ap)
            if len(ay)>20:pts=np.vstack([pts,np.stack([ax,ay],1)])
            pts=np.vstack([pts,[[nx-17,ny-2],[nx+17,ny-2]]]).astype(np.int32);hull=cv2.convexHull(pts);hz=np.zeros((h,w),np.uint8);cv2.fillConvexPoly(hz,hull,1);hz=hz>0
            ly=np.where(hm)[0].max() if hm.any() else 0
            sk=(H<40)&(S>.12)&(V>150);hm=(ndi.binary_closing(ndi.binary_dilation(hm,iterations=5),iterations=4)&~sk&~((V>95)&(H>192)&(H<212)&(S>.5)))|hm
            fill=hm&hz&(yy<ys.max()-6);clr=(hm|ell&(yy<ny-2)&~sh)&~fill
            b[clr,3]=0;edge=fill&~ndi.binary_erosion(hz,iterations=2)
            blur=cv2.GaussianBlur((sh*val).astype(np.float32),(0,0),9)/np.maximum(.02,cv2.GaussianBlur(sh.astype(np.float32),(0,0),9))
            val=np.where(fill,np.clip(blur*.5+82,125,185),val);sh=sh|fill;b[fill,3]=255
            ho=ndi.binary_fill_holes(sh)&~sh;l4,n4=ndi.label(ho)
            for j in range(1,n4+1):
                if (l4==j).sum()<260:sh|=l4==j;val[l4==j]=150
            if edge.any():sh&=~edge;b[edge,:3]=(18,16,28)
        else:
            rm=ell&~(sh&(yy>ny-10))&~(tr&(yy>ny-12))
            # 목 아래 옷깃 바깥 선은 남기고 머리 · 목만 지움
            rm&=(yy<ny+1)
            b[rm,3]=0
            if k=='bc': # 수염 끝
                br=A&(S<.2)&(V>120)&(np.abs(xx-nx)<48)&(yy<ny+26)&(yy>ny-40)&~sh;b[ndi.binary_dilation(br,iterations=2)&~sh&(yy<ny+26),3]=0
                belt=A&(H>6)&(H<34)&(S>.5)&(V>110)&(yy>ny+70)&(yy<ny+190);bl,bn=ndi.label(ndi.binary_dilation(tr&(yy>ny+60),iterations=6)|belt);belt=belt&np.isin(bl,np.unique(bl[tr&(yy>ny+60)]));tr=tr&False
                bz=ndi.binary_dilation(belt,iterations=1);val=np.where(belt,np.clip(150*(L/ (np.median(L[belt]) if belt.any() else 1)),90,200),val);sh=sh|belt
            if k=='mp':
                cap=A&(yy<ny-6)&(np.abs(xx-nx)<50)&(S<.25)&(V>120);b[ndi.binary_dilation(cap,iterations=2),3]=0
        if k=='mp':
            rt=A&((H<14)|(H>345))&(S>.55)&(np.abs(xx-nx)<48)&(yy<ny+22)&(yy>ny-14);b[rt&(yy<ny),3]=0;q=rt&(yy>=ny);sh=sh|q;val=np.where(q,140,val)
        # 목 언저리 · 떨어진 조각 정리
        nk=(np.abs(xx-nx)<26)&(yy<ny+3)&(yy>ny-60)&~sh&~tr
        if k!='hg':b[nk,3]=0
        l3,n3=ndi.label(b[...,3]>30)
        if n3>1:
            z=ndi.sum(b[...,3]>30,l3,range(1,n3+1));mb=1+int(np.argmax(z))
            for j in range(1,n3+1):
                if j!=mb and z[j-1]<260:b[l3==j,3]=0
        # 부호화: 셔츠=초록, 띠=자홍
        o=b.copy();w1=sh;o[w1,0]=0;o[w1,2]=0;o[w1,1]=val[w1]
        tm=np.median(L[tr]) if tr.any() else 1
        tv=np.clip(170*L/tm,40,235);o[tr,0]=tv[tr];o[tr,2]=tv[tr];o[tr,1]=0
        # 가장자리 초록 잔광 제거
        ed=(o[...,3]>0)&(ndi.binary_dilation(o[...,3]<20,iterations=2))&~sh&(o[...,1]>np.maximum(o[...,0],o[...,2])+8);o[ed,1]=np.maximum(o[ed,0],o[ed,2])
        o=o.astype(np.uint8)
        if c.get('mir'):o=o[:,::-1].copy();nx=w-1-nx
        out.append(o);anc.append((nx,ny))
        if dbg:pass
    return out,anc
def cen_y(m):return np.where(m)[0].mean()
def _round(m):
    ys,xs=np.where(m);bh=ys.max()-ys.min()+1;bw=xs.max()-xs.min()+1;return .6<bw/bh<1.7 and m.sum()/(bw*bh)>.62 and m.sum()<3200
def decode(o,c1,c2):
    o=o.astype(np.float32);r,g,b=o[...,0],o[...,1],o[...,2];s=np.maximum(0,g-np.maximum(r,b));t=np.maximum(0,np.minimum(r,b)-g);R=np.stack([r-t,g-s,b-t],-1)
    def col(c,q):q=(q/165.)[...,None];c=np.array(c,np.float32);return np.where(q<=1,c*q,c+(255-c)*(q-1)*.45)
    out=R+col(c1,s)*(s>0)[...,None]+col(c2,t)*(t>0)[...,None];return np.dstack([np.clip(out,0,255),o[...,3]]).astype(np.uint8)
if __name__=='__main__':
    fs=[0,3,12,14,16,18,23,27,34,42,44,46,50,57,62,68,72,77]
    rows=[]
    for k in CFG:
        o,an=run(k,fs);h=max(x.shape[0] for x in o);W=Image.new('RGB',(len(fs)*150,310),(200,200,210))
        for i,(f,q) in enumerate(zip(o,an)):
            d=decode(f,(230,60,70),(255,220,80));im=Image.fromarray(d);s=.5;im=im.resize((int(im.width*s),int(im.height*s)),Image.LANCZOS);W.paste(im,(i*150-10,0),im)
            W.putpixel((int(i*150-10+q[0]*s),int(q[1]*s)),(0,0,255))
        rows.append(W)
    A=Image.new('RGB',(rows[0].width,310*len(rows)));[A.paste(r,(0,i*310)) for i,r in enumerate(rows)];A.save('bake1.png')
