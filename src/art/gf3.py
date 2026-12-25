import cv2,numpy as np,json,re,sys
M=json.loads(re.search(r'GEN_META=(\{.*\});?',open('/home/claude/v21/mixmeta.js').read(),re.S)[1].rstrip(';\n '))
P={(0,15):[(100,120),(150,120),(170,164),(146,174),(122,192),(95,186)],(1,2):[(70,210),(132,210),(132,262),(130,302),(70,302)],(1,10):[(100,200),(127,205),(127,218),(121,240),(117,270),(100,270)],(1,11):[(60,195),(131,195),(131,262),(125,290),(60,290)],(1,16):[(80,190),(131,190),(129,262),(80,275)]}
S=M['m_slim'];T=[];sv='save' in sys.argv
print({k:(M[k]['cx'],M[k]['foot'],M[k]['ref'],M[k]['nb'][20]) for k in('m_slim','m_kid')})
for k in('m_slim','m_kid'):
  q=M[k]
  for s in(0,1):
    p=f'/home/claude/ping-master/img/gen/{k}_{s}.webp';im=cv2.imread(p,-1)
    for (s2,i),pl in P.items():
      if s2!=s: continue
      n=s*20+i;ns,nk=S['nb'][n],q['nb'][n];r=nk[2]/ns[2]
      pts=np.array([((a/1.36+30-ns[0])*r+nk[0],(b/1.36+80-ns[1])*r+nk[1]) for a,b in pl])
      x,y=i%5*q['fw'],i//5*q['fh'];f=im[y:y+q['fh'],x:x+q['fw']];z=np.zeros(f.shape[:2],np.uint8);cv2.fillPoly(z,[pts.astype(np.int32)],1)
      b,g,rr,a=[f[...,j].astype(int) for j in range(4)];w=(z>0)&(g-np.maximum(rr,b)>12);gg=g[w].astype(float);t=f[w];t[:,2]=np.clip(gg*1.1,0,255);t[:,1]=gg*.17;t[:,0]=gg*.24;f[w]=t
      v=f[...,:3].copy();
      if not sv: cv2.polylines(v,[pts.astype(np.int32)],1,(255,255,255),1)
      T.append(cv2.resize(v[60:330,10:280],(400,400)))
    if sv:cv2.imwrite(p,im,[cv2.IMWRITE_WEBP_QUALITY,88])
cv2.imwrite('/tmp/z.jpg',np.vstack([np.hstack(T[:5]),np.hstack(T[5:])]))
