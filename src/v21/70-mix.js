/* ================= v21 생성 선수: 원화 머리 + 에이스 영상 동작 =================
   · 뒷모습(경기): 에이스 영상에서 뽑은 몸 동작 5종(img/mix/*.webp)에 원화 머리 12종을 얹고 유니폼 · 피부 · 머리색을 다시 칠함
   · 앞모습(카드 · 선수단): 체형 6 × 머리 6 × 성별 2 조합 원화(img/mix/f/*.webp)
   · 초상: 머리별 원화를 얼굴 중심으로 확대 */
const MIX_BODY={m:{std:['yb',1],slim:['jm',.95],muscle:['yb',1.12],big:['mp',1],elder:['bc',1],kid:['jm',.95]},f:{std:['hg',1.05],slim:['hg',.97],muscle:['hg',1.15],big:['mp',.86],elder:['bc',.92],kid:['hg',1]}};
const MIX_SKIN=[['#ffffff',1],['#f8e6d8',1],['#e6c4a4',1],['#c49874',1],['#8e6448',1]].map(x=>hexRGB(x[0]).map(v=>v/255));
const MIX_SKIN_UI=['#fbd3b6','#f0bd98','#dca074','#bb7c52','#865436'];
const MIX_HAIR=['#38343f','#4a3026','#7a4a2a','#a8703c','#dcb45c','#f1e2ae','#9aa0ac','#dfe2ea','#8a2a3a','#d8402e','#ee8a34','#f08ab0','#8a5ad0','#3f74d8','#46c0a8','#4c9a4a'];
const MIX_HEAD_KO={m_average:'가르마',m_slim:'레이어컷',m_muscular:'짧은 스포츠',m_big:'둥근 까까',m_elder:'올백',m_kid:'삐침머리',f_average:'포니테일',f_slim:'단발',f_muscular:'하이 포니',f_big:'웨이브',f_elder:'곱슬 파마',f_kid:'만두머리'};
// 초상 눈 위치 (그림 비율): [왼눈x, 오른눈x, y]
const MIX_EYE={m_average:[.452,.570,.311],m_slim:[.455,.566,.342],m_muscular:[.447,.557,.289],m_big:[.412,.535,.255],m_elder:[.442,.560,.325],m_kid:[.474,.552,.347],f_average:[.398,.535,.318],f_slim:[.428,.550,.312],f_muscular:[.412,.523,.340],f_big:[.415,.535,.300],f_elder:[.428,.545,.345],f_kid:[.385,.545,.392]};
const MIX_BD=['','#f4f5f8','#d8262e','#00a1de','#f0c21a','#17181e','#1e9a5a'];
const mixSex=L=>{if(L.pool)return L.pool[0];const s=String(L.sex||'').toLowerCase()[0];if(s==='m'||s==='f')return s;return ['pony','bob','twin','long','bun','wave'].includes(L.hair)?'f':'m';};
// 예전 저장 · 새로 생성된 외형을 새 규격으로 정리
function mixLook(L,name){if(!L)return L;if(L._mx)return L;if(!L.sex){const s=typeof nameSex==='function'?nameSex(name):null;if(s)L.sex=s;}L.sex=mixSex(L);
  if(!MIX_BODY.m[L.body])L.body='std';
  if(!L.pool||!MIX_HEAD_KO[L.pool]){const f=L.sex==='f';const own={std:'average',slim:'slim',muscle:'muscular',big:'big',elder:'elder',kid:'kid'}[L.body];
    const by=f?{pony:'average',bob:'slim',twin:'kid',bun:'kid',long:'big',wave:'big',perm:'big'}:{sports:'average',side:'average',under:'muscular',buzz:'muscular',bald:'muscular',spiky:'kid',bowl:'slim',mohawk:'slim',perm:'slim'};
    L.pool=(f?'f_':'m_')+(L.body==='elder'?'elder':L.body==='kid'&&f?'kid':(by[L.hair]||own));}
  if(!L.hc)L.hc=L.hairX||(L.body==='elder'||L.pool.endsWith('elder')?'#dfe2ea':MIX_HAIR[[0,1,4,8,6,2,9,13,11,12,15,10][L.hairC|0]||0]);
  L.skin=clamp(L.skin|0,0,4);L.gl=L.gl||({glasses:1,squareg:2,sportg:3}[L.acc]||0);L.bd=L.bd!=null?L.bd|0:(L.hb|0)%7;L.sn=L.sn|0;L.sh=L.sh|0;L.pt=L.pt|0;if(!L.num)L.num=irand(2,99);L._mx=1;return L;}
