/* ================= v24 경기장 =================
   · 관중: 36명이 저마다 옷 · 모자 · 응원 도구 · 표정을 가짐. 홈 팬과 원정 팬이 득점에 따라 다르게 반응
   · 전광판: 이어진 LED 띠 한 장. 로고 등장 → 흐르는 문구 → 우리 도시 → 득점 연출
   · 조명: 도시마다 다른 빛기둥 · 떠다니는 입자 · 바닥 반사 */
const CRD={W:150,H:180,N:36,per:4,img:null,sets:new Map(),busy:0};
// 팀 색을 입는 관중 (원정 응원석에도 앉힘)
const FAN_TEAM=[0,3,4,9,10,15,18,28,31,32,35],FAN_ALL=Array.from({length:36},(_,i)=>i);
function crdImg(){if(!CRD.img){CRD.img=new Image();CRD.img.decoding='async';CRD.img.src=assetURL('img/crowd/fans.webp');}return imgOK(CRD.img)?CRD.img:null;}
setTimeout(()=>{try{crdImg();}catch(e){}},2500);
// 색 열쇠(초록 · 자주)를 팀 색으로 바꾼 관중 그림. 칸 단위로 나눠 칠해 끊김이 없음
function crdSet(c1,c2,ids,amb){const key=[c1,c2,ids.length,amb.join()].join('|');let q=CRD.sets.get(key);if(q)return q;const im=crdImg();if(!im)return null;
  const {W,H}=CRD,cols=5,c=document.createElement('canvas');const nc=Math.min(ids.length,4);c.width=W*cols*nc;c.height=H*Math.ceil(ids.length/nc);const g=c.getContext('2d',{willReadFrequently:true});
  q={c,at:new Map(),n:0,ids};CRD.sets.set(key,q);while(CRD.sets.size>4){const k=CRD.sets.keys().next().value,o=CRD.sets.get(k);o.dead=1;try{o.c.close?o.c.close():o.c.width=0;}catch(e){}CRD.sets.delete(k);}
  const A=hexRGB(c1),B=hexRGB(c2||'#ffffff');const [ar,ag,ab]=amb;
  const step=()=>{if(q.dead)return;const j=q.n;if(j>=ids.length){try{createImageBitmap(c).then(b=>{if(!q.dead){q.c=b;c.width=0;}}).catch(()=>{});}catch(e){}return;}const id=ids[j],x=j%nc*W*cols,y=Math.floor(j/nc)*H;
    g.drawImage(im,id%CRD.per*W*cols,Math.floor(id/CRD.per)*H,W*cols,H,x,y,W*cols,H);const d=g.getImageData(x,y,W*cols,H),a=d.data;
    for(let i=0;i<a.length;i+=4){if(a[i+3]<4)continue;let r=a[i],e=a[i+1],b=a[i+2];const s=e-(r>b?r:b),u=(r<b?r:b)-e;if(s>10){const v=s/158,m=e-s;r+=A[0]*v;b+=A[2]*v;e=m+A[1]*v;}else if(u>14){const v=u/158;r=r-u+B[0]*v;e+=B[1]*v;b=b-u+B[2]*v;}
      a[i]=r*ar;a[i+1]=e*ag;a[i+2]=b*ab;}
    g.putImageData(d,x,y);q.at.set(id,[x,y]);q.n++;setTimeout(step,mode==='match'&&M&&M.state==='rally'?22:0);};step();return q;}
const ARENA_MOOD={seoul:{amb:[.90,.93,1.04],beam:['#6fb8ff','#b18cff'],p:'spark',pc:'#9fd4ff'},busan:{amb:[1,.86,.80],beam:['#ffb27a','#ff8a9a'],p:'mote',pc:'#ffd9a8'},incheon:{amb:[.90,.94,1.02],beam:['#7fc4ff','#ffd76a'],p:'spark',pc:'#ffe7a0'},daegu:{amb:[1.02,.86,.84],beam:['#ff7a4a','#ffb03a'],p:'ember',pc:'#ff9a4a'},
  daejeon:{amb:[.94,.95,1.04],beam:['#8fb0ff','#c79bff'],p:'bit',pc:'#8fe6ff'},gwangju:{amb:[1.02,.93,.82],beam:['#ffd79a','#ffb870'],p:'leaf',pc:'#e8662e'},gangneung:{amb:[1.03,.92,.84],beam:['#ffd9a0','#ff9f8a'],p:'mote',pc:'#fff0c8'},jeju:{amb:[.98,.92,.86],beam:['#ffd9a8','#9fe0ff'],p:'petal',pc:'#ffe14a'},training:{amb:[1,1,1],beam:['#ffffff','#ffffff'],p:'',pc:'#fff'}};
