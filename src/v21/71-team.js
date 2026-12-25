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
const PTK={5:1.42,7:1.22,11:1}; // 짧은 게임에서도 실력 차가 승률에 같은 만큼 드러나도록 보정
const edgePct=v=>Math.round(100/(1+Math.exp(-v*1.35)));
function simSingles(p,o,tac,boost=0){const T=TM_TAC[tac]||TM_TAC.bal;const base=singlesEdge(p,o,tac)+boost+rand(-.28,.28)*T.v;const PT=ptsTarget(),pp=clamp(.5+base*.055*PTK[PT],.26,.74);const games=[];let a=0,b=0;const pts=[];
  while(a<2&&b<2){let x=0,y=0;const seq=[];while(!((x>=PT||y>=PT)&&Math.abs(x-y)>=2)){const mom=seq.length>2&&seq.slice(-3).every(v=>v===seq[seq.length-1])?(seq[seq.length-1]?.025:-.025):0;if(Math.random()<pp+mom){x++;seq.push(1);}else{y++;seq.push(0);}}
    games.push([x,y]);pts.push(seq);x>y?a++:b++;}
  return {won:a>b,games,pts,score:[a,b]};}
function simRest(p,o,tac,boost,g,cur,seq0){const T=TM_TAC[tac]||TM_TAC.bal;const base=singlesEdge(p,o,tac)+boost;const PT=ptsTarget(),pp=clamp(.5+base*.055*PTK[PT]+rand(-.015,.015)*T.v,.26,.76);const games=[],pts=[];let a=g[0],b=g[1];for(let i=0;i<a+b;i++){pts.push([]);games.push([0,0]);}
  let first=true;while(a<2&&b<2){let x=first?cur[0]:0,y=first?cur[1]:0;const seq=first?seq0.slice():[];while(!((x>=PT||y>=PT)&&Math.abs(x-y)>=2)){if(Math.random()<pp){x++;seq.push(1);}else{y++;seq.push(0);}}games.push([x,y]);pts.push(seq);x>y?a++:b++;first=false;}
  return {won:a>b,games,pts,score:[a,b]};}
