/* ================= v21 육성 =================
   · 주간 일정: 선수마다 월 · 수 · 금 세 칸을 채우면 하루씩 훈련 장면이 펼쳐지고 결과가 쌓임
   · 유대: 함께한 만큼 오르고, 구간마다 선수의 이야기가 열림 (선택에 따라 성장이 갈림 · 마지막은 재능 각성)
   · 등급: 연습생 → 유망주 → 주전 → 간판 → 국가대표 → 레전드 · 오를 때마다 스킬 포인트
   · 스킬 트리: 공격 · 수비 · 멘탈 세 갈래 */
const ACT={ctl:{ko:'기본기',ic:'target',st:'ctl',c:7},pow:{ko:'파워',ic:'zap',st:'pow',c:8},spd:{ko:'풋워크',ic:'foot',st:'spd',c:8},spn:{ko:'스핀',ic:'spin',st:'spn',c:7},men:{ko:'멘탈',ic:'mind',st:'men',c:4},sta:{ko:'체력',ic:'flame',st:'sta',c:10},
  rest:{ko:'휴식',ic:'moon',c:-17},talk:{ko:'면담',ic:'talk',c:-4},vid:{ko:'분석',ic:'screen',c:2}};
const DAYS=['월','수','금'];
const RANKS=[['연습생',0,'#8a97b8'],['유망주',3.3,'#2fa36a'],['주전',4.3,'#1787c9'],['간판',5.4,'#7a4fd0'],['국가대표',6.9,'#d8432e'],['레전드',8.7,'#c79200']];
const rankOf=p=>{const v=ovr(p);let r=0;RANKS.forEach((x,i)=>{if(v>=x[1])r=i;});return Math.max(r,p.rk|0);};
const rankPill=p=>{const r=RANKS[rankOf(p)];return `<span class="rkp" style="--rc:${r[2]}">${r[0]}</span>`;};
const NODES={
  atk1:['공격','묵직한 손목','PERFECT 구간 +4%',1],atk2:['공격','선제 공격','필살기 충전 +10%',1],atk3:['공격','끝내기 본능','게임 막판 판정 +8%',2],atk4:['공격','에이스의 한 방','경기 시작 게이지 +25',3],
  def1:['수비','넓은 시야','GOOD 구간 +5%',1],def2:['수비','끈기','지고 있을 때 판정 +6%',1],def3:['수비','회전 읽기','상대 필살기 위력 절반',2],def4:['수비','철벽','GOOD 구간 +8%',3],
  men1:['멘탈','빠른 회복','매주 컨디션 +6',1],men2:['멘탈','체력 관리','경기 피로 -30%',1],men3:['멘탈','몰입','일정 훈련 성장 +15%',2],men4:['멘탈','강심장','단체전 승산 · 듀스에 강함',3]};
const hasNode=(p,k)=>!!(p&&p.nodes&&p.nodes.includes(k));
const spBtnN=p=>(p.skp|0);
function initP(p){if(!p||p._r21)return p;p._r21=1;p.bond=p.bond||(p.ace?12:0);p.nodes=p.nodes||[];p.skp=p.skp!=null?p.skp:Math.floor((p.lv||1)/3);p.fr=p.fr||{};p.oh=p.oh||[r1(ovr(p))];p.glog=p.glog||[];p.rk=Math.max(p.rk|0,(()=>{const v=ovr(p);let r=0;RANKS.forEach((x,i)=>{if(v>=x[1])r=i;});return r;})());p.ep=p.ep|0;p.arc=p.arc!=null?p.arc:(p.ace?4:hashS(p.name+'|'+p.id)%4);return p;}
function raiseInit(){if(!S)return;(S.players||[]).forEach(initP);S.pair=S.pair||{};['shop','lounge','lab'].forEach(k=>{if(S.fac[k]==null)S.fac[k]=0;});}
function logP(p,t){initP(p);p.glog.unshift({s:S.season,w:S.week,t});p.glog=p.glog.slice(0,24);}
function addBond(p,n){if(!p)return;initP(p);p.bond=clamp(Math.round((p.bond+n*(1+(S.fac.lounge||0)*.2))*10)/10,0,100);}
// 0.1보다 작은 성장도 버리지 않고 모아 둠
function gainFr(p,k,v){initP(p);if(p.stats[k]>=capOf(p))return 0;p.fr[k]=(p.fr[k]||0)+v;const n=Math.floor(p.fr[k]*10+1e-6)/10;if(n>=.1){p.fr[k]-=n;const b=p.stats[k];addStat(p,k,n);return r1(p.stats[k]-b);}return 0;}
{const _ge=gainExp;gainExp=function(p){initP(p);const l0=p.lv;const m=_ge.apply(this,arguments);const n=Math.floor(p.lv/2)-Math.floor(l0/2);if(n>0){p.skp+=n;m.push(`${p.name} 스킬 포인트 +${n}`);}if(p.lv>l0)logP(p,`Lv${p.lv} 달성`);return m;};}
/* ----- 스킬 효과 ----- */
{const _w=windows;windows=function(){const w=_w.apply(this,arguments);try{const p=M.pl;let f=1,g=1;if(hasNode(p,'atk1'))f*=1.04;if(hasNode(p,'def1'))g*=1.05;if(hasNode(p,'def4'))g*=1.08;if(hasNode(p,'atk3')&&Math.max(...M.score)>=M.tgt-2){f*=1.08;g*=1.08;}if(hasNode(p,'def2')&&M.score[1]>M.score[0]){f*=1.06;g*=1.06;}
    if(hasNode(p,'men4')&&M.score[0]>=M.tgt-1&&M.score[1]>=M.tgt-1){f*=1.1;g*=1.1;}if(hasNode(p,'def3')&&M.oFx>0){const k=(OSP[M.oSp]||{win:.86}).win;const h=1/Math.sqrt(k);f*=h;g*=h;}const x=weekFx();if(x.win){f*=1+x.win;g*=1+x.win;}return {perf:w.perf*f,good:w.good*g};}catch(e){return w;}};}
{const _ag=addGauge;addGauge=function(n){return _ag.call(this,M&&hasNode(M.pl,'atk2')?n*1.1:n);};}
{const _sm=startMatch;startMatch=function(){const r=_sm.apply(this,arguments);try{if(M&&!M.tut&&hasNode(M.pl,'atk4'))M.gauge=Math.min(100,(M.gauge||0)+25);}catch(e){}return r;};}
{const _aw=advanceWeek;advanceWeek=function(next){const w0=S.week,s0=S.season;const r=_aw.apply(this,arguments);if(S&&!S.over&&(S.week!==w0||S.season!==s0)){S.players.forEach(p=>{initP(p);if(hasNode(p,'men1'))p.cond=Math.min(100,p.cond+6);p.oh.push(r1(ovr(p)));p.oh=p.oh.slice(-28);p.epw=0;});save();}return r;};}