const moodOf=k=>ARENA_MOOD[k]||ARENA_MOOD.seoul;
/* ----- 자리 배치 ----- */
const SEAT=new Map();
function seatsOf(k){const key=k+'|'+CAMB.barTop.toFixed(1)+'|'+(M&&M.oc?M.oc.k:'');let L=SEAT.get(key);if(L)return L;const R=rng(k.length*131+k.charCodeAt(1)*17+(M&&M.oc?M.oc.k.charCodeAt(0):7));L=[];const s=CAMB.sc(CAMB.courtBack),hc=s*1.34;
  let bag=[];const draw=()=>{if(!bag.length)bag=FAN_ALL.map(i=>[R(),i]).sort((a,b)=>a[0]-b[0]).map(x=>x[1]);return bag.pop();};let last=[];
  for(const row of [2,1,0]){const h=hc*[1,.88,.77][row],dx=h*.40;let x=-46+[0,dx*.5,dx*.2][row];while(x<208){if(R()<(row?.05:.08)){x+=dx*.8;continue;}const px=x+(R()-.5)*dx*.18;const away=px>122&&row<2&&R()<.86;let id=draw(),g=0;while(last.includes(id)&&g++<6){bag.unshift(id);id=draw();}last.push(id);if(last.length>9)last.shift();if(away)id=FAN_TEAM[Math.floor(R()*FAN_TEAM.length)];
      L.push({x:px,row,h:h*(.95+R()*.1),id,away,ph:R()*6.28,sp:.8+R()*.5,fl:!away&&R()<.5,dl:Math.abs(px-(away?150:70))*.006+R()*.16});x+=dx*(.94+R()*.16);}}
  if(SEAT.size>6)SEAT.clear();SEAT.set(key,L);return L;}
/* ----- 반응 ----- */
const CREACT={who:null,at:-9,s:'',big:0};
function crowdWatch(){if(!M||!M.score)return;const s=M.score[0]*100+M.score[1]+M.gameNo*1e5;if(CREACT.s===''||CREACT.m!==M){CREACT.m=M;CREACT.s=s;CREACT.p=[...M.score];CREACT.at=-9;return;}
  if(s!==CREACT.s){const p=CREACT.p;const w=M.score[0]>p[0]?0:M.score[1]>p[1]?1:-1;CREACT.s=s;CREACT.p=[...M.score];if(w>=0){CREACT.who=w;CREACT.at=CLOCK;CREACT.big=(M.rally||0)>=8?1:0;}}}
