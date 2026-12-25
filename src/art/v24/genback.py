import sys,os;sys.path.insert(0,'/home/claude/v24')
import sr6;from sr6 import *;from PIL import Image;import json,re,time
sr6.FAST=True;Z=1.3
M=json.loads(re.search(r'GEN_META=(\{.*\});?',open('/home/claude/v24/mixmeta_v23.js').read(),re.S)[1].rstrip(';\n '));OUT='/home/claude/v24/genb/';os.makedirs(OUT,exist_ok=True)
E=lambda n:cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(n,n))
def collar(f,m):
    """큰 체형: 원래 세일러 깃에 남은 파란색을 상의 색 열쇠로"""
    h,w=f.shape[:2];yy=np.mgrid[0:h,0:w][0];q=cv2.cvtColor(f[...,:3],cv2.COLOR_RGB2HSV);H=q[...,0].astype(int)*2;S=q[...,1]/255.;V=q[...,2].astype(np.float32);on=f[...,3]>30
    g=on&(H>95)&(H<145)&(S>.6);gy=np.where(g)[0];lim=np.percentile(gy,55) if len(gy) else 0
    b=on&(H>196)&(H<250)&(S>.28)&(V>40)&(yy<lim)&(yy>gy.min()-14 if len(gy) else False);w2=on&(S<.3)&(V>150)&(yy<lim)&(cv2.dilate((b|g).astype(np.uint8),E(9))>0)&(cv2.dilate(b.astype(np.uint8),E(13))>0)
    s=np.clip(V/205*165,20,175)
    for k in (b,w2):f[k,0]=0;f[k,2]=0;f[...,1][k]=s[k].astype(np.uint8)
    return f
for k in (sys.argv[1:] or M):
    m=M[k];fw,fh=m['fw'],m['fh'];FW,FH=round(fw*Z),round(fh*Z)
    for p in range(4):
        fn=f'{OUT}{k}_{p}.webp'
        if os.path.exists(fn):continue
        t=time.time();im=np.array(Image.open(f'/home/claude/v24/gen_v23/{k}_{p}.webp').convert('RGBA'));W=np.zeros((FH*4,FW*5,4),np.uint8)
        for i in range(20):
            y,x=i//5*fh,i%5*fw;f=im[y:y+fh,x:x+fw].copy()
            if k.endswith('big'):f=collar(f,m)
            W[i//5*FH:(i//5+1)*FH,i%5*FW:(i%5+1)*FW]=up(f,Z)[:FH,:FW]
        Image.fromarray(W).save(fn,quality=82,method=4,alpha_quality=86);print(k,p,W.shape,os.path.getsize(fn)//1024,round(time.time()-t),flush=True)
