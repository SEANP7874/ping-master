/* ================= v21 단체전 =================
   · 한 주 경기 = 단식 3경기 중 2승. 가운데 2단식은 상대 에이스와 직접 치고, 1 · 3단식은 감독으로 지켜봄
   · 후보 선수까지 고르게 키워야 이김 → 육성 · 영입 · 연봉 관리가 승패로 이어짐 */
const TM_TAC={bal:{ko:'균형',d:'변수가 적음',a:0,v:1},atk:{ko:'공격',d:'이길 확률의 폭이 커짐 · 컨디션 소모 큼',a:.12,v:1.5,c:4},def:{ko:'안정',d:'약한 상대를 확실히 잡음',a:.04,v:.6}};
function rivalMates(oi){S.rv=S.rv||{};const key=S.season+'|'+oi;const c=clubCity(oi);
  const lvl=()=>2.8+Math.min(5.2,(S.season-1)*1.55+(S.week-1)*.13)+S.lv*.25+((CLUB_STR[c.k]||.4)-.4)*.7;
  if(!S.rv[key]){for(const k in S.rv)if(!k.startsWith(S.season+'|'))delete S.rv[k];S.rv[key]=[0,1].map(i=>{const p=genPlayer({lvl:S.lv});p.id='r'+oi+'_'+i+'_'+S.season;p.form=0;p.rival=1;p.off=(i?.2:-.05)+rand(-.2,.2);return p;});}
  // 상대도 시즌이 흐를수록 성장함
  for(const p of S.rv[key]){if(p.at===S.week)continue;p.at=S.week;const k=(lvl()+p.off)/ovr(p);for(const s in p.stats)p.stats[s]=r1(clamp(p.stats[s]*k,1,10));}
  save();return S.rv[key];}
const mateFace=(p,oi,cls='')=>poolFaceHTML(p,clubUni(oi),cls)||porHTML(p.look,clubUni(oi),'normal',cls);
function singlesEdge(p,o,tac='bal'){const T=TM_TAC[tac]||TM_TAC.bal;const aff=affinity(p,o).total;let v=(ovr(p)-ovr(o))*1.0+aff*.45+formOf(p)*.16+((p.cond||70)-70)*.008+(p.morale-60)*.004+T.a+(S.fac.lab||0)*.07;
  if(hasNode(p,'men4'))v+=.18;if(hasNode(p,'def2'))v+=.1;if((p.bond||0)>=60)v+=.08;const wf=weekFx();if(wf.team)v+=wf.team;return v;}
const edgePct=v=>Math.round(100/(1+Math.exp(-v*1.35)));
function simSingles(p,o,tac,boost=0){const T=TM_TAC[tac]||TM_TAC.bal;const base=singlesEdge(p,o,tac)+boost+rand(-.28,.28)*T.v;const pp=clamp(.5+base*.055,.3,.7);const games=[];let a=0,b=0;const pts=[];
  while(a<2&&b<2){let x=0,y=0;const seq=[];while(!((x>=11||y>=11)&&Math.abs(x-y)>=2)){const mom=seq.length>2&&seq.slice(-3).every(v=>v===seq[seq.length-1])?(seq[seq.length-1]?.025:-.025):0;if(Math.random()<pp+mom){x++;seq.push(1);}else{y++;seq.push(0);}}
    games.push([x,y]);pts.push(seq);x>y?a++:b++;}
  return {won:a>b,games,pts,score:[a,b]};}