const SIGN_TX=()=>{const n=M&&M.pl?M.pl.name:'';return LANG==='en'?[n?`GO ${n}!`:'GO GO!','SMASH IT','I LOVE PING','ONE MORE!','HI MOM']:LANG==='zh'?[n?`${n} 加油`:'加油','扣杀！','我爱乒乓','再来一分','妈妈我在这']:[n?`${n} 파이팅`:'파이팅','스매시 가자','탁구는 인생','한 점만 더','엄마 나 나왔어'];};
const SGN=new Map();
function signImg(tx,c){const key=tx+c;let q=SGN.get(key);if(q)return q;const [m,mg]=cvs(8,8);mg.font=`46px ${FONT_D}`;const w=Math.ceil(mg.measureText(tx).width)+44;const [cv2,g]=cvs(w,84);g.lineJoin='round';g.fillStyle='#fffdf4';g.strokeStyle='#120c22';g.lineWidth=7;g.beginPath();g.roundRect(5,5,w-10,74,10);g.fill();g.stroke();g.strokeStyle=c;g.lineWidth=5;g.beginPath();g.roundRect(13,13,w-26,58,6);g.stroke();g.font=`46px ${FONT_D}`;g.textAlign='center';g.textBaseline='middle';g.fillStyle='#1a1230';g.fillText(tx,w/2,45);if(SGN.size>24)SGN.clear();SGN.set(key,cv2);return cv2;}
drawFansB=function(g,k,t,hype,wv){const src=arenaSrcB(k);if(!src||src.mode!=='bg')return;const city=CITY[k]||CITY.seoul,md=moodOf(k);const live=mode==='match'&&M&&M.oc;const homeC=live?(M.home?uniMe():M.oUni):{c:city.c,c2:city.c2},awayC=live?(M.home?M.oUni:uniMe()):null;
  const A=crdSet(homeC.c,homeC.c2||'#ffffff',FAN_ALL,md.amb),B=awayC?crdSet(awayC.c,awayC.c2||'#ffffff',FAN_TEAM,md.amb):null;if(!A)return;if(live)crowdWatch();
  const bt=CAMB.barTop,{W,H}=CRD;const wx=wv>0?-20+wv/1.8*200:-999;const homeIs=live?(M.home?0:1):0;const e=t-CREACT.at;const act=live&&e<2.6&&CREACT.who!=null;const b=live&&M.ball&&M.state==='rally'?ballPos(M.ball,t):null,look=b?clamp((b.x-80)/60,-1,1):0;const end=live&&M.state==='end';
  g.save();g.beginPath();g.rect(-90,-A_TOP,340,bt+A_TOP+.4);g.clip();g.imageSmoothingEnabled=true;g.imageSmoothingQuality='medium';
  // 뒤쪽 관중석은 살짝 어둡게 깔아 앞줄이 또렷하게 보임
  const s=CAMB.sc(CAMB.courtBack);const gd=g.createLinearGradient(0,bt-s*2.1,0,bt);gd.addColorStop(0,'rgba(8,8,30,0)');gd.addColorStop(.5,'rgba(8,8,30,.40)');gd.addColorStop(1,'rgba(8,8,30,.62)');g.fillStyle=gd;g.fillRect(-90,bt-s*2.1,340,s*2.1);
  let row=2;const L=seatsOf(k);
  for(const f of L){if(f.row!==row){row=f.row;g.fillStyle=row===1?'rgba(8,8,34,.34)':'rgba(8,8,34,.26)';g.fillRect(-90,bt-s*2,340,s*2.1);}
    const S1=f.away&&B?B:A,q=S1.at.get(f.id);if(!q)continue;const mineP=act&&((CREACT.who===homeIs)!==f.away),ee=e-f.dl;let pose=0,hop=0;const near=Math.abs(f.x-wx)<16;
    if(act&&ee>0&&ee<(mineP?1.9+f.sp*.3:1.5)){if(mineP){pose=2+(Math.floor((ee*3.4+f.ph)*f.sp)&1);hop=Math.abs(Math.sin(ee*8.5*f.sp))*(CREACT.big?.13:.085);}else pose=4;}
    else if(near){pose=2;hop=.12;}else if(end||hype>1.4){pose=2+(Math.floor(t*3.2*f.sp+f.ph)&1);hop=Math.abs(Math.sin(t*7*f.sp+f.ph))*.06;}
    else{const c=(t*.23*f.sp+f.ph)%3;if(c<.5)pose=Math.floor(t*5*f.sp+f.ph)&1;else if(c>2.86&&!f.row)pose=2;hop=(Math.sin(t*2.1*f.sp+f.ph)+1)*.006;}
    const h=f.h,w=h*W/H,y=bt-h*[.80,1.10,1.36][f.row]-h*hop,x=f.x+look*h*.022*(1+f.row*.2);const sx=q[0]+pose*W;
    if(f.fl){g.save();g.translate(x,0);g.scale(-1,1);g.drawImage(S1.c,sx,q[1],W,H,-w/2,y,w,h);g.restore();}else g.drawImage(S1.c,sx,q[1],W,H,x-w/2,y,w,h);}
  // 손팻말 · 마스코트
  if(live){const tx=SIGN_TX();const SG=[[43,0,homeC.c],[112,1,homeC.c]];const ti=Math.floor(t/6);
    for(const [x,i,c] of SG){const u=(t/6+i*.33)%1,up=u<.12?u/.12:u>.62?Math.max(0,1-(u-.62)/.1):1;if(up<=0)continue;const im=signImg(tx[(ti+i*2)%tx.length],c),h2=s*.36,w2=Math.min(h2*im.width/im.height,46);const y=bt-s*1.02*up+s*.12+Math.sin(t*5+i)*s*.02;g.save();g.translate(x,y);g.rotate(Math.sin(t*2.6+i*2)*.05);g.strokeStyle='#120c22';g.lineWidth=s*.055;g.beginPath();g.moveTo(0,h2*.4);g.lineTo(0,s*1.2);g.stroke();g.strokeStyle='#d9b27a';g.lineWidth=s*.028;g.stroke();g.drawImage(im,-w2/2,-h2/2,w2,h2);g.restore();}
    const mk=M.home?S.city:M.oc.k,im=typeof mascImg==='function'?mascImg(mk):null;if(imgOK(im)){const cheer=act&&CREACT.who===homeIs,h2=s*1.02,j=Math.abs(Math.sin(t*(cheer?8:3.2)))*s*(cheer?.26:.06),x=138+Math.sin(t*.8)*2;g.save();g.translate(x,bt+s*.16-j);g.rotate(Math.sin(t*(cheer?8:3.2))*.09);g.drawImage(im,-h2/2,-h2,h2,h2);g.restore();}}
  g.restore();
  if(live&&act&&CREACT.who===homeIs&&e<2.2){const cols=[homeC.c,homeC.c2||'#fff','#ffd23f','#ffffff','#ff7aa8'];g.save();const n=CREACT.big?70:34;for(let i=0;i<n;i++){const x0=((i*41)%200)-20,sp=30+(i%6)*8,y=bt-s*2.2+e*sp+(i%9)*4-16;if(y>bt+34)continue;g.globalAlpha=Math.min(1,(2.2-e)*1.6);g.fillStyle=cols[i%5];g.save();g.translate(x0+Math.sin(e*4+i)*4,y);g.rotate(e*6+i);g.scale(1,Math.cos(e*9+i));g.fillRect(-1.1,-.7,2.2,1.4);g.restore();}g.restore();}};
