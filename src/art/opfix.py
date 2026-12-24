import cv2,numpy as np,subprocess,sys,math
from PIL import Image
W,H,FPS=720,1280,24
SRC='/home/claude/w/opening_src.mp4'
rng=np.random.default_rng(7)
def load(p):
    a=np.array(Image.open(p).convert('RGBA')).astype(np.float32)/255;a[...,:3]*=a[...,3:];return a
S={k:load(f'src/{k}.png') for k in ['mapado_f','mapado_p','gobaram_f','gobaram_p']}
P='/home/claude/ping-master/img/char/'
F={n:load(P+f'{n}_front.webp') for n in ['hangang','mapado','yoonbi','neunggeum','jeongmil','baekcut','padoyeon','gobaram']}
def spr(dst,im,cx,cy,sc,rot=0,tint=None,ax=.5,ay=.5,shear=0,alpha=1,interp=cv2.INTER_AREA):
    h,w=im.shape[:2];M=cv2.getRotationMatrix2D((w*ax,h*ay),rot,sc);M[0,1]+=shear;M[0,2]+=cx-w*ax-shear*h*ay;M[1,2]+=cy-h*ay
    # 축소가 크면 먼저 줄여 계단 방지
    if sc<.55:
        k=sc/.9;im=cv2.resize(im,None,fx=k,fy=k,interpolation=cv2.INTER_AREA);M=M.copy();M[:,:2]/=k
    r=cv2.warpAffine(im,M,(W,H),flags=cv2.INTER_LINEAR);a=r[...,3:]*alpha;c=r[...,:3]*alpha
    if tint is not None:c=tint(c,r[...,3:])
    dst*=(1-a);dst+=c;return a
def grad(c0,c1,c2=None):
    y=np.linspace(0,1,H,dtype=np.float32)[:,None,None];c0,c1=np.float32(c0)/255,np.float32(c1)/255
    if c2 is None:g=c0*(1-y)+c1*y
    else:c2=np.float32(c2)/255;g=np.where(y<.5,c0*(1-2*y)+c1*2*y,c1*(2-2*y)+c2*(2*y-1))
    return np.repeat(g,W,1).copy()
def noise(seed,oct=5):
    r=np.random.default_rng(seed);o=np.zeros((H,W*2),np.float32);a=1
    for k in range(oct):
        n=r.random((3*2**k+2,4*2**k+2)).astype(np.float32);o+=cv2.resize(n,(W*2,H),interpolation=cv2.INTER_CUBIC)*a;a*=.52
    return (o-o.min())/(o.max()-o.min())
N1,N2=noise(1),noise(2)
def wave(dst,t,base,amp,col,foam,sp,ph,lw=5):
    xs=np.arange(-10,W+20,6);y=base+amp*(np.sin(xs*.011+t*sp+ph)+.45*np.sin(xs*.027-t*sp*1.4+ph*2)-.25*np.abs(np.sin(xs*.019+t*sp*.7)))
    pts=np.stack([xs,y],1);poly=np.vstack([pts,[[W+20,H+20],[-20,H+20]]]).astype(np.int32)
    cv2.fillPoly(dst,[poly],tuple(float(c)/255 for c in col),cv2.LINE_AA)
    cv2.polylines(dst,[pts.astype(np.int32)],False,tuple(float(c)/255 for c in foam),lw,cv2.LINE_AA)
    p2=pts+[0,16];cv2.polylines(dst,[p2.astype(np.int32)],False,tuple(float(c)/255*.6+.4*float(d)/255 for c,d in zip(foam,col)),2,cv2.LINE_AA)
class Spray:
    def __init__(s,n,seed,y0,cols):
        r=np.random.default_rng(seed);s.r=r;s.n=n;s.p=[(r.uniform(-.1,1.1)*W,y0+r.uniform(-20,60),r.uniform(-90,90),-r.uniform(350,980),r.uniform(0,1.4),r.uniform(3,13)) for _ in range(n)];s.c=cols
    def draw(s,dst,t,cyc=1.4):
        for i,(x,y,vx,vy,ph,sz) in enumerate(s.p):
            u=(t+ph)%cyc;X=x+vx*u;Y=y+vy*u+760*u*u;
            if Y>H+20:continue
            k=max(.25,1-u/cyc);cv2.ellipse(dst,(int(X),int(Y)),(max(1,int(sz*k*.75)),max(1,int(sz*k*1.15))),math.degrees(math.atan2(vy+1520*u,vx))+90,0,360,s.c[i%len(s.c)],-1,cv2.LINE_AA)
