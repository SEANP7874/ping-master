/* ================= v22 경기 화면 =================
   · 화면 해상도를 휴대폰 실제 화소에 가깝게 올림 (느린 기기에서는 자동으로 낮춤)
   · 선수를 크게: 점수판과 조작판을 얇게 줄이고 남은 자리만큼 카메라를 당김 · 상대 선수도 조금 크게
   · 카메라: 공을 따라 좌우로 움직이고 강타 · PERFECT · 필살기에 순간 확대
   · 관중: 선수 원화와 같은 그림체의 응원단 */
const RQ={cap:5,ms:0,n:0};try{RQ.cap=clamp(+localStorage.getItem('pm.res')||(((navigator.deviceMemory||8)<4)?3:5),3,6);}catch(e){}
calcRES=function(){const vw=window.innerWidth,vh=window.innerHeight,ch=clamp(Math.round(160*vh/vw),300,400),scale=Math.min(vw/160,vh/ch);RES=clamp(Math.ceil(scale*(window.devicePixelRatio||1)-.35),2,RQ.cap);return RES;};
// 90프레임 평균이 느리면 다음 경기부터 한 단계 낮춤
{const _lp=loop;let lt=0;loop=function(ts){if(lt&&mode==='match'&&M&&M.state==='rally'&&ts-lt<200){RQ.ms+=ts-lt;if(++RQ.n>=180){const a=RQ.ms/RQ.n;RQ.ms=RQ.n=0;if(a>25&&RQ.cap>3){RQ.cap--;try{localStorage.setItem('pm.res',RQ.cap);}catch(e){}}}}lt=ts;return _lp.apply(this,arguments);};}
{const _op=openPlay;openPlay=function(){try{ARENA_B.clear();TABLE_B.clear();ARENA_HD.clear();calcRES();}catch(e){}return _op.apply(this,arguments);};}
/* ----- 카메라 ----- */
{const _ca=camApply;camApply=function(){const r=_ca.apply(this,arguments);if(r){CAMB.hF=CAMB.hF*1.14;CAMB.oHead=O_FOOT-CAMB.hF;}return r;};}
camZoomFit=function(CH0,rb,hudW){document.documentElement.classList.toggle('feet',!!TB.cam);if(!TB.cam){CAM_Z=1;XM=0;return false;}const top=hudW+2,bot=CH0-rb;const w0=CAMB.oHead-5,w1=P_FOOT+1;
  CAM_Z=clamp((bot-top)/(w1-w0),.6,.995);CAM_T=bot-CAM_Z*w1;XM=Math.ceil(80/CAM_Z-80)+12;return true;};
const ZP={v:0,t:0,fx:80,fy:200,t0:0};
function zoomPunch(k,x,y,hold=.12){if(k<ZP.t&&CLOCK-ZP.t0<ZP.hold)return;ZP.t=k;ZP.fx=x;ZP.fy=y;ZP.t0=CLOCK;ZP.hold=hold;}
camWorld=function(g,cx){const e=CLOCK-ZP.t0;const tg=e>=0&&e<ZP.hold?ZP.t:0;ZP.v+=(tg-ZP.v)*(tg>ZP.v?.42:.11);if(ZP.v<.0015)ZP.v=0;const z=CAM_Z*(1+ZP.v);
  g.translate(80-cx-(ZP.fx-80)*(z-CAM_Z),CAM_T+(WOY-WOYT)-ZP.fy*(z-CAM_Z));g.scale(z,z);g.translate(-80,0);};
{const _va=vfxAdd;vfxAdd=function(kind,x,y,size){try{if(mode==='match'&&M){if(kind==='perfect')zoomPunch(.045,x,y,.1);else if(kind==='shockwave')zoomPunch(.05,x,y-30,.12);else if(kind==='impact'&&size>=50)zoomPunch(.075,x,y,.16);else if(kind==='impact'&&size===30&&M.o.x===x)zoomPunch(.05,x,y,.12);}}catch(e){}return _va.apply(this,arguments);};}