function mixAll(){try{if(!S)return;for(const p of [...(S.players||[]),...(S.fa||[])])if(p&&!p.ace&&p.look)mixLook(p.look,p.name);}catch(e){}}
function unElder(p){const L=p.look,f=L.sex==='f'?'f_':'m_';if(L.body==='elder')L.body='std';if(L.pool&&L.pool.endsWith('elder')){L.pool=f+pick(['average','slim','muscular','kid']);if(L.hc==='#dfe2ea')L.hc=pick(MIX_HAIR.slice(0,6));}}
{const _gp=genPlayer;genPlayer=function(){const p=_gp.apply(this,arguments);try{mixLook(p.look,p.name);
    // 같은 체형도 머리 원화가 달라지게
    if(p.look.body!=='elder'&&Math.random()<.45){const f=p.look.sex;p.look.pool=f+'_'+pick(f==='f'?['average','slim','muscular','big','kid']:['average','slim','muscular','kid','average','slim']);}
    if(p.age<29&&(p.look.body==='elder'||p.look.pool.endsWith('elder')))unElder(p);if(Math.random()<.12)p.look.gl=irand(1,2);if(Math.random()<.2)p.look.bd=irand(1,6);p.look.sn=pick([0,0,1,2,3,4,5]);}catch(e){}return p;};}

/* ----- 이미지 ----- */
const MIX={img:new Map(),sheets:new Map(),art:new Map()};
function mixImg(src){let m=MIX.img.get(src);if(!m){m=new Image();m.decoding='async';m.onload=()=>{MIX.art.clear();try{artBump();}catch(e){}clearTimeout(MIX.rt);MIX.rt=setTimeout(()=>{try{if(S&&mode!=='match'&&$('#modal').hidden)renderAll();else mixRefresh();}catch(e){}},120);};m.src=assetURL(src);MIX.img.set(src,m);}return m;}
function mixRefresh(){try{document.querySelectorAll('[data-mixp]').forEach(n=>{const p=(S.players||[]).concat(S.fa||[]).find(q=>q.id===+n.dataset.mixp);if(p){const h=poolFaceHTML(p);if(h){const t=document.createElement('div');t.innerHTML=h;n.replaceWith(t.firstChild);}}});}catch(e){}}
function mixTint(c,skin){if(!skin)return c;const T=MIX_SKIN[skin];const g=c.getContext('2d'),d=g.getImageData(0,0,c.width,c.height),a=d.data;
  for(let i=0;i<a.length;i+=4){if(a[i+3]<16)continue;const r=a[i],q=a[i+1],b=a[i+2];if(r>95&&r>q&&q>=b*.9&&(r-b)>r*.12&&(r-b)<r*.6&&q>r*.5){a[i]=r*T[0];a[i+1]=q*T[1];a[i+2]=b*T[2];}}
  g.putImageData(d,0,0);return c;}
const mixURL=(c)=>{let u=null;if(!Object.getOwnPropertyDescriptor(c,'src'))Object.defineProperty(c,'src',{configurable:true,get(){if(!u){try{u=c.toDataURL('image/webp',.9);}catch(e){u='';}}return u;}});c.naturalWidth=c.width;c.naturalHeight=c.height;return c;};
// 안경 · 점 · 주근깨 · 반창고 (초상 원화 좌표계)
function mixFace(g,W,key,L){const e=MIX_EYE[key];if(!e)return;const xl=e[0]*W,xr=e[1]*W,y=e[2]*W,d=xr-xl;g.save();g.lineJoin='round';g.lineCap='round';const ink='#15121f';
  if(L.pt===1){g.fillStyle=ink;g.beginPath();g.arc(xr+d*.12,y+d*.52,W*.0042,0,7);g.fill();}
  if(L.pt===2){g.fillStyle='rgba(150,78,48,.6)';for(const s of [xl-d*.06,xr+d*.02])for(const [a,b] of [[-.14,.36],[0,.42],[.14,.36],[-.06,.5],[.08,.5]]){g.beginPath();g.arc(s+a*d,y+b*d,W*.0033,0,7);g.fill();}}
  if(L.pt===3){g.save();g.translate(xr+d*.06,y+d*.55);g.rotate(-.42);g.fillStyle='#f4dcb8';g.strokeStyle=ink;g.lineWidth=W*.0035;g.beginPath();g.rect(-d*.2,-d*.075,d*.4,d*.15);g.fill();g.stroke();g.fillStyle='#e2bd8c';g.fillRect(-d*.07,-d*.06,d*.14,d*.12);g.restore();}
  if(L.gl){const R=d*.4;g.lineWidth=W*.0075;g.strokeStyle=L.gl===4?'#0c0b12':L.gl===3?'#e8752a':ink;const lens=L.gl===4?'rgba(16,14,30,.86)':L.gl===3?'rgba(255,170,60,.34)':'rgba(190,225,255,.2)';
    if(L.gl===3){g.fillStyle=lens;g.beginPath();g.moveTo(xl-R*1.15,y-R*.62);g.quadraticCurveTo((xl+xr)/2,y-R*.86,xr+R*1.15,y-R*.62);g.lineTo(xr+R*1.05,y+R*.5);g.quadraticCurveTo(xr-R*.2,y+R*.95,(xl+xr)/2+R*.2,y+R*.28);g.lineTo((xl+xr)/2-R*.2,y+R*.28);g.quadraticCurveTo(xl+R*.2,y+R*.95,xl-R*1.05,y+R*.5);g.closePath();g.fill();g.stroke();}
    else{for(const x of [xl,xr]){g.beginPath();if(L.gl===1)g.arc(x,y+R*.08,R*.95,0,7);else g.roundRect(x-R,y-R*.62,R*2,R*1.4,R*.25);g.fillStyle=lens;g.fill();g.stroke();}
      g.beginPath();g.moveTo(xl+R*.95,y-R*.05);g.quadraticCurveTo((xl+xr)/2,y-R*.3,xr-R*.95,y-R*.05);g.stroke();}
    g.strokeStyle='rgba(255,255,255,.75)';g.lineWidth=W*.004;for(const x of [xl,xr]){g.beginPath();g.moveTo(x-R*.5,y-R*.3);g.lineTo(x-R*.15,y-R*.5);g.stroke();}}
  g.restore();}