/* ----- 주간 일정 ----- */
const defPlan=p=>{const lo=Object.entries(p.stats).filter(([k,v])=>v<capOf(p)).sort((a,b)=>a[1]-b[1]).map(x=>x[0]);const emph={loop:'pow',speed:'spd',chop:'ctl',all:'men',trick:'spn'}[p.style]||'ctl';
  if(p.inj>0)return ['rest','men','rest'];const a=[emph,lo[0]||'ctl',lo[1]||'sta'];if(p.cond<72)a[2]='rest';if(p.cond<50)a[1]='rest';if((p.bond||0)<15&&p.cond>=72&&Math.random()<.6)a[2]='talk';return a;};
const planOf=p=>{if(!p.sch||p.sch.length!==3)p.sch=defPlan(p);return p.sch;};
const planDone=()=>S.planWk===S.season*100+S.week;
const failP=(p,k)=>ACT[k].st?clamp((58-p.cond)*.011+(p.inj?0:0)-(S.staff.physio?.04:0),0,.6):0;
function planCond(p){let c=p.cond;for(const k of planOf(p))c=clamp(c-ACT[k].c*(k==='rest'?1+S.fac.med*.12:1),0,100);return Math.round(c);}
function openPlan(cb){raiseInit();let cur=[S.players.find(p=>!p.inj)?.id||S.players[0].id,0];const lock=planDone();
  const render=()=>{const P=S.players.find(p=>p.id===cur[0])||S.players[0];
    showModal(`<div class="plan" data-nopage><div class="row sb"><div><span class="lbl">WEEK ${S.week} SCHEDULE</span><h2 class="h">육성 일정</h2></div><div class="row" style="gap:6px"><button class="btn ghost sm" id="pAuto">코치 추천</button></div></div>
      <div class="plhead"><span></span>${DAYS.map(d=>`<b>${d}</b>`).join('')}<b>주말</b></div>
      <div class="plrows">${S.players.map(p=>{const s=planOf(p),c=planCond(p);return `<div class="plrow ${p.id===cur[0]?'on':''}"><button type="button" class="plp" data-p="${p.id}">${pfHTML(p,uniMe())}<span><b>${esc(p.name)}</b><small>${ovr(p).toFixed(1)}</small></span></button>
        ${s.map((k,i)=>`<button type="button" class="plc ${ACT[k].st?'t':k} ${p.id===cur[0]&&cur[1]===i?'sel':''}" data-c="${p.id}|${i}" ${lock?'disabled':''}>${ic(ACT[k].ic)}${ACT[k].ko}</button>`).join('')}
        <span class="plz ${c<45?'neg':c>=70?'pos':''}">${p.cond}<em>→</em><b>${c}</b></span></div>`;}).join('')}</div>
      ${lock?`<div class="notice">이번 주 일정은 끝났음. 다음 주에 다시 짤 수 있음.</div>`:`<div class="pal"><div class="row sb"><b>${esc(P.name)} · ${DAYS[cur[1]]}요일</b><span class="tiny muted">${ACT[planOf(P)[cur[1]]].st?`실패 확률 ${Math.round(failP({...P,cond:planCondAt(P,cur[1])},planOf(P)[cur[1]])*100)}%`:'컨디션 · 유대 회복'}</span></div>
        <div class="palg">${Object.entries(ACT).map(([k,a])=>`<button type="button" class="pab ${planOf(P)[cur[1]]===k?'on':''} ${a.st?'t':k}" data-a="${k}">${ic(a.ic)}<b>${a.ko}</b><small>${a.st?`${P.stats[a.st].toFixed(1)}${P.stats[a.st]>=capOf(P)?' 한계':''}`:k==='rest'?'컨디션 +17':k==='talk'?'유대 +4':'EXP +11'}</small></button>`).join('')}</div>
        <p class="tiny muted" style="margin:0">같은 날 같은 훈련을 고르면 합동 훈련이 되어 성장 +25%. 컨디션이 낮으면 훈련이 실패함.</p></div>`}
      <div class="row"><button class="btn ghost" data-close style="flex:1">${lock?'닫기':'나중에'}</button>${lock?'':`<button class="btn gold" id="pGo" style="flex:2">일정 시작</button>`}</div></div>`,()=>{
      mbox.querySelectorAll('[data-p]').forEach(b=>b.onclick=()=>{cur=[+b.dataset.p,0];sfx('hit');render();});
      mbox.querySelectorAll('[data-c]').forEach(b=>b.onclick=()=>{const [i,d]=b.dataset.c.split('|');cur=[+i,+d];sfx('hit');render();});
      mbox.querySelectorAll('[data-a]').forEach(b=>b.onclick=()=>{planOf(P)[cur[1]]=b.dataset.a;sfx('hit');if(cur[1]<2)cur[1]++;else{const i=S.players.indexOf(P);if(i<S.players.length-1)cur=[S.players[i+1].id,0];}save();render();});
      const pa=$('#pAuto');if(pa)pa.onclick=()=>{if(lock)return;S.players.forEach(p=>p.sch=defPlan(p));sfx('coin');save();render();};
      const go=$('#pGo');if(go)go.onclick=()=>{modalOnClose=null;closeModal();runPlan(cb);};},{nopage:true});};
  render();}