def bolt(dst,p0,p1,t,w=5,seed=0,glow=(1,.82,.3)):
    r=np.random.default_rng(int(t*24)//2+seed*99);n=16;pts=[]
    d=np.array(p1,float)-p0;nr=np.array([-d[1],d[0]])/np.linalg.norm(d)
    for i in range(n+1):
        q=np.array(p0)+d*i/n;o=0 if i in(0,n) else r.uniform(-9,9);pts.append(q+nr*o)
    pts=np.int32(pts);q=np.zeros((H//4,W//4,3),np.float32);cv2.polylines(q,[pts//4],False,glow,w,cv2.LINE_AA);q=cv2.GaussianBlur(q,(0,0),5);dst+=cv2.resize(q,(W,H))*1.5
    cv2.polylines(dst,[pts],False,glow,w+4,cv2.LINE_AA);cv2.polylines(dst,[pts],False,(1,1,.94),max(2,w-1),cv2.LINE_AA)
def speed(dst,cx,cy,t,al,col=(1,1,1),n=46,r0=420):
    if al<=0:return
    r=np.random.default_rng(int(t*24)//2);L=np.zeros((H,W),np.float32)
    for _ in range(n):
        a=r.uniform(0,2*math.pi);w=r.uniform(.004,.018);R=r.uniform(r0,r0+240);q=[(cx+math.cos(a)*R,cy+math.sin(a)*R),(cx+math.cos(a-w)*1700,cy+math.sin(a-w)*1700),(cx+math.cos(a+w)*1700,cy+math.sin(a+w)*1700)];cv2.fillPoly(L,[np.int32(q)],float(r.uniform(.4,1)),cv2.LINE_AA)
    dst[:]=dst*(1-L[...,None]*al)+np.float32(col)*L[...,None]*al
def glint(dst,x,y,r,al):
    if al<=0:return
    q=np.zeros((H//2,W//2),np.float32);x,y,r=x/2,y/2,r/2
    for a,l in ((0,1),(math.pi/2,1),(math.pi/4,.45),(3*math.pi/4,.45)):
        dx,dy=math.cos(a)*r*l,math.sin(a)*r*l;nx,ny=-math.sin(a)*r*.05,math.cos(a)*r*.05
        cv2.fillPoly(q,[np.int32([(x-dx,y-dy),(x+nx,y+ny),(x+dx,y+dy),(x-nx,y-ny)])],1.,cv2.LINE_AA)
    q=q+cv2.GaussianBlur(q,(0,0),r*.12)*1.6;dst+=cv2.resize(q,(W,H))[...,None]*np.float32([1,.98,.9])*al
ease=lambda x:1-(1-min(1,max(0,x)))**3
SP1=Spray(90,3,H-90,[(1,1,1),(.86,.95,1),(.7,.88,.98)]);SP2=Spray(80,5,H-60,[(1,1,1),(.8,.97,1),(.62,.9,.97)])
def storm(t):
    g=grad((22,30,58),(38,58,92),(18,34,62));n=np.roll(N1,int(-t*46),1)[:,:W]*.6+np.roll(N2,int(-t*90),1)[:,:W]*.4
    lv=np.digitize(n,[.36,.48,.60,.72]).astype(np.float32)/4;c=np.float32([92,118,158])/255;g=g*(1-lv[...,None]*.55)+c*lv[...,None]*.55
    fl=max(0,1-abs(t-.12)*7)+max(0,1-abs(t-2.62)*6)*1.1+max(0,1-abs(t-3.7)*7)*.6;g+=np.float32([.42,.5,.62])*fl*(.4+lv[...,None])
    wave(g,t,H-300,34,(30,66,112),(150,190,220),1.6,0);wave(g,t,H-215,40,(26,84,140),(210,235,248),2.1,2);return g
def sunny(t):
    g=grad((30,132,214),(98,190,240),(196,236,250));n=np.roll(N2,int(-t*30),1)[:,:W];y=np.linspace(0,1,H,dtype=np.float32)[:,None];m=n*1.05-.18*np.abs(y-.62)*3
    for th,c in ((.50,(206,232,247)),(.56,(236,247,253)),(.63,(255,255,255))):
        q=np.clip((m-th)*70,0,1)[...,None]*.95;g=g*(1-q)+np.float32(c)/255*q
    wave(g,t,H-330,26,(24,146,190),(236,252,255),1.3,0);wave(g,t,H-235,34,(12,116,168),(255,255,255),1.8,1.7);return g
def poly_mask(l,r,off=0):
    m=np.zeros((H,W),np.uint8);cv2.fillPoly(m,[np.int32([(0,l*H+off),(W,r*H+off),(W,H),(0,H)])],255,cv2.LINE_AA);return m.astype(np.float32)[...,None]/255
def panel(kind,t,cut):
    """t=장면 시작부터 초, cut=클로즈업으로 바뀌는 시각"""
    a=t<cut;u=t if a else t-cut
    g=storm(t) if kind=='mapado' else sunny(t)
    sh=6*max(0,1-u*4);ox=math.sin(t*95)*sh;oy=math.cos(t*77)*sh
    br=math.sin(t*3.1)
    if a:
        k=ease(u*3.2);sc={'mapado':.74,'gobaram':.70}[kind]*(1+.035*u);x=W*.5+(1-k)*W*1.1*(1 if kind=='mapado' else -1);
        im=S[kind+'_f'];cy={'mapado':H*.495,'gobaram':H*.515}[kind]
        speed(g,W/2,H*.86,t,.5*max(0,1-u*1.6))
        # 뒤쪽 잔상
        if k<.98:
            for j in (3,2,1):spr(g,im,x+(1-k)*170*j*(1 if kind=='mapado' else -1),cy,sc,0,None,.5,.02,alpha=.22)
        spr(g,im,x+ox,cy+oy+br*3,sc,.6*math.sin(t*1.7),None,.5,.02,shear=0)
    else:
        k=ease(u*5);im=S[kind+'_p'];sc=({'mapado':.80,'gobaram':.80}[kind])*(1.22-.22*k)*(1+.022*u)
        speed(g,W/2,H*.78,t,.75*max(0,1-u*.9)+.16,r0=360)
        cx,ax,ay,cy={'mapado':(W*.53,.62,.30,H*.735),'gobaram':(W*.50,.50,.28,H*.74)}[kind]
        spr(g,im,cx+ox*2,cy+oy*2+br*3,sc,-1.2+.9*math.sin(t*1.9),None,ax,ay)
        gx,gy={'mapado':(W*.50,H*.832),'gobaram':(W*.30,H*.672)}[kind];gl=max(0,1-abs(u-.55)*3.2)
        glint(g,gx,gy,150*gl,gl)
    if kind=='mapado':wave(g,t,H-(36 if a else 44),30,(34,104,166),(255,255,255),2.6,4,7);SP1.draw(g,t)
    else:wave(g,t,H-(36 if a else 44),24,(10,132,182),(255,255,255),2.1,3,7);SP2.draw(g,t)
    g=np.clip(g,0,1);
    if kind=='mapado':g*=np.float32([.93,.97,1.02])
    return g
# --- 8인 등장 ---
ORDER=['neunggeum','jeongmil','hangang','yoonbi','mapado','padoyeon','gobaram','baekcut']
COL={'hangang':(90,190,255),'mapado':(70,130,255),'yoonbi':(255,220,70),'neunggeum':(255,90,50),'jeongmil':(170,110,255),'baekcut':(70,220,130),'padoyeon':(255,130,190),'gobaram':(255,160,60)}
def rim(im,col):
    a=im[...,3];b=cv2.GaussianBlur(a,(0,0),5);r=np.clip(a-np.roll(b,(9,-7),(0,1)),0,1)*a;return r[...,None]*np.float32(col)/255
RIM={n:rim(F[n],COL[n]) for n in ORDER}
def fig(dst,n,x,foot,h,lit,al=1,flash=0,refl=True):
    im=F[n];s=h/im.shape[0];d=.07+.93*lit;q=im.copy();q[...,:3]=im[...,:3]*np.float32([d*(.75+.25*lit),d*(.85+.15*lit),d*1.0])+RIM[n]*(1.15-.55*lit)*im[...,3:]
    q[...,:3]=np.minimum(q[...,:3]+flash*im[...,3:],im[...,3:]);q[...,3]=im[...,3]
    if refl:
        r=q[::-1].copy();fade=np.linspace(.34,0,r.shape[0],dtype=np.float32)[:,None,None]**1.0;r=r*np.clip(fade*1.0-.0,0,1);r[int(r.shape[0]*.5):]=0;spr(dst,r,x,foot-4,s,0,None,.5,0,alpha=al)
    spr(dst,q,x,foot,s,0,None,.5,.985,alpha=al)
def hall(t,pan):
    g=grad((4,8,24),(10,24,56),(6,12,30));fy=int(H*.80)
    # 바닥
    y=np.linspace(0,1,H-fy,dtype=np.float32)[:,None,None];g[fy:]=np.float32([14,40,86])/255*(1-y*.75)+np.float32([30,90,150])/255*np.exp(-y*9)*.6
    L=np.zeros((H//2,W//2,3),np.float32)
    for i in range(12):
        x=(i*190-pan*.35)%(12*190)-200;x/=2
        if -160<x<W/2+160:
            w=60;cv2.fillPoly(L,[np.int32([(x-8,40),(x+8,40),(x+w,H/2*.82),(x-w,H/2*.82)])],(.06,.13,.24),cv2.LINE_AA);cv2.circle(L,(int(x),40),9,(1.6,1.8,2.0),-1,cv2.LINE_AA)
    L=cv2.GaussianBlur(L,(0,0),6);g+=cv2.resize(L,(W,H));return g
def lineup(t,T):
    pan_t=2.3;STEP=300
    if t<pan_t:
        e=t/pan_t;e=e*e*(3-2*e)*.55+e*.45;pan=-60+e*(STEP*8-W+130);g=hall(t,pan)
        for i,n in enumerate(ORDER):
            x=i*STEP+150-pan
            if not -260<x<W+260:continue
            on=.10+pan_t*(i+.1)/8.6*.86;lit=ease((t-on)*7);fl=max(0,1-abs(t-on-.05)*9)*.8
            hgt=820*{'neunggeum':.86,'mapado':1.05,'baekcut':.97}.get(n,1);fig(g,n,x,H*.86,hgt,lit*.95,1,fl)
        dst=g
    else:
        u=t-pan_t;k=ease(u*2.6);g=hall(t,900);bz=1.16-.16*k+.02*u
        back=[('baekcut',.14),('gobaram',.39),('mapado',.64),('jeongmil',.88)];front=[('neunggeum',.13),('yoonbi',.37),('hangang',.62),('padoyeon',.87)]
        speed(g,W/2,H*.5,t,.32*max(0,1-u*1.1),(.6,.85,1),40,500)
        for lay,(ps,foot,h) in enumerate(((back,H*.735,560),(front,H*.885,640))):
            for i,(n,x) in enumerate(ps):
                k2=ease((u-.05*i-lay*.06)*4.5);X=W/2+(x-.5)*W*bz;fig(g,n,X,foot+(1-k2)*160,h*bz*{'neunggeum':.9,'mapado':1.05}.get(n,1),1,k2,max(0,.7-u*2.2),lay==1)
        dst=g
        if u<.14:dst+=1-u/.14
    # 부유 입자
    r=np.random.default_rng(11)
    for _ in range(46):
        x=(r.uniform(0,W)-t*r.uniform(20,120))%W;y=(r.uniform(0,H)-t*r.uniform(30,90))%H;c=r.uniform(.3,.9);cv2.circle(dst,(int(x),int(y)),int(r.uniform(1,4)),(c*.6,c*.85,c),-1,cv2.LINE_AA) if dst[int(y),int(x)].max()<.7 else None
    # 위아래 시네마 띠
    dst[:int(H*.045)]=0;dst[-int(H*.045):]=0
    return np.clip(dst,0,1)
A0,A1,B0,B1,BC,C0,C1,CC=16.4166,20.0,20.0,24.9583,22.46,24.9583,29.75,27.42
END0=52.9
def proc(i,fr):
    t=i/FPS
    if A0<=t<A1-1e-6:
        g=lineup(t-A0,A1-A0)
        if t<A0+.3:g=np.clip(g+np.float32([1,.86,.6])*(1-(t-A0)/.3)**1.5,0,1)
        return (g*255).astype(np.uint8)
    if B0<=t<B1-1e-6 or C0-1e-6<=t<C1-1e-6:
        m=t<B1-1e-6;k='mapado' if m else 'gobaram';u=t-(B0 if m else C0);cut=(BC-B0) if m else (CC-C0)
        l,r=(.652,.300) if m else ((.300,.668) if u<cut else (.405,.625))
        g=panel(k,u,cut);f=fr.astype(np.float32)/255;M=poly_mask(l,r,-6)
        o=f*(1-M)+g*M
        # 부딪히는 불꽃
        if u<1.3:
            rg=np.random.default_rng(5 if m else 6);cx,cy=W*.5,((.652+.3)/2 if m else (.3+.668)/2)*H
            c=max(0,1-u*2.4);q=np.zeros((H//4,W//4,3),np.float32);cv2.circle(q,(W//8,int(cy/4)),int(30*c+1),(1,.85,.55),-1);o+=cv2.resize(cv2.GaussianBlur(q,(0,0),12),(W,H))*c*2.0
            L=np.zeros((H,W,3),np.float32)
            for _ in range(70):
                an=rg.uniform(0,6.283);v=rg.uniform(260,1100);life=rg.uniform(.35,1.25)
                if u>life:continue
                d=v*(1-math.exp(-u*3))/3;x=cx+math.cos(an)*d*1.6;y=cy+math.sin(an)*d+420*u*u;ln=v*.05*(1-u/life)+4;k=1-u/life
                cv2.line(L,(int(x),int(y)),(int(x-math.cos(an)*ln*1.6),int(y-math.sin(an)*ln)),(1*k+.1,.72*k,.28*k),3 if v>600 else 2,cv2.LINE_AA)
            o+=L+cv2.GaussianBlur(L,(0,0),6)*.9
        bolt(o,(-10,l*H-6),(W+10,r*H-6),t,5,seed=1 if m else 2,glow=(1,.80,.28))
        if not m and u>=cut and u<cut+.12 or m and cut<=u<cut+.12:o+= .38*(1-(u-cut)/.12)
        return (np.clip(o,0,1)*255).astype(np.uint8)
    if t>=END0:
        out=fr.copy()
        # 가림막 · 탁구대에 생긴 실제 상표처럼 보이는 나비 무늬 지우기
        for (x0,y0,x1,y1) in ((330,1018,392,1066),(395,1236,460,1279)):
            c=out[y0:y1,x0:x1];L=c.max(2).astype(int);bg=np.median(c[:6].reshape(-1,3),0);d=np.abs(c.astype(int)-cv2.GaussianBlur(c,(0,0),14).astype(int)).max(2)
            mk=((d>16)&(L>np.median(L)+14)).astype(np.uint8)*255;mk=cv2.dilate(mk,np.ones((5,5)));mk[:2]=mk[-2:]=0;mk[:,:2]=mk[:,-2:]=0
            if mk.any():out[y0:y1,x0:x1]=cv2.inpaint(c,mk,4,cv2.INPAINT_TELEA)
        return out
    return fr
if __name__=='__main__':
    if len(sys.argv)>1 and sys.argv[1]=='test':
        ts=[float(x) for x in sys.argv[2:]];im=[]
        for t in ts:
            raw=subprocess.run(['ffmpeg','-v','error','-ss',f'{t:.3f}','-i',SRC,'-frames:v','1','-f','rawvideo','-pix_fmt','rgb24','-'],capture_output=True).stdout
            im.append(cv2.resize(proc(int(round(t*FPS)),np.frombuffer(raw,np.uint8).reshape(H,W,3)),(300,533),interpolation=cv2.INTER_AREA))
        n=8;rows=[np.hstack(im[i:i+n]+[np.zeros_like(im[0])]*(n-len(im[i:i+n]))) for i in range(0,len(im),n)];Image.fromarray(np.vstack(rows)).save('optest.png');sys.exit()
    rd=subprocess.Popen(['ffmpeg','-v','error','-i',SRC,'-f','rawvideo','-pix_fmt','rgb24','-'],stdout=subprocess.PIPE)
    wr=subprocess.Popen(['ffmpeg','-v','error','-y','-f','rawvideo','-pix_fmt','rgb24','-s',f'{W}x{H}','-r','24','-i','-','-i',SRC,'-map','0:v','-map','1:a','-c:a','copy','-c:v','libx264','-preset','slow','-crf','23','-maxrate','2600k','-bufsize','5M','-pix_fmt','yuv420p','-movflags','+faststart','opening_new.mp4'],stdin=subprocess.PIPE)
    i=0
    while True:
        b=rd.stdout.read(W*H*3)
        if len(b)<W*H*3:break
        wr.stdin.write(proc(i,np.frombuffer(b,np.uint8).reshape(H,W,3)).tobytes());i+=1
    wr.stdin.close();wr.wait();print(i)
