import sys;sys.path.insert(0,'/home/claude/fb')
from heads import *
OUT='/home/claude/ping-master/img/gen/';Z=.8
CH={'m_average':1.48,'m_slim':1.40,'m_muscular':1.55,'m_big':1.55,'m_elder':1.55,'m_kid':1.18,'f_average':1.36,'f_slim':1.30,'f_muscular':1.36,'f_big':1.60,'f_elder':1.48,'f_kid':1.14}
BOD={'f':(girl,TG,'neunggeum',38,231.),'m':(boy,TB,'jeongmil',29,254.6)}
REP={'m':{43:42,14:15},'f':{13:14}}   # 흐릿한 장면은 이웃 장면으로
meta={'body':{},'head':{}}
frames={}
for b,(f,T,n,dc,bl) in BOD.items():
    d=mot[n]['front'];fw,fh=round(d['fw']*Z),round(d['fh']*Z);W=np.zeros((fh*8,fw*10,4),np.uint8);an=[];L=[]
    for i in range(80):
        j=REP[b].get(i,i);o,(fx,fy,_)=f(j,T);L.append(o)
        p=o.astype(np.float32);al=p[...,3:]/255.;p[...,:3]*=al;q=cv2.resize(p,(fw,fh),interpolation=cv2.INTER_AREA);aa=np.maximum(q[...,3:],1e-3)/255.;q[...,:3]=q[...,:3]/aa;q[q[...,3]<8]=0
        y,x=i//10*fh,i%10*fw;W[y:y+fh,x:x+fw]=np.clip(q,0,255).astype(np.uint8);an.append([round(fx*Z,1),round((fy+dc)*Z,1)])
    # 앵커 흔들림 줄이기 (작은 떨림만)
    Image.fromarray(W).save(f'{OUT}F_{b}.webp',quality=86,method=6,exact=False);frames[b]=L
    meta['body'][b]={'fw':fw,'fh':fh,'foot':round(d['foot']*Z,1),'cx':round(d['cx']*Z,1),'an':an}
    import os;print(b,W.shape,os.path.getsize(f'{OUT}F_{b}.webp'))
SX=0;Q=.36;cells=[]
for k in EYE:
    im,m,q,(cx,cy,d),face=matte(k)
    if k=='f_average':
        yy,xx=np.mgrid[0:q.shape[0],0:q.shape[1]];q&=~((xx<cx-d*1.55)&(yy>cy+d*.62));q=largest(q)|(q&(xx>cx+d))
    ys,xs=np.where(q);x0,x1,y0,y1=xs.min()-3,xs.max()+4,max(0,ys.min()-3),ys.max()+4
    x0=max(0,x0);x1=min(q.shape[1],x1)
    g=cv2.GaussianBlur(u8(q)*255,(0,0),1.1)[y0:y1,x0:x1];w,h=round((x1-x0)*Q),round((y1-y0)*Q);g=cv2.resize(g,(w,h),interpolation=cv2.INTER_AREA)
    foot=np.where(im[...,3]>60)[0].max();ch=cy+CH[k]*d;b='f' if k[0]=='f' or k=='m_kid' else 'm'
    s=BOD[b][4]/(foot-ch)*Z;meta['head'][k]={'b':b,'s':round(float(s),4),'box':[int(x0),int(y0),int(x1-x0),int(y1-y0)],'c':[round(float(cx+d*(.02)),1),round(float(ch),1)],'ref':round(float((foot-np.where(im[...,3]>60)[0].min())*s),1),'sp':[SX,w,h]};cells.append((SX,g));SX+=w+2
H=max(g.shape[0] for _,g in cells);A=np.zeros((H,SX,4),np.uint8)
for x,g in cells:A[:g.shape[0],x:x+g.shape[1],3]=g
Image.fromarray(A).save(OUT+'F_heads.webp',lossless=True,method=6,exact=True);print('heads',A.shape,os.path.getsize(OUT+'F_heads.webp'))
json.dump(meta,open('/home/claude/fb/meta.json','w'),separators=(',',':'))