function planCondAt(p,i){let c=p.cond;planOf(p).slice(0,i).forEach(k=>{c=clamp(c-ACT[k].c,0,100);});return c;}
const pairKey=(a,b)=>[a.id,b.id].sort((x,y)=>x-y).join('_');
// 하루치 계산: 화면과 분리해 자동 진행에도 같이 씀
function planDay(d){const out=[];const by={};S.players.forEach(p=>{const k=planOf(p)[d];(by[k]=by[k]||[]).push(p);});const fx=weekFx();
  for(const p of S.players){const k=planOf(p)[d],a=ACT[k];const r={p,k,joint:false,txt:'',cls:''};
    if(a.st){const jn=by[k].length>1;r.joint=jn;const fail=Math.random()<failP(p,k);
      if(fail){p.cond=clamp(p.cond-a.c-3,5,100);p.morale=clamp(p.morale-3,0,100);r.txt='실패';r.cls='bad';}
      else{const great=Math.random()<.1+(p.bond||0)*.002+(p.morale>75?.05:0);let v=.075*growMul(a.st)*growAge(p)*(1+formOf(p)*.06)*(p.trait==='hard'?1.2:1)*(jn?1.25:1)*(hasNode(p,'men3')?1.15:1)*(great?2:1)*(fx.grow||1);
        const g=gainFr(p,a.st,v);const m=gainExp(p,great?8:4);p.cond=clamp(p.cond-a.c,5,100);r.gain=g;r.k2=a.st;r.txt=great?'대성공!':(g>0?`${STAT_KO[a.st]} +${g.toFixed(1)}`:p.stats[a.st]>=capOf(p)?'재능 한계':'좋은 흐름');r.cls=great?'great':g>0?'up':'ok';r.msgs=m;if(great&&g>0)r.sub=`${STAT_KO[a.st]} +${g.toFixed(1)}`;
        if(jn)by[k].forEach(q=>{if(q.id>p.id){const K=pairKey(p,q);const n=S.pair[K]=(S.pair[K]||0)+1;if(n===6){logP(p,`${q.name} 선수와 단짝이 됨`);logP(q,`${p.name} 선수와 단짝이 됨`);r.pal=q.name;p.morale=clamp(p.morale+8,0,100);q.morale=clamp(q.morale+8,0,100);}}});}}
    else if(k==='rest'){const v=Math.round(17*(1+S.fac.med*.12));p.cond=clamp(p.cond+v,0,100);r.txt=`컨디션 +${v}`;r.cls='rest';}
    else if(k==='talk'){addBond(p,4);p.cond=clamp(p.cond+4,0,100);p.morale=clamp(p.morale+5,0,100);r.txt='유대 상승';r.cls='talk';}
    else{r.gain=gainFr(p,'men',.03*growMul('men'));r.msgs=gainExp(p,11);p.cond=clamp(p.cond-2,5,100);r.txt='EXP +11';r.cls='ok';}
    out.push(r);}
  return out;}
