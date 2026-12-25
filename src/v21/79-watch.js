/* ================= v23 단식 관전 =================
   · 내가 직접 치지 않는 단식을 실제 코트에서 봄. 승부는 능력 · 상성 · 컨디션 · 작전으로 정해지고, 랠리는 그 결과대로 벌어짐
   · 감독은 작전 타임을 한 번 쓸 수 있음 */
const josa=(w,a,b)=>{if(LANG!=='ko')return w;const c=String(w||'').slice(-1).charCodeAt(0);return w+(c>=0xAC00&&c<=0xD7A3&&(c-0xAC00)%28>0?a:b);};
const RV_LINE={loop:'한 방으로 끝내겠어.',speed:'눈 깜빡하면 끝나 있을걸?',chop:'끝까지 받아 낼 거야.',all:'빈틈은 없어.',trick:'이 공, 읽을 수 있겠어?'};
function rivalAce(o){return {...o,ace:false,rival:1,weak:{loop:'back',speed:'back',chop:'none',all:'side',trick:'top'}[o.style]||'side',habit:HB(.32,.28,.25,.15),line:RV_LINE[o.style]||RV_LINE.all,serve:o.serve||serveOf(o)};}
const WTY={loop:[['drive',.68],['block',.2],['cut',.12]],speed:[['block',.42],['drive',.5],['cut',.08]],chop:[['cut',.72],['block',.13],['drive',.15]],all:[['drive',.48],['block',.28],['cut',.24]],trick:[['block',.45],['cut',.33],['drive',.22]]};
const WSAY={
  p:{smash:['{A} 스매시, 막을 수 없었음','강타! {a} 쪽으로 분위기가 넘어옴'],drive:['{A} 드라이브가 코너에 꽂힘','{a}, 빈 곳을 정확히 찌름','{a}의 회전이 상대를 흔들었음'],net:['{B} 공을 네트에 걸었음','{a}의 압박에 상대 공이 걸림'],out:['{B} 공을 길게 보냈음','{a}가 버티자 상대가 먼저 무너짐']},
  o:{smash:['{B} 스매시로 한 점','강한 공에 뚫렸음'],drive:['{B} 반대쪽 코너를 찔렀음','발이 한 박자 늦었음'],net:['{A} 공을 네트에 걸었음','아깝게 네트'],out:['{A} 공이 살짝 길었음','조금만 짧았다면 들어갔을 공']}};
