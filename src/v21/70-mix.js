/* ================= v22 생성 선수 =================
   · 12명의 인물: 얼굴과 몸이 한 벌로 고정됨 (따로 섞지 않음)
   · 경기 뒷모습은 인물마다 완성된 동작 그림(img/gen/*.webp 4장)을 받아 색만 다시 칠함 → 머리와 몸이 따로 놀거나 한쪽만 나오는 일이 없음
   · 그림이 준비되지 않았거나 잘못 받아졌으면 서 있는 뒷모습 원화로 대신 그림 */
const GEN_EYE={"m_average":[[276.3,132.7,331.7,132.3,5.3],[233.9,162.5,297.3,160.3,7.9]],"m_slim":[[281.0,145.7,336.0,145.7,5.7],[220.3,175.0,285.9,173.2,7.4]],"m_muscular":[[319.3,136.3,373.7,135.3,5.0],[231.6,148.3,292.9,147.9,6.6]],"m_big":[[310.7,146.3,377.3,144.0,4.7],[220.6,132.2,274.4,127.8,6.1]],"m_elder":[[279.3,132.0,336.0,132.0,4.7],[226.2,164.7,289.2,164.7,7.0]],"m_kid":[[278.7,194.3,349.3,194.7,11.3],[215.2,182.2,279.9,175.7,14.0]],"f_average":[[287.7,144.3,348.3,141.7,6.0],[207.4,166.4,277.4,161.1,7.9]],"f_slim":[[270.7,143.0,329.7,141.0,6.0],[217.2,163.4,281.9,158.1,8.3]],"f_muscular":[[268.3,181.0,321.3,179.3,5.0],[211.9,179.2,268.8,173.1,7.4]],"f_big":[[289.7,152.0,349.7,150.7,5.7],[215.0,158.2,274.5,153.0,7.4]],"f_elder":[[268.0,157.3,325.3,155.7,4.7],[216.2,176.9,277.4,175.1,6.6]],"f_kid":[[291.7,185.0,365.0,182.3,11.7],[202.1,203.5,276.5,195.6,14.0]]};
const MIX_SKIN=[['#ffffff',1],['#f8e6d8',1],['#e6c4a4',1],['#c49874',1],['#8e6448',1]].map(x=>hexRGB(x[0]).map(v=>v/255));
const MIX_SKIN_UI=['#fbd3b6','#f0bd98','#dca074','#bb7c52','#865436'];
const MIX_HAIR=['#38343f','#4a3026','#7a4a2a','#a8703c','#dcb45c','#f1e2ae','#9aa0ac','#dfe2ea','#8a2a3a','#d8402e','#ee8a34','#f08ab0','#8a5ad0','#3f74d8','#46c0a8','#4c9a4a'];
const MIX_EYEC=['','#6b3f22','#2f6fd8','#1f9a62','#c78a18','#8a4fd0','#d23a4a','#25b3c8'];
const MIX_BD=['','#f4f5f8','#d8262e','#00a1de','#f0c21a','#17181e','#1e9a5a'];
const MIX_SOCK=['','#17181e','#d8262e','#2a6ad8','#f0c21a','#1e9a5a'];
const MIX_FX=['','#3fd0ff','#ff5a7a','#ffc93c','#7dff8a','#c58aff','#ff9a3c','#ffffff'];
const GEN_BODY={average:'std',slim:'slim',muscular:'muscle',big:'big',elder:'elder',kid:'kid'};
const GEN_KEYS=Object.keys(GEN_EYE);
const mixSex=L=>{if(L.pool)return L.pool[0];const s=String(L.sex||'').toLowerCase()[0];if(s==='m'||s==='f')return s;return ['pony','bob','twin','long','bun','wave'].includes(L.hair)?'f':'m';};
// 외형 정리: 인물(pool)이 정해지면 성별과 체형은 자동으로 따라감
function mixLook(L,name){if(!L)return L;if(L._mx===2){L.body=GEN_BODY[L.pool.slice(2)]||'std';return L;}
  if(!L.pool||!GEN_EYE[L.pool]){if(!L.sex){const s=typeof nameSex==='function'?nameSex(name):null;if(s)L.sex=s;}const sx=mixSex(L);const own={std:'average',slim:'slim',muscle:'muscular',big:'big',elder:'elder',kid:'kid'}[L.body]||'average';L.pool=sx+'_'+own;}
  L.sex=L.pool[0];L.body=GEN_BODY[L.pool.slice(2)];
  if(!L.hc)L.hc=L.hairX||(L.pool.endsWith('elder')?'#dfe2ea':MIX_HAIR[[0,1,4,8,6,2,9,13,11,12,15,10][L.hairC|0]||0]);
  L.skin=clamp(L.skin|0,0,4);L.gl=L.gl||({glasses:1,squareg:2,sportg:3}[L.acc]||0);L.bd=L.bd!=null?L.bd|0:(L.hb|0)%7;for(const k of ['sn','sh','pt','ey','ck','sk','pc','fxc'])L[k]=L[k]|0;L.h2=L.h2||'';if(!L.num)L.num=irand(2,99);L._mx=2;return L;}
