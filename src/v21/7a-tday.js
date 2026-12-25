/* ================= v23 훈련 장면 =================
   · 정지 그림 대신 선수마다 고른 훈련 동작을 실제로 함: 파워는 스매시, 스핀은 드라이브, 풋워크는 좌우 스텝 ...
   · 일반 선수는 그 훈련에 쓰는 장면만 골라 칠해 둠 (전체 동작을 다 만들지 않아 가벼움) */
const TCL={body:{},heads:null};
async function tdBodies(){const need=new Set();for(const p of S.players){const A=artBIOf(artWho(p));if(A&&A.mix&&GEN_FRONT.head[A.pool])need.add(GEN_FRONT.head[A.pool].b);}
  await Promise.all([...need].map(async b=>{if(!TCL.body[b])TCL.body[b]=await genSheet(`img/gen/F_${b}.webp`,0).catch(()=>genSheet(`img/gen/F_${b}.webp`,1));}));if(!TCL.heads)TCL.heads=await genSheet('img/gen/F_heads.webp',0).catch(()=>genSheet('img/gen/F_heads.webp',1));}
function tdFree(){for(const k in TCL.body){try{TCL.body[k].close&&TCL.body[k].close();}catch(e){}delete TCL.body[k];}}
// 일반 선수 한 명의 필요한 장면만 칠함
async function tdClip(A,frames){const hd=GEN_FRONT.head[A.pool],bd=GEN_FRONT.body[hd.b],body=TCL.body[hd.b],hs=TCL.heads,L=A.L,fw=bd.fw,fh=bd.fh;if(!body||!hs)return null;for(let i=0;i<30&&!imgOK(A.front);i++)await nextTick(80);
  const C1=hexRGB((A.uni&&A.uni.c)||'#2f8fe8'),C2=hexRGB((A.uni&&A.uni.c2)||'#16245e'),T=MIX_SKIN[L.skin|0],SN=L.sn&&SHOE_COL[L.sn]?hexRGB(SHOE_COL[L.sn]):null,SH=L.sh&&SHORTS_COL[L.sh]?hexRGB(SHORTS_COL[L.sh]):null,ref=hd.ref,yS=bd.foot-ref*.1,ys0=bd.foot-ref*.62,ys1=bd.foot-ref*.21;
  const [bx,by,bw,bh]=hd.box,s=hd.s,[hc,hg]=cvs(Math.ceil(bw*s),Math.ceil(bh*s));hg.imageSmoothingQuality='high';const F=A.front,W0=F.naturalWidth||F.width;hg.save();if(A.flip){hg.translate(bw*s,0);hg.scale(-1,1);hg.drawImage(F,W0-bx-bw,by,bw,bh,0,0,bw*s,bh*s);}else hg.drawImage(F,bx,by,bw,bh,0,0,bw*s,bh*s);hg.restore();hg.globalCompositeOperation='destination-in';hg.drawImage(hs,hd.sp[0],0,hd.sp[1],hd.sp[2],0,0,bw*s,bh*s);
  const out={n:frames.length,fw,fh,foot:bd.foot,cx:A.flip?fw-bd.cx:bd.cx,ref,im:[]};const [t,tg]=cvs(fw,fh);
  for(let j=0;j<frames.length;j++){const i=frames[j];tg.clearRect(0,0,fw,fh);tg.drawImage(body,i%10*fw,Math.floor(i/10)*fh,fw,fh,0,0,fw,fh);const d=tg.getImageData(0,0,fw,fh);frontTint(d.data,fw,fh,C1,C2,T,SN,SH,yS,ys0,ys1);tg.putImageData(d,0,0);
    const [c,g]=cvs(fw,fh);if(A.flip){g.translate(fw,0);g.scale(-1,1);}const [ax,ay]=bd.an[i];g.drawImage(hc,ax-(hd.c[0]-bx)*s,ay-(hd.c[1]-by)*s);g.drawImage(t,0,0);out.im.push(c);if(j%4===3)await nextTick(0);}
  return out;}
