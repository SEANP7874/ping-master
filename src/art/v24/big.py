from hdb import *
TM=track('mapado',0,(80,50,122,98),(100,74),(20,0,190,180))
def K(n):return cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(n,n))
def blobs(m,mn):
    l,c=ndi.label(m,E3);z=ndi.sum(m,l,range(1,c+1)) if c else [];r=np.zeros_like(m)
    for j in range(1,c+1):
        if z[j-1]>=mn:r|=l==j
    return r
def bigb(i):
    H=despill(hd('mapado',i).copy());h,w=H.shape[:2];yy,xx=np.mgrid[0:h,0:w].astype(np.float32);fx,fy=[2*v for v in TM[i][:2]];dx=xx-fx;dy=yy-fy;R=H[...,:3];A=H[...,3].astype(np.float32);on=A>60
    q=cv2.cvtColor(R,cv2.COLOR_RGB2HSV);hu=q[...,0].astype(int)*2;S=q[...,1]/255.;V=q[...,2].astype(np.float32)
    red=on&((hu<14)|(hu>345))&(S>.55)
    # 라켓
    rr=op(red&(V>195)&(S>.8),K(17));rr=dil(blobs(rr,300),K(9))&on&((red)|(V<120))
    dk=op(on&(V<72)&(S<.55)&~((dy<-44)&(dy>-70)&(abs(dx)<60)),K(23));dk=dil(blobs(dk,700),K(7))&on&(yy<fy+260) if i>9 else np.zeros_like(on);dk&=~((hu>205)&(hu<250)&(S>.35)&(dy>150))
    rk=rr|dk
    if rk.any():
        l,c=ndi.label(rk,E3);z=ndi.sum(rk,l,range(1,c+1));rk=l==1+int(np.argmax(z));ys,xs=np.where(rk);hull=np.zeros((h,w),np.uint8);cv2.fillConvexPoly(hull,cv2.convexHull(np.stack([xs,ys],1).astype(np.int32)),1)
        if rk.sum()/hull.sum()>.8:rk=(hull>0)&on
        rk=dil(rk,K(5))&on
    skin=on&(hu<40)&(S>.18)&(S<.68)&(V>105)&~red&~rk
    capz=((dx/70)**2+((dy+78)/52)**2<1)|((abs(dx)<62)&(dy>-88)&(dy<-38));face=((dx/60)**2+((dy+22)/58)**2<1)|((abs(dx)<56)&(dy>-60)&(dy<0));neck=(abs(dx)<34-np.clip((dy-20)*.45,0,30))&(dy>8)&(dy<(54 if 43<=i<=49 else 74))
    blue=on&(hu>=186)&(hu<222)&(S>.33)&(V>62)&(dy>-6)&(yy<fy+300)&~rk;blue|=on&(hu>=186)&(hu<240)&(S>.33)&(dy>-6)&(dy<150)&~rk
    low=dy>150;blue&=~(low&((V<106)&(hu>=211)|(hu>=219)));bl=op(blue&low,K(9));blue=(dil(op(blue,E3),E5)&blue&~low)|(dil(blobs(bl,900),K(7))&blue&low)
    hand=np.zeros_like(on)
    if i>9:
        far=skin&~(((dx/58)**2+((dy+20)/62)**2<1));big=op(far,K(7));hand=big&((dy<-40)|(abs(dx)>40)|dil(rk,K(41)))
        if rk.any() and rk[np.clip(int(fy)-60,0,h-1):int(fy)+60,max(0,int(fx)-50):int(fx)+50].mean()>.2:hand|=op(skin&(dy>34)&dil(rk,K(61)),K(5))
        hand=dil(hand,K(5))&(skin|(on&(V<110)))&~blue
    rm=(capz|face|(neck&~((S<.34)&(V>140)&(dy>40))))&~blue&~rk&~hand
    ed=cv2.distanceTransform((A>120).astype(np.uint8),cv2.DIST_L2,3)
    wh=on&(V>150)&(S<.5)&((hu>180)&(hu<245)|(S<.12))&dil(blue,K(11))&(dy>-4)&~rk
    trim=wh&(ed>7)&(dy<170);trim|=dil(trim,K(5))&on&(V>120)&(S<.62)&(hu>170)&~rk&(ed>4);rim=wh&~trim
    torso=cl(blue|trim,K(25));tz=(dy>12)&(dy<205)&(abs(dx)<92)
    tie=red&~rk&tz&(V<225);tie=blobs(tie,60);tie=dil(tie,K(9))&(red|(V<100))&~rk&~skin&tz
    tie|=dil(tie,K(5))&~skin&~rk&tz&on
    tie|=dil(tie,K(17))&(V<128)&~skin&~rk&tz&on&(ed>9)&~dil(trim,K(3))
    ball=on&(S<.42)&(V>150)&(dy>110)&(dy<290)&(abs(dx)<100)&~trim&~rk&torso;ball=dil(blobs(op(ball,E5),60),K(23))&~skin&on if ball.any() else ball
    sp=on&(V<120)&tz&~skin&~rk&~trim&(ed>12);l,c=ndi.label(sp,E3)
    if c:
        z=ndi.sum(sp,l,range(1,c+1));sp=np.isin(l,1+np.where(z<90)[0]);tie|=dil(sp,K(7))&tz&~skin&~rk&~trim
    fill=tie|ball;sh=(blue|rim|fill)&~trim
    sh|=on&(V<92)&dil(sh,K(9))&~skin&~rk&~rm&~((hu>=222)&(dy>150))&(yy<fy+290)&~hand
    lum=np.where(rim,215,V);small=cv2.resize(np.clip(lum,0,255).astype(np.uint8),(w//2,h//2),interpolation=cv2.INTER_AREA);bad=cv2.resize((dil(fill,K(7))|~blue|(V<85)).astype(np.uint8),(w//2,h//2),interpolation=cv2.INTER_NEAREST)
    if fill.any():
        # 넥타이 자리는 주변 상의의 밝은 면 색으로 매끈하게 채움
        ok=((bad==0)&(small>158)).astype(np.float32);num=cv2.GaussianBlur(small.astype(np.float32)*ok,(0,0),16);den=cv2.GaussianBlur(ok,(0,0),16);inp=cv2.resize(num/np.maximum(den,1e-3),(w,h),interpolation=cv2.INTER_CUBIC);inp=np.where(inp<120,190,inp)
        k=cv2.GaussianBlur(dil(fill,E3).astype(np.float32),(0,0),1.3);lum=lum*(1-k)+inp*k
    out=R.astype(np.float32);s=np.clip(lum/200*165,14,238);out[sh]=0;out[...,1][sh]=s[sh]
    tv=np.clip(V/235*170,40,225);out[trim]=0;out[...,0][trim]=tv[trim];out[...,2][trim]=tv[trim]
    m=skin&~rm;out[m]*=SKIN/np.array((240,176,130.));
    G=(R.astype(np.float32)/255*(A[...,None]/255)).astype(np.float32);kp=gf(G,(~rm).astype(np.float32),4,1e-3);A2=A*np.clip((kp-.5)*5+.5,0,1)
    o=np.dstack([np.clip(out,0,255),A2]).astype(np.uint8);l,c=ndi.label(o[...,3]>90,E3)
    if c>1:
        z=ndi.sum(o[...,3]>90,l,range(1,c+1))
        for j in range(1,c+1):
            if z[j-1]<900:o[dil(l==j,E5),3]=0
    return o,(fx/2,fy/2)
if __name__=='__main__':
    R=[];L=[int(x) for x in sys.argv[1].split(',')]
    for i in L:
        o,_=bigb(i);d=decode(o);b=(d[...,:3]*(d[...,3:]/255.)+np.array([150,160,190])*(1-d[...,3:]/255.)).astype(np.uint8);R.append(b[:600])
    n=6;Image.fromarray(np.vstack([np.hstack(R[k:k+n]) for k in range(0,len(R),n)])).save('/tmp/g.jpg',quality=90)