function planEnd(){S.planWk=S.season*100+S.week;S.players.forEach(p=>addBond(p,.5));save();}
function ensurePlanRun(cb){raiseInit();if(planDone())return cb();for(let d=0;d<3;d++)planDay(d);planEnd();toast('일정을 정하지 않아 코치가 훈련을 대신 진행함');afterRaise(cb,1);}
function runPlan(cb){const snap=S.players.map(p=>({p,st:{...p.stats},lv:p.lv,c:p.cond,b:p.bond}));let d=0,tm=0,fast=false;const allMsgs=[];
  const n=S.players.length;const pos=i=>{const cols=n<=3?n:3;const row=Math.floor(i/cols),c=i%cols,inRow=row===0?Math.min(cols,n):n-cols;return [((c+.5)/Math.max(1,inRow))*100,n<=3?84:row===0?60:96];};
  showModal(`<div class="tday" data-nopage><div class="tdbg"></div><div class="tdtop"><div class="tds">${DAYS.map((x,i)=>`<b data-d="${i}">${x}</b>`).join('')}</div><button class="btn ghost sm" id="tdFast">빠르게</button></div>
    <div class="tdst" style="--n:${n}">${S.players.map((p,i)=>{const [x,y]=pos(i);return `<div class="tdp" data-i="${i}" style="left:${x}%;top:${y}%;z-index:${Math.round(y)}"><div class="tdf"></div><div class="tdb">${rigHTML({...p,uni:uniMe()},'hero')}</div><span class="tdn">${esc(p.name)}</span></div>`;}).join('')}</div><div class="tdlog" id="tdLog"></div></div>`,()=>{
    $('#tdFast').onclick=()=>{fast=true;};
    const day=()=>{if(!$('#tdLog'))return;if(d>=3){fin();return;}mbox.querySelectorAll('.tds b').forEach((b,i)=>b.classList.toggle('on',i===d));
      const R=planDay(d);const T1=fast?120:560,T2=fast?260:1350;
      R.forEach((r,i)=>{const el=mbox.querySelector(`.tdp[data-i="${i}"]`);const f=el.querySelector('.tdf');el.className='tdp do '+(ACT[r.k].st?'a-'+r.k:'a-'+r.k)+(r.joint?' joint':'');f.className='tdf';f.innerHTML=`${ic(ACT[r.k].ic)}`;
        setTimeout(()=>{if(!f.isConnected)return;f.className='tdf on '+r.cls;f.innerHTML=`<b>${r.txt}</b>${r.sub?`<small>${r.sub}</small>`:r.joint?'<small>합동 훈련</small>':''}`;if(r.msgs)allMsgs.push(...r.msgs);},T1+i*(fast?15:70));});
      setTimeout(()=>{sfx(R.some(r=>r.cls==='great')?'perfect':'hit');const L=$('#tdLog');if(L){const g=R.filter(r=>r.joint).length;const pal=R.find(r=>r.pal);L.textContent=pal?`${pal.p.name} · ${pal.pal} 단짝이 됨`:R.some(r=>r.cls==='great')?`${R.find(r=>r.cls==='great').p.name}, 감을 잡았음!`:R.some(r=>r.cls==='bad')?`${R.find(r=>r.cls==='bad').p.name}, 몸이 무거워 훈련을 망침`:g?'함께 훈련하니 분위기가 살아남':'차분하게 하루 훈련을 마침';}},T1);
      d++;tm=setTimeout(day,T1+T2);};
    const fin=()=>{planEnd();modalOnClose=null;closeModal();renderAll();planResult(snap,allMsgs,cb);};setTimeout(day,350);},{closable:false,nopage:true});}
function planResult(snap,msgs,cb){showModal(`<div data-nopage class="plres"><span class="lbl">WEEK ${S.week} RESULT</span><h2 class="h">이번 주 성장</h2>
    ${snap.map(({p,st,lv,c,b})=>{const up=Object.keys(STAT_KO).filter(k=>p.stats[k]>st[k]);return `<div class="prr">${pfHTML(p,uniMe(),'win')}<div class="col g4 grow"><div class="row sb"><b>${esc(p.name)} ${rankPill(p)}</b><span class="tiny muted">컨디션 ${p.cond}</span></div>
      <div class="row wrap" style="gap:4px">${up.map(k=>`<span class="upc">${STAT_KO[k]} +${r1(p.stats[k]-st[k]).toFixed(1)}</span>`).join('')||'<span class="tiny muted">눈에 띄는 변화 없음 (성장분은 쌓이는 중)</span>'}${p.bond-b>=3?`<span class="upc bond">유대 +${Math.round(p.bond-b)}</span>`:''}</div></div></div>`;}).join('')}
    ${msgs.map(m=>`<div class="lvup">★ ${esc(m)}</div>`).join('')}<button class="btn block" data-close>확인</button></div>`,()=>{if(msgs.length)sfx('lvup');},{nopage:true,onClose:()=>afterRaise(cb)});}
// 등급 상승 · 이야기 확인
function afterRaise(cb,quiet){const q=[];for(const p of S.players){const v=ovr(p);let r=0;RANKS.forEach((x,i)=>{if(v>=x[1])r=i;});if(r>(p.rk|0))q.push(n=>rankUp(p,r,n));}
  const s=!quiet&&S.players.find(p=>storyReady(p));if(s)q.push(n=>playStory(s,n));q.push(()=>{renderAll();cb&&cb();});runSteps(q);}
function rankUp(p,r,next){p.rk=r;p.skp++;p.morale=clamp(p.morale+10,0,100);const f=[0,20,40,80,160,300][r]||0;S.fans+=f;logP(p,`${RANKS[r][0]} 등급이 됨`);save();
  showModal(`<div class="rkup" data-nopage style="--rc:${RANKS[r][2]}"><div class="rkray"></div><span class="lbl">RANK UP</span><div class="rkbody">${rigHTML({...p,uni:uniMe()},'hero')}</div><div class="rkname"><small>${RANKS[r-1]?RANKS[r-1][0]:''} ▶</small><b>${RANKS[r][0]}</b><span>${esc(p.name)}</span></div>
    <div class="row wrap" style="justify-content:center;gap:6px"><span class="upc">스킬 포인트 +1</span><span class="upc">사기 +10</span><span class="upc">팬 +${f}</span></div><button class="btn gold block" data-close>축하해!</button></div>`,()=>{sfx('win');},{nopage:true,closable:false,onClose:next});}

