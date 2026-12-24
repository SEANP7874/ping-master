from heads import *
import os
FA={'m_average':(167,253),'m_slim':(167,253),'m_muscular':(165,246),'m_big':(165,268),'m_elder':(167,256),'m_kid':(168,320),'f_average':(168,268),'f_slim':(170,266),'f_muscular':(127,293),'f_big':(160,273),'f_elder':(168,283),'f_kid':(148,300)}
CXF={'m_average':304,'m_slim':305,'m_muscular':345,'m_big':345,'m_elder':307,'m_kid':321,'f_average':324,'f_slim':310,'f_muscular':339,'f_big':328,'f_elder':303,'f_kid':351}
P=70
def load(k):
    a=np.array(Image.open(f'/home/claude/ping-master/img/pool/{k}_front.webp').convert('RGBA'));return np.pad(a,((P,0),(P,P),(0,0)))
def split(k):
    a=load(k);nx=CXF[k]-165+FA[k][0]+P;ny=FA[k][1]+P
    H,S,V=hsv(a);A=a[...,3]>60;L=a[...,:3]@np.array([.3,.59,.11]);h,w=A.shape;yy,xx=np.mgrid[0:h,0:w]
    gray=A&(S<.16)&(L>70)&(L<200);l,n=ndi.label(gray);sd=l[ny+45:ny+150,nx-70:nx+70];ids=[u for u in np.unique(sd) if u and (l==u).sum()>300]
    # 옷 = 목선 아래 회색 덩어리 + 어깨쪽 조각
    shirt=np.isin(l,ids);
    for u in range(1,n+1):
        m=l==u;c=m.sum()
        if c>250 and u not in ids and np.where(m)[0].mean()>ny-34 and (k[2:] not in('elder',) or np.where(m)[0].mean()>ny-20):shirt|=m
    m=A&~shirt&(yy<ny+3)
    if k in('f_big','f_average','f_muscular'):m=A&~shirt&(yy<ny+90)&((yy<ny+3)|(L<78))
    lx={'m_big':(114,80),'m_elder':(75,58),'m_average':(66,60),'m_slim':(62,58),'m_muscular':(100,72)}.get(k)
    if lx:m&=~((yy>ny-lx[0])&(np.abs(xx-nx)>lx[1]))
    core=ndi.binary_opening(m,iterations=4);l2,n2=ndi.label(core);z=ndi.sum(core,l2,range(1,n2+1));core=l2==1+int(np.argmax(z))
    m=m&ndi.binary_dilation(core,iterations=5);l2,n2=ndi.label(m);z=ndi.sum(m,l2,range(1,n2+1));m=l2==1+int(np.argmax(z))
    hd=a.copy();aa=np.clip(cv2.GaussianBlur(m.astype(np.float32),(0,0),.8)*510-60,0,255);hd[...,3]=np.minimum(hd[...,3],aa).astype(np.uint8)
    # 머리를 뗀 몸: 머리 자리를 지우고 옷 안쪽 구멍은 회색으로 메움
    bd=a.copy();rm=ndi.binary_dilation(m,iterations=1)
    body=A&~rm;ys,xs=np.where(shirt);hull=cv2.convexHull(np.stack([xs,ys],1).astype(np.int32));hz=np.zeros((h,w),np.uint8);cv2.fillConvexPoly(hz,hull,1)
    fill=(rm|((k=='f_big')&(hz>0)&(~A|(L<60)&(np.abs(xx-nx)<112)&(yy<ny+70))))&(hz>0)&(yy>ny-(62 if k=='f_big' else 52 if k=='m_big' else 30))&(yy<ny+88);bd[rm&~fill,3]=0;bd[fill,:3]=np.median(a[...,:3][shirt&(yy<ny+60)],0);bd[fill,3]=255
    ed=fill&~ndi.binary_erosion(hz>0,iterations=4)&(np.abs(xx-nx)>30);bd[ed,:3]=(16,14,24)
    # 목선 윗부분 잔여물
    l3,n3=ndi.label(bd[...,3]>30);z=ndi.sum(bd[...,3]>30,l3,range(1,n3+1));mb=1+int(np.argmax(z))
    bd[(l3!=mb)&(l3>0)&(yy<ny+40),3]=0
    return hd,bd,(nx,ny)
if __name__=='__main__':
    OUT='/home/claude/ping-master/img/mix/f/';os.makedirs(OUT,exist_ok=True)
    SP={k:split(k) for k in FA};B=['average','slim','muscular','big','elder','kid'];tot=0;prev=[]
    for sx in 'mf':
        for bi in B:
            bk=f'{sx}_{bi}';_,bd,(bx,by)=SP['f_slim' if bk=='f_average' else bk]
            for hi in B:
                hk=f'{sx}_{hi}';hd,_,(hx,hy)=SP[hk]
                s=1.
                if bi=='kid' and hi!='kid':s=1.2
                elif hi=='kid' and bi!='kid':s=.84
                if bi=='big' and hi!='big':s*=1.06
                T=Image.fromarray(load(bk)) if bi==hi else None
                if T is None:
                    T=Image.fromarray(bd);h=Image.fromarray(hd);h=h.resize((int(h.width*s),int(h.height*s)),Image.LANCZOS);C=Image.new('RGBA',(T.width+200,T.height+100));C.paste(T,(100,100));
                    H_=Image.new('RGBA',C.size);H_.paste(h,(int(100+bx-hx*s),int(100+by-hy*s)));C=Image.alpha_composite(C,H_)
                else:C=Image.new('RGBA',(T.width+200,T.height+100));C.paste(T,(100,100))
                bb=C.getbbox();C=C.crop(bb);prev.append(C.copy());C=C.resize((int(C.width*.7),int(C.height*.7)),Image.LANCZOS);C.save(OUT+f'{sx}_{bi}_{hi}.webp',quality=86,method=4);tot+=os.path.getsize(OUT+f'{sx}_{bi}_{hi}.webp')
    W=Image.new('RGB',(12*190,6*330),(110,120,150))
    for i,c in enumerate(prev):
        c.thumbnail((186,326));W.paste(c,((i//6)*190,(i%6)*330),c)
    W.save('/home/claude/w/fronts.jpg',quality=92);print(tot)