const CAST={my:['{a}의 포핸드가 코너에 꽂힘','{a}, 끈질긴 랠리 끝에 득점','{a}의 서브 에이스','{a}가 회전을 읽고 받아침','{a}의 백핸드가 라인을 물었음'],op:['{b}의 빠른 공격에 뚫림','{b}, 깊은 드라이브로 득점','{a}의 리시브가 네트에 걸림','{b}가 허를 찌름','{a}, 발이 한 박자 늦음'],run:['{a} 연속 득점, 흐름을 탔음','벤치가 들썩이기 시작함'],orun:['상대의 흐름, 끊어야 함','{a}의 표정이 굳음']};
// 단식 중계: 점수가 올라가는 동안 작전 타임 한 번
function castSingles(no,p,o,oi,tac,done){let boost=0,R=simSingles(p,o,tac),gi=0,pi=0,x=0,y=0,g=[0,0],run=0,spd=1,tmo=false,fin=false,tm=0;const fill=(s)=>s.replace(/\{a\}/g,p.name).replace(/\{b\}/g,o.name);
  showModal(`<div class="cast" data-nopage><div class="castbg"></div><span class="lbl">SINGLES ${no}</span>
    <div class="cvs"><div class="cp me">${pfHTML(p,uniMe(),'fire','cface')}<b>${esc(p.name)}</b></div><div class="cs"><div class="cg"><i id="cgA">0</i><em>:</em><i id="cgB">0</i></div><div class="cpt"><b id="cpA">0</b><span>-</span><b id="cpB">0</b></div><small id="cgN">1게임</small></div><div class="cp op">${mateFace(o,oi,'cface')}<b>${esc(o.name)}</b></div></div>
    <div class="cmom"><i id="cMom" style="width:50%"></i></div><div class="clog" id="cLog" aria-live="polite"></div>
    <div class="tmo" id="cTmo" hidden><b>작전 타임</b><p>벤치에서 한마디 할 수 있음</p><div class="tmos"><button class="btn" data-t="a">공격적으로 밀어붙여</button><button class="btn ghost" data-t="b">천천히, 네 리듬대로</button><button class="btn ghost" data-t="c">널 믿는다</button></div></div>
    <div class="row castft"><button class="btn ghost" id="cFast" style="flex:1">빠르게</button><button class="btn" id="cEnd" style="flex:1.4" hidden>확인</button></div></div>`,()=>{
    const log=(t,c='')=>{const d=document.createElement('div');d.className=c;d.textContent=t;const L=$('#cLog');L.prepend(d);while(L.children.length>5)L.lastChild.remove();};
    log(fill('{a} 대 {b}, 경기 시작'));const T0=performance.now();
    const upd=()=>{$('#cpA').textContent=x;$('#cpB').textContent=y;$('#cgA').textContent=g[0];$('#cgB').textContent=g[1];$('#cgN').textContent=(gi+1)+'게임';$('#cMom').style.width=clamp(50+run*9+(x-y)*3,8,92)+'%';};
    const ask=()=>{tmo=true;const box=$('#cTmo');box.hidden=false;sfx('go');box.querySelectorAll('[data-t]').forEach(b=>b.onclick=()=>{const k=b.dataset.t;let msg='';if(k==='a'){const ok=Math.random()<.5+ (p.stats.pow-5)*.04;boost=ok?.55:-.2;msg=ok?'지시가 통함, 공격이 살아남':'무리한 공격으로 범실이 늘어남';}else if(k==='b'){boost=.22;msg='호흡을 가다듬음, 안정을 되찾음';}else{boost=.05+(p.bond||0)*.006;msg=(p.bond||0)>=40?'고개를 끄덕임, 눈빛이 달라짐':'고개를 끄덕임';addBond(p,2);}
        box.hidden=true;log('작전 타임: '+msg,'tm');R.pts=R.pts.slice(0,gi+1);const N=simRest(p,o,tac,boost,g,[x,y],R.pts[gi].slice(0,pi));R=N;run=0;tm=setTimeout(step,420);});};
    const step=()=>{if(fin||!$('#cLog'))return;const seq=R.pts[gi];if(!seq){end();return;}
      if(pi>=seq.length){if(x>y)g[0]++;else g[1]++;log(`${gi+1}게임 ${x}-${y}`,x>y?'gw':'gl');if(g[0]>=2||g[1]>=2){upd();end();return;}gi++;pi=0;x=y=0;run=0;upd();if(!tmo&&(g[1]===1||g[0]===1)){ask();return;}tm=setTimeout(step,520/spd);return;}
      const w=seq[pi++];if(w){x++;run=run>0?run+1:1;}else{y++;run=run<0?run-1:-1;}upd();if(pi%3===1||Math.abs(run)>=3)log(fill(pick(Math.abs(run)>=3?(run>0?CAST.run:CAST.orun):w?CAST.my:CAST.op)),w?'p':'n');if(spd<3&&pi%2)sfx('hit');
      tm=setTimeout(step,190/spd);};
    const end=()=>{if(fin)return;fin=true;clearTimeout(tm);R.score=g.slice();R.won=g[0]>g[1];log(R.won?`${p.name} 승리!`:`${p.name} 패배`,R.won?'gw':'gl');sfx(R.won?'win':'lose');$('#cFast').hidden=true;const e=$('#cEnd');e.hidden=false;e.onclick=()=>{modalOnClose=null;closeModal();done(R);};};
    $('#cFast').onclick=()=>{spd=spd>=3?12:3;$('#cFast').textContent=spd>=12?'결과로':'더 빠르게';};upd();tm=setTimeout(step,500);},{closable:false,nopage:true});}
