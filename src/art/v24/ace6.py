import sys,os;sys.path.insert(0,'/home/claude/sr');sys.path.insert(0,'/home/claude/w');sys.path.insert(0,'/home/claude/v24')
os.chdir('/home/claude/w')
import prebake as P
from prebake import cap
import sr6;sr6.FAST=True
from sr6 import *;from PIL import Image;import json,time
mot=json.load(open('/home/claude/w/mot.json'));Z={'front':1.6,'back':1.35}
def despill(o,n):
    if n=='baekcut':return o
    a=o[...,3];ins=cv2.distanceTransform((np.pad(a,1)>120).astype(np.uint8),cv2.DIST_L2,3)[1:-1,1:-1];f=o[...,:3].astype(np.int16);m=np.maximum(f[...,0],f[...,2]);sel=(ins<7)&(a>0)&(f[...,1]>m);o[...,1][sel]=m[sel].astype(np.uint8);return o
def page(n,v,p):
    fn=f'/home/claude/v24/mot/{n}_{v}_{p}.webp'
    if os.path.exists(fn):return
    t=time.time();im=np.array(Image.open(f'/home/claude/sr/mot_src/{n}_{v}_{p}.webp').convert('RGBA'));cu=np.array(Image.open(f'/home/claude/ping-master/img/mot/{n}_{v}_{p}.webp').convert('RGBA'));d=mot[n][v];fw,fh=d['fw'],d['fh'];z=Z[v];FW,FH=round(fw*z),round(fh*z);W=np.zeros((FH*5,FW*10,4),np.uint8);P.PS=0
    for i in range(50):
        y,x=i//10*fh,i%10*fw;f=im[y:y+fh,x:x+fw].copy();q=cu[y:y+fh,x:x+fw]
        if v=='back':P.PS=26;f=cap(np.pad(f,((0,0),(26,26),(0,0))))[:,26:-26].copy()
        f[...,3]=np.minimum(f[...,3],cv2.dilate(q[...,3],np.ones((3,3),np.uint8)))
        W[i//10*FH:(i//10+1)*FH,i%10*FW:(i%10+1)*FW]=despill(up(f,z),n)[:FH,:FW]
    Image.fromarray(W).save(fn,quality=82,method=4,alpha_quality=85);print(n,v,p,W.shape,os.path.getsize(fn)//1024,'KB',round(time.time()-t),'s',flush=True)
if __name__=='__main__':
    for v in (["front","back"] if len(sys.argv)<2 else ["back"]):
        for n in (sys.argv[1:] or mot):
            for p in (0,1):page(n,v,p)
