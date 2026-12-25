import cv2,json,numpy as np,os
E=json.load(open('eye.json'));P='/home/claude/ping-master/img/pool/'
# 1 머리 2 상의 3 반바지 4 신발 5 라켓 6 피부 7 양말
VIS=np.array([[0,0,0],[255,0,255],[0,255,0],[255,0,0],[0,160,255],[0,0,255],[180,210,255],[255,255,255]],np.uint8)
rep=[]
for k in E:
  for v in ('portrait','front','back'):
    im=cv2.imread(P+f'{k}_{v}.webp',-1);H,W=im.shape[:2];a=im[...,3];b,g,r=[im[...,i].astype(np.int16) for i in range(3)]
    mx=np.maximum(np.maximum(r,g),b);mn=np.minimum(np.minimum(r,g),b);L=(mx+mn)/2;s=mx-mn
    op=a>100;ys=np.where(op.any(1))[0];top,bot=ys[0],ys[-1];fh=bot-top;Y=np.arange(H)[:,None]*np.ones((1,W));X=np.arange(W)[None]*np.ones((H,1))
    elder='elder' in k
    if v!='back':
      e=E[k][0 if v=='front' else 1];d=e[2]-e[0];cx=(e[0]+e[2])/2;ey=(e[1]+e[3])/2;chin=ey+d*1.35
    else:
      e=E[k][0];d=e[2]-e[0];cx=None;ey=None;chin=top+(e[1]+e[3])/2+d*1.2-top
    lab=np.zeros((H,W),np.uint8)
    skin=op&(r>g+12)&(g>b-14)&(L>105)&(r>150)&(s<150)
    gray=op&(s<30)&(L>78)
    brown=(k=='m_average')
    dark=op&((s<44)&(L<100) if not brown else ((r>=b)&(L<125)&(s<110)&~((r>g*1.9)&(r>90))))
    navy=op&(b>r*1.25)&(b>g+8)&(L<110)&(b>38)
    red=op&(r>g*1.9)&(r>b*1.7)&(r>90)
    long=k in('f_average','f_muscular','f_big')
    hairZone=(Y<chin+(d*.2 if not long else (d*3.2 if v!='portrait' else d*2.6)))
    if elder:
      n,cc,st,ce=cv2.connectedComponentsWithStats((op&(s<34)&(L>62)).astype(np.uint8),connectivity=4);kp=(ce[:,1]<chin-d*.1)&(st[:,1]+st[:,3]<chin+d*1.0)&(st[:,1]<chin-d*.4);kp[0]=False;hair=kp[cc]
      if v!='back':hair&=np.abs(X-cx)<d*1.75
      else:hair&=X<W*.8
    else:
      K=cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(9,9) if v!='portrait' else (11,11))
      if v!='back': 
        fc=(np.abs(X-cx)<d*.95)&(Y>ey-d*.42)&(Y<chin+d*.3)   # 얼굴 안쪽 (눈썹 · 눈)
      else: fc=np.zeros_like(op)
      cand=(dark&hairZone&~fc).astype(np.uint8);core=cv2.erode(cand,K)
      n,cc,st,_=cv2.connectedComponentsWithStats(cv2.dilate(core,K)&cand,connectivity=8)
      keep=np.zeros(n,bool)
      seed=np.unique(cc[(Y<top+d*1.3)&(cc>0)])
      keep[seed]=True
      for i in range(1,n):
        if st[i,4]>d*d*.12 and (long or st[i,1]<chin): keep[i]=True
      hc=keep[cc]&(cc>0)
      # 검은 라켓 · 손잡이 제외 (얼굴에서 먼 덩어리)
      if v!='back':
        far=(X<cx-d*1.75)|(X>cx+d*(1.75 if not long else 6)) 
        if k=='f_average' and v=='front': far=(X<cx-d*3.6)|(X>cx+d*3)
        if k=='f_kid': far=(np.abs(X-cx)>d*2.4)
        if k=='f_big': far=(np.abs(X-cx)>d*2.2)
        if k in('m_kid','m_slim'): far=np.abs(X-cx)>d*2
        hc&=~far
      hair=hc
    rk=np.zeros((H,W),np.uint8);rk[red&((Y<=top+fh*.82) if v!='portrait' else (s>120))]=1;rk=cv2.morphologyEx(rk,cv2.MORPH_OPEN,np.ones((9,9),np.uint8))
    if v=='back':
      q=cv2.erode((op&(s<44)&(L<70)&~hair&(Y>chin)).astype(np.uint8),np.ones((13,13),np.uint8));rk|=cv2.dilate(q,np.ones((13,13),np.uint8))
    rk=cv2.dilate(rk,cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(61,61) if v!='portrait' else (51,51)))>0
    sg=gray&~hair&(L<215)
    if v!='portrait': sg&=Y<top+fh*.64
    n,cc,st,ce=cv2.connectedComponentsWithStats(sg.astype(np.uint8),connectivity=4);ar=st[:,4].copy();ar[0]=0;ok=(ce[:,1]>chin)|(st[:,1]+st[:,3]>chin+d);ar=ar*ok
    kp=ar>d*d*.45;main=kp[cc];md=cv2.dilate(main.astype(np.uint8),np.ones((19,19),np.uint8))>0
    for i in np.where((ar>0)&~kp)[0]:
      if ar[i]<12: continue
      x0,y0,w0,h0=st[i,:4];m=cc[y0:y0+h0,x0:x0+w0]==i
      if (rk[y0:y0+h0,x0:x0+w0][m].mean()<.3 or ar[i]>d*d*.09) and (md[y0:y0+h0,x0:x0+w0]&m).any(): kp[i]=True
    shirt=kp[cc]
    n,cc,st,ce=cv2.connectedComponentsWithStats(skin.astype(np.uint8),connectivity=4)
    if brown:
      kp=(st[:,4]<d*d*.4)&(ce[:,1]<(ey-d*.55 if v!='back' else top+d*1.3));kp[0]=False;hair|=kp[cc]
    lab[skin]=6;lab[shirt]=2;lab[hair]=1
    if v!='portrait':
      lab[navy&(Y>top+fh*.36)&(Y<top+fh*.78)]=3
      # 신발 밑창 등 흰 부분은 그대로, 양말은 신발 위
      lab[red&(Y>top+fh*.82)]=4;lab[op&(s<46)&(L>125)&(Y>top+fh*.76)&(Y<top+fh*.985)]=7
      # 양말/신발: 신발 끈 · 밑창은 신발 세로 범위 안 → 0(그대로)
      sh=(lab==4).astype(np.uint8);sh=cv2.morphologyEx(sh,cv2.MORPH_CLOSE,np.ones((25,25),np.uint8));
      n,cc,st,_=cv2.connectedComponentsWithStats((lab==7).astype(np.uint8),connectivity=4)
      for i in range(1,n):
        m=cc==i
        if st[i,4]<d*d*.12 or sh[m].mean()>.45 or st[i,1]>top+fh*.93: lab[m]=8
      lab[red&(Y<=top+fh*.82)&(Y>top+fh*.22)]=5
    else: lab[red&(L<150)&(s>120)]=5
    if v=='portrait' or v=='front':
      n,cc,st,_=cv2.connectedComponentsWithStats((lab==5).astype(np.uint8),connectivity=8)
      if n>1:
        big=1+np.argmax(st[1:,4])
        for i in range(1,n):
          if i!=big and st[i,4]<st[big,4]*.03: lab[cc==i]=0
    # 눈 주변은 그대로
    if v!='back':
      for x0,y0 in((e[0],e[1]),(e[2],e[3])):
        m=(((X-x0)/(d*.36))**2+((Y-y0)/(d*.2))**2)<1;lab[m&(lab!=6)]=8
    # 남은 점 → 가까운 부위 (외곽선 · 경계)
    un=(a>0)&(lab==0)
    # 작은 덩어리 정리: 피부 점 제거
    for q in (6,2,1,3):
      n,cc,st,_=cv2.connectedComponentsWithStats((lab==q).astype(np.uint8),connectivity=8);bad=st[:,4]<14;bad[0]=False;lab[bad[cc]&(lab==q)]=0
    un=(a>0)&(lab==0)
    dist,idx=cv2.distanceTransformWithLabels((lab==0).astype(np.uint8),cv2.DIST_L2,5,labelType=cv2.DIST_LABEL_PIXEL)
    yy,xx=np.where(lab>0);m1=np.zeros(idx.max()+1,np.uint8);m1[idx[yy,xx]]=lab[yy,xx];near=m1[idx]
    out=lab.copy();out[un&(dist<7)]=near[un&(dist<7)];hh=un&(near==1)&(dist<46)&(~rk if v=='back' or elder else ((np.abs(X-cx)<d*(1.9 if long or k in('f_slim','f_kid') else 1.6))|~rk));out[hh]=1;out[a==0]=0;out[out==8]=0
    cv2.imwrite(P+f'{k}_{v}_m.png',out*30,[cv2.IMWRITE_PNG_COMPRESSION,9])
    med={q:[int(np.median(c[lab==q])) for c in(r,g,b)] if (lab==q).any() else 0 for q in range(1,8)}
    vis=VIS[out];vis=(vis*.6+im[...,:3]*.4).astype(np.uint8);vis[a<40]=(130,100,80);sc=(560 if v!='portrait' else 330)/H;rep.append((k,v,cv2.resize(vis,None,fx=sc,fy=sc,interpolation=cv2.INTER_AREA)));print(k,v,med)
ks=list(E);S=np.zeros((2*1480,6*400,3),np.uint8)
for k,v,t in rep:
  i=ks.index(k);y=(i//6)*1480+{'portrait':0,'front':340,'back':910}[v];x=(i%6)*400;t=t[:,:398];S[y:y+t.shape[0],x:x+t.shape[1]]=t
cv2.imwrite('/tmp/m0.jpg',S[:1480]);cv2.imwrite('/tmp/m1.jpg',S[1480:])