function simRest(p,o,tac,boost,g,cur,seq0){const T=TM_TAC[tac]||TM_TAC.bal;const base=singlesEdge(p,o,tac)+boost;const pp=clamp(.5+base*.055+rand(-.015,.015)*T.v,.28,.74);const games=[],pts=[];let a=g[0],b=g[1];for(let i=0;i<a+b;i++){pts.push([]);games.push([0,0]);}
  let first=true;while(a<2&&b<2){let x=first?cur[0]:0,y=first?cur[1]:0;const seq=first?seq0.slice():[];while(!((x>=11||y>=11)&&Math.abs(x-y)>=2)){if(Math.random()<pp){x++;seq.push(1);}else{y++;seq.push(0);}}games.push([x,y]);pts.push(seq);x>y?a++:b++;first=false;}
  return {won:a>b,games,pts,score:[a,b]};}
/* ----- 오더 짜기 ----- */
let TM=null;
chooseMatch=function(op,ace,tip,oi){const R=rivalMates(oi);const ok=S.players.filter(p=>!p.inj);let slot=[null,null,null],gm=S.lastMode||'basic',tac='bal',pickI=1;const seen=(S.fac.lab||0)>0||S.staff.analyst;
  const auto=()=>{const L=[...ok].sort((a,b)=>ovr(b)-ovr(a));slot=[null,L[0]||null,null];const rest=L.slice(1);if(rest.length>=2){const [u,v]=rest;const s1=singlesEdge(u,R[0])+singlesEdge(v,R[1]),s2=singlesEdge(v,R[0])+singlesEdge(u,R[1]);if(s1>=s2){slot[0]=u;slot[2]=v;}else{slot[0]=v;slot[2]=u;}}else slot[0]=rest[0]||null;};auto();
  const render=()=>{const row=(i)=>{const p=slot[i],o=i===1?ace:R[i?1:0];const e=p&&i!==1?edgePct(singlesEdge(p,o,tac)):0;const aff=p?affinity(p,o):null;
      return `<button type="button" class="ord ${pickI===i?'on':''} ${i===1?'main':''}" data-s="${i}"><span class="ono">${i+1}단식${i===1?'<em>직접 플레이</em>':''}</span>
        <span class="oq">${p?pfHTML(p,uniMe()):'<i class="empty">?</i>'}<b>${p?esc(p.name):'기권'}</b></span>
        <span class="omid">${p?(i===1?affPill(aff):(seen?`<b class="${e>=50?'pos':'neg'}">${e}%</b><small>승산</small>`:'<b class="muted">?</b><small>승산</small>')):'<b class="neg">0%</b>'}</span>
        <span class="oq r">${i===1?pfHTML(ace,clubUni(oi),'fire'):mateFace(o,oi)}<b>${esc(o.name)}</b></span></button>`;};
    const usedBy=id=>slot.findIndex(x=>x&&x.id===id);
    showModal(`<div class="ordm" data-nopage><div class="row sb"><div><span class="lbl">TEAM MATCH · WEEK ${S.week}</span><h2 class="h">vs ${esc(op.name)}</h2></div><button class="btn ghost sm" id="oAuto">자동 편성</button></div>
      <p class="small muted" style="margin:0">3경기 중 2승이면 승리. 칸을 누르고 아래에서 선수를 고름.</p>
      <div class="ords">${row(0)}${row(1)}${row(2)}</div>
      <div class="bench">${S.players.map(p=>{const u=usedBy(p.id);return `<button type="button" class="bn ${u===pickI?'on':''}" data-b="${p.id}" ${p.inj?'disabled':''}>${pfHTML(p,uniMe())}<b>${esc(p.name)}</b><small>${ovr(p).toFixed(1)} · ${p.inj?'부상':'컨디션 '+p.cond}</small>${u>=0?`<i>${u+1}</i>`:''}</button>`;}).join('')}</div>
      <div class="seg" style="--n:3">${Object.entries(TM_TAC).map(([k,t])=>`<button data-tac="${k}" aria-pressed="${tac===k}">${t.ko}<small>${t.d}</small></button>`).join('')}</div>
      <div class="seg" style="--n:2"><button data-m="basic" aria-pressed="${gm==='basic'}">베이직<small>자동 이동 · 버튼 4개</small></button><button data-m="adv" aria-pressed="${gm==='adv'}">어드밴스드<small>직접 이동 · 보상 ×1.6</small></button></div>
      <div class="notice small"><b>${esc(ace.name)}</b> ${tip}${S.staff.analyst?`<br>약점 ${SPIN_KO[ace.weak]} · 서브 습관 ${Object.entries(ace.habit).sort((a,b)=>b[1]-a[1]).slice(0,2).map(([k,v])=>`${SPIN_KO[k]} ${Math.round(v*100)}%`).join(', ')}`:''}</div>
      <div class="row"><button class="btn ghost" data-close style="flex:1">취소</button><button class="btn gold" id="go" style="flex:2" ${slot[1]?'':'disabled'}>출전</button></div></div>`,()=>{
      $('#oAuto').onclick=()=>{auto();sfx('hit');render();};mbox.querySelectorAll('[data-s]').forEach(b=>b.onclick=()=>{pickI=+b.dataset.s;sfx('hit');render();});
      mbox.querySelectorAll('[data-b]').forEach(b=>b.onclick=()=>{const p=S.players.find(q=>q.id===+b.dataset.b);const u=usedBy(p.id);if(u>=0&&u!==pickI)slot[u]=slot[pickI];slot[pickI]=p;sfx('hit');render();});
      mbox.querySelectorAll('[data-m]').forEach(b=>b.onclick=()=>{gm=b.dataset.m;render();});mbox.querySelectorAll('[data-tac]').forEach(b=>b.onclick=()=>{tac=b.dataset.tac;render();});
      $('#go').onclick=()=>{modalOnClose=null;closeModal();ensurePlanRun(()=>teamStart(slot,R,oi,tac,gm));};},{nopage:true});};
  render();};