/* ----- 선수 이야기 (유대 15 · 40 · 65 · 90) ----- */
const EP_AT=[15,40,65,90];
// [제목, 장면, 선수 대사, [선택 1, 반응 1, 효과 1], [선택 2, 반응 2, 효과 2]]
const ARCS=[
 [['식당집 아이','hall','감독님, 저희 집 국밥집이에요. 부모님은 제가 가게를 잇길 바라세요. 저, 탁구 계속해도 될까요?',['네 공을 보여 드리자','부모님을 경기장에 모시겠다고요? ...네. 부끄럽지 않게 칠게요!','men'],['가게 일도 좋은 훈련이지','하하, 쟁반 나르던 손목이라 스핀은 자신 있어요.','spn']],
  ['빈 관중석','locker','부모님 자리가 오늘도 비어 있었어요. 가게가 바빴대요. 괜찮아요, 진짜로.',['말없이 옆에 앉는다','...감사해요. 누가 옆에 있으니까 좀 낫네요.','bond'],['오늘 경기를 녹화해 뒀다','보내 드려도 돼요? 아버지가 몇 번이고 돌려 보실 거예요.','fan']],
  ['국밥 한 그릇','night','아버지가 처음으로 물어보셨어요. 다음 경기는 몇 시냐고. 저 어떤 얼굴로 뛰어야 해요?',['평소처럼 웃어','웃는 건 자신 있죠. 손님 상대로 단련됐거든요.','cond'],['이기는 얼굴로','네. 이기고 나서, 울든 웃든 할래요.','pow']],
  ['두 사람의 자리','arena','보이세요? 저기 두 자리. 오늘은 가게 문 닫고 오셨대요. 감독님, 저 이제 하나도 안 무서워요.',['가서 보여 줘','이 라켓이 제 간판이에요. 잘 봐 주세요!','awake'],['너는 이미 우리 간판이야','...그 말, 평생 기억할게요.','awake']]],
 [['무릎의 흉터','locker','이 흉터요? 중학교 때 수술했어요. 다들 끝났다고 했죠. 감독님도 그렇게 생각하세요?',['끝은 네가 정하는 거야','...처음 들어요, 그런 말. 잘 부탁드립니다.','men'],['그래서 발이 더 정확하구나','아, 그걸 알아보시네요. 덜 뛰려고 더 읽었거든요.','ctl']],
  ['비 오는 날','night','비가 오면 무릎이 먼저 알아요. 오늘 훈련, 빠지고 싶지 않은데 몸이 말을 안 듣네요.',['오늘은 쉬는 것도 훈련이다','쉬는 게 이렇게 어려운 줄 몰랐어요. 내일 두 배로 할게요.','cond'],['상체 훈련으로 바꾸자','방법이 있었네요! 백핸드만 천 개, 갑니다.','pow']],
  ['예전 동료','press','수술 전에 같이 뛰던 친구가 상대 팀에 있어요. 저를 보고 놀라더라고요. 아직 치냐고.',['아직이 아니라 이제부터지','이제부터. 네, 그 말 그대로 돌려줄게요.','men'],['공으로 대답해','말보다 그게 빠르겠네요. 첫 점은 제가 가져갑니다.','spd']],
  ['흉터를 보이다','arena','오늘은 무릎 보호대 안 할래요. 숨길 이유가 없어졌거든요. 감독님, 저 끝까지 뛸 수 있어요.',['끝까지 지켜볼게','그럼 마지막 공까지 전부 보여 드릴게요.','awake'],['네가 이 팀의 증거야','다시 일어난 사람도 이길 수 있다는 증거. 좋아요, 해낼게요.','awake']]],
 [['막차 시간','night','집까지 두 시간이라 막차를 타야 해요. 그런데 딱 한 상자만 더 치고 가면 안 될까요?',['같이 치고 데려다주마','정말요? 그럼 두 상자요! 아니, 한 상자 반!','bond'],['내일의 너를 위해 남겨 둬','내일의 저... 네. 내일은 첫차 타고 올게요.','cond']],
  ['낡은 라켓','locker','이 라켓, 고향 체육관 관장님이 주신 거예요. 바꿀 때가 됐다는 건 아는데 손이 안 떨어져요.',['러버만 새로 붙이자','손잡이는 그대로네요. 관장님도 좋아하실 거예요.','ctl'],['그 라켓으로 한 번 더 이기자','약속이에요. 이 라켓 은퇴 경기는 승리로!','men']],
  ['고향에서 온 편지','hall','고향 꼬마들이 편지를 보냈어요. 저처럼 되고 싶대요. 저는 아직 아무것도 아닌데.',['누군가에겐 이미 전부야','...답장 써야겠어요. 더 멋진 소식도 같이요.','fan'],['그 아이들을 초대하자','진짜요? 그날은 절대로 질 수 없겠네요!','pow']],
  ['첫차를 타는 사람','arena','처음 서울행 첫차를 탔던 날이 생각나요. 창밖만 봤어요, 무서워서. 지금은 앞만 보여요.',['그 앞에 정상이 있어','같이 가요, 감독님. 이번엔 막차 걱정 없이.','awake'],['네가 길을 만든 거야','그럼 뒤에 올 애들이 따라오기 쉽게, 크게 만들게요.','awake']]],
 [['1등의 동생','locker','언니도 오빠도 다 국가대표였어요. 저는 늘 누구 동생이었고요. 감독님은 저를 뭐라고 부르실 거예요?',['네 이름으로 부르지','...네. 그 이름, 크게 불러 주세요.','bond'],['미래의 에이스','그건 좀 간지러운데... 나쁘지 않네요.','men']],
  ['비교','press','기자가 또 물었어요. 형제 중에 누가 제일 세냐고. 저, 대답을 못 했어요.',['지금은 못 해도 괜찮아','괜찮다고 해 준 사람은 처음이에요. 연습할게요, 대답하는 연습도.','men'],['다음엔 내가 대신 말하마','뭐라고 하실 건데요? ...비밀이라고요? 너무해요!','fan']],
  ['다른 길','night','집안 폼은 드라이브예요. 근데 저는 커트할 때가 제일 재밌어요. 이래도 되나요?',['재밌는 쪽이 정답이야','그럼 오늘부터 제 폼은 제가 만들어요!','spn'],['둘 다 무기로 쓰자','집안 폼에 제 폼까지. 상대가 헷갈리겠는데요?','ctl']],
  ['내 이름','arena','들리세요? 관중석에서 제 이름을 불러요. 누구 동생이 아니라 제 이름이요.',['더 크게 부르게 해 주자','목이 쉬도록 부르게 해 드릴게요!','awake'],['처음부터 네 이름이었어','감독님이 제일 먼저 불러 줬잖아요. 잊지 않을게요.','awake']]],
 [['에이스의 무게','locker','다들 내가 이길 거라고만 말해. 질 수도 있다고 말해 주는 사람은 없더라.',['져도 우리 에이스야','...하. 그런 말을 하는 감독은 처음이네. 마음에 들어.','bond'],['그럼 안 지면 되겠네','좋아, 그 단순함. 나쁘지 않아.','men']],
  ['새벽의 체육관','hall','아무도 없는 새벽이 좋아. 공 소리만 들리거든. 그런데 오늘은 네 발소리도 들리네.',['공을 올려 준다','호흡이 맞는데? 매일은 바라지 않을게. 가끔이면 돼.','ctl'],['조용히 지켜본다','말이 없어서 좋네. 덕분에 집중이 잘 됐어.','spd']],
  ['후배들의 눈','night','어린 녀석들이 내 폼을 따라 하더라. 부담스러운데, 이상하게 기분은 나쁘지 않아.',['한 수 가르쳐 줘','좋아. 대신 울어도 난 모른다.','team'],['등으로 보여 주면 돼','등이라. 그럼 더 곧게 서야겠네.','pow']],
  ['정상에서','arena','혼자 올라온 줄 알았어. 돌아보니 다들 있더라. 감독, 이번엔 다 같이 올라가자.',['네가 앞장서','맡겨 둬. 뒤는 부탁할게.','awake'],['나란히 가자','나란히라. 그것도 나쁘지 않네.','awake']]]];