/* ----- 관중: 원화 상반신 + 팔 동작 ----- */
const FANB=new Map();
function fanSet(k){let L=FANB.get(k);if(L)return L;L={list:[],q:0};FANB.set(k,L);const city=CITY[k]||CITY.seoul;const keys=GEN_KEYS;const R=rng(k.length*577+k.charCodeAt(0)*13);const cas=['#e9edf5','#2b3350','#c9a15a','#7a3f4c','#5b7f9b','#3d5a48'];
  const make=i=>{const key=keys[(i*5+k.length)%12],S0=POOL_SRC[key],mk=genMask(key,'front');if(!S0||!mk||!imgOK(S0.front))return false;
    const col=i%4===3?cas[Math.floor(R()*6)]:i%4===2?mixc(city.c,'#ffffff',.72):city.c;const hc=key.endsWith('elder')?'#cfd3dc':MIX_HAIR[[0,1,2,0,3,1,4,0][Math.floor(R()*8)]],sk=Math.floor(R()*3);const L0={hc,h2:'',skin:sk,ey:0,bd:i%5===2?2+i%4:0,gl:i%6===4?1+i%2:0,ck:i%4===1?1:0,pt:0};
    const P=genPaint(S0.front,mk,L0,key,'front',{uni:col});mixFace(P.getContext('2d'),GEN_EYE[key][0],L0);const [s,sg]=cvs(Math.round(P.width*.42),Math.round(P.height*.42*.42));sg.imageSmoothingQuality='high';sg.drawImage(P,0,0,P.width,P.height*.42,0,0,s.width,s.height);P.width=0;const a=sg.getImageData(0,0,s.width,s.height).data;
    // 몸 중심과 폭
    let x0=s.width,x1=0;const row=Math.round(s.height*.62);for(let x=0;x<s.width;x++)if(a[(row*s.width+x)*4+3]>120){if(x<x0)x0=x;if(x>x1)x1=x;}
    let hx=0,hn=0;for(let y=4;y<s.height*.2;y+=2)for(let x=0;x<s.width;x+=2)if(a[(y*s.width+x)*4+3]>120){hx+=x;hn++;}
    L.list.push({c:s,w:s.width,h:s.height,cx:hn?hx/hn:s.width/2,bw:x1-x0,col,skin:mixc(MIX_SKIN_UI[sk],'#1a2050',.18),i});return true;};
  let i=0,miss=0;const step=()=>{if(i>=12)return;let ok=false;try{ok=make(i);}catch(e){ok=true;console.warn(e);}if(ok){i++;setTimeout(step,mode==='match'&&M&&M.state==='rally'?90:12);}else if(miss++<60)setTimeout(step,200);};poolLoad();step();return L;}
const FAN_AMB={training:[.0,'#1a2050'],jeju:[.12,'#15204a'],gangneung:[.14,'#15204a'],busan:[.18,'#101a48'],gwangju:[.2,'#1a1440'],daejeon:[.28,'#0c1440'],incheon:[.26,'#0c1644'],daegu:[.28,'#1a0f34'],seoul:[.3,'#0a1444']};
function fanSpots(k){const key='sp|'+k+'|'+CAMB.barTop.toFixed(1);let L=FANB.get(key);if(L)return L;const R=rng(k.length*131+7);L=[];
  for(const row of [1,0])for(let x=-46+(row?7:0);x<208;x+=row?14.5:16+R()*3){if(R()<.1)continue;L.push({x:x+R()*3,row,ph:R()*6.28,sp:.8+R()*.6,n:Math.floor(R()*12),act:['wave','stick','towel','stick','fist','clap'][Math.floor(R()*6)],fl:R()<.5});}FANB.set(key,L);return L;}