function teamStart(slot,R,oi,tac,gm){TM={slot:slot.map(p=>p&&p.id),oi,tac,gm,R:[null,null,null],mates:R,week:S.week};mixWarm(slot[1]);
  const go=()=>startMatch(slot[1].id,gm);
  if(slot[0])castSingles(1,slot[0],R[0],oi,tac,r=>{TM.R[0]=r;go();});else{TM.R[0]={won:false,score:[0,2],games:[],no:1};go();}}
{const _fm=finishMatch;finishMatch=function(){const m=M;if(!m||!TM||TM.week!==S.week||m.tut&&!TM)return _fm.apply(this,arguments);const T=TM;const aceWon=m.won;T.R[1]={won:aceWon,score:m.games.slice(),games:m.log};
    const wrap=()=>{const w=T.R.filter(r=>r&&r.won).length;const teamWon=w>=2;const pl=m.pl;const c0=pl.cond;const g0=m.games.slice();m.won=teamWon;m.games=[w,3-w];T.final=[w,3-w];T.aceWon=aceWon;
      // 자동 단식 선수: 경험 · 유대 · 기록
      [0,2].forEach(i=>{const p=S.players.find(q=>q.id===T.slot[i]);if(!p)return;const r=T.R[i];if(r.won){p.w=(p.w||0)+1;p.sw=(p.sw||0)+1;}else{p.l=(p.l||0)+1;p.sl=(p.sl||0)+1;}p.lastPlayed=S.week;p.morale=clamp(p.morale+(r.won?5:-3),0,100);p.cond=Math.max(10,p.cond-Math.round((13+(TM_TAC[T.tac].c||0))*(hasNode(p,'men2')?.7:1)));T['x'+i]=gainExp(p,r.won?26:17);addBond(p,r.won?2:1);const k=pick(['men','sta','ctl']);addStat(p,k,(r.won?.1:.06)*growAge(p));if(r.won&&p.sw===1&&p.w===1)logP(p,'프로 첫 승');});
      addBond(pl,aceWon?2.5:1);TM.done=1;
      const r=_fm.apply(this,arguments);
      if(hasNode(pl,'men2')&&pl.cond<c0)pl.cond=Math.min(100,pl.cond+Math.round((c0-pl.cond)*.3));if(aceWon!==teamWon){if(teamWon){pl.w--;pl.sw--;pl.l++;pl.sl++;}else{pl.l--;pl.sl--;pl.w++;pl.sw++;}save();}
      m.games=g0;TM=null;weekFxResult(teamWon);return r;};
    const p3=S.players.find(q=>q.id===T.slot[2]);
    if(!p3){T.R[2]={won:false,score:[0,2],games:[]};return wrap.call(this);}
    stopPlay();const st=T.R[0].won+T.R[1].won;
    castSingles(3,p3,T.mates[1],T.oi,T.tac,r=>{T.R[2]=r;M=m;wrap.call(this);});};}