fanSet=()=>({list:[]});

/* ----- 전광판 ----- */
const LEDC=new Map();
function ledLogo(en,w,h){const key=en+'|'+w+'|'+h;let c=LEDC.get(key);if(c)return c;let g;[c,g]=cvs(w,h);const B=en==='AD'?null:brandOf(en);
  if(!B){const gr=g.createLinearGradient(0,0,0,h);gr.addColorStop(0,'#2a62e0');gr.addColorStop(1,'#1233a0');g.fillStyle=gr;g.fillRect(0,0,w,h);g.font=`${h*.5}px ${FONT_N}`;g.textAlign='center';g.textBaseline='middle';g.fillStyle='#ffffff';g.fillText('PING LEAGUE',w/2,h*.54,w*.84);}
  else{const gr=g.createLinearGradient(0,0,w*.3,h);gr.addColorStop(0,mixc(B.bg,'#ffffff',.2));gr.addColorStop(.55,B.bg);gr.addColorStop(1,shade(B.bg,.66));g.fillStyle=gr;g.fillRect(0,0,w,h);
    g.fillStyle=rgba(mixc(B.bg,'#ffffff',.5),.16);for(let i=-1;i<6;i++){g.beginPath();g.moveTo(w*i*.22,h);g.lineTo(w*i*.22+h*.8,0);g.lineTo(w*i*.22+h*1.05,0);g.lineTo(w*i*.22+h*.25,h);g.fill();}
    const fz=h*.62,ic=h*.66;g.font=`${fz}px ${FONT_D}`;const av=w*.9-ic*1.06,tw=Math.min(g.measureText(B.ko).width,av),x0=(w-ic*1.06-tw)/2;iconHD(g,B.ic,x0,h*.5-ic/2,ic,B.fg,B.bg);g.textBaseline='middle';g.fillStyle='rgba(0,0,0,.28)';g.fillText(B.ko,x0+ic*1.1+2,h*.54+3,av);g.fillStyle=B.fg;g.fillText(B.ko,x0+ic*1.1,h*.54,av);}
  LEDC.set(key,c);if(LEDC.size>60)LEDC.delete(LEDC.keys().next().value);return c;}