function wSay(t,c=''){const L=$('#wLog');if(!L)return;L.className='wlog '+c;L.innerHTML=`<b>${esc(t)}</b>`;const W=M&&M.watch;if(W){W.said=W.said||[];W.said.push(t);if(W.said.length>4)W.said.shift();}}
function wLine(side,kind){const W=M.watch,A=WSAY[side][kind]||WSAY[side].drive;const f=s=>s.replace(/\{A\}/g,josa(W.p.name,'이','가')).replace(/\{B\}/g,josa(W.o.name,'이','가')).replace(/\{a\}가/g,josa(W.p.name,'이','가')).replace(/\{a\}/g,W.p.name).replace(/\{b\}/g,W.o.name);let L=A.map(f);const q=L.filter(x=>!(W.said||[]).includes(x));return pick(q.length?q:L);}
function wBanner(t,s,c='w'){const el=$('#ptMsg');el.className='ptmsg '+c;el.innerHTML=`<b>${esc(t)}</b>${s?`<small>${esc(s)}</small>`:''}`;el.hidden=false;void el.offsetWidth;el.classList.add('on');clearTimeout(ptTm);ptTm=setTimeout(()=>{el.classList.remove('on');ptTm=setTimeout(()=>{el.hidden=true;},220);},1300);}
function watchSingles(no,p,o,oi,tac,done,fly){const R=simSingles(p,o,tac);startMatch(p.id,'basic',{ace:o.rival||o.id>=900000?rivalAce(o):o,no,fly,watch:{no,p,o,oi,tac,done,R,gi:0,pi:0,spd:1,sk:0,mom:0,ph:'load'}});}
{const _sc=setCtrl;setCtrl=function(kind){const r=_sc.apply(this,arguments);if(kind==='watch'&&!ctrl.querySelector('.wpan')){ctrl.className='ctrl watch';wPanel();}return r;};}
function wPanel(){ctrl.innerHTML=`<div class="wpan"><div class="wlog" id="wLog" aria-live="polite"></div><div class="wmom"><small>${esc(M.watch.p.name)}</small><span><i id="wMom"></i></span><small>${esc(M.watch.o.name)}</small></div><div class="wbt" id="wBt"></div></div>`;wButtons();}
function wButtons(){const W=M&&M.watch,b=$('#wBt');if(!W||!b)return;
  if(W.ph==='done'){b.className='wbt one';b.innerHTML=`<button class="btn gold" id="wOk">확인</button>`;$('#wOk').onclick=()=>wDone();return;}
  if(W.ph==='ask'){b.className='wbt tm';b.innerHTML=[['a','밀어붙여','공격적으로 나감'],['b','네 리듬대로','호흡을 되찾음'],['c','널 믿는다',`유대 ${Math.round(W.p.bond||0)}`]].map(([k,t,d])=>`<button class="btn" data-t="${k}">${t}<small>${d}</small></button>`).join('');b.querySelectorAll('[data-t]').forEach(x=>x.onclick=()=>wOrder(x.dataset.t));return;}
  b.className='wbt';b.innerHTML=`<button class="btn ${W.want?'on':''}" id="wT" ${W.tmo?'disabled':''}>작전 타임<small>${W.tmo?'사용함':W.want?'이 점수 뒤에':'한 번만'}</small></button><button class="btn ghost" id="wF">${W.spd>1?'보통 속도':'빠르게'}</button><button class="btn ghost" id="wS">결과로</button>`;
  $('#wT').onclick=()=>{if(W.tmo)return;W.want=W.want?0:1;sfx('go');wButtons();};$('#wF').onclick=()=>{W.spd=W.spd>1?1:2.2;sfx('hit');wButtons();};$('#wS').onclick=()=>wFinish(1);}
function wMomUI(){const W=M.watch,e=$('#wMom');if(e)e.style.width=clamp(50+W.mom*7+(M.score[0]-M.score[1])*4+(M.games[0]-M.games[1])*8,8,92)+'%';}
function watchBegin(ox){const W=M.watch;$('#sprow').hidden=true;$('#btnQuit').hidden=true;hint.textContent='';$('#hMode').hidden=false;$('#hMode').textContent=sgNo(W.no);document.documentElement.classList.remove('hinton');M.state='point';W.ph='load';W.until=CLOCK+9e9;wMomUI();frontWarm(W.o.rival||W.o.id>=900000?W.o:M.ace);
  const go=()=>{if(!M||M.watch!==W)return;W.ph='intro';W.until=CLOCK+1.35;wBanner(sgNo(W.no),`${W.p.name} 대 ${W.o.name}`);wSay(`${sgNo(W.no)} 시작. ${josa(W.p.name,'이','가')} 코트에 섰음`);sfx('go');};
  ox.fly?playCut(cutFly(),go):go();}