function mixAll(){try{if(!S)return;for(const p of [...(S.players||[]),...(S.fa||[])])if(p&&!p.ace&&p.look)mixLook(p.look,p.name);}catch(e){}}
function unElder(p){const L=p.look,f=(L.pool||mixSex(L)+'_')[0]+'_';L.pool=f+pick(['average','slim','muscular','kid']);L.body=GEN_BODY[L.pool.slice(2)];if(L.hc==='#dfe2ea')L.hc=pick(MIX_HAIR.slice(0,6));}
// 꾸미기 무작위 (얼굴과 몸은 건드리지 않음)
function decoLook(L){L.hc=L.pool.endsWith('elder')?pick(['#dfe2ea','#9aa0ac','#38343f']):weighted([[0,4],[1,4],[2,3],[3,2],[4,2],[5,1],[6,1],[8,1],[9,1],[10,1],[11,1],[12,1],[13,1],[14,1]].map(([i,w])=>[MIX_HAIR[i],w]));L.h2=Math.random()<.16?pick(MIX_HAIR.slice(4)):'';L.skin=weighted([[0,4],[1,3],[2,2],[3,1],[4,1]]);
  L.ey=Math.random()<.5?0:irand(1,7);L.gl=Math.random()<.78?0:irand(1,4);L.bd=Math.random()<.66?0:irand(1,6);L.pt=Math.random()<.72?0:irand(1,3);L.ck=Math.random()<.88?0:irand(1,4);L.sn=pick([0,0,1,2,3,4,5,6]);L.sk=Math.random()<.6?0:irand(1,5);L.pc=Math.random()<.6?0:irand(1,5);L.sh=Math.random()<.75?0:irand(1,6);L.fxc=Math.random()<.5?0:irand(1,7);return L;}
{const _gp=genPlayer;genPlayer=function(){const p=_gp.apply(this,arguments);try{const L=p.look;const sx=(typeof nameSex==='function'&&nameSex(p.name))||mixSex(L);const old=p.age>=31&&Math.random()<.5;
    L.pool=sx+'_'+(old?'elder':weighted([['average',3],['slim',3],['muscular',2],['big',1.4],['kid',p.age<=18?3:.6]]));L.sex=sx;L.num=L.num||irand(2,99);L._mx=0;mixLook(L,p.name);decoLook(L);}catch(e){}return p;};}