/* ----- 오더 짜기: 1) 누가 나갈지 → 2) 어떻게 싸울지 ----- */
let TM=null;
const TIER_AI={loop:'attack',speed:'speed',chop:'cut',all:'allround',trick:'tricky'};
// 상대 에이스를 관전할 때의 능력 (직접 칠 때의 난이도와 같은 흐름으로 자람)
function aceMate(oi){const a=oppOf(oi),c=clubCity(oi);const lvl=3.6+Math.min(5.2,(S.season-1)*1.55+(S.week-1)*.13)+S.lv*.25+((CLUB_STR[c.k]||.4)-.4)*.9,b=a.stats||{spd:5,pow:5,ctl:5,spn:5,men:5,sta:5},m=Object.values(b).reduce((x,y)=>x+y,0)/6;const st={};for(const k in b)st[k]=r1(clamp(b[k]*lvl/m,1,10));return {...a,stats:st,form:0,morale:70,cond:80};}
// 일반 선수를 직접 상대할 때의 난이도: 에이스보다 능력이 낮은 만큼 느리고 실수가 잦음
const rivalTier=(o,a)=>clamp((ovr(o)-ovr(a))*1.3-1.1,-3,0);
const foeOf=(T,i)=>i===1?T.ace:T.mates[i?1:0];
chooseMatch=function(op,ace,tip,oi){const R=rivalMates(oi),AM=aceMate(oi);const ok=S.players.filter(p=>!p.inj);const mem=S.tmo||(S.tmo={});let slot=[null,null,null],gm=S.lastMode||'basic',tac=TM_TAC[mem.tac]?mem.tac:'bal',dir=[0,1,2,3].includes(mem.dir)?mem.dir:1,pickI=1,step=0;const seen=(S.fac.lab||0)>0||S.staff.analyst;S.opt=S.opt||{};
  const foe=i=>i===1?AM:R[i?1:0];
  const auto=()=>{const L=[...ok].sort((a,b)=>ovr(b)-ovr(a));slot=[null,L[0]||null,null];const rest=L.slice(1);if(rest.length>=2){const [u,v]=rest;const s1=singlesEdge(u,R[0])+singlesEdge(v,R[1]),s2=singlesEdge(v,R[0])+singlesEdge(u,R[1]);if(s1>=s2){slot[0]=u;slot[2]=v;}else{slot[0]=v;slot[2]=u;}}else slot[0]=rest[0]||null;};auto();
  try{mixWarm(slot[0]||slot[1]);frontWarm(R[0]);}catch(e){}
  const fixDir=()=>{if(dir<3&&!slot[dir]){const k=[1,0,2].find(i=>slot[i]);dir=k==null?3:k;}};
  const row=i=>{const p=slot[i],o=foe(i);const e=p?edgePct(singlesEdge(p,o,tac)):0;const aff=p?affinity(p,o):null;
      return `<button type="button" class="ord ${pickI===i&&!step?'on':''}" data-s="${i}"><span class="ono">${sgNo(i+1)}</span>
        <span class="oq">${p?pfHTML(p,uniMe()):'<i class="empty">?</i>'}<b>${p?esc(p.name):'기권'}</b></span>
        <span class="omid">${p?(seen?`<b class="${e>=50?'pos':'neg'}">${e}%</b><small>승산</small>`:affPill(aff)):'<b class="neg">0%</b>'}</span>
        <span class="oq r">${i===1?pfHTML(ace,clubUni(oi),'fire'):mateFace(o,oi)}<b>${esc(o.name)}</b></span></button>`;};
  const render=()=>{const usedBy=id=>slot.findIndex(x=>x&&x.id===id);fixDir();
    const hd=`<div class="ohd"><h2 class="h">${esc(op.name)}전</h2><span>${step?'어떻게 싸울까':'누가 나갈까'}</span><i class="on"></i><i class="${step?'on':''}"></i></div>`;
    const A=`<p class="small muted ogu">세 경기 중 두 번 이기면 승리. 칸을 누르고 아래에서 선수를 고름.</p><div class="ords">${row(0)}${row(1)}${row(2)}</div>
      <div class="bench">${S.players.map(p=>{const u=usedBy(p.id);return `<button type="button" class="bn ${u===pickI?'on':''}" data-b="${p.id}" ${p.inj?'disabled':''}>${pfHTML(p,uniMe())}<b>${esc(p.name)}</b><small>${p.inj?'부상':`${ovr(p).toFixed(1)} <em class="cd${p.cond>=70?'g':p.cond>=50?'n':'b'}">${p.cond}</em>`}</small>${u>=0?`<i>${u+1}</i>`:''}</button>`;}).join('')}</div>
      <div class="row oft"><button class="btn ghost" data-close>취소</button><button class="btn ghost" id="oAuto">자동</button><button class="btn gold" id="oNext" style="flex:1" ${slot.some(Boolean)?'':'disabled'}>작전 짜기</button></div>`;
    const seg=(id,n,L)=>`<div class="seg" style="--n:${n}">${L.map(([k,t,d,on,dis])=>`<button data-${id}="${k}" aria-pressed="${!!on}" ${dis?'disabled':''}>${t}${d?`<small>${d}</small>`:''}</button>`).join('')}</div>`;
    const B=`<div class="ofl"><b>직접 칠 경기</b>${seg('d',4,[0,1,2,3].map(i=>[i,i<3?sgNo(i+1):'모두 관전',i<3?(slot[i]?esc(slot[i].name):'기권'):'감독만',dir===i,i<3&&!slot[i]]))}</div>
      <div class="ofl"><b>팀 작전</b>${seg('tac',3,Object.entries(TM_TAC).map(([k,t])=>[k,t.ko,t.d,tac===k]))}</div>
      ${dir<3?`<div class="ofl"><b>조작</b>${seg('m',2,[['basic','베이직','발은 자동, 타이밍과 코스만',gm==='basic'],['adv','어드밴스드','발까지 직접 · 보상 ×1.6',gm==='adv']])}</div>`:''}
      <div class="ofl two"><div><b>한 게임</b>${seg('pt',3,[5,7,11].map(v=>[v,v+'점','',ptsTarget()===v]))}</div>${dir<3?`<div><b>난이도</b>${seg('df',3,Object.entries(DIFF).map(([k,t])=>[k,t.ko,'',diffOf()===t]))}</div>`:''}</div>
      ${dir<3?`<div class="notice small">${dir===1?`<b>${esc(ace.name)}</b> ${tip}${S.staff.analyst?`<br>약점 ${SPIN_KO[ace.weak]} · 서브 습관 ${Object.entries(ace.habit).sort((a,b)=>b[1]-a[1]).slice(0,2).map(([k,v])=>`${SPIN_KO[k]} ${Math.round(v*100)}%`).join(', ')}`:''}`:`<b>${esc(foe(dir).name)}</b> ${STYLES[foe(dir).style].ko} 전형. ${seen?`능력 ${ovr(foe(dir)).toFixed(1)}`:'분석실이 있으면 능력까지 보임'}`}${diffOf().r!==1?`<br>난이도 보상 ×${diffOf().r}`:''}</div>`:'<div class="notice small">세 경기 모두 벤치에서 지휘함. 작전 타임을 언제 쓸지가 승부를 가름. 직접 칠 때보다 경험치가 조금 적음.</div>'}
      <div class="row oft"><button class="btn ghost" id="oBack">이전</button><button class="btn gold" id="go" style="flex:1">출전</button></div>`;
    showModal(`<div class="ordm s${step}" data-nopage>${hd}${step?B:A}</div>`,()=>{const on=(sel,f)=>mbox.querySelectorAll(sel).forEach(b=>b.addEventListener('click',()=>{f(b);sfx('hit');render();}));
      const el=$('#oAuto');if(el)el.onclick=()=>{auto();sfx('hit');render();};const nx=$('#oNext');if(nx)nx.onclick=()=>{step=1;sfx('hit');render();};const bk=$('#oBack');if(bk)bk.onclick=()=>{step=0;render();};
      on('[data-s]',b=>{pickI=+b.dataset.s;});on('[data-b]',b=>{const p=S.players.find(q=>q.id===+b.dataset.b);const u=usedBy(p.id);if(u===pickI){slot[pickI]=null;return;}if(u>=0)slot[u]=slot[pickI];slot[pickI]=p;const n=slot.findIndex(x=>!x);if(n>=0)pickI=n;});
      on('[data-m]',b=>{gm=b.dataset.m;});on('[data-tac]',b=>{tac=b.dataset.tac;});on('[data-d]',b=>{dir=+b.dataset.d;});on('[data-pt]',b=>{S.opt.pts=+b.dataset.pt;});on('[data-df]',b=>{S.opt.diff=b.dataset.df;});
      const go=$('#go');if(go)go.onclick=()=>{mem.tac=tac;mem.dir=dir;S.lastMode=gm;save();modalOnClose=null;closeModal();ensurePlanRun(()=>teamStart(slot,R,oi,tac,gm,dir));};},{nopage:true});};
  render();};