/* ----- 진행 ----- */
{const _mu=matchUpdate;matchUpdate=function(dt){if(M&&M.watch)return watchUpdate(dt);return _mu.apply(this,arguments);};}
{const _fd=feelDt;feelDt=function(dt){if(mode==='match'&&M&&M.watch){const W=M.watch;let k=W.spd;const b=M.ball;if(W.spd===1&&b&&W.k===W.plan?.L&&!b.err){const rem=(b.t0+b.dur-CLOCK)/b.dur;if(rem<.4)k=W.big?.45:.7;}return Math.min(.05,dt)*k;}return _fd.apply(this,arguments);};}
function watchUpdate(dt){const now=CLOCK,W=M.watch;if(M.hypeT&&now>M.hypeT){M.hype=1;M.hypeT=0;}M.shake=Math.max(0,M.shake-dt);
  for(const ch of [M.p,M.o]){const d=ch.tx-ch.x,sp=(ch.v||50)*dt;ch.x+=Math.abs(d)<=sp?d:Math.sign(d)*sp;const mv=Math.abs(d)>.6;if(mv!==ch.moving){ch.moving=mv;if(ch.anim==='idle'||ch.anim==='run')setAnim(ch,mv?'run':'idle');}}
  const b=M.ball;
  if(W.ph==='rally'){if(!b)return;const tA=b.t0+b.dur;
    if(!b.bounced&&!b.err&&now-b.t0>=b.preT){b.bounced=true;sfx('bounce');M.ripples.push({x:XU(b.uMid,b.vb),y:VY(b.vb),v:b.vb,t0:now,col:trailCol(b)[0]});if(M.ripples.length>4)M.ripples.shift();}
    if(W.nx&&!W.sw&&now>=tA-.1){W.sw=1;setAnim(b.from==='p'?M.o:M.p,W.nx.an);}
    if(now>=tA){if(W.k>=W.plan.L)wPoint();else wHit();}return;}
  if(now<W.until)return;
  if(W.ph==='intro'||W.ph==='point'||W.ph==='tick')wNext();else if(W.ph==='serve')wHit();else if(W.ph==='game')wGame();else if(W.ph==='end'){W.ph='done';wButtons();W.until=now+4;}else if(W.ph==='done')wDone();}
function wNext(){const W=M.watch,seq=W.R.pts[W.gi];if(!seq||W.pi>=seq.length)return wGameEnd();if(W.want&&!W.tmo){W.want=0;return wAsk();}
  const left=seq.length-W.pi;if(W.pi===0||left<=2||W.sk>=2){W.sk=0;wServe();}
  else{W.sk++;const w=seq[W.pi];M.state='point';W.ph='tick';W.until=CLOCK+.42;M.p.tx=M.o.tx=80;wScore(w);if(soundOn)sfx(W.sk%2?'hit':'bounce');}}
function wServe(){const W=M.watch,w=W.R.pts[W.gi][W.pi],s=curServer();M.state='serve';M.ball=null;W.ph='serve';W.until=CLOCK+.8;W.k=0;W.srv=s;
  const win=w?'p':'o',los=w?'o':'p';let h,err=null;if(Math.random()<.66)h=win;else{h=los;err=Math.random()<.6?'net':'out';}let L=2+Math.floor(Math.pow(Math.random(),1.2)*6);if((h===s)!==(L%2===1))L++;
  W.plan={L,err,win};const left=W.R.pts[W.gi].length-W.pi;W.big=!err&&(left===1||Math.abs(W.mom)>=2);
  M.p.v=M.o.v=46;M.p.tx=s==='p'?80-M.fhP*6:80;M.o.tx=80;setAnim(M.p,s==='p'?'sh_'+M.p.sv:'idle');setAnim(M.o,s==='o'?'sh_'+M.o.sv:'idle');wMomUI();}
