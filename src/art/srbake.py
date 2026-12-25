import sys;sys.path.insert(0,'/home/claude/sr')
import os;os.environ['OMP_NUM_THREADS']='1'
import prebake as P
from prebake import *
import onnxruntime as ort
_S=None
def up(im,sc):
    """im RGBA uint8 → sc배 선명 확대 (4배 확대 후 축소)"""
    global _S
    if _S is None:
        so=ort.SessionOptions();so.intra_op_num_threads=1;_S=ort.InferenceSession('/home/claude/sr/sr.onnx',so)
    H,W=im.shape[:2];oh,ow=round(H*sc),round(W*sc);out=np.zeros((oh,ow,4),np.uint8);ys,xs=np.where(im[...,3]>8)
    if len(ys)==0:return out
    y0,y1,x0,x1=max(0,ys.min()-6),min(H,ys.max()+7),max(0,xs.min()-6),min(W,xs.max()+7);c=im[y0:y1,x0:x1];a=c[...,3:].astype(np.float32)/255
    rgb=np.clip(c[...,:3]*a+np.array([16,14,24])*(1-a),0,255).astype(np.uint8);q=np.pad(rgb,((8,8),(8,8),(0,0)),'edge').transpose(2,0,1)[None].astype(np.float32)/255
    r=_S.run(None,{'x':q})[0][0].transpose(1,2,0)[32:-32,32:-32]*255;A=cv2.resize(c[...,3].astype(np.float32),(r.shape[1],r.shape[0]),interpolation=cv2.INTER_CUBIC);A=np.clip((A-128)*1.9+128,0,255)
    M=np.array([[sc/4,0,x0*sc+sc/8-.5],[0,sc/4,y0*sc+sc/8-.5]],np.float32)
    k=4/sc;p=np.dstack([r*(A[...,None]/255),A]).astype(np.float32);p=cv2.GaussianBlur(p,(0,0),k*.36);o=cv2.warpAffine(p,M,(ow,oh),flags=cv2.INTER_LINEAR);oa=np.maximum(o[...,3:],1)/255;o[...,:3]=np.clip(o[...,:3]/oa,0,255);o=np.clip(o,0,255).astype(np.uint8);o[o[...,3]<6]=0;return o
def rekey(o):
    # 확대하면서 섞인 색 열쇠를 다시 또렷하게
    return o
Q=1.25
def gen(k):
    _,ims,m=one((k,range(80)));ims=[up(c,Q) for c in ims];fh,fw=ims[0].shape[:2];t=0
    for p in range(4):
        W=np.zeros((fh*4,fw*5,4),np.uint8)
        for i in range(20):y,x=i//5*fh,i%5*fw;W[y:y+fh,x:x+fw]=ims[p*20+i]
        fn=OUT+f'{k}_{p}.webp';Image.fromarray(W).save(fn,quality=84,method=4,alpha_quality=88);t+=os.path.getsize(fn)
    for i,c in enumerate(ims):
        a=c[...,3]>60;F=m['foot']*Q;R=m['ref']*Q;assert a[int(F-R*.4):].sum()>2000 and a[int(F-R*.75):int(F-R*.45)].sum()>4000,(k,i)
    m.update(fw=fw,fh=fh,ref=round(m['ref']*Q,1),foot=round(m['foot']*Q,1),cx=round(m['cx']*Q,1),nb=[[round(v*Q) for v in b] for b in m['nb']],hk=[[round(v*Q) for v in b] for b in m['nk']]);del m['nk'];return k,m,t
def ace(a):
    n,v,p=a;im=np.array(Image.open(f'/home/claude/sr/mot_src/{n}_{v}_{p}.webp').convert('RGBA'));d=mot[n][v];fw,fh=d['fw'],d['fh'];P.PS=0;t=0
    for i in range(50):
        y,x=i//10*fh,i%10*fw;f=im[y:y+fh,x:x+fw]
        if v=='back':
            g=np.pad(f,((0,0),(26,26),(0,0)));P.PS=26;f=cap(g)[:,26:-26]
        im[y:y+fh,x:x+fw]=up(f,1)
    fn=f'/home/claude/ping-master/img/mot/{n}_{v}_{p}.webp';Image.fromarray(im).save(fn,quality=86,method=4,alpha_quality=90);return fn,os.path.getsize(fn)//1024
if __name__=='__main__':
    from multiprocessing import get_context
    with get_context('spawn').Pool(2) as ex:
        if sys.argv[1]=='gen':
            meta={}
            for k,m,t in ex.imap(gen,list(TY)):meta[k]=m;print(k,m['fw'],m['fh'],t//1024,flush=True);json.dump(meta,open('gen.json','w'),separators=(',',':'))
        else:
            for r in ex.imap(ace,[(n,v,p) for v in ('back','front') for n in mot for p in (0,1)]):print(*r,flush=True)