function teamStart(slot,R,oi,tac,gm,dir=1){TM={slot:slot.map(p=>p&&p.id),oi,tac,gm,dir,R:[null,null,null],mates:R,ace:aceMate(oi),week:S.week,first:1};teamNext(0);}
const tmPl=(T,i)=>S.players.find(q=>q.id===T.slot[i])||null;
function teamNext(i){const T=TM;if(!T)return;if(i>2)return teamEnd();const p=tmPl(T,i),o=foeOf(T,i);
  if(!p){T.R[i]={won:false,score:[0,2],games:[],no:1};return teamNext(i+1);}
  const fly=T.first;T.first=0;const nx=[1,2].map(k=>tmPl(T,i+k)).find(Boolean);if(nx)setTimeout(()=>{try{if(TM===T){mixWarm(nx);frontWarm(foeOf(T,T.slot.indexOf(nx.id)));}}catch(e){}},5200);
  if(i===T.dir){T.at=i;const gen=i!==1;startMatch(p.id,T.gm,{ace:gen?rivalAce(o):null,ai:gen?TIER_AI[o.style]:null,tier:gen?rivalTier(o,T.ace):0,no:i+1,noFly:!fly});return;}
  // 승부가 이미 갈렸으면 마지막 경기는 결과만 냄
  if(i===2&&T.R[0].won===T.R[1].won){const r=simSingles(p,o,T.tac);T.R[2]={...r,quick:1};return teamNext(3);}
  watchSingles(i+1,p,o,T.oi,T.tac,r=>{T.R[i]=r;teamNext(i+1);},fly);}
{const _fm=finishMatch;
  teamEnd=function(){const T=TM,m=T.m||M;M=m;const w=T.R.filter(r=>r&&r.won).length,teamWon=w>=2,direct=T.dir<3&&T.slot[T.dir]!=null,mainI=direct?T.dir:[1,0,2].find(i=>T.slot[i]!=null);const main=tmPl(T,mainI);
      if(!direct){m.pl=main;m.ace=foeOf(T,mainI);m.auto=true;m.mode='basic';}
      const mw=T.R[mainI].won,c0=main.cond,g0=m.games.slice();m.won=teamWon;m.games=[w,3-w];T.final=[w,3-w];T.mainI=mainI;
      // 나머지 단식 선수: 경험 · 유대 · 기록
      T.x=[];[0,1,2].forEach(i=>{if(i===mainI)return;const p=tmPl(T,i);if(!p)return;const r=T.R[i];if(r.won){p.w=(p.w||0)+1;p.sw=(p.sw||0)+1;}else{p.l=(p.l||0)+1;p.sl=(p.sl||0)+1;}p.lastPlayed=S.week;p.morale=clamp(p.morale+(r.won?5:-3),0,100);p.cond=Math.max(10,p.cond-Math.round((13+(TM_TAC[T.tac].c||0))*(hasNode(p,'men2')?.7:1)));T.x.push(...(gainExp(p,r.won?26:17)||[]));addBond(p,r.won?2:1);const k=pick(['men','sta','ctl']);addStat(p,k,(r.won?.1:.06)*growAge(p));if(r.won&&p.sw===1&&p.w===1)logP(p,'프로 첫 승');});
      addBond(main,mw?2.5:1);T.done=1;const r=_fm.call(window);
      if(hasNode(main,'men2')&&main.cond<c0)main.cond=Math.min(100,main.cond+Math.round((c0-main.cond)*.3));if(mw!==teamWon){if(teamWon){main.w--;main.sw--;main.l++;main.sl++;}else{main.l--;main.sl--;main.w++;main.sw++;}save();}
      m.games=g0;TM=null;weekFxResult(teamWon);return r;};
  finishMatch=function(){const m=M;if(!m||!TM||TM.done||TM.week!==S.week||m.watch)return _fm.apply(this,arguments);const T=TM;T.m=m;T.R[T.at]={won:m.won,score:m.games.slice(),games:m.log};stopPlay();teamNext(T.at+1);};}