/* ----- 원화 묶음 만들기 (초상 · 앞모습 · 뒷모습 동작 시트) ----- */
poolArtLook=function(look,uni,hand,num){if(typeof ART_MAN==='undefined'||!ART.bi)return null;const L=mixLook(look);const key=L.pool,sx=key[0];const bk={std:'average',slim:'slim',muscle:'muscular',big:'big',elder:'elder',kid:'kid'}[L.body]||'average';
  poolLoad();const S0=POOL_SRC[key];if(!S0||!imgOK(S0.portrait))return null;
  const flip=hand==='L',ck=[key,L.body,L.hc,L.skin,L.gl,L.pt,L.bd,L.sn,L.sh,uni&&uni.c,uni&&uni.c2,flip,num,uni&&uni.sp].join('|');let A=MIX.art.get(ck);if(A)return A;
  const fsrc=bk===key.slice(2)?S0.front:mixImg(`img/mix/f/${sx}_${bk}_${key.slice(2)}.webp`);const fi=imgOK(fsrc)?fsrc:S0.front;if(!imgOK(fi))return null;
  HAIR_TINT[L.hc]=L.hc;const o={uni,ht:L.hc,pc:0,sh:L.sh,sn:L.sn,bd:L.bd};
  A={id:'mix_'+key,pool:key,mix:1,seq:{},seqDef:{},motDef:{},mot:{}};
  A.front=mixURL(mixTint(poolPaint(fi,{...o,flip,view:'front'}),L.skin));A.back=A.front;
  {const p=mixTint(poolPaint(S0.portrait,{...o,flip:false,view:'portrait'}),L.skin);const W=p.width;const pg=p.getContext('2d');mixFace(pg,W,key,L);A.bust=mixURL(p);
   const e=MIX_EYE[key],cx=(e[0]+e[1])/2*W,cy=(e[2]+.005)*W,s=W*(key.endsWith('kid')?.56:.5);const [c,g]=cvs(256,256);g.imageSmoothingQuality='high';let sx0=clamp(cx-s/2,0,W-s),sy0=clamp(cy-s*.5,0,W-s);g.drawImage(p,sx0,sy0,s,s,0,0,256,256);A.portrait=mixURL(c);}
  A.card=A.front;const bd=MIX_BODY[sx][L.body]||MIX_BODY[sx].std,m=MIX_META.b[bd[0]];
  A.motDef={back:{...m,cols:10,per:0,cx:flip?m.fw-m.cx:m.cx,seg:{stepR:[0,10,'pp'],stepL:[0,10,'pp']}}};A.bk=bd;A.L=L;A.uni=uni;A.flip=flip;A.num=num;
  if(fi===fsrc){MIX.art.set(ck,A);if(MIX.art.size>60)MIX.art.delete(MIX.art.keys().next().value);}return A;};
{const _em=ensureMot;ensureMot=function(A,view){if(!A||!A.mix)return _em(A,view);if(view!=='back')return null;const key=[A.pool,A.bk.join(),A.L.hc,A.L.skin,A.L.bd,A.L.sn,A.L.sh,A.uni&&A.uni.c,A.uni&&A.uni.c2,A.uni&&A.uni.sp,A.flip,A.num].join('|');
    let m=MIX.sheets.get(key);if(!m){m={...A.motDef.back,imgs:null,ok:false,key};MIX.sheets.set(key,m);while(MIX.sheets.size>2){const k=MIX.sheets.keys().next().value;const o=MIX.sheets.get(k);o.dead=1;if(o.img&&o.img.width){o.img.width=0;}MIX.sheets.delete(k);}mixBuild(A,m);}
    return m.ok?m:null;};}