const rg=(a,b,st=1)=>{const o=[];for(let i=a;i<b;i+=st)o.push(i);return o;};
const TD_ACT={ctl:{f:[...rg(10,20),...rg(20,30)],fps:13,hit:[.22,.74]},pow:{f:rg(40,55),fps:13,hit:[.52]},spn:{f:rg(10,20),fps:12,hit:[.5]},spd:{f:rg(0,10),fps:14,step:1},sta:{f:rg(0,10),fps:16,hop:1},men:{f:rg(0,10,1),fps:5,calm:1},rest:{f:rg(0,10,2),fps:2.4,sit:1},talk:{f:rg(0,10,2),fps:4},vid:{f:rg(0,10,2),fps:3}};
// 선수 그리기 재료: 에이스는 기존 동작 그림, 일반 선수는 골라 칠한 장면
async function tdMake(p,k){const A=artBIOf(artWho(p)),D=TD_ACT[k]||TD_ACT.men;if(!A)return null;if(A.mix)return {A,D,clip:await tdClip(A,D.f)};
  if(A.motDef&&A.motDef.front){let m=null;for(let i=0;i<40&&!(m=ensureMot(A,'front'));i++)await nextTick(90);if(m)return {A,D,mot:m};}return {A,D,still:A.front};}
function tdDraw(g,K,t,x,y,H,flip){const D=K.D,n=D.f.length;let i=Math.floor(t*D.fps);if(D===TD_ACT.pow){const cyc=n+6;i%=cyc;if(i>=n)i=n-1;}else if(D.f.length<=10&&!D.hit){i%=n*2-2||1;if(i>=n)i=n*2-2-i;}else i%=n;i=clamp(i,0,n-1);
  let dx=0,dy=0;if(D.step)dx=Math.sin(t*3.4)*H*.2;if(D.hop)dy=-Math.abs(Math.sin(t*7))*H*.045;
  g.save();g.globalAlpha=.3;g.fillStyle='#3a1c08';g.beginPath();g.ellipse(x+dx,y,H*.24,H*.042,0,0,7);g.fill();g.restore();
  if(K.clip){const c=K.clip,s=H/c.ref;g.drawImage(c.im[i],x+dx-c.cx*s,y+dy-c.foot*s,c.fw*s,c.fh*s);}
  else if(K.mot){const m=K.mot,s=H/m.ref;let fi=D.f[i];if(D.step){const q=Math.floor(t*12)%10;fi=(Math.cos(t*3.4)>0?90:80)+q;}fi=clamp(fi,0,m.n-1);const pi=m.per?Math.floor(fi/m.per):0,li=m.per?fi%m.per:fi,sh=m.imgs?m.imgs[pi]:m.img;if(sh)g.drawImage(sh,li%m.cols*m.fw,Math.floor(li/m.cols)*m.fh,m.fw,m.fh,x+dx-m.cx*s,y+dy-m.foot*s,m.fw*s,m.fh*s);}
  else if(imgOK(K.still)){const w=K.still.naturalWidth,h=K.still.naturalHeight,s=H/h;g.drawImage(K.still,x+dx-w*s/2,y+dy-h*s,w*s,h*s);}
  return {x:x+dx,y:y+dy};}
