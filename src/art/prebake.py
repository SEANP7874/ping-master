# 생성 선수 12명: 얼굴에 맞는 몸을 하나로 고정해 뒷모습 80프레임을 미리 합쳐 둠
# 상의 = 초록(0,v,0) · 배색 = 자홍(v,0,v) · 머리카락 = 청록(0,v,v)
from heads import *
import json,os
from concurrent.futures import ProcessPoolExecutor
OUT='/home/claude/ping-master/img/gen/';os.makedirs(OUT,exist_ok=True)
# 몸, 가로 배율, 다리 세로 배율, 머리 배율
TY={'m_average':('yb',.97,1,1),'m_slim':('jm',.95,1,1),'m_muscular':('yb',1.13,1,1.0),'m_big':('mp',1.02,1,1.0),'m_elder':('bc',.97,1,1),'m_kid':('jm',.9,.84,.86),
'f_average':('hg',1.0,1,1),'f_slim':('hg',.95,1,1),'f_muscular':('hg',1.1,1,1),'f_big':('hg',1.27,.95,1.04),'f_elder':('hg',1.08,.93,1),'f_kid':('hg',.93,.84,.86)}
S=.8;PX=26;PYT=14
def key2(hd):
    o=hd.astype(np.float32);r,g,b=o[...,0],o[...,1],o[...,2];s=np.maximum(0,g-np.maximum(r,b));o[...,2]=b+s;return np.clip(o,0,255).astype(np.uint8)
def over(dst,src):
    a=src[...,3:]/255.;b=dst[...,3:]/255.;A=a+b*(1-a);C=(src[...,:3]*a+dst[...,:3]*b*(1-a))/np.maximum(A,1e-4);return np.dstack([C,A*255])
def warp(im,M,wh):
    p=im.astype(np.float32);al=p[...,3:]/255;p=np.dstack([p[...,:3]*al,p[...,3]]);q=cv2.warpAffine(p,M.astype(np.float32),wh,flags=cv2.INTER_AREA if M[0,0]<.6 else cv2.INTER_LINEAR);qa=np.maximum(q[...,3:],1)/255;q[...,:3]=np.clip(q[...,:3]/qa,0,255);return q
def cap(f):
    # 원본 영상에서 화면 끝에 잘린 라켓을 둥글게 마무리
    f=f.copy();h,w=f.shape[:2]
    for side in (0,1):
        a=f[...,3]>120;cols=range(0,60) if side==0 else range(w-1,w-61,-1);e=None
        for x in cols:
            if a[:,x].sum()>5:e=x;break
        bd=PS+3 if side==0 else w-4-PS
        if e is None or not (PS-4<=(e if side==0 else w-1-e)<=PS+24) or (f[:,bd,3]>12).sum()<8:continue
        ex=e+(5 if side==0 else -5);l,n=ndi.label(f[:,ex,3]>150)
        for j in range(1,n+1):
            ys=np.where(l==j)[0];hh=len(ys)
            if hh<12 or hh>110:continue
            y0,y1=ys[0],ys[-1];c=(y0+y1)/2;r=(y1-y0)/2;cw=min(PS+18,max(5,r*.85));dr=-1 if side==0 else 1
            inner=f[int(c-r*.5):int(c+r*.5)+1,ex-dr*4,:3].mean(0)
            for d in range(0,int(cw)+1):
                x=ex+dr*d
                if x<0 or x>=w:break
                q=1-(d/cw)**2;rr=r*np.sqrt(max(q,0));Y=np.arange(int(c-rr),int(c+rr)+1);Y=Y[(Y>=0)&(Y<h)]
                if len(Y)==0:continue
                t=np.sqrt((d/cw)**2+((Y-c)/max(r,1))**2);ink=t>1-3.2/max(r,6)
                f[max(0,int(c-r)-2):int(c+r)+3,x]=0;f[Y,x,:3]=np.where(ink[:,None],[16,14,22],inner);f[Y,x,3]=255
    return f
