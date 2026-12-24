import sys;sys.path.insert(0,'/home/claude/w')
from bake import *
HD={'m_average':(165,192),'m_slim':(165,197),'m_muscular':(163,150),'m_big':(165,141),'m_elder':(160,179),'m_kid':(165,247),
'f_average':(178,212),'f_slim':(178,205),'f_muscular':(150,230),'f_big':(165,212),'f_elder':(160,214),'f_kid':(168,246)}
LONG={'f_average':345,'f_slim':215,'f_muscular':330,'f_big':318}
def head(k):
    im=Image.open(f'/home/claude/ping-master/img/pool/{k}_back.webp').convert('RGBA');a=np.array(im)
    al=a[:60,:,3];cx=int(np.where(al>128)[1].mean());x0=cx-165;pad_=max(0,-x0);a=np.pad(a,((0,0),(pad_,60),(0,0)));x0+=pad_;a=a[:430,x0:x0+345].copy()
    nx,ny=HD[k];H,S,V=hsv(a);A=a[...,3]>60;L=a[...,:3]@np.array([.3,.59,.11]);h,w=A.shape;yy,xx=np.mgrid[0:h,0:w]
    gray=A&(S<.16)&(L>88)&(L<215);l,n=ndi.label(gray)
    sd=l[ny+70:ny+120,60:280];ids=[u for u in np.unique(sd) if u and (l==u).sum()>400];shirt=np.isin(l,ids)
    if k in('m_elder','f_elder'):shirt&=yy>ny-6
    m=A&~shirt
    lim=LONG.get(k,ny+4)
    m&=yy<lim
    if k in LONG:
        dark=(L<84)|((yy<ny+2));core=ndi.binary_opening(m&dark,iterations=4);l2,n2=ndi.label(core);sz=ndi.sum(core,l2,range(1,n2+1));core=l2==(1+int(np.argmax(sz)))
        up=ndi.binary_opening(m&(yy<ny-6),iterations=2)
        z=ndi.binary_dilation(core,iterations=5)|up;m=m&z;m=ndi.binary_fill_holes(m)
        sk=(H<34)&(S>.12)&(V>140);m&=~((yy>ny+3)&sk)
    else:
        # 옷깃 곡선 위만
        m&=(yy<ny+3)|((np.abs(xx-nx)<60)&(yy<ny+3))
    if k=='f_slim':m&=~((yy>ny-9)&(S<.2)&(L>84)&(np.abs(xx-nx)<48))
    l3,n3=ndi.label(m);z=ndi.sum(m,l3,range(1,n3+1));m=l3==(1+int(np.argmax(z)))
    # 피부 / 머리 구분
    skin=m&(H<36)&(S>.14)&(V>168)
    if k=='m_average':skin&=(V>205)&((yy>120)&((xx<100)|(xx>222))|(yy>172))
    skin=ndi.binary_opening(skin,iterations=1)
    line=m&(L<30)&ndi.binary_dilation(skin,iterations=3)
    hair=m&~ndi.binary_dilation(skin,iterations=1)&~line
    o=a.copy();o[~m,3]=0
    med={'m_average':80,'m_elder':200,'f_elder':165}.get(k,46)
    if k in('m_elder','f_elder'): v=np.clip(L/med*150,20,250)
    elif k=='m_average': v=np.clip(L/med*95,10,250)
    else: v=np.clip((L-14)*2.35,8,250)
    o[hair,0]=0;o[hair,2]=0;o[hair,1]=v[hair].astype(np.uint8)
    # 윤곽 부드럽게
    aa=cv2.GaussianBlur(m.astype(np.float32),(0,0),.8);o[...,3]=np.minimum(o[...,3],np.clip(aa*2*255-60,0,255)).astype(np.uint8)
    return o,(nx,ny)
def hramp(q,base):
    q=q/255.;b=np.array(base,np.float32);d=b*.22;hi=b+(255-b)*.55
    t=q[...,None];return np.where(t<.5,d+(b-d)*(t/.5),b+(hi-b)*((t-.5)/.5))
def dech(o,base):
    o=o.astype(np.float32);r,g,b=o[...,0],o[...,1],o[...,2];s=np.maximum(0,g-np.maximum(r,b));f=np.clip(s/np.maximum(g,1),0,1)
    out=o[...,:3]*(1-f[...,None])+hramp(s,base)*f[...,None];return np.dstack([np.clip(out,0,255),o[...,3]]).astype(np.uint8)
if __name__=='__main__':
    W=Image.new('RGB',(6*345,4*350),(90,150,90));cols=[(150,90,50),(70,64,90),(60,60,70),(210,170,90),(215,215,225),(180,60,60)]
    for i,k in enumerate(HD):
        o,q=head(k)
        for r in range(2):
            im=Image.fromarray(dech(o,cols[(i+r*3)%6]));W.paste(im,(i%6*345,(i//6+r*2)*350),im)
    W.save('heads2.png')