// 머리 한 칸: 머리색 · 피부 · 머리띠
function mixHead(key,L){const im=mixImg('img/mix/heads.webp');if(!imgOK(im))return null;const [i,hx,hy,lg]=MIX_META.h[key];const [c,g]=cvs(176,176);g.drawImage(im,(i%6)*176,Math.floor(i/6)*176,176,176,0,0,176,176);
  const d=g.getImageData(0,0,176,176),a=d.data,B=hexRGB(L.hc||'#38343f'),T=MIX_SKIN[L.skin|0];const BD=L.bd&&MIX_BD[L.bd]?hexRGB(MIX_BD[L.bd]):null;let top=176;
  for(let y=0;y<176&&top===176;y++)for(let x=0;x<176;x++)if(a[(y*176+x)*4+3]>120){top=y;break;}
  const by=hy-(hy-top)*.56,bh=(hy-top)*.13;
  for(let y=0;y<176;y++)for(let x=0;x<176;x++){const p=(y*176+x)*4;if(a[p+3]<6)continue;const r=a[p],q=a[p+1],b=a[p+2];const s=Math.max(0,q-Math.max(r,b));const f=q>0?Math.min(1,s/q):0;
    if(f>.3){const t=s/255;const inb=BD&&Math.abs(y-by-Math.pow((x-hx)/70,2)*7)<bh/2&&y<hy;for(let k=0;k<3;k++){let v;if(inb){const e=Math.abs(y-by-Math.pow((x-hx)/70,2)*7)/(bh/2);v=BD[k]*(e>.78?.4:.9);}else v=t<.5?B[k]*(.22+.78*t*2):B[k]+(255-B[k])*.55*(t-.5)*2;a[p+k]=a[p+k]*(1-f)*(k===1?0:1)+v*f;}}
    else if(r>95&&r>q&&q>=b*.9&&(r-b)>r*.12&&q>r*.5){a[p]=r*T[0];a[p+1]=q*T[1];a[p+2]=b*T[2];}}
  g.putImageData(d,0,0);return {c,hx,hy,lg};}
function mixNum(A){const [c,g]=cvs(96,84);const n=A.num;g.textAlign='center';g.textBaseline='middle';g.fillStyle='#fff';if(n){g.font=`54px ${typeof FONT_N!=='undefined'?FONT_N:'sans-serif'}`;g.fillText(String(n),48,56);}
  const sp=A.uni&&A.uni.sp;if(sp){g.font='900 15px Arial,sans-serif';g.fillText(String(sp).slice(0,9).toUpperCase(),48,13,90);}return g.getImageData(0,0,96,84).data;}