/* ----- 이미지 ----- */
const MIX={img:new Map(),sheets:new Map(),art:new Map()};
const mixURL=(c)=>{let u=null;if(!Object.getOwnPropertyDescriptor(c,'src'))Object.defineProperty(c,'src',{configurable:true,get(){if(!u){try{u=c.toDataURL('image/webp',.9);}catch(e){u='';}}return u;}});c.naturalWidth=c.width;c.naturalHeight=c.height;return c;};
// 피부색 · 눈 색 · 두 톤 머리 · 양말
// 부위 지도(머리 · 상의 · 반바지 · 신발 · 라켓 · 피부 · 양말)를 써서 색을 입힘 → 경계가 깨끗하고 명암이 그대로 살아 있음
const GENM={};
function genMask(key,view){const k=key+'_'+view;let m=GENM[k];if(!m){m=GENM[k]=new Image();m.decoding='async';m.onload=()=>{try{artBump();}catch(e){}};m.src=assetURL(`img/pool/${k}_m.png`);}return imgOK(m)?m:null;}
function genPaint(im,mask,L,key,view,o={}){const W=im.naturalWidth,H=im.naturalHeight,[c,g]=cvs(W,H);if(o.flip){g.translate(W,0);g.scale(-1,1);}g.drawImage(im,0,0);const [mc,mg]=cvs(W,H);if(o.flip){mg.translate(W,0);mg.scale(-1,1);}mg.imageSmoothingEnabled=false;mg.drawImage(mask,0,0,W,H);
  const d=g.getImageData(0,0,W,H),a=d.data,ma=mg.getImageData(0,0,W,H).data;const HG=Array.from({length:8},()=>new Uint32Array(256)),cn=new Uint32Array(8);let hT=H,hB=0,sT=H,sB=0;const N=W*H,lb=new Uint8Array(N);
  for(let n=0,i=0;n<N;n++,i+=4){if(a[i+3]<8)continue;const q=Math.round(ma[i]/30);lb[n]=q;if(!q)continue;const r=a[i],e=a[i+1],b=a[i+2],l=(Math.max(r,e,b)+Math.min(r,e,b))>>1;HG[q][l]++;cn[q]++;const y=(n/W)|0;if(q===1){if(y<hT)hT=y;if(y>hB)hB=y;}else if(q===2){if(y<sT)sT=y;if(y>sB)sB=y;}}
  const med=HG.map((h,q)=>{let t=cn[q]/2,i=0;while(i<255&&(t-=h[i])>0)i++;return Math.max(20,i);});
  const HC=hexRGB(L.hc||'#38343f'),H2=L.h2?hexRGB(L.h2):null,T=L.skin?MIX_SKIN[L.skin]:null;
  const COL=[null,null,hexRGB(o.uni||'#2f8fe8'),L.sh&&SHORTS_COL[L.sh]?hexRGB(SHORTS_COL[L.sh]):null,L.sn&&SHOE_COL[L.sn]?hexRGB(SHOE_COL[L.sn]):null,L.pc?hexRGB(PADDLE_COL[L.pc]):null,null,L.sk&&MIX_SOCK[L.sk]?hexRGB(MIX_SOCK[L.sk]):null];
  const hm=med[1],dk=hm<110,hi=dk?95:60,h0=hT+(hB-hT)*.34,h1=hT+(hB-hT)*.86;
  for(let n=0,i=0;n<N;n++,i+=4){const q=lb[n];if(!q)continue;const r=a[i],e=a[i+1],b=a[i+2],l=(Math.max(r,e,b)+Math.min(r,e,b))/2;
    if(q===1){const lo=dk?13:40;let t=l<=hm?Math.max(0,(l-lo)/(hm-lo))*.5:.5+Math.min(.5,(l-hm)/hi*.5);const z=H2?clamp((((n/W)|0)-h0)/(h1-h0),0,1):0;for(let k=0;k<3;k++){const C=z?HC[k]+(H2[k]-HC[k])*z:HC[k];a[i+k]=t<.5?C*(.16+.84*t*2):C+(255-C)*.6*(t-.5)*2;}}
    else if(q===6){if(T){a[i]=r*T[0];a[i+1]=e*T[1];a[i+2]=b*T[2];}}
    else{const C=COL[q];if(!C)continue;const f=l/med[q];for(let k=0;k<3;k++)a[i+k]=f<=1?C[k]*f:Math.min(255,C[k]+(255-C[k])*Math.min(1,(f-1)*(q===2?1.3:.8)));}}
  // 머리띠
  const E=GEN_EYE[key][view==='portrait'?1:0],D=E[2]-E[0];
  if(L.bd&&MIX_BD[L.bd]&&cn[1]){const C=hexRGB(MIX_BD[L.bd]);let cx,cy,hw;if(view==='back'){let sx=0,sn=0;cy=E[1]-D*.62;const y=Math.round(cy-D*.2);for(let x=0;x<W;x++)if(lb[y*W+x]===1){sx+=x;sn++;}cx=sn?sx/sn:W/2;hw=D*1.45;}else{cx=(E[0]+E[2])/2;cy=(E[1]+E[3])/2-D*(key==='m_big'||key==='m_muscular'?.86:.98);hw=D*1.5;}
    const bh=D*.36;for(const s of [-1,1])for(let k=s<0?0:1;k<=hw;k++){const x=Math.round(cx+s*k),u=k/hw,yc=cy+(view==='back'?-1:1)*u*u*D*.16;if(x<0||x>=W)break;const mid=(Math.round(yc)*W+x);if(a[mid*4+3]<60||(lb[mid]!==1&&lb[mid]!==6&&k>D*.8))break;
      for(let y=Math.floor(yc-bh/2-1);y<=yc+bh/2+1;y++){const n=y*W+x,i=n*4;if(y<0||a[i+3]<90)continue;const v=Math.abs(y-yc)/(bh/2),edge=clamp((1-v)*bh/2,0,1);if(!edge)continue;const sh=v>.84||u>.975?.16:(1.06-.34*u*u)*(u>.86?1-(u-.86)*3.6:1)*(y>yc+bh*.2?.84:1);for(let j=0;j<3;j++)a[i+j]=a[i+j]*(1-edge)+Math.min(255,C[j]*sh)*edge;}}}
  if(view!=='back'){const EC=MIX_EYEC[L.ey];
    if(EC){const C=hexRGB(EC),R=E[4]*1.12;for(const [ex,ey] of [[E[0],E[1]],[E[2],E[3]]])for(let y=Math.floor(ey-R);y<=ey+R;y++)for(let x=Math.floor(ex-R);x<=ex+R;x++){const q2=Math.hypot(x-ex,(y-ey)*.94)/R;if(q2>1)continue;const i=(y*W+x)*4;const r=a[i],q=a[i+1],b=a[i+2],mx=Math.max(r,q,b),mn=Math.min(r,q,b);if(mx-mn>70&&r>b)continue;const l=(mx+mn)/510;if(l>.66)continue;
      // 눈동자: 가운데는 어둡게, 아래쪽은 밝게
      const k=clamp((l-.05)/.3,0,1.25)*(1+(y-ey)/R*.35),m=Math.min(1,(1-q2)*5);const v=.16+k*1.0;for(let j=0;j<3;j++)a[i+j]=a[i+j]*(1-m)+Math.min(255,C[j]*v+(k>1?(k-1)*120:0))*m;}}
  }
  // 등번호 (상의 위에만)
  if(view==='back'&&o.num){const y0=sT+(sB-sT)*.3,fz=(sB-sT)*.34;let sx=0,sn=0;for(let y=Math.round(sT+(sB-sT)*.62),x=0;x<W;x++)if(lb[y*W+x]===2){sx+=x;sn++;}const cx=sn?sx/sn:W/2;const [nc,ng]=cvs(W,H);ng.font=`${fz}px ${FONT_N}`;ng.textAlign='center';ng.textBaseline='middle';ng.fillStyle='#fff';ng.fillText(String(o.num),cx,y0+fz*.5,sn*.8);const na=ng.getImageData(0,0,W,H).data;const U=COL[2],lt=U[0]*.3+U[1]*.59+U[2]*.11>165?[24,28,60]:[255,255,255];
    for(let n=0,i=0;n<N;n++,i+=4)if(na[i+3]&&lb[n]===2){const v=na[i+3]/255,f=Math.min(1,orig(n)/med[2]);for(let k=0;k<3;k++)a[i+k]=a[i+k]*(1-v)+lt[k]*f*v;}}
  g.setTransform(1,0,0,1,0,0);g.putImageData(d,0,0);c.naturalWidth=W;c.naturalHeight=H;return c;
  function orig(n){const i=n*4,U=COL[2];const l=(a[i]+a[i+1]+a[i+2])/(U[0]+U[1]+U[2]+1);return Math.min(1,l)*med[2];}}