drawFansB=function(g,k,t,hype,wv){const src=arenaSrcB(k);if(!src||src.mode!=='bg')return;const A=fanSet(k);if(!A.list.length)return;const s=CAMB.sc(CAMB.courtBack),bt=CAMB.barTop;const wx=wv>0?-20+wv/1.8*200:-999;const [am,amc]=FAN_AMB[k]||[.2,'#0c1444'];const ink='#0c0a18';
  g.save();g.beginPath();g.rect(-90,-A_TOP,340,bt+A_TOP+.3);g.clip();g.imageSmoothingEnabled=true;g.imageSmoothingQuality='high';g.lineCap='round';g.lineJoin='round';
  for(const f of fanSpots(k)){const S1=A.list[f.n%A.list.length];const near=Math.abs(f.x-wx)<20;const hot=hype>1.4||near;const H=s*(f.row?.86:1.0),K=H/S1.h,W=S1.w*K;const cy=(t*.19*f.sp+f.ph)%5;const go=hot||cy<1.6;const act=go?f.act:'idle';
    const hop=hot?-Math.abs(Math.sin(t*7*f.sp+f.ph))*H*.11:Math.sin(t*2*f.sp+f.ph)*H*.012;const foot=bt+H*(f.row?.2:.36)+hop,x=f.x,y=foot-H;const bw=S1.bw*K,sx=bw*.44,sy=y+H*.6;const sw=Math.sin(t*(hot?9:5)*f.sp+f.ph);
    const arm=(d,hx,hy)=>{const X0=x+d*sx,mx=(X0+hx)/2+d*bw*.12,my=(sy+hy)/2+H*.05;const P=()=>{g.beginPath();g.moveTo(X0,sy);g.quadraticCurveTo(mx,my,hx,hy);};g.strokeStyle=ink;g.lineWidth=H*.115;P();g.stroke();g.strokeStyle=S1.skin;g.lineWidth=H*.082;P();g.stroke();
      g.strokeStyle=ink;g.lineWidth=H*.145;g.beginPath();g.moveTo(X0,sy);g.lineTo(X0+(mx-X0)*.62,sy+(my-sy)*.62);g.stroke();g.strokeStyle=shade(S1.col,.88);g.lineWidth=H*.11;g.stroke();
      g.fillStyle=ink;g.beginPath();g.arc(hx,hy,H*.07,0,7);g.fill();g.fillStyle=S1.skin;g.beginPath();g.arc(hx,hy,H*.053,0,7);g.fill();};
    const pr=[];
    if(act==='wave')pr.push(()=>arm(f.fl?1:-1,x+(f.fl?1:-1)*(bw*.62+sw*H*.1),y+H*.02));
    else if(act==='fist')pr.push(()=>{const q=Math.max(0,sw)*H*.12;arm(1,x+bw*.56,y+H*.14-q);arm(-1,x-bw*.56,y+H*.14-q);});
    else if(act==='clap')pr.push(()=>{const q=Math.abs(sw)*bw*.16;arm(1,x+q+H*.03,y+H*.03);arm(-1,x-q-H*.03,y+H*.03);});
    else if(act==='stick')pr.push(()=>{for(const d of [-1,1]){const hx=x+d*(bw*.55+sw*d*H*.05),hy=y+H*.1+sw*d*H*.05,a=d*.35+sw*.3;const ex=hx+Math.sin(a)*H*.42,ey=hy-Math.cos(a)*H*.42;g.strokeStyle=ink;g.lineWidth=H*.125;g.beginPath();g.moveTo(hx,hy);g.lineTo(ex,ey);g.stroke();g.strokeStyle=mixc(CITY[k].c,'#ffffff',.35);g.lineWidth=H*.085;g.stroke();g.strokeStyle='rgba(255,255,255,.75)';g.lineWidth=H*.02;g.beginPath();g.moveTo(hx-H*.018,hy-H*.06);g.lineTo(ex-H*.018,ey);g.stroke();arm(d,hx,hy);}});
    else if(act==='towel')pr.push(()=>{const q=sw*H*.05,x0=x-bw*.62,x1=x+bw*.62,ty=y-H*.02;g.beginPath();g.moveTo(x0,ty+q);g.quadraticCurveTo(x,ty+H*.09-q,x1,ty-q);g.lineTo(x1,ty+H*.2-q);g.quadraticCurveTo(x,ty+H*.29-q,x0,ty+H*.2+q);g.closePath();g.fillStyle=mixc(CITY[k].c2||'#ffffff','#ffffff',.25);g.fill();g.strokeStyle=ink;g.lineWidth=H*.025;g.stroke();g.strokeStyle=CITY[k].c;g.lineWidth=H*.05;g.beginPath();g.moveTo(x0+H*.04,ty+H*.1+q);g.quadraticCurveTo(x,ty+H*.19-q,x1-H*.04,ty+H*.1-q);g.stroke();arm(-1,x0,ty+H*.03+q);arm(1,x1,ty+H*.03-q);});
    if(f.row){g.globalAlpha=1;}
    if(act!=='towel')pr.forEach(q=>q());
    g.save();if(f.fl){g.translate(x,0);g.scale(-1,1);g.translate(-x,0);}g.drawImage(S1.c,x-S1.cx*K,y,W,H);g.restore();
    if(act==='towel')pr.forEach(q=>q());}
  // 관중석 조명에 맞춰 어둡게 · 앞쪽 난간 그림자
  if(am>0){const gr=g.createLinearGradient(0,bt-s*1.1,0,bt);gr.addColorStop(0,rgba(amc,0));gr.addColorStop(.35,rgba(amc,am));gr.addColorStop(1,rgba(amc,Math.min(.75,am*1.9)));g.fillStyle=gr;g.fillRect(-90,bt-s*1.1,340,s*1.1+1);}
  g.restore();
  if(typeof M!=='undefined'&&M&&M.hypeT&&M.hypeSide==='home'){const t0=M.hypeT-1.2,e=CLOCK-t0;if(e>0&&e<2.4){const city=CITY[k]||CITY.seoul;const cols=[city.c,city.c2||'#ffffff','#ffd23f','#ffffff'];g.save();
    for(let i=0;i<54;i++){const x0=((i*37)%210)-25,sp=26+(i%5)*7;const y=-A_TOP+40+e*sp+(i%7)*6-20;if(y>bt+30)continue;const x=x0+Math.sin(e*4+i)*4;g.globalAlpha=Math.min(1,(2.4-e)*1.5);g.fillStyle=cols[i%4];g.save();g.translate(x,y);g.rotate(e*6+i);g.scale(1,Math.cos(e*9+i));g.fillRect(-1.1,-.6,2.2,1.2);g.restore();}g.restore();}}};