const STORY_BG={hall:'img/ui/bg_club.webp',locker:'img/ui/bg_squad.webp',night:'img/ui/bg_home.webp',press:'img/scene/press.webp',arena:'img/ui/arena_bg.webp'};
const storyReady=p=>{initP(p);return p.ep<4&&p.bond>=EP_AT[p.ep]&&!p.epw&&!p.inj;};
function storyFx(p,k){const up=n=>`${STAT_KO[k]} +${n}`;switch(k){case 'bond':addBond(p,8);p.morale=clamp(p.morale+8,0,100);return '유대 +8 · 사기 +8';case 'cond':p.cond=clamp(p.cond+30,0,100);p.form=clamp((p.form|0)+1,-2,2);return '컨디션 +30 · 기세 상승';case 'fan':S.fans+=40;S.fanMood=clamp(S.fanMood+4,0,100);return '팬 +40 · 팬 만족도 +4';
    case 'team':S.players.forEach(q=>{if(q!==p){addBond(q,4);gainExp(q,12);}});return '다른 선수 유대 +4 · EXP +12';
    case 'awake':{const o=p.talent;const nx={C:'B',B:'A',A:'S'}[o];p.skp+=2;if(nx){p.talent=nx;return `재능 각성 ${o} → ${nx} · 스킬 포인트 +2`;}Object.keys(p.stats).forEach(s=>addStat(p,s,.3));return '모든 능력 +0.3 · 스킬 포인트 +2';}
    default:addStat(p,k,.4);return up('0.4');}}
function playStory(p,next){initP(p);const i=p.ep,E=ARCS[p.arc%5][i];if(!E){next&&next();return;}Music.play&&0;
  const scene=(txt,foot)=>`<div class="vn" data-nopage style="--bg:url(${STORY_BG[E[1]]})"><div class="vnbg"></div><div class="vntop"><span>${esc(p.name)}의 이야기 ${i+1} / 4</span><b>${E[0]}</b></div><div class="vnch">${rigHTML({...p,uni:uniMe()},'hero')}</div>
    <div class="vnbox"><em>${esc(p.name)}</em><p id="vnT" data-t="${esc(txt)}"></p></div><div class="vnopt">${foot}</div></div>`;
  const type=(done)=>{const el=$('#vnT');if(!el)return;const t=el.dataset.t;let n=0;const opt=mbox.querySelector('.vnopt');opt.classList.add('wait');const fin=()=>{clearInterval(iv);el.textContent=t;opt.classList.remove('wait');done&&done();};const iv=setInterval(()=>{if(!el.isConnected){clearInterval(iv);return;}n+=1;el.textContent=t.slice(0,n);if(n>=t.length)fin();},34);mbox.querySelector('.vnbox').onclick=()=>{if(n<t.length){n=t.length;fin();}};};
  showModal(scene(E[2],[3,4].map(j=>`<button class="btn ${j===3?'':'ghost'} block" data-o="${j}">${E[j][0]}</button>`).join('')),()=>{type();mbox.querySelectorAll('[data-o]').forEach(b=>b.onclick=()=>{const O=E[+b.dataset.o];const res=storyFx(p,O[2]);p.ep++;p.epw=1;logP(p,`이야기 「${E[0]}」`);save();const aw=O[2]==='awake';
      showModal(scene(O[1],`<div class="vnres ${aw?'aw':''}">${res}</div><button class="btn gold block" data-close>계속</button>`),()=>{type();sfx(aw?'win':'coin');if(aw)mbox.querySelector('.vn').classList.add('awk');},{nopage:true,closable:false,onClose:next});});},{nopage:true,closable:false});}