// 안경 · 볼 페인팅 · 얼굴 포인트 (E: 두 눈 위치)
function mixFace(g,E,L){const [xl,y1,xr,y2]=E,d=xr-xl,ink='#15121f',W=d/.14;const X=(s,k)=>(s<0?xl:xr)+k*d,Y=(s,k)=>(s<0?y1:y2)+k*d;g.save();g.lineJoin='round';g.lineCap='round';
  if(L.ck){const C=['','#ffffff','#e8416f','#ffc93c','#2a8fe8'][L.ck]||'#fff';for(const s of [-1,1]){const x=X(s,s*.1),y=Y(s,.42),r=d*.1;g.fillStyle=C;g.strokeStyle=ink;g.lineWidth=d*.022;g.beginPath();
      if(L.ck===1){g.lineWidth=d*.075;for(const o of [0,.13]){g.strokeStyle=ink;g.lineWidth=d*.085;g.beginPath();g.moveTo(x-r*1.3,y+o*d);g.lineTo(x+r*1.3,y+o*d-d*.03);g.stroke();g.strokeStyle=C;g.lineWidth=d*.055;g.stroke();}continue;}
      if(L.ck===2){g.moveTo(x,y+r);g.bezierCurveTo(x-r*1.7,y-r*.2,x-r*.7,y-r*1.3,x,y-r*.4);g.bezierCurveTo(x+r*.7,y-r*1.3,x+r*1.7,y-r*.2,x,y+r);}
      else if(L.ck===3){for(let i=0;i<10;i++){const a=-Math.PI/2+i*Math.PI/5,q=i%2?r*.5:r*1.15;g[i?'lineTo':'moveTo'](x+Math.cos(a)*q,y+Math.sin(a)*q);}g.closePath();}
      else{g.moveTo(x+r*.4,y-r*1.2);g.lineTo(x-r*.7,y+r*.15);g.lineTo(x-r*.05,y+r*.15);g.lineTo(x-r*.4,y+r*1.25);g.lineTo(x+r*.8,y-r*.25);g.lineTo(x+r*.1,y-r*.25);g.closePath();}
      g.stroke();g.fill();}}
  if(L.pt===1){g.fillStyle=ink;g.beginPath();g.arc(X(1,.12),Y(1,.52),d*.032,0,7);g.fill();}
  if(L.pt===2){g.fillStyle='rgba(150,78,48,.62)';for(const s of [-1,1])for(const [a,b] of [[-.14,.32],[0,.38],[.14,.32],[-.06,.46],[.08,.46]]){g.beginPath();g.arc(X(s,a),Y(s,b),d*.024,0,7);g.fill();}}
  if(L.pt===3){g.save();g.translate((xl+xr)/2,(y1+y2)/2+d*.3);g.rotate(-.08);g.fillStyle='#f4dcb8';g.strokeStyle=ink;g.lineWidth=d*.026;g.beginPath();g.roundRect(-d*.24,-d*.07,d*.48,d*.14,d*.05);g.fill();g.stroke();g.fillStyle='#e2bd8c';g.fillRect(-d*.08,-d*.055,d*.16,d*.11);g.restore();}
  if(L.gl){const R=Math.max(d*.4,E[4]*1.75),rr=Math.min(R,d*.47);g.lineWidth=Math.max(1,d*.055);g.strokeStyle=L.gl===4?'#0c0b12':L.gl===3?'#e8752a':ink;const lens=L.gl===4?'rgba(16,14,30,.88)':L.gl===3?'rgba(255,170,60,.34)':'rgba(190,225,255,.18)';const a=Math.atan2(y2-y1,d);g.translate((xl+xr)/2,(y1+y2)/2);g.rotate(a);const h=d/2;
    if(L.gl===3){g.fillStyle=lens;g.beginPath();g.moveTo(-h-rr*1.1,-rr*.66);g.quadraticCurveTo(0,-rr*.9,h+rr*1.1,-rr*.66);g.lineTo(h+rr,rr*.5);g.quadraticCurveTo(h-rr*.2,rr*.95,rr*.2,rr*.28);g.lineTo(-rr*.2,rr*.28);g.quadraticCurveTo(-h+rr*.2,rr*.95,-h-rr,rr*.5);g.closePath();g.fill();g.stroke();}
    else{for(const x of [-h,h]){g.beginPath();if(L.gl===1)g.arc(x,rr*.08,rr*.95,0,7);else g.roundRect(x-rr,-rr*.66,rr*2,rr*1.45,rr*.28);g.fillStyle=lens;g.fill();g.stroke();}
      g.beginPath();g.moveTo(-h+rr*.95,-rr*.05);g.quadraticCurveTo(0,-rr*.3,h-rr*.95,-rr*.05);g.stroke();}
    g.strokeStyle='rgba(255,255,255,.75)';g.lineWidth=Math.max(.8,d*.028);for(const x of [-h,h]){g.beginPath();g.moveTo(x-rr*.5,-rr*.3);g.lineTo(x-rr*.15,-rr*.5);g.stroke();}}
  g.restore();}