let LED_DOT=null,LED_PAT=null;
function ledDots(g){if(!LED_DOT){let q;[LED_DOT,q]=cvs(6,6);q.fillStyle='rgba(0,0,8,.34)';q.fillRect(0,0,6,1.4);q.fillRect(0,0,1.4,6);q.fillStyle='rgba(255,255,255,.07)';q.fillRect(2.4,2.4,2,2);LED_PAT=g.createPattern(LED_DOT,'repeat');}return LED_PAT;}
const EV_COL=x=>/PERFECT|퍼펙트/i.test(x)?['#ffd23f','#ff8a1a']:/DEUCE|듀스/i.test(x)?['#ff5a7a','#7a1ad0']:/SMASH|SHOT|스매시/i.test(x)?['#ff7a2a','#e0204a']:['#22c4ff','#1a4ae0'];
{const _ad=drawAdBoards;drawAdBoards=function(g,k,spon,t,ev){const BD=adBoardsOf(k);if(!BD||!TB.cam||mode!=='match'&&mode!=='train')return _ad.apply(this,arguments);
    const F=BD.filter(b=>!b.side&&Math.abs(b.q[0][1]-b.q[1][1])<.3).sort((a,b)=>a.q[0][0]-b.q[0][0]);if(!F.length)return _ad.apply(this,arguments);
    const sp=normSpon(spon,k),city=CITY[k]||CITY.seoul;const list=[...(sp.led||[]),...(sp.banner||[])];const base=['PING','MASTER'];while(list.length<4)list.push(sp.mine&&(sp.led||[]).length<4&&list.length<3?'AD':base[list.length%2]);
    const y0=F[0].q[0][1],y1=F[0].q[3][1],h=y1-y0,X0=F[0].q[0][0],X1=F[F.length-1].q[1][0];const HP=132,T0=t%17;let glow='#5aa8ff';
    g.save();g.imageSmoothingEnabled=true;g.imageSmoothingQuality='high';g.beginPath();g.rect(X0,y0,X1-X0,h);g.clip();g.fillStyle='#04061a';g.fillRect(X0,y0,X1-X0,h);
    const live=mode==='match'&&M&&M.score;
    if(ev){const [a,b]=EV_COL(ev);glow=a;const gr=g.createLinearGradient(X0,0,X1,0);for(let i=0;i<=6;i++)gr.addColorStop(i/6,(i+Math.floor(t*5))%2?a:b);g.fillStyle=gr;g.fillRect(X0,y0,X1-X0,h);
      g.fillStyle='rgba(255,255,255,.2)';for(let x=X0-h+((t*70)%(h*1.2));x<X1+h;x+=h*1.2){g.beginPath();g.moveTo(x,y1);g.lineTo(x+h*.6,y0);g.lineTo(x+h*.95,y0);g.lineTo(x+h*.35,y1);g.fill();}
      const z=1+.07*Math.sin(t*16);g.font=`${h*.78*z}px ${FONT_D}`;g.textAlign='center';g.textBaseline='middle';g.lineJoin='round';const tw=Math.max(40,g.measureText(ev).width+h*1.3);for(let x=80-Math.ceil((80-X0)/tw)*tw;x<X1+tw;x+=tw){g.strokeStyle='#120820';g.lineWidth=h*.16;g.strokeText(ev,x,y0+h*.54);g.fillStyle='#fff';g.fillText(ev,x,y0+h*.54);}}
    else if(T0<8.5){F.forEach((b,i)=>{const x0=b.q[0][0],w=b.q[1][0]-x0,idx=Math.floor(t/17);const en=list[(i+idx)%list.length];const im=ledLogo(en,Math.round(HP*w/h),HP);const u=clamp((T0-.07*i)/.42,0,1),o=clamp((T0-7.7-.07*i)/.42,0,1);const sy=u<1?1-Math.pow(1-u,3):o>0?1-o:1;if(sy<=0)return;
        const hh=h*sy;g.drawImage(im,x0,y0+(h-hh)/2,w,hh);const sh=((T0*.55+i*.13)%2.4)*w*1.6-w*.5;g.save();g.beginPath();g.rect(x0,y0,w,h);g.clip();g.globalCompositeOperation='lighter';g.fillStyle='rgba(255,255,255,.2)';g.beginPath();g.moveTo(x0+sh,y1);g.lineTo(x0+sh+h*.7,y0);g.lineTo(x0+sh+h*1.05,y0);g.lineTo(x0+sh+h*.35,y1);g.fill();g.restore();});const m=list.find(e=>e!=='AD');if(m)glow=mixc(brandOf(m).bg,'#ffffff',.35);}
    else if(T0<12.6){const B=brandOf(list.filter(e=>e!=='AD')[Math.floor(t/17)%Math.max(1,list.filter(e=>e!=='AD').length)]);const gr=g.createLinearGradient(0,y0,0,y1);gr.addColorStop(0,mixc(B.bg,'#ffffff',.08));gr.addColorStop(1,shade(B.bg,.62));g.fillStyle=gr;g.fillRect(X0,y0,X1-X0,h);glow=mixc(B.bg,'#ffffff',.3);
      const u=(T0-8.5)/4.1;g.fillStyle=rgba(B.fg,.13);for(let x=X0-h*2-((t*34)%(h*1.5));x<X1+h;x+=h*1.5){g.beginPath();g.moveTo(x+h*.6,y0);g.lineTo(x,y0+h/2);g.lineTo(x+h*.6,y1);g.lineTo(x+h*.95,y1);g.lineTo(x+h*.35,y0+h/2);g.lineTo(x+h*.95,y0);g.fill();}
      g.font=`${h*.7}px ${FONT_D}`;g.textBaseline='middle';const tx=B.sl||B.ko,tw=g.measureText(tx).width;const x=X1-(X1-X0+tw)*u*1.05;g.fillStyle='rgba(0,0,0,.35)';g.fillText(tx,x+.5,y0+h*.55+.6);g.fillStyle=B.fg;g.fillText(tx,x,y0+h*.55);}
    else{const c=city.c;glow=mixc(c,'#ffffff',.3);const gr=g.createLinearGradient(X0,0,X1,0);gr.addColorStop(0,shade(c,.45));gr.addColorStop(.5,c);gr.addColorStop(1,shade(c,.45));g.fillStyle=gr;g.fillRect(X0,y0,X1-X0,h);const u=(T0-12.6)/4.4;
      g.strokeStyle='rgba(255,255,255,.18)';g.lineWidth=h*.06;for(let r=0;r<5;r++){g.beginPath();for(let x=X0;x<=X1;x+=6)g[x===X0?'moveTo':'lineTo'](x,y0+h*(.2+r*.17)+Math.sin(x*.09+t*3+r)*h*.08);g.stroke();}
      const nm=live?(M.home?(S.club&&S.club.name)||city.ko:M.oc.ko):city.ko;const im=typeof mascImg==='function'?mascImg(k):null;const mx=X0-h+(X1-X0+h*2)*u;g.font=`${h*.66}px ${FONT_D}`;g.textAlign='center';g.textBaseline='middle';g.lineJoin='round';g.strokeStyle='rgba(8,6,30,.75)';g.lineWidth=h*.13;g.strokeText(nm,80,y0+h*.55,118);g.fillStyle='#fff';g.fillText(nm,80,y0+h*.55,118);
      if(imgOK(im)){const j=Math.abs(Math.sin(t*9))*h*.14;g.save();g.translate(mx,y1+h*.03-j);g.rotate(Math.sin(t*9)*.1);g.drawImage(im,-h*.52,-h*1.02,h*1.04,h*1.04);g.restore();const bx=mx+h*.9,by=y0+h*.5-Math.abs(Math.sin(t*6))*h*.28;g.fillStyle='#fff';g.strokeStyle='#120c22';g.lineWidth=h*.03;g.beginPath();g.arc(bx,by,h*.11,0,7);g.fill();g.stroke();}}
    // 점수가 팽팽할 때 가장자리가 붉게 뜀
    if(live&&!ev&&Math.max(...M.score)>=M.tgt-1&&M.state!=='end'){g.globalAlpha=.35+.3*Math.sin(t*8);g.strokeStyle='#ff3a5a';g.lineWidth=h*.16;g.strokeRect(X0,y0,X1-X0,h);g.globalAlpha=1;}
    // LED 점 · 칸 이음새 · 유리 빛
    const p=ledDots(g);if(p){try{const m=g.getTransform();p.setTransform(new DOMMatrix([1/m.a,0,0,1/m.d,0,0]));}catch(e){}g.fillStyle=p;g.fillRect(X0,y0,X1-X0,h);}
    const gl=g.createLinearGradient(0,y0,0,y1);gl.addColorStop(0,'rgba(255,255,255,.20)');gl.addColorStop(.32,'rgba(255,255,255,.03)');gl.addColorStop(1,'rgba(0,0,20,.22)');g.fillStyle=gl;g.fillRect(X0,y0,X1-X0,h);
    g.fillStyle='rgba(2,3,18,.85)';for(const b of F)g.fillRect(b.q[0][0]-.28,y0,.56,h);g.restore();
    // 틀 · 위로 번지는 빛 · 바닥 반사
    const r0=y0-1.5;g.fillStyle='#0a0c1e';g.fillRect(X0,r0,X1-X0,1.7);g.fillStyle='#8c9ad0';g.fillRect(X0,r0,X1-X0,.42);g.fillStyle='#0a0c1e';g.fillRect(X0,y1,X1-X0,.9);
    g.save();g.globalCompositeOperation='lighter';const pw=ev?.34+.12*Math.sin(t*14):.2;let q=g.createLinearGradient(0,y0-9,0,y0);q.addColorStop(0,rgba(glow,0));q.addColorStop(1,rgba(glow,pw*.8));g.fillStyle=q;g.fillRect(X0,y0-9,X1-X0,9);const yb=CAMB.barBot;q=g.createLinearGradient(0,yb,0,yb+26);q.addColorStop(0,rgba(glow,pw*1.15));q.addColorStop(.35,rgba(glow,pw*.4));q.addColorStop(1,rgba(glow,0));g.fillStyle=q;g.fillRect(X0,yb,X1-X0,26);g.restore();};}