// 8×8 점 그림을 둥근 도형으로 부풀려 그림 (다른 원화와 같은 매끈한 느낌)
function iconHD(g,ic,x,y,sz,fg,bg2){const m=ICON[ic]||ICON.star,N=96;const lay=(f,col)=>{const [a,ag]=cvs(10,10);ag.fillStyle='#fff';for(let j=0;j<8;j++)for(let i=0;i<8;i++)if(f(m[j][i]))ag.fillRect(i+1,j+1,1,1);
    const [b,bg]=cvs(30,30);bg.imageSmoothingEnabled=true;bg.imageSmoothingQuality='high';bg.drawImage(a,0,0,30,30);const [c,cg]=cvs(N,N);cg.imageSmoothingEnabled=true;cg.imageSmoothingQuality='high';cg.drawImage(b,0,0,N,N);const d=cg.getImageData(0,0,N,N),q=d.data,C=hexRGB(col);for(let p=0;p<q.length;p+=4){q[p+3]=clamp((q[p+3]-112)*9,0,255);q[p]=C[0];q[p+1]=C[1];q[p+2]=C[2];}cg.putImageData(d,0,0);return c;};
  g.drawImage(lay(c=>c!=='.',fg),x,y,sz,sz);if(m.some(r=>String(r).includes('+')))g.drawImage(lay(c=>c==='+',bg2),x,y,sz,sz);}