/* ----- 원화 묶음 (초상 · 앞모습 · 서 있는 뒷모습 · 동작) ----- */
poolArtLook=function(look,uni,hand,num){if(typeof ART_MAN==='undefined'||!ART.bi)return null;const L=mixLook(look);const key=L.pool;poolLoad();const S0=POOL_SRC[key];if(!S0||!imgOK(S0.portrait)||!imgOK(S0.front))return null;
  const flip=hand==='L',ck=[key,L.hc,L.h2,L.skin,L.ey,L.gl,L.pt,L.ck,L.bd,L.sn,L.sk,L.sh,L.pc,uni&&uni.c,uni&&uni.c2,flip,num,uni&&uni.sp].join('|');let A=MIX.art.get(ck);if(A)return A;
  const mk={};for(const v of ['front','portrait','back'])mk[v]=genMask(key,v);if(!mk.front||!mk.portrait||!mk.back)return null;const uc=(uni&&uni.c)||'#2f8fe8';
  const paint=(im,view)=>{const c=genPaint(im,mk[view],L,key,view,{uni:uc});mixFace(c.getContext('2d'),GEN_EYE[key][view==='front'?0:1],L);return c;};
  const mir=c=>{if(!flip)return c;const [o,g]=cvs(c.width,c.height);g.translate(c.width,0);g.scale(-1,1);g.drawImage(c,0,0);return o;};
  A={id:'mix_'+key,pool:key,mix:1,seq:{},seqDef:{},motDef:{},mot:{}};A.front=mixURL(mir(paint(S0.front,'front')));A.card=A.front;
  let bk=null;Object.defineProperty(A,'back',{configurable:true,get(){if(bk)return bk;if(!imgOK(S0.back))return A.front;return bk=mixURL(genPaint(S0.back,mk.back,L,key,'back',{uni:uc,num,flip}));}});
  {const p=paint(S0.portrait,'portrait');A.bust=mixURL(p);const W=p.width,E=GEN_EYE[key][1],cx=(E[0]+E[2])/2,cy=(E[1]+E[3])/2,s=W*(key.endsWith('kid')?.62:.56);const [c,g]=cvs(256,256);g.imageSmoothingQuality='high';g.drawImage(p,clamp(cx-s/2,0,W-s),clamp(cy-s*.6,0,W-s),s,s,0,0,256,256);A.portrait=mixURL(c);}
  const m=GEN_META[key];A.motDef={back:{...m,cx:flip?m.fw-m.cx:m.cx,seg:{stepR:[0,10,'pp'],stepL:[0,10,'pp']}}};A.L=L;A.uni=uni;A.flip=flip;A.num=num;A.ck=ck;
  MIX.art.set(ck,A);if(MIX.art.size>60)MIX.art.delete(MIX.art.keys().next().value);return A;};
{const _em=ensureMot;ensureMot=function(A,view){if(!A||!A.mix)return _em(A,view);if(view!=='back')return null;let m=MIX.sheets.get(A.ck);
    if(!m){m={...A.motDef.back,imgs:[],ok:false};MIX.sheets.set(A.ck,m);while(MIX.sheets.size>2){const k=MIX.sheets.keys().next().value;const o=MIX.sheets.get(k);o.dead=1;for(const im of o.imgs)try{im.close?im.close():im.width=0;}catch(e){}o.ok=false;MIX.sheets.delete(k);}mixBuild(A,m);}
    return m.ok?m:null;};}