function wHit(){const W=M.watch,P=W.plan,k=++W.k,from=k===1?W.srv:(M.ball.from==='p'?'o':'p'),near=from==='p',me=near?M.p:M.o,ot=near?M.o:M.p,last=k===P.L,win=last&&!P.err,pre=k===P.L-1&&!P.err&&P.L>2;
  const type=k===1?'serve':W.nx?W.nx.type:'drive';M.state='rally';W.ph='rally';M.rally=k;
  let u1=win?(ot.x<80?rand(.84,.93):rand(.07,.16)):clamp(.5+(Math.random()<.62?(ot.x<80?1:-1):(ot.x<80?-1:1))*rand(.08,.3),.1,.9);const SV=SERVES[me.sv]||SERVES.pendulum;
  const vb=type==='serve'?(near?.24:.76):(near?DEPTH_P:DEPTH_O)[type]*(1+rand(-.08,.08)),spd=(type==='serve'?1.3:SPD[type]*(win?1.1:rand(.92,1.02)))*(pre?.8:1);
  const spin={k:type==='serve'?SV.best:type==='cut'?'back':type==='block'?'none':'top',s:.6,dir:pick([-1,1])};
  M.ball=makeBall(from,type,UX(me.x,near?P_V:O_V),u1,vb,spd,spin,{err:last?P.err:null,chance:pre,pressure:0});M.lastHit=null;
  if(type==='serve'){setAnim(me,'serve');me.at=CLOCK-SERVE_HIT;}else swingFx(from,type,W.nx?W.nx.side:'fh');
  sfx(type==='smash'?'smash':type==='cut'?'cut':'hit');vfxAdd('impact',me.x+(near?M.pdx:0),near?HIT_YP():(TB.cam?VY(O_V):O_FOOT)-Math.round(HIT_H*hkOf(O_V)),type==='smash'?(near?54:30):(near?30:18),.3);if(type==='smash'){M.shake=.18;if(near)zoomPunch(.04,M.p.x,HIT_YP(),.12);}
  const b=M.ball,fh=near?M.fhO:M.fhP,ax=XU(u1,near?O_V:P_V),tgt=clamp(ax-fh*(near?3:5),12,148),av=Math.max(.16,b.dur-.12);
  me.tx=80+(me.x-80)*.3;me.v=34;
  if(P.err&&last){ot.tx=80;ot.v=30;W.nx=null;}
  else if(win){ot.tx=ot.x+(tgt-ot.x)*rand(.34,.55);ot.v=Math.abs(ot.tx-ot.x)/av*1.1+6;W.nx={an:swingAnim('block',(ax-ot.x)*fh>=0?'fh':'bh')};}
  else{ot.tx=tgt;ot.v=Math.max(26,Math.abs(tgt-ot.x)/av*1.2);const nl=k+1===P.L&&!P.err,pr=k+1===P.L-1&&!P.err&&P.L>2;const nt=nl?(b.chance||Math.random()<.45?'smash':'drive'):pr?pick(['block','cut']):weighted(WTY[(near?W.o:W.p).style]||WTY.all),side=(ax-tgt)*fh>=0?'fh':'bh';W.nx={type:nt,side,an:swingAnim(nt,side)};}
  W.sw=0;}
function wScore(w){const W=M.watch;W.pi++;M.score[w?0:1]++;W.mom=w?(W.mom>0?W.mom+1:1):(W.mom<0?W.mom-1:-1);matchHud();wMomUI();}
function wPoint(){const W=M.watch,b=M.ball,w=W.R.pts[W.gi][W.pi],kind=W.plan.err||(b.type==='smash'?'smash':'drive');ghostSet(b);M.ball=null;M.state='point';W.ph='point';W.until=CLOCK+1.05;wScore(w);
  sfx(w?'point':'lose');M.hypeSide=(!!w)===M.home?'home':'away';M.hype=M.hypeSide==='home'?2:1;M.hypeT=CLOCK+1;if(M.hypeSide==='home'&&!W.plan.err)M.waveT=CLOCK;if(!W.plan.err)crowdRoar(W.big?.8:.4);
  if(!W.plan.err&&(W.big||b.type==='smash')){if(w)setAnim(M.p,'idle');else setAnim(M.o,M.ace.style==='chop'?'fist':'roar');}
  const n=Math.abs(W.mom);wSay(n>=3&&n%2===1?(W.mom>0?`${josa(W.p.name,'이','가')} ${n}점 연속, 흐름을 탔음`:`상대가 ${n}점 연속. 끊어 줘야 함`):wLine(w?'p':'o',kind),w?'p':'o');
  if(W.mom<=-3&&!W.tmo){const t=$('#wT');if(t)t.classList.add('pulse');}}