// 결과 화면 앞에 단체전 점수표
{const _sm=showModal;showModal=function(html,bind,opt){if(TM&&TM.done&&typeof html==='string'&&/class="big (win|lose)"/.test(html)&&html.includes('WEEK')){try{const T=TM;const nm=i=>{const p=S.players.find(q=>q.id===T.slot[i]);return p?p.name:'기권';};const on=i=>i===1?oppOf(T.oi).name:T.mates[i?1:0].name;
      const t=`<div class="tmres">${[0,1,2].map(i=>`<div class="${T.R[i].won?'w':'l'}"><small>${i+1}단식</small><b>${esc(nm(i))}</b><span>${T.R[i].score[0]} : ${T.R[i].score[1]}</span><b>${esc(on(i))}</b><i>${T.R[i].won?'승':'패'}</i></div>`).join('')}</div>`;
      html=html.replace(/(<div class="big (?:win|lose)">[^<]*<\/div>)/,`$1<div class="tmsum">${T.final[0]} : ${T.final[1]}</div>${t}`);const x=[...(T.x0||[]),...(T.x2||[])];if(x.length)html=html.replace('<div class="tiny muted">다른 경기',x.map(s=>`<div class="lvup">★ ${esc(s)}</div>`).join('')+'<div class="tiny muted">다른 경기');}catch(e){}}
    return _sm.call(this,html,bind,opt);};}