function mixNum(A){const [c,g]=cvs(120,105);const n=A.num;g.scale(1.25,1.25);g.textAlign='center';g.textBaseline='middle';g.fillStyle='#fff';if(n){g.font=`54px ${typeof FONT_N!=='undefined'?FONT_N:'sans-serif'}`;g.fillText(String(n),48,56);}
  const sp=A.uni&&A.uni.sp;if(sp){g.font='900 15px Arial,sans-serif';g.fillText(String(sp).slice(0,9).toUpperCase(),48,13,90);}return g.getImageData(0,0,120,105).data;}
// 그림 한 장 받기: 두 가지 방법으로 시도
async function genSheet(src,n){if(n%2===0){const im=new Image();im.decoding='async';im.src=assetURL(src);await im.decode();return im;}const r=await fetch(assetURL(src),{cache:n>2?'reload':'default'});const b=await r.blob();return await createImageBitmap(b);}
const nextTick=ms=>new Promise(r=>setTimeout(r,ms));
async function mixBuild(A,m){const L=A.L,key=A.pool,K=m.fw/m.fw0||1;const fw=m.fw,fh=m.fh,cols=m.cols,rows=4,W=fw*cols,H=fh*rows;
  const C1=hexRGB((A.uni&&A.uni.c)||'#2f8fe8'),C2=hexRGB((A.uni&&A.uni.c2)||'#16245e'),T=MIX_SKIN[L.skin|0],SN=L.sn&&SHOE_COL[L.sn]?hexRGB(SHOE_COL[L.sn]):null,SH=L.sh&&SHORTS_COL[L.sh]?hexRGB(SHORTS_COL[L.sh]):null,SK=L.sk?hexRGB(MIX_SOCK[L.sk]):null,PC=L.pc?hexRGB(PADDLE_COL[L.pc]):null,B=hexRGB(L.hc||'#38343f'),B2=L.h2?hexRGB(L.h2):null,BD=L.bd&&MIX_BD[L.bd]?hexRGB(MIX_BD[L.bd]):null;const N=mixNum(A);
  const lum=C1[0]*.3+C1[1]*.59+C1[2]*.11,NC=lum>165?[24,28,60]:[255,255,255];const hh=m.hh,lg=m.lg;
  try{for(let s=0;s<4;s++){let done=false;for(let tr=0;tr<4&&!done;tr++){if(m.dead)return;let src;try{src=await genSheet(`img/gen/${key}_${s}.webp`,tr);}catch(e){await nextTick(250);continue;}
        const cv0=document.createElement('canvas');cv0.width=W;cv0.height=H;const g=cv0.getContext('2d',{willReadFrequently:true});
        if(A.flip)for(let i=0;i<20;i++){const x=i%cols*fw,y=Math.floor(i/cols)*fh;g.setTransform(-1,0,0,1,x+fw,y);g.drawImage(src,x,y,fw,fh,0,0,fw,fh);}else g.drawImage(src,0,0);g.setTransform(1,0,0,1,0,0);if(src.close)src.close();
        let bad=0;
        for(let i=0;i<20;i++){if(m.dead)return;const X=i%cols*fw,Y=Math.floor(i/cols)*fh;const d=g.getImageData(X,Y,fw,fh),a=d.data;const fi=s*20+i;let nb=m.nb[fi],hk=m.hk[fi];if(A.flip){nb=[fw-nb[0],nb[1],nb[2]];hk=[fw-hk[0],hk[1]];}
          const ns=clamp(nb[2]/107,.5,1.6);const yS=m.foot-m.ref*.1,yk0=m.foot-m.ref*.17,yk1=m.foot-m.ref*.045,ys0=m.foot-m.ref*.68,ys1=m.foot-m.ref*.21;const hy=hk[1]-5*(m.z||1),hEnd=hy+(lg?m.ref*.42:8),by=hy-hh*.56,bh=hh*.14,t0=hy-hh*.62,t1=hy+(lg?hh*.5:-hh*.05);let cnt=0;
          for(let y=0,p=0;y<fh;y++)for(let x=0;x<fw;x++,p+=4){if(a[p+3]<6)continue;if(y>ys0)cnt++;const r=a[p],q=a[p+1],b=a[p+2];const s1=q-(r>b?r:b),h1=(q<b?q:b)-r;
            if(y<hEnd&&h1>10&&h1>s1){const f=Math.min(1,h1/Math.max(1,q)),t=Math.min(1,h1/255*1.45);const e=BD&&y<hy?Math.abs(y-by-Math.pow((x-hk[0])/(88*(m.z||1)),2)*9*(m.z||1)):99;for(let k=0;k<3;k++){let v;if(e<bh/2)v=BD[k]*(e>bh*.38?.4:.94);else{let c=B[k];if(B2){const z=y<=t0?0:y>=t1?1:(y-t0)/(t1-t0);c+=(B2[k]-c)*z;}v=t<.5?c*(.22+.78*t*2):c+(255-c)*.55*(t-.5)*2;}a[p+k]=(k===0?r:k===1?q-h1:b-h1)*(1-f)+v*f;}continue;}
            const u=(r<b?r:b)-q;
            if(s1>6){const mr=r>b?r:b,v=s1/165;let c0,c1,c2;if(v<=1){c0=C1[0]*v;c1=C1[1]*v;c2=C1[2]*v;}else{const w=(v-1)*.45;c0=C1[0]+(255-C1[0])*w;c1=C1[1]+(255-C1[1])*w;c2=C1[2]+(255-C1[2])*w;}
              const jx=((x-nb[0])/ns+60)|0,jy=((y-nb[1])/ns+52)|0;if(jx>=0&&jx<120&&jy>=0&&jy<105){const al=N[(jy*120+jx)*4+3]/255;if(al>.05&&s1>40){const k=Math.min(1,.35+v*.65);c0=c0*(1-al)+NC[0]*k*al;c1=c1*(1-al)+NC[1]*k*al;c2=c2*(1-al)+NC[2]*k*al;}}
              a[p]=r+c0;a[p+1]=mr+c1;a[p+2]=b+c2;}
            else if(u>14&&r>40){const v=u/170;a[p]=r-u+C2[0]*v;a[p+1]=q+C2[1]*v;a[p+2]=b-u+C2[2]*v;}
            else if(r>95&&r>q&&q>=b*.9&&(r-b)>r*.12&&(r-b)<r*.62&&q>r*.5){a[p]=r*T[0];a[p+1]=q*T[1];a[p+2]=b*T[2];}
            else if(r>q*1.6&&r>b*1.5&&r>50){const C=y>yS?SN:y<yS-10?PC:null;if(C){const f=r/(y>yS?178:205);a[p]=Math.min(255,C[0]*f);a[p+1]=Math.min(255,C[1]*f);a[p+2]=Math.min(255,C[2]*f);}}
            else if(SK&&y>yk0&&y<yk1&&r>120&&q>120&&b>120&&Math.abs(r-b)<46){const f=(r>b?r:b)/250;a[p]=SK[0]*f;a[p+1]=SK[1]*f;a[p+2]=SK[2]*f;}
            else if(SH&&y>ys0&&y<ys1&&b-r>=10&&b>r*1.1&&b>=q&&b<170){const f=b/92;a[p]=Math.min(255,SH[0]*f);a[p+1]=Math.min(255,SH[1]*f);a[p+2]=Math.min(255,SH[2]*f);}}
          if(cnt<m.ref*m.ref*.05){bad++;break;}
          g.putImageData(d,X,Y);if(i%2)await nextTick(M&&M.state==='rally'?16:0);}
        if(bad){try{diagLog(new Error('gen-blank '+key+s+' '+tr),'mix');}catch(e){}await nextTick(200*(tr+1));continue;}
        let im=cv0;try{im=await createImageBitmap(cv0);cv0.width=0;}catch(e){}if(m.dead){if(im.close)im.close();return;}m.imgs[s]=im;done=true;}
      if(!done){m.fail=1;return;}}
    m.ok=true;}catch(e){m.fail=1;try{diagLog(e,'mix');}catch(_){}}}
// 경기 · 훈련 전에 미리 준비
function mixWarm(p){try{if(!p||p.ace)return;const A=artBIOf(artWho(p));if(A&&A.mix)ensureMot(A,'back');}catch(e){}}
{const _sm=startMatch;startMatch=function(id){try{mixWarm(S.players.find(p=>p.id===id));}catch(e){}return _sm.apply(this,arguments);};}
{const _st=startTraining;startTraining=function(k,id){try{mixWarm(S.players.find(p=>p.id===id));}catch(e){}return _st.apply(this,arguments);};}
// 타구 색: 선수가 고른 색으로 공 꼬리가 남음
{const _tc=trailCol;trailCol=function(b){const c=_tc.apply(this,arguments);try{const L=M&&M.pl&&!M.pl.ace&&M.pl.look;if(L&&L.fxc&&b&&b.from==='p'&&!b.chance)return [MIX_FX[L.fxc],mixc(MIX_FX[L.fxc],'#ffffff',.65)];}catch(e){}return c;};}