def one(a):
    k,frames=a;bk,sx,ly,hs=TY[k];o,an=run(bk,frames);h,w=o[0].shape[:2];n=CFG[bk]['n'];d=mot[n]['back'];cx=d['cx']+PS;cx=w-cx if CFG[bk].get('mir') else cx
    foot=d['foot']+PT;hip=foot-d['ref']*.5*1.0
    fw=(int(w*sx*S)+2*PX)//2*2;fh=(int((h-(foot-hip)*(1-ly))*S)+PYT)//2*2
    hd,(hx,hy)=head(k);hd=key2(hd);lg=k in LONG;ims=[];nks=[];nbs=[]
    A=np.array(an,float);vx=np.gradient(A[:,0]) if len(A)>2 else np.zeros(len(A))
    ccx=cx*sx*S+PX;yoff=PYT+(foot-hip)*(1-ly)*0
    for i,(f,q) in enumerate(zip(o,an)):
        f=cap(f)
        # 몸: 가로 배율 + 다리만 세로로 줄임
        X=np.arange(fw,dtype=np.float32);Y=np.arange(fh,dtype=np.float32);mx=(X-PX)/(sx*S);yy=(Y-PYT)/S;top=hip;my=np.where(yy<top,yy,top+(yy-top)/ly)
        p=f.astype(np.float32);al=p[...,3:]/255;p=np.dstack([p[...,:3]*al,p[...,3]]);p=cv2.GaussianBlur(p,(0,0),.45)
        gx,gy=np.meshgrid(mx.astype(np.float32),my.astype(np.float32));b=cv2.remap(p,gx,gy,cv2.INTER_LINEAR);ba=np.maximum(b[...,3:],1)/255;b[...,:3]=np.clip(b[...,:3]/ba,0,255)
        s=.42*hs*S;nx=q[0]*sx*S+PX;ny=(q[1]+4)*S+PYT
        ang=np.clip(-vx[i]*.55,-7,7)*(1 if lg else .35);R=cv2.getRotationMatrix2D((float(hx),float(hy)),float(ang),s);R[0,2]+=nx-hx;R[1,2]+=ny-hy
        H=cv2.GaussianBlur(hd.astype(np.float32)*np.dstack([hd[...,3:]/255.]*3+[np.ones_like(hd[...,3:],float)]).astype(np.float32),(0,0),.9);ha=np.maximum(H[...,3:],1)/255;H[...,:3]=H[...,:3]/ha
        hh=warp(np.clip(H,0,255),R,(fw,fh))
        c=over(np.zeros((fh,fw,4),np.float32),hh);c=over(c,b)
        if lg:c=over(c,hh)
        else:
            H2=H.copy();H2[int(hy-12):]=0;c=over(c,warp(np.clip(H2,0,255),R,(fw,fh)))
        c=np.clip(c,0,255).astype(np.uint8);c[c[...,3]<5]=0;ims.append(c);nks.append([round(nx),round(ny)])
        gb=np.clip(b,0,255).astype(np.uint8);nb=numb0(gb,nx,ny);nbs.append(nb)
    ft=(hip+(foot-hip)*ly)*S+PYT;ref=(d['ref']*.5+(foot-hip)*0+d['ref']*.5*ly)*S if 1 else 0
    return k,ims,dict(fw=fw,fh=fh,cols=5,per=20,n=80,fps=10,ref=round(ref,1),foot=round(ft,1),cx=round(ccx,1),nb=nbs,nk=nks)
def numb0(g,nx,ny):
    a=g.astype(int);sh=(a[...,3]>200)&(a[...,1]-np.maximum(a[...,0],a[...,2])>40);L=[];Rr=[]
    for y in range(int(ny+52),min(g.shape[0],int(ny+88))):
        x=np.where(sh[y])[0]
        if len(x)<16:continue
        br=np.where(np.diff(x)>5)[0];st=[0,*(br+1)];en=[*br,len(x)-1];j=int(np.argmax([x[e]-x[s] for s,e in zip(st,en)]));L.append(x[st[j]]);Rr.append(x[en[j]])
    if not L:return [round(nx),round(ny+50),60]
    l,r=np.median(L),np.median(Rr);return [round((l+r)/2*.7+nx*.3),round(ny+50),round(r-l)]
def demo(c,hair,skin=(1,1,1),c1=(47,143,232),c2=(22,36,94)):
    o=c.astype(np.float32);r,g,b=o[...,0],o[...,1],o[...,2];hs=np.maximum(0,np.minimum(g,b)-r);gs=np.maximum(0,g-np.maximum(r,b));f=np.clip(hs/np.maximum(g,1),0,1)
    out=o[...,:3].copy();H=hramp(hs,hair);out=np.where((hs>14)[...,None],o[...,:3]*(1-f[...,None])+H*f[...,None],out)
    q=(gs/165.)[...,None];col=np.where(q<=1,np.array(c1)*q,np.array(c1)+(255-np.array(c1))*(q-1)*.45);bb=o[...,:3].copy();bb[...,1]-=gs;out=np.where((gs>6)[...,None]&(hs<=14)[...,None],bb+col,out)
    return np.dstack([np.clip(out,0,255),o[...,3]]).astype(np.uint8)
if __name__=='__main__':
    if sys.argv[1]=='test':
        fr=[3,14,24,34,47,60,72];W=Image.new('RGB',(12*165,len(fr)*250),(110,125,160));hc=[(122,74,42),(56,52,63),(50,48,56),(50,48,56),(223,226,234),(56,52,63),(168,112,60),(56,52,63),(138,42,58),(110,64,36),(200,200,210),(240,138,176)]
        with ProcessPoolExecutor(2) as ex:
            for j,(k,ims,m) in enumerate(ex.map(one,[(k,fr) for k in TY])):
                for r,c in enumerate(ims):
                    im=Image.fromarray(demo(c,hc[j]));s=250/470;im=im.resize((int(im.width*s),int(im.height*s)),Image.LANCZOS);W.paste(im,(j*165+80-int(m['cx']*s),r*250+245-int(m['foot']*s)),im)
        W.save('pre.png')
    else:
        meta={}
        with ProcessPoolExecutor(2) as ex:
            for k,ims,m in ex.map(one,[(k,range(80)) for k in TY]):
                t=0
                for p in range(4):
                    W=np.zeros((m['fh']*4,m['fw']*5,4),np.uint8)
                    for i in range(20):y,x=i//5*m['fh'],i%5*m['fw'];W[y:y+m['fh'],x:x+m['fw']]=ims[p*20+i]
                    fn=OUT+f'{k}_{p}.webp';Image.fromarray(W).save(fn,quality=86,method=4,alpha_quality=90);t+=os.path.getsize(fn)
                # 검증: 프레임마다 다리 · 몸통 픽셀이 있는지
                for i,c in enumerate(ims):
                    a=c[...,3]>60;assert a[int(m['foot']-m['ref']*.4):].sum()>1500 and a[int(m['foot']-m['ref']*.75):int(m['foot']-m['ref']*.45)].sum()>3000,(k,i)
                meta[k]=m;print(k,m['fw'],m['fh'],m['ref'],t//1024,flush=True)
        json.dump(meta,open('gen.json','w'),separators=(',',':'))
