import sys;sys.argv=['x','0']
from big import *
sys.path.insert(0,'/home/claude/fb');from heads import matte,EYE
import json
OUT='/home/claude/ping-master/img/gen/';Z=1.6;W2=Z/2
CH={'m_average':1.48,'m_slim':1.40,'m_muscular':1.55,'m_big':1.62,'m_elder':1.55,'m_kid':1.18,'f_average':1.36,'f_slim':1.30,'f_muscular':1.36,'f_big':1.60,'f_elder':1.48,'f_kid':1.14}
WX={'m_slim':.94,'f_slim':.95,'m_muscular':1.07,'f_muscular':1.04,'m_kid':.98,'f_elder':.98}
def gf_(i):
    o,q=build('neunggeum',girl,TG,i,0)
    if 40<=i<=52:
        H=hd('neunggeum',i);hs=cv2.cvtColor(H[...,:3],cv2.COLOR_RGB2HSV);h=hs[...,0].astype(int)*2;S=hs[...,1]/255.;yy,xx=np.mgrid[0:H.shape[0],0:H.shape[1]];fx,fy=q
        m=((h<14)|(h>340))&(S>.35)&(S<.74)&(hs[...,2]<205)&(H[...,3]>60)&(yy<2*fy+130)&(np.abs(xx-2*fx)>56);m=dil(op(m,E5),np.ones((9,9),np.uint8))&(hs[...,2]<205)&~((h>14)&(h<340)&(S<.5));o[m,3]=0
    return o,q
FN={'f':(gf_,'neunggeum',38,231.),'m':(lambda i:build('jeongmil',boy,TB,i,0),'jeongmil',29,254.6),'b':(bigb,'mapado',23,251.4)}
REP={'m':{43:42,14:15},'f':{13:14},'b':{23:22,13:12,14:15,38:39,48:49}}
def body(b):
    f,n,dc,_=FN[b];d=mot[n]['front'];fw,fh=round(d['fw']*Z),round(d['fh']*Z);an=[];P=[np.zeros((fh*4,fw*10,4),np.uint8) for _ in range(2)]
    for i in range(80):
        o,(fx,fy)=f(REP[b].get(i,i));p=o.astype(np.float32);al=p[...,3:]/255.;p[...,:3]*=al;q=cv2.resize(p,(fw,fh),interpolation=cv2.INTER_AREA);aa=np.maximum(q[...,3:],1e-3)/255.;q[...,:3]/=aa;q[q[...,3]<7]=0
        y,x=i%40//10*fh,i%10*fw;P[i//40][y:y+fh,x:x+fw]=np.clip(q,0,255).astype(np.uint8);an.append([round(float(fx)*Z,1),round((float(fy)+dc)*Z,1)])
    for k in (0,1):
        fn=f'{OUT}F_{b}_{k}.webp';Image.fromarray(P[k]).save(fn,quality=84,method=5,alpha_quality=88);print(b,k,P[k].shape,os.path.getsize(fn)//1024,flush=True)
    return {'fw':fw,'fh':fh,'foot':round(d['foot']*Z,1),'cx':round(d['cx']*Z,1),'an':an}
if __name__=='__main__':
    meta={'body':{},'head':{}}
    old=json.load(open('/home/claude/v24/fmeta.json')) if len(sys.argv)>9 else None
    for b in FN:meta['body'][b]=body(b)
    SX=0;Q=.7;cells=[]
    for k in EYE:
        im,m,q,(cx,cy,d),face=matte(k)
        if k=='f_average':
            yy,xx=np.mgrid[0:q.shape[0],0:q.shape[1]];q&=~((xx<cx-d*1.55)&(yy>cy+d*.62));q=largest(q)|(q&(xx>cx+d))
        ys,xs=np.where(q);x0,x1,y0,y1=max(0,xs.min()-3),min(q.shape[1],xs.max()+4),max(0,ys.min()-3),ys.max()+4
        g=cv2.GaussianBlur(u8(q)*255,(0,0),1.1)[y0:y1,x0:x1];w,h=round((x1-x0)*Q),round((y1-y0)*Q);g=cv2.resize(g,(w,h),interpolation=cv2.INTER_AREA)
        A=np.where(im[...,3]>60)[0];foot=A.max();ch=cy+CH[k]*d;b='b' if k.endswith('big') else 'f' if k[0]=='f' or k=='m_kid' else 'm'
        s=FN[b][3]/(foot-ch)*Z;meta['head'][k]={'b':b,'s':round(float(s),4),'wx':WX.get(k,1),'box':[int(x0),int(y0),int(x1-x0),int(y1-y0)],'c':[round(float(cx+d*.02),1),round(float(ch),1)],'ref':round(float((foot-A.min())*s),1),'sp':[SX,w,h]};cells.append((SX,g));SX+=w+2
    H=max(g.shape[0] for _,g in cells);A=np.zeros((H,SX,4),np.uint8)
    for x,g in cells:A[:g.shape[0],x:x+g.shape[1],3]=g
    Image.fromarray(A).save(OUT+'F_heads.webp',lossless=True,method=6,exact=True);print('heads',A.shape,os.path.getsize(OUT+'F_heads.webp'))
    json.dump(meta,open('/home/claude/v24/fmeta.json','w'),separators=(',',':'));print({k:(v['b'],v['s'],v['ref']) for k,v in meta['head'].items()})