var teamEnd;
// 결과 화면 앞에 단체전 점수표
{const _sm=showModal;showModal=function(html,bind,opt){if(TM&&TM.done&&typeof html==='string'&&/class="big (win|lose)"/.test(html)&&html.includes('WEEK')){try{const T=TM;const nm=i=>{const p=tmPl(T,i);return p?p.name:'기권';};
      const t=`<div class="tmres">${[0,1,2].map(i=>`<div class="${T.R[i].won?'w':'l'} ${i===T.mainI&&T.dir<3?'me':''}"><small>${sgNo(i+1)}</small><b>${esc(nm(i))}</b><span>${T.R[i].score[0]} : ${T.R[i].score[1]}</span><b>${esc(foeOf(T,i).name)}</b><i>${T.R[i].won?'승':'패'}</i></div>`).join('')}</div>`;
      html=html.replace(/(<div class="big (?:win|lose)">[^<]*<\/div>)/,`$1<div class="tmsum">${T.final[0]} : ${T.final[1]}</div>${t}`);if(T.x.length)html=html.replace('<div class="tiny muted">다른 경기',T.x.map(s=>`<div class="lvup">★ ${esc(s)}</div>`).join('')+'<div class="tiny muted">다른 경기');}catch(e){}}
    return _sm.call(this,html,bind,opt);};}