function wGameEnd(){const W=M.watch,[x,y]=M.score,g=x>y?0:1;M.games[g]++;M.log.push([x,y]);matchHud();M.state='point';sfx(g?'lose':'win');wBanner(`${W.gi+1}게임 ${x} : ${y}`,g?'한 게임을 내줌':'한 게임을 가져옴',g?'l':'w');
  if(M.games[g]===2){W.ph='wait';return wFinish(0);}W.ph='game';W.until=CLOCK+1.6;}
function wGame(){const W=M.watch;W.gi++;W.pi=0;W.mom=0;W.sk=0;M.gameNo++;M.score=[0,0];M.p.tx=M.o.tx=80;matchHud();wMomUI();if(M.games[1]===1&&!W.tmo&&!W.want){W.ph='point';W.until=CLOCK+.6;wSay(M.games[0]===1?'마지막 게임. 작전 타임을 아낄 이유가 없음':'작전 타임을 쓸 때임','o');const t=$('#wT');if(t)t.classList.add('pulse');return;}W.ph='point';W.until=CLOCK+.5;}
function wAsk(){const W=M.watch;W.ph='ask';W.until=CLOCK+9e9;M.state='point';M.p.tx=80;setAnim(M.p,'idle');wSay('선수가 벤치를 바라봄. 뭐라고 할까?');sfx('go');wButtons();}
function wOrder(k){const W=M.watch,p=W.p;if(W.ph!=='ask')return;let boost=0,msg='';if(k==='a'){const ok=Math.random()<.5+(p.stats.pow-5)*.04;boost=ok?.55:-.2;msg=ok?'지시가 통했음. 공격이 살아남':'힘이 너무 들어감. 범실이 늘었음';}else if(k==='b'){boost=.24;msg='호흡을 가다듬고 안정을 되찾음';}else{boost=.06+(p.bond||0)*.006;msg=(p.bond||0)>=40?'고개를 끄덕임. 눈빛이 달라졌음':'고개를 끄덕이고 코트로 돌아감';addBond(p,2);}
  W.tmo=1;W.mom=0;const seq=W.R.pts[W.gi].slice(0,W.pi);W.R=simRest(p,W.o,W.tac,boost,M.games.slice(),M.score.slice(),seq);wSay(msg,boost>.1?'p':'o');wButtons();W.ph='point';W.until=CLOCK+1.1;W.ph2=0;wButtons();}
function wFinish(fast){const W=M.watch;if(W.fin)return;W.fin=1;const R=W.R;if(fast){M.games=R.score.slice();M.log=R.games.filter(g=>g[0]+g[1]>0);while(M.log.length<R.games.length)M.log.unshift([0,0]);const L=R.games[R.games.length-1];M.score=L.slice();M.gameNo=R.games.length;M.ball=null;matchHud();}
  R.won=M.games[0]>M.games[1];R.score=M.games.slice();if(!fast)R.games=M.log.slice();M.won=R.won;M.state='point';W.ph='end';W.until=CLOCK+(fast?.5:1.5);M.p.tx=M.o.tx=80;setTimeout(()=>{if(!M||M.watch!==W)return;setAnim(M.p,R.won?'win':'lose');setAnim(M.o,R.won?'lose':'win');sfx(R.won?'win':'lose');crowdRoar(R.won?1:.5);wBanner(R.won?`${sgNo(W.no)} 승리`:`${sgNo(W.no)} 패배`,`${W.p.name} ${R.score[0]} : ${R.score[1]} ${W.o.name}`,R.won?'w hot':'l');wSay(R.won?`${josa(W.p.name,'이','가')} 팀에 한 점을 안김`:`${josa(W.p.name,'은','는')} 고개를 숙임. 다음 경기가 중요해짐`,R.won?'p':'o');},fast?0:900);}
function wDone(){const W=M&&M.watch;if(!W||W.out)return;W.out=1;const r={...W.R};stopPlay();W.done(r);}