function mixBuild(A,m){const src=mixImg(`img/mix/${A.bk[0]}.webp`),L=A.L;const go=()=>{if(m.dead)return;const hd=mixHead(A.pool,L);if(!imgOK(src)||!hd){setTimeout(go,60);return;}
    const fw=m.fw,fh=m.fh,rows=8,sx=A.bk[1];const [sheet,sg]=cvs(fw*10,fh*rows);const t=document.createElement('canvas');t.width=fw;t.height=fh;const tg=t.getContext('2d',{willReadFrequently:true});
    const C1=hexRGB((A.uni&&A.uni.c)||'#2f8fe8'),C2=hexRGB((A.uni&&A.uni.c2)||'#16245e'),T=MIX_SKIN[L.skin|0],SN=L.sn&&SHOE_COL[L.sn]?hexRGB(SHOE_COL[L.sn]):null,SH=L.sh&&SHORTS_COL[L.sh]?hexRGB(SHORTS_COL[L.sh]):null;const N=mixNum(A);
    const lum=C1[0]*.3+C1[1]*.59+C1[2]*.11,NC=lum>165?[24,28,60]:[255,255,255];
    const kid=L.body==='kid',hk=A.pool.endsWith('kid');const hs=.672*(kid?(hk?1:1.2):(hk?.84:1))*(L.body==='big'&&!A.pool.endsWith('big')?1.08:1);let i=0;const H=m.nk,NB=m.nb;
    const one=()=>{const X=i%10*fw,Y=Math.floor(i/10)*fh;tg.clearRect(0,0,fw,fh);tg.drawImage(src,X,Y,fw,fh,0,0,fw,fh);const d=tg.getImageData(0,0,fw,fh),a=d.data;const [nx,ny]=H[i],nb=NB[i];const ns=clamp(nb[2]/86,.5,1.15);const y85=m.foot-m.ref*.1,ys0=m.foot-m.ref*.62,ys1=m.foot-m.ref*.3;
      for(let y=0,p=0;y<fh;y++)for(let x=0;x<fw;x++,p+=4){if(a[p+3]<6)continue;const r=a[p],q=a[p+1],b=a[p+2];const mr=r>b?r:b;const s=q-mr;const mn=r<b?r:b;const u=mn-q;
        if(s>6){const v=s/165;let c0,c1,c2;if(v<=1){c0=C1[0]*v;c1=C1[1]*v;c2=C1[2]*v;}else{const w=(v-1)*.45;c0=C1[0]+(255-C1[0])*w;c1=C1[1]+(255-C1[1])*w;c2=C1[2]+(255-C1[2])*w;}
          const jx=((A.flip?nb[0]-x:x-nb[0])/ns+48)|0,jy=((y-nb[1])/ns+42)|0;if(jx>=0&&jx<96&&jy>=0&&jy<84){const al=N[(jy*96+jx)*4+3]/255;if(al>.05&&s>40){const k=Math.min(1,.35+v*.65);c0=c0*(1-al)+NC[0]*k*al;c1=c1*(1-al)+NC[1]*k*al;c2=c2*(1-al)+NC[2]*k*al;}}
          a[p]=r+c0;a[p+1]=mr+c1;a[p+2]=b+c2;}
        else if(u>14&&r>40){const v=u/170;a[p]=r-u+C2[0]*v;a[p+1]=q+C2[1]*v;a[p+2]=b-u+C2[2]*v;}
        else if(r>95&&r>q&&q>=b*.9&&(r-b)>r*.12&&(r-b)<r*.62&&q>r*.5){a[p]=r*T[0];a[p+1]=q*T[1];a[p+2]=b*T[2];}
        else if(SN&&y>y85&&r>q*1.6&&r>b*1.5&&r>50){const f=r/178;a[p]=SN[0]*f;a[p+1]=SN[1]*f;a[p+2]=SN[2]*f;}
        else if(SH&&y>ys0&&y<ys1&&b>r*1.18&&b>q*1.02&&b<170){const f=b/92;a[p]=Math.min(255,SH[0]*f);a[p+1]=Math.min(255,SH[1]*f);a[p+2]=Math.min(255,SH[2]*f);}}
      tg.putImageData(d,0,0);
      sg.save();sg.beginPath();sg.rect(X,Y,fw,fh);sg.clip();sg.translate(X,Y);if(A.flip){sg.translate(fw,0);sg.scale(-1,1);}
      const dx=m.cx0,W=176*hs,hx=dx+(nx-dx)*sx-hd.hx*hs,hy=ny+3-hd.hy*hs;sg.imageSmoothingEnabled=true;sg.imageSmoothingQuality='high';
      // 목은 옷깃 뒤로, 머리는 몸 앞으로
      sg.drawImage(hd.c,hx,hy,W,W);sg.save();sg.translate(dx,0);sg.scale(sx,1);sg.drawImage(t,-dx,0);sg.restore();
      if(hd.lg)sg.drawImage(hd.c,hx,hy,W,W);else{const cut=hd.hy-6;sg.drawImage(hd.c,0,0,176,cut,hx,hy,W,cut*hs);}
      sg.restore();i++;};
    m.cx0=A.flip?fw-m.cx:m.cx;m.img=sheet;
    const step=()=>{if(m.dead)return;const t0=performance.now();try{while(i<80&&performance.now()-t0<(M&&M.state==='rally'?5:11))one();}catch(e){try{diagLog(e,'mix');}catch(_){}return;}if(i<80)setTimeout(step,M&&M.state==='rally'?14:4);else{m.ok=true;MIX.img.delete(`img/mix/${A.bk[0]}.webp`);}};step();};go();}
// 경기 시작 전에 미리 굽기
function mixWarm(p){try{if(!p||p.ace)return;const A=artBIOf(artWho(p));if(A&&A.mix)ensureMot(A,'back');}catch(e){}}
{const _sm=startMatch;startMatch=function(id){try{mixWarm(S.players.find(p=>p.id===id));}catch(e){}return _sm.apply(this,arguments);};}