/* ----- 빛기둥 · 입자 ----- */
const BEAM=new Map();
function beamImg(c){let b=BEAM.get(c);if(b)return b;let g;[b,g]=cvs(128,512);const q=g.createLinearGradient(0,0,0,512);q.addColorStop(0,rgba(c,.75));q.addColorStop(.5,rgba(c,.26));q.addColorStop(1,rgba(c,0));g.fillStyle=q;g.filter='blur(7px)';g.beginPath();g.moveTo(58,0);g.lineTo(70,0);g.lineTo(116,512);g.lineTo(12,512);g.fill();BEAM.set(c,b);return b;}
function arenaBeams(g,k,t,pow){const md=moodOf(k);if(!md.p)return;g.save();g.globalCompositeOperation='lighter';const top=CAMB.barTop-62,H2=150;(pow>1.5&&RQ.cap>3?[[6,0],[154,0],[52,1],[108,1]]:RQ.cap>3?[[14,0],[146,1]]:[]).forEach(([x,i],n)=>{const a=(80-x)*.0042+Math.sin(t*(.42+n*.07)+n*1.9)*.2;g.save();g.translate(x,top);g.rotate(-a);g.globalAlpha=(.17+.05*Math.sin(t*.9+n))*pow;g.drawImage(beamImg(md.beam[i]),-19,0,38,H2);g.restore();});g.restore();}
function arenaMotes(g,k,t){const md=moodOf(k);if(!md.p)return;g.save();const n=md.p==='leaf'||md.p==='petal'?11:16;for(let i=0;i<n;i++){const s=(i*.6180339)%1,sp=.035+s*.05;let u=(t*sp+i*.137)%1,x=((i*53)%176)-8,y;const up=md.p==='ember'||md.p==='bit';y=up?330-u*300:20+u*310;x+=Math.sin(t*(.6+s)+i*2)*(md.p==='leaf'?9:4);const a=Math.min(1,u*5,(1-u)*5);
    if(md.p==='leaf'||md.p==='petal'){g.globalAlpha=a*.85;g.save();g.translate(x,y);g.rotate(t*(1+s)+i);g.scale(1,.35+.65*Math.abs(Math.cos(t*2+i)));g.fillStyle=md.p==='leaf'?['#e8562a','#f09a32','#c8362a'][i%3]:['#ffe14a','#fff3a8'][i%2];g.beginPath();if(md.p==='leaf'){for(let j=0;j<10;j++){const q=j*.628,r=j%2?1.0:2.5;g[j?'lineTo':'moveTo'](Math.cos(q)*r,Math.sin(q)*r);}}else g.ellipse(0,0,1.7,1,0,0,7);g.fill();g.restore();}
    else if(md.p==='bit'){g.globalAlpha=a*.4;g.strokeStyle=md.pc;g.lineWidth=.35;const z=1+s*1.6;g.strokeRect(x,y,z,z);}
    else{g.globalCompositeOperation='lighter';g.globalAlpha=a*(md.p==='ember'?.75:.42)*(.6+.4*Math.sin(t*3+i*2));g.fillStyle=md.pc;const r=.35+s*.6;g.beginPath();g.arc(x,y,r,0,7);g.fill();g.globalAlpha*=.28;g.beginPath();g.arc(x,y,r*3,0,7);g.fill();}}
  g.restore();}
{const _dc=drawCrowdB;drawCrowdB=function(g,k,t,o={}){const r=_dc.apply(this,arguments);if(mode==='match'&&M)arenaBeams(g,k,t,(o.hype||1)>1.4?2:1.25);return r;};}
{const _md=matchDraw;matchDraw=function(){const r=_md.apply(this,arguments);if(M&&TB.cam&&CAM_Z<1&&!CUT.on&&RQ.cap>3){const g=ctx;g.save();g.setTransform(RES,0,0,RES,0,0);camWorld(g,CAMX||0);arenaMotes(g,M.arena,CLOCK);g.restore();}return r;};}
/* ----- 탁구대 광택 ----- */
{const _dt=drawTableB;drawTableB=function(g,k,sp,only){const r=_dt.apply(this,arguments);try{const C=CAMB,pt=C.pt,TH=C.TH;const T=[pt(0,0,TH),pt(1,0,TH),pt(1,1,TH),pt(0,1,TH)];g.save();polyB(g,T);g.clip();g.globalCompositeOperation='lighter';
      const y0=T[0][1],y1=T[2][1];let q=g.createLinearGradient(0,y0,0,y0+(y1-y0)*.3);q.addColorStop(0,'rgba(150,205,255,.34)');q.addColorStop(1,'rgba(150,205,255,0)');g.fillStyle=q;g.fillRect(0,y0,160,(y1-y0)*.3);
      for(const [u,v,rx,a] of [[.3,.2,16,.16],[.72,.24,13,.13],[.5,.78,34,.12]]){const c=pt(u,v,TH);g.save();g.translate(c[0],c[1]);g.scale(1,.42);const z=g.createRadialGradient(0,0,0,0,0,rx);z.addColorStop(0,`rgba(220,238,255,${a})`);z.addColorStop(1,'rgba(220,238,255,0)');g.fillStyle=z;g.fillRect(-rx,-rx,rx*2,rx*2);g.restore();}
      g.globalCompositeOperation='source-over';q=g.createLinearGradient(0,y1-(y1-y0)*.22,0,y1);q.addColorStop(0,'rgba(4,10,60,0)');q.addColorStop(1,'rgba(4,10,60,.28)');g.fillStyle=q;g.fillRect(0,y1-(y1-y0)*.22,160,(y1-y0)*.22);g.restore();
      const a=pt(.5,1,TH-.035);g.save();g.font=`${C.sc(C.Yv(1))*.05}px ${FONT_N}`;g.textAlign='center';g.textBaseline='middle';g.fillStyle='rgba(255,255,255,.72)';if(!(sp&&sp.title))g.fillText('PING MASTER',a[0],a[1]+.2);g.restore();}catch(e){}return r;};}