runPlan=function(cb){const snap=S.players.map(p=>({p,st:{...p.stats},lv:p.lv,c:p.cond,b:p.bond,fr:{...(p.fr||{})}}));let d=0,fast=false,over=false;const allMsgs=[],P=S.players,n=P.length;
  const plans=P.map(p=>planOf(p).slice());
  showModal(`<div class="tday t23" data-nopage><canvas class="tdcv"></canvas><div class="tdtop"><div class="tds">${DAYS.map((x,i)=>`<b data-d="${i}">${x}</b>`).join('')}</div><button class="btn ghost sm" id="tdFast">빠르게</button></div><div class="tdlog" id="tdLog">몸을 풀고 있음</div><div class="tdov">${P.map((p,i)=>`<div class="tdq" data-i="${i}"><div class="tdf"></div><span class="tdn">${esc(p.name)}</span></div>`).join('')}</div></div>`,()=>{
    const box=mbox.querySelector('.tday'),c=box.querySelector('.tdcv'),g=c.getContext('2d');const DP=Math.min(3,window.devicePixelRatio||1),W=box.clientWidth,H=box.clientHeight;c.width=W*DP;c.height=H*DP;c.style.width=W+'px';c.style.height=H+'px';
    const bg=new Image();bg.src=assetURL('img/ui/gym.webp');const LAY={1:[[.5,.9,.46]],2:[[.29,.9,.4],[.71,.9,.4]],3:[[.2,.72,.31],[.5,.94,.41],[.8,.72,.31]],4:[[.21,.67,.27],[.64,.67,.27],[.38,.95,.35],[.82,.95,.35]],5:[[.17,.65,.26],[.5,.65,.26],[.83,.65,.26],[.32,.95,.34],[.7,.95,.34]],6:[[.17,.61,.24],[.5,.61,.24],[.83,.61,.24],[.18,.95,.31],[.5,.95,.31],[.82,.95,.31]]};const at=i=>{const L=LAY[Math.min(6,n)],q=L[i%L.length];return {x:W*q[0],y:H*q[1],h:H*q[2]};};const PS=P.map((_,i)=>at(i));
    const Q=[...box.querySelectorAll('.tdq')];Q.forEach((e,i)=>{e.style.left=PS[i].x+'px';e.style.top=PS[i].y+'px';e.style.setProperty('--h',PS[i].h+'px');});
    let K=P.map(()=>null),t0=performance.now(),R=null,fxA=[],shown=false,day0=0;
    const order=P.map((_,i)=>i).sort((a,b)=>PS[a].y-PS[b].y);
    const frame=()=>{if(over||!c.isConnected){over=true;return;}const now=performance.now(),t=(now-t0)/1000;g.setTransform(DP,0,0,DP,0,0);g.imageSmoothingQuality='high';g.fillStyle='#c98f56';g.fillRect(0,0,W,H);
      if(imgOK(bg)){const s=Math.max(W/bg.naturalWidth,H/(bg.naturalHeight*.86)),w=bg.naturalWidth*s,h=bg.naturalHeight*s;g.drawImage(bg,(W-w)/2,-h*.115,w,h);}
      for(const i of order){const k=K[i],q=PS[i];if(!k)continue;const tt=t+i*.37,D=k.D,flip=0;
        // 볼머신에서 날아오는 공 → 맞은 뒤 앞으로
        if(D.hit&&R&&!shown){const L=D===TD_ACT.pow?(D.f.length+6)/D.fps:D.f.length/D.fps,ph=(tt%L)/L*(D===TD_ACT.pow?(D.f.length+6)/D.f.length:1);for(const hh of D.hit){const a=ph-hh;if(a>-.42&&a<.4){const u=a<0?1+a/.42:a/.4;const hx=q.x+(P[i].hand==='L'?1:-1)*q.h*.2,hy=q.y-q.h*(D===TD_ACT.pow?.92:.56);const sx=a<0?q.x+q.h*.75:q.x-q.h*.15+(i%2?1:-1)*q.h*.35,sy=H*1.04,e=a<0?u:1-u,bx=sx+(hx-sx)*e,by=sy+(hy-sy)*e-Math.sin(u*Math.PI)*q.h*.12,r=q.h*(.018+.022*(1-e));
              g.fillStyle='rgba(255,255,255,.35)';for(let j=1;j<4;j++){const e2=clamp(e+(a<0?-1:1)*j*.045,0,1);g.beginPath();g.arc(sx+(hx-sx)*e2,sy+(hy-sy)*e2-Math.sin(u*Math.PI)*q.h*.12,r*(1-j*.18),0,7);g.fill();}
              g.fillStyle='#fff';g.strokeStyle='#241c33';g.lineWidth=1;g.beginPath();g.arc(bx,by,r,0,7);g.fill();g.stroke();
              if(a>0&&a<.07&&!(k.lh===Math.floor(tt/L)*10+hh)){k.lh=Math.floor(tt/L)*10+hh;fxA.push({x:hx,y:hy,t:now,c:'#fff3b0',r:q.h*.13});if(soundOn&&i===order[order.length-1]&&!fast)sfx(D===TD_ACT.pow?'smash':'hit');}}}}
        if(k.glow)  {g.save();g.globalCompositeOperation='lighter';const gr=g.createRadialGradient(q.x,q.y-q.h*.5,4,q.x,q.y-q.h*.5,q.h*.6);gr.addColorStop(0,k.glow+'70');gr.addColorStop(1,k.glow+'00');g.fillStyle=gr;g.fillRect(q.x-q.h*.62,q.y-q.h*1.12,q.h*1.24,q.h*1.24);g.restore();}
        if(k.fail)g.filter='saturate(.6) brightness(.86)';tdDraw(g,k,k.fail?t*.25:tt,q.x,q.y,q.h*(BODY_H[P[i].look&&P[i].look.body]||1));g.filter='none';
        if(D.calm&&!shown){g.save();g.globalAlpha=.55+.2*Math.sin(t*3);g.strokeStyle='#bfa6ff';g.lineWidth=2;for(let j=0;j<2;j++){const u=(t*.6+j*.5)%1;g.globalAlpha=(1-u)*.6;g.beginPath();g.ellipse(q.x,q.y,q.h*(.12+u*.3),q.h*(.02+u*.055),0,0,7);g.stroke();}g.restore();}
        if((D.hop||D.step)&&!shown){g.fillStyle='#9fdcff';for(let j=0;j<3;j++){const u=(t*1.2+j*.33)%1;g.globalAlpha=1-u;g.beginPath();g.arc(q.x+(j-1)*q.h*.16+u*(j-1)*8,q.y-q.h*.86-u*q.h*.12,2.2,0,7);g.fill();}g.globalAlpha=1;}}
      for(let i=fxA.length-1;i>=0;i--){const f=fxA[i],a=(now-f.t)/(f.d||240);if(a>=1){fxA.splice(i,1);continue;}g.save();g.globalAlpha=1-a;if(f.s){g.translate(f.x+f.vx*a,f.y+f.vy*a+60*a*a);g.rotate(a*6+f.s);g.fillStyle=f.c;g.fillRect(-3,-3,6,6);}else{g.strokeStyle=f.c;g.lineWidth=3*(1-a);g.beginPath();g.arc(f.x,f.y,f.r*(.4+a),0,7);g.stroke();for(let j=0;j<6;j++){const q=j/6*6.28;g.beginPath();g.moveTo(f.x+Math.cos(q)*f.r*(.3+a*.6),f.y+Math.sin(q)*f.r*(.3+a*.6));g.lineTo(f.x+Math.cos(q)*f.r*(.6+a),f.y+Math.sin(q)*f.r*(.6+a));g.stroke();}}g.restore();}
      requestAnimationFrame(frame);};requestAnimationFrame(frame);
    const wait=ms=>new Promise(r=>{const e=performance.now()+ms;const f=()=>{if(over||!c.isConnected)return r();if(performance.now()>=(fast?e-ms*.72:e))return r();setTimeout(f,30);};f();});
    $('#tdFast').onclick=()=>{fast=true;$('#tdFast').disabled=true;};
    (async()=>{let ready=true;try{await Promise.race([tdBodies(),wait(6000).then(()=>{throw 0;})]);}catch(e){ready=false;}
      for(d=0;d<3;d++){if(over)return;shown=false;const L=$('#tdLog');box.querySelectorAll('.tds b').forEach((b,i)=>b.classList.toggle('on',i===d));
        const nk=await Promise.all(P.map((p,i)=>tdMake(p,plans[i][d]).catch(()=>null)));if(over||!c.isConnected)return;K=nk;R=planDay(d);t0=performance.now();
        Q.forEach((e,i)=>{const f=e.querySelector('.tdf');f.className='tdf wk';f.innerHTML=`${ic(ACT[R[i].k].ic)}<b>${ACT[R[i].k].ko}</b>`;});if(L)L.textContent=R.some(r=>r.joint)?'호흡을 맞춰 함께 훈련하는 중':['가볍게 몸을 풀며 시작함','땀이 나기 시작함','마지막 날, 집중력을 끌어올림'][d];
        await wait(1750);if(over||!c.isConnected)return;shown=true;
        R.forEach((r,i)=>{const f=Q[i].querySelector('.tdf');K[i]&&(K[i].glow=r.cls==='great'?'#ffd23f':'',K[i].fail=r.cls==='bad');f.className='tdf on '+r.cls;f.innerHTML=`<b>${r.txt}</b>${r.sub?`<small>${r.sub}</small>`:r.joint?'<small>합동 훈련</small>':''}`;if(r.msgs)allMsgs.push(...r.msgs);
          if(r.cls==='great'||r.cls==='up')for(let j=0;j<(r.cls==='great'?18:7);j++)fxA.push({s:j+1,x:PS[i].x,y:PS[i].y-PS[i].h*1.02,vx:(Math.random()-.5)*190,vy:-40-Math.random()*60,t:performance.now(),d:900,c:pick(['#ffd23f','#ffffff','#5fd0ff','#ff8a5a'])});});
        sfx(R.some(r=>r.cls==='great')?'perfect':R.every(r=>r.cls==='bad')?'lose':'coin');const g1=R.find(r=>r.cls==='great'),b1=R.find(r=>r.cls==='bad'),pal=R.find(r=>r.pal);if(L)L.textContent=pal?`${pal.p.name} · ${pal.pal} 단짝이 됨`:g1?`${g1.p.name}, 감을 잡았음!`:b1?`${b1.p.name}, 몸이 무거워 훈련을 망침`:R.some(r=>r.joint)?'함께 훈련하니 분위기가 살아남':'차분하게 하루 훈련을 마침';
        await wait(1250);}
      if(over||!c.isConnected)return;over=true;tdFree();planEnd();modalOnClose=null;closeModal();renderAll();planResult(snap,allMsgs,cb);})();},{closable:false,nopage:true});};