/* ----- 광고판: 또렷한 전광판 ----- */
{const _ap=adPanel;const C2=new Map();adPanel=function(en,md,w){const key=en+'|'+md+'|'+w;let c=C2.get(key);if(c)return c;const H=96,K=H/72;w=Math.round(w*K);let g;const B=en==='AD'?null:brandOf(en);
  const base=(a,b)=>{const gr=g.createLinearGradient(0,0,0,H);gr.addColorStop(0,a);gr.addColorStop(1,b);g.fillStyle=gr;g.fillRect(0,0,c.width,H);};
  if(md==='sl'){const [m,mg]=cvs(8,8);mg.font=`${58}px ${FONT_D}`;const tw=Math.ceil(mg.measureText(B.sl).width);[c,g]=cvs(tw+w*2,H);base(shade(B.bg,.55),shade(B.bg,.3));g.font=`58px ${FONT_D}`;g.textBaseline='middle';g.fillStyle=B.bg==='#f4f6ff'?'#dfe8ff':B.fg==='#ffffff'||B.fg==='#f4f6ff'?'#ffffff':B.fg;g.fillText(B.sl,w,H/2+4);}
  else{[c,g]=cvs(w,H);
    if(md==='ad'){base('#14235e','#0a1238');g.font=`700 40px ${FONT_N}`;g.textAlign='center';g.textBaseline='middle';g.fillStyle='rgba(160,190,255,.62)';g.fillText('PING LEAGUE',w/2,H/2+4,w*.86);}
    else if(md.startsWith('ev:')){base('#fff3a0','#ffb800');const tx=md.slice(3);g.font=`64px ${FONT_D}`;g.textAlign='center';g.textBaseline='middle';g.fillStyle='#1a0a00';g.fillText(tx,w/2,H/2+4,w*.92);}
    else{base(mixc(B.bg,'#ffffff',.12),shade(B.bg,.82));const ix=w*.05;const fz=60;g.font=`${fz}px ${FONT_D}`;const av=w*.92-66,tw=Math.min(g.measureText(B.ko).width,av);const tot=66+tw,x0=Math.max(ix,(w-tot)/2);iconHD(g,B.ic,x0-3,H/2-29,58,B.fg,B.bg);g.textBaseline='middle';g.fillStyle=B.fg;g.fillText(B.ko,x0+64,H/2+4,av);}}
  g.fillStyle='rgba(255,255,255,.10)';g.fillRect(0,0,c.width,H*.4);g.fillStyle='rgba(0,0,0,.35)';g.fillRect(0,H-5,c.width,5);
  C2.set(key,c);if(C2.size>80)C2.delete(C2.keys().next().value);return c;};}

// 점수판 얼굴: 원화가 늦게 준비되면 이어서 채움 · 선수단 원화 미리 받기
setInterval(()=>{try{if(mode!=='match'||!M||!M.pl)return;const a=$('#hLf');if(a&&a.hidden){const f=artFace(artWho(M.pl));if(f){a.src=f.src;a.hidden=false;}}}catch(e){}},500);
setTimeout(()=>{try{for(const k of GEN_KEYS)for(const v of ['portrait','front','back'])genMask(k,v);}catch(e){}},1500);
// 안내 문구: 바뀔 때 잠깐 보였다가 사라짐 (상대 선수를 가리지 않게)
{const h=$('#hint');let t=0;const on=()=>{h.classList.add('on');clearTimeout(t);t=setTimeout(()=>h.classList.remove('on'),mode==='train'?4500:2800);};let last='';if(h&&window.MutationObserver)new MutationObserver(()=>{if(h.textContent!==last){last=h.textContent;if(last)on();}}).observe(h,{childList:true,characterData:true,subtree:true});
 const _op=openPlay;openPlay=function(){last='';return _op.apply(this,arguments);};}