/* ----- 화면 색: 뿌연 막을 걷어 내고 가장자리만 살짝 어둡게 ----- */
let VIG=null;
drawGrade=function(g,k,wy,ch){if(!VIG){let q;[VIG,q]=cvs(160,340);const z=q.createRadialGradient(80,165,70,80,165,215);z.addColorStop(0,'rgba(4,4,26,0)');z.addColorStop(1,'rgba(4,4,26,.5)');q.fillStyle=z;q.fillRect(0,0,160,340);}g.save();g.imageSmoothingEnabled=true;g.drawImage(VIG,0,0,160,ch);g.restore();};
/* ----- 관중석은 1초에 20장만 새로 그리고 나머지는 붙여 씀 (느린 기기에서도 가볍게) ----- */
const FANL={c:null,g:null,t:-9,k:''};
{const _df=drawFansB;drawFansB=function(g,k,t,hype,wv){if(mode!=='match'||!M||!TB.cam||CUT.on)return _df.apply(this,arguments);const s=CAMB.sc(CAMB.courtBack),bt=CAMB.barTop,x0=-XM-6,w=172+2*XM,h=s*2.5,y0=bt-h,z=Math.min(RES*CAM_Z,6),W=Math.ceil(w*z),H=Math.ceil((h+.4)*z);
    if(!FANL.c||FANL.c.width!==W||FANL.c.height!==H){FANL.c=document.createElement('canvas');FANL.c.width=W;FANL.c.height=H;FANL.g=FANL.c.getContext('2d');FANL.t=-9;}
    if(t-FANL.t>=.048||t<FANL.t||FANL.k!==k){FANL.t=t;FANL.k=k;const q=FANL.g;q.setTransform(1,0,0,1,0,0);q.clearRect(0,0,W,H);q.setTransform(z,0,0,z,-x0*z,-y0*z);_df.call(this,q,k,t,hype,wv);}
    g.save();g.imageSmoothingEnabled=true;g.imageSmoothingQuality='low';g.drawImage(FANL.c,x0,y0,W/z,H/z);g.restore();};}