const BODY_H={kid:.93,big:1.02,muscle:1.02,elder:.97};
/* ----- 이번 주 성장: 무엇이 얼마나 자랐고 다음까지 얼마나 남았는지 ----- */
planResult=function(snap,msgs,cb){const rowOf=({p,st,b,fr})=>{const ks=Object.keys(STAT_KO).filter(k=>p.stats[k]>st[k]||((p.fr&&p.fr[k]||0)!==(fr[k]||0))).sort((a,b)=>(p.stats[b]-st[b])-(p.stats[a]-st[a])).slice(0,3);
    return `<div class="prr p23">${pfHTML(p,uniMe(),'win')}<div class="col grow" style="gap:5px"><div class="row sb"><b>${esc(p.name)} ${rankPill(p)}</b><span class="tiny ${p.cond<50?'neg':'muted'}">컨디션 ${p.cond}</span></div>
      ${ks.map(k=>{const up=p.stats[k]-st[k],f=clamp((p.fr[k]||0)*10,0,1),cap=p.stats[k]>=capOf(p);return `<div class="gb ${up>0?'up':''}"><span>${STAT_KO[k]}</span><i><u style="width:${cap?100:Math.round(f*100)}%"></u></i><b>${p.stats[k].toFixed(1)}</b>${up>0?`<em>+${r1(up).toFixed(1)}</em>`:`<em class="n">${cap?'한계':''}</em>`}</div>`;}).join('')||'<span class="tiny muted">이번 주는 쉬어 가며 몸을 돌봄</span>'}
      ${p.bond-b>=3?`<span class="upc bond" style="align-self:flex-start">유대 +${Math.round(p.bond-b)}</span>`:''}</div></div>`;};
  showModal(`<div data-nopage class="plres"><h2 class="h">이번 주 성장</h2><div class="prs">${snap.map(rowOf).join('')}</div>${msgs.map(m=>`<div class="lvup">★ ${esc(m)}</div>`).join('')}<div class="tiny muted">막대가 가득 차면 능력이 0.1 오름</div><button class="btn block" data-close>확인</button></div>`,()=>{if(msgs.length)sfx('lvup');mbox.querySelectorAll('.gb u').forEach((u,i)=>{const w=u.style.width;u.style.width='0';setTimeout(()=>{u.style.width=w;},120+i*60);});},{nopage:true,onClose:()=>afterRaise(cb)});};
