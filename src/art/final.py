from heads import *
import json
OUT='/home/claude/ping-master/img/mix/';import os;os.makedirs(OUT,exist_ok=True)
meta={'b':{},'h':{}}
from concurrent.futures import ProcessPoolExecutor
def numb(f,q,s):
    nx,ny=q;g=f[...,1].astype(int);sh=(f[...,3]>200)&(g-np.maximum(f[...,0],f[...,2]).astype(int)>40);ys=range(int(ny+70),int(ny+112));L=[];R=[]
    for y in ys:
        x=np.where(sh[y])[0]
        if len(x)<20:continue
        # 가장 긴 연속 구간
        br=np.where(np.diff(x)>5)[0];st=[0,*(br+1)];en=[*br,len(x)-1];j=int(np.argmax([x[e]-x[a] for a,e in zip(st,en)]));L.append(x[st[j]]);R.append(x[en[j]])
    if not L:return [round(nx*s),round((ny+66)*s),60]
    l,r=np.median(L),np.median(R);return [round((l+r)/2*s*.7+nx*s*.3),round((ny+66)*s),round((r-l)*s)]
def one(k):
    o,an=run(k);h,w=o[0].shape[:2];s=.8;fw,fh=int(w*s)//2*2,int(h*s)//2*2
    W=np.zeros((fh*8,fw*10,4),np.uint8)
    for i,f in enumerate(o):
        p=f.astype(np.float32);al=p[...,3:]/255;p[...,:3]*=al;q=cv2.resize(p,(fw,fh),interpolation=cv2.INTER_AREA);qa=np.maximum(q[...,3:],1)/255;q[...,:3]=np.clip(q[...,:3]/qa,0,255)
        W[i//10*fh:(i//10+1)*fh,i%10*fw:(i%10+1)*fw]=q.astype(np.uint8)
    im=Image.fromarray(W);im.save(OUT+k+'.webp',quality=88,method=4,alpha_quality=92,exact=False)
    n=CFG[k]['n'];d=mot[n]['back'];cx=(d['cx']+PS);cx=w-cx if CFG[k].get('mir') else cx
    return k,dict(fw=fw,fh=fh,cols=10,per=80,n=80,fps=10,ref=round(d['ref']*s,1),foot=round((d['foot']+PT)*s,1),cx=round(cx*s,1),nk=[[round(a*s),round(b*s)] for a,b in an],nb=[numb(f,q,s) for f,q in zip(o,an)])
with ProcessPoolExecutor(2) as ex:
    for k,m in ex.map(one,CFG): meta['b'][k]=m;print(k,m['fw'],m['fh'],os.path.getsize(OUT+k+'.webp'))
# 머리 묶음 (칸 176×220 · 0.5배)
CW,CH=176,176;W=np.zeros((CH*2,CW*6,4),np.uint8)
for i,k in enumerate(HD):
    o,(nx,ny)=head(k);o=o[:352,:352];t=np.zeros((352,352,4),np.uint8);t[:o.shape[0],:o.shape[1]]=o
    p=t.astype(np.float32);al=p[...,3:]/255;p[...,:3]*=al;q=cv2.resize(p,(CW,CH),interpolation=cv2.INTER_AREA);q[...,:3]=np.clip(q[...,:3]/(np.maximum(q[...,3:],1)/255),0,255)
    W[i//6*CH:(i//6+1)*CH,i%6*CW:(i%6+1)*CW]=q.astype(np.uint8);meta['h'][k]=[i,nx/2,ny/2,1 if k in LONG else 0]
Image.fromarray(W).save(OUT+'heads.webp',quality=94,method=6);print(os.path.getsize(OUT+'heads.webp'))
json.dump(meta,open('/home/claude/w/mix.json','w'),separators=(',',':'))