/* ----- 선수단 화면 ----- */
let SQ={id:null,tab:'stat'};
function sparkHTML(p){const a=p.oh||[];if(a.length<2)return '<span class="tiny muted">몇 주 지나면 성장 그래프가 그려짐</span>';const lo=Math.min(...a)-.1,hi=Math.max(...a)+.1;const X=i=>8+i/(a.length-1)*284,Y=v=>74-(v-lo)/(hi-lo)*62;const pts=a.map((v,i)=>`${X(i).toFixed(1)},${Y(v).toFixed(1)}`).join(' ');
  return `<svg class="gsv" viewBox="0 0 300 84" role="img" aria-label="종합 능력 변화"><polygon points="8,80 ${pts} 292,80"/><polyline points="${pts}"/><circle cx="292" cy="${Y(a[a.length-1]).toFixed(1)}" r="4"/><text x="8" y="12">${a[0].toFixed(1)}</text><text x="292" y="12" text-anchor="end">${a[a.length-1].toFixed(1)}</text></svg>`;}
renderSquad=function(){raiseInit();const el=$('#scr-squad');let p=S.players.find(x=>x.id===SQ.id);if(!p){p=[...S.players].sort((a,b)=>ovr(b)-ovr(a))[0];SQ.id=p.id;}
  const cap=capOf(p),F=FORM_KO[formOf(p)],sp=SPECIALS[p.special];const need=p.ep<4?EP_AT[p.ep]:100;
  const tabs=[['stat','능력'],['skill','스킬'+(p.skp?` ${p.skp}`:'')],['story','이야기'],['info','관리']];let body='';
  if(SQ.tab==='stat')body=`<div class="stg">${Object.keys(STAT_KO).map(k=>{const v=p.stats[k];return `<div class="stc"><span>${STAT_KO[k]}</span><b>${v.toFixed(1)}</b><div class="stb"><i style="width:${v*10}%"></i><u style="left:${cap*10}%"></u></div>${p.pts>0?`<button class="plus" data-pt="${p.id}|${k}" ${v>=cap?'disabled':''} aria-label="${STAT_KO[k]} 0.5 올리기">+</button>`:''}</div>`;}).join('')}</div>
      ${p.pts>0?`<div class="notice">능력치 포인트 ${p.pts}개를 쓸 수 있음 (개당 +0.5)</div>`:''}<div class="pn"><span class="small muted">성장 기록</span>${sparkHTML(p)}</div>
      <div class="pn two"><div><small>필살기 1</small><b>${p.lv>=5?esc(spName(p)):esc(sp.ko)}</b><span class="tiny muted">${p.lv>=5?esc(sp.desc):'Lv5에 습득'}</span></div><div><small>필살기 2</small>${p.special2&&SPECIALS[p.special2]?`<b>${esc(spName(p,p.special2))}</b><span class="tiny muted">${esc(SPECIALS[p.special2].desc)}</span>${p.lv>=8&&p.sp2S!==S.season?`<button class="btn ghost sm" data-sp2="${p.id}">다시 고르기</button>`:''}`:p.lv>=8?`<button class="btn sm" data-sp2="${p.id}">고르기</button>`:'<b class="muted">잠김</b><span class="tiny muted">Lv8에 선택</span>'}</div></div>`;
  else if(SQ.tab==='skill')body=`<div class="row sb small"><span>레벨이 오르거나 등급이 오르면 포인트를 얻음</span><b class="skp">남은 포인트 ${p.skp}</b></div><div class="tree">${['atk','def','men'].map(b=>`<div class="br ${b}"><h4>${NODES[b+1][0]}</h4>${[1,2,3,4].map(i=>{const id=b+i,N=NODES[id];const own=hasNode(p,id),open=i===1||hasNode(p,b+(i-1));return `<button type="button" class="nd ${own?'own':open?'open':'lock'}" data-nd="${id}" ${own||!open||p.skp<N[3]?'disabled':''}><b>${N[1]}</b><small>${N[2]}</small><i>${own?'습득':`${N[3]}P`}</i></button>`;}).join('')}</div>`).join('')}</div>
      ${(p.perks||[]).length?`<div class="row wrap"><span class="tiny muted">훈련 특기</span>${p.perks.map(k=>`<span class="pill gold">${PERKS[k]?PERKS[k][0]:k}</span>`).join('')}</div>`:''}`;
  else if(SQ.tab==='story')body=`<div class="pn"><div class="row sb"><b>유대 ${Math.floor(p.bond)}</b><span class="tiny muted">${p.ep<4?`다음 이야기 ${need}`:'모든 이야기를 함께함'}</span></div><div class="hb"><i style="width:${p.bond}%"></i>${EP_AT.map((v,i)=>`<u class="${p.ep>i?'on':''}" style="left:${v}%"></u>`).join('')}</div></div>
      <div class="eps">${ARCS[p.arc%5].map((E,i)=>`<div class="epc ${p.ep>i?'on':''}" style="--bg:url(${STORY_BG[E[1]]})"><small>${i+1}</small><b>${p.ep>i?E[0]:'?'}</b></div>`).join('')}</div>${storyReady(p)?`<button class="btn gold block" data-story="${p.id}">새 이야기 보기</button>`:`<p class="tiny muted" style="margin:0">면담 일정, 함께 뛴 경기, 작전 타임에서 유대가 오름. 마지막 이야기에서 재능이 각성함.</p>`}
      <div class="pn"><span class="small muted">발자취</span>${p.glog.length?p.glog.slice(0,6).map(g=>`<div class="gl"><small>S${g.s} W${g.w}</small>${esc(g.t)}</div>`).join(''):'<span class="tiny muted">아직 기록이 없음</span>'}</div>`;
  else body=`<div class="pn kv"><div><span>계약</span><b>${p.contract}시즌 · 주급 ${p.salary}만</b></div><div><span>성향</span><b>${TRAITS[p.trait].ko}</b><small>${TRAITS[p.trait].desc}</small></div><div><span>성장 유형</span><b>${GROW[growOf(p)][0]}</b><small>${GROW[growOf(p)][1]}</small></div><div><span>전형</span><b>${STYLES[p.style].ko}</b><small>${STYLES[p.style].desc}</small></div><div><span>그립 · 러버</span><b>${GRIPS[p.grip].ko} · ${RUBBERS[p.rubber].ko}</b></div><div><span>서브</span><b>${SERVES[serveOf(p)].ko}</b></div></div>
      <div class="row wrap">${(p.cond<100||p.inj>0)?`<button class="btn sm" data-heal="${p.id}" ${S.budget<(S.staff.medic?15:30)?'disabled':''}>물리치료 ${S.staff.medic?15:30}만</button>`:''}${p.ace?'':`<button class="btn ghost sm" data-av="${p.id}">꾸미기</button>`}<button class="btn ghost sm" data-card-open="${p.id}">선수 카드</button><button class="btn ghost sm" data-rel="${p.id}" ${S.players.length<=3?'disabled':''}>방출 (위약금 ${p.salary*2}만)</button></div>`;
  el.innerHTML=`<div class="nopg sqv"><div class="sqs">${S.players.map(q=>`<button type="button" data-q="${q.id}" class="${q.id===p.id?'on':''}">${pfHTML(q,uniMe())}<b>${esc(q.name)}</b>${q.pts>0||q.skp>0||storyReady(q)?'<i class="dot"></i>':''}</button>`).join('')}</div>
    <div class="sqh"><div class="sqb">${rigHTML({...p,uni:uniMe()},'hero')}</div><div class="sqi">${rankPill(p)}<h2>${esc(p.name)}</h2><div class="ov"><b>${ovr(p).toFixed(1)}</b><span>종합<br>재능 ${p.talent}</span></div>
      <div class="mt"><span>Lv${p.lv}</span><div><i style="width:${Math.round(p.exp/expNeed(p.lv)*100)}%;background:#ffc93c"></i></div></div><div class="mt"><span>컨디션</span><div><i style="width:${p.cond}%;background:${p.cond<45?'#ff5a6a':p.cond<70?'#ffb03a':'#35c97a'}"></i></div></div><div class="mt"><span>사기</span><div><i style="width:${p.morale}%;background:#5cc9ff"></i></div></div><div class="mt"><span>유대</span><div><i style="width:${p.bond}%;background:#ff7fa5"></i></div></div>
      <div class="sqt"><span style="color:${F[1]}">${F[2]} ${F[0]}</span><span>${p.age}세</span><span>${p.hand==='L'?'왼손':'오른손'}</span>${p.inj>0?'<span class="inj">부상</span>':''}</div></div></div>
    <div class="sqtabs">${tabs.map(([k,t])=>`<button type="button" data-t="${k}" class="${SQ.tab===k?'on':''}">${t}</button>`).join('')}</div><div class="box sqbody">${body}</div></div>`;
  hydrateArt(el);const on=(s,f)=>el.querySelectorAll(s).forEach(b=>b.onclick=()=>f(b));
  on('[data-q]',b=>{SQ.id=+b.dataset.q;sfx('hit');renderSquad();});on('[data-t]',b=>{SQ.tab=b.dataset.t;sfx('hit');renderSquad();});
  on('[data-pt]',b=>{const [i,k]=b.dataset.pt.split('|');spendPoint(+i,k);});on('[data-heal]',b=>healPlayer(+b.dataset.heal));on('[data-story]',()=>playStory(p,()=>{renderAll();}));
  on('[data-nd]',b=>{const N=NODES[b.dataset.nd];if(p.skp<N[3]||hasNode(p,b.dataset.nd))return;p.skp-=N[3];p.nodes.push(b.dataset.nd);logP(p,`스킬 「${N[1]}」 습득`);sfx('lvup');toast(`${p.name} 「${N[1]}」 습득`);save();renderSquad();});
  el.querySelectorAll('[data-rel]').forEach(b=>{let a=false;b.onclick=()=>{if(!a){a=true;b.textContent='한 번 더 누르면 방출';return;}releasePlayer(+b.dataset.rel);};});
  on('[data-av]',()=>openAvatarEditor({player:p,statsLocked:true,title:'외형 편집',onSave:d=>{Object.assign(p,{name:d.name,look:d.look,style:p.style,hand:d.hand,grip:d.grip,rubber:d.rubber,serve:d.serve});save();S.tab='squad';renderAll();}}));
  on('[data-card-open]',()=>showModal(`<div data-nopage class="col" style="align-items:center">${cardHTML(cardInfoP(p,'fire'),'lg')}<button class="btn block" data-close>닫기</button></div>`,null,{nopage:true}));};
