/* ================= v21 경영 =================
   · 주간 경영 카드: 매주 세 장 중 하나 · 같은 색 세 장을 모으면 큰 보너스
   · 스폰서 협상: 더 부를수록 금액은 오르고 인내심은 줄어듦
   · 구단 건물: 방을 눌러 들어가는 화면 · 시설 3종 추가 (굿즈샵 · 라운지 · 전력분석실) */
Object.assign(FAC,{shop:{ko:'굿즈샵',desc:l=>l?`굿즈 판매 +${l*25}%`:'굿즈 판매 보너스 없음'},lounge:{ko:'선수 라운지',desc:l=>l?`유대 상승 +${l*20}% · 매주 사기 +${l}`:'유대 보너스 없음'},lab:{ko:'전력분석실',desc:l=>l?`상대 오더별 승산 공개 · 단식 승산 +${l*3}%`:'승산을 볼 수 없음'}});
const CC={op:['운영','#1787c9','예산 +120만'],pr:['홍보','#e0508a','팬 +120'],gr:['육성','#23a566','전원 스킬 포인트 +1'],wn:['승부','#d9861a','신임 +8 · 명성 +3']};
const CARDS={
  save:['op','비용 점검','coin','예산 +40만','전원 사기 -4',()=>{money('bonus',40,'비용 절감');allP(p=>p.morale=clamp(p.morale-4,0,100));}],
  bundle:['op','묶음 티켓','ticket','홈경기 관중 수입 +40%','원정 주간이면 예산 +15만',()=>{if(!myMatch().home)money('bonus',15,'묶음 티켓 예매');return {ticket:1.4};}],
  gear:['op','탁구대 교체','wrench','이번 경기 판정 구간 +6%','예산 -35만',()=>{money('facility',-35,'탁구대 교체');return {win:.06};}],
  stock:['op','굿즈 신상품','cap','굿즈 120개 입고','예산 -20만',()=>{money('merch',-20,'굿즈 신상품');S.merch.stock+=120;}],
  street:['pr','거리 홍보','mega','팬 +35','대가 없음',()=>{S.fans+=35;}],
  tv:['pr','방송 출연','screen','팬 +75','전원 컨디션 -8',()=>{S.fans+=75;allP(p=>p.cond=clamp(p.cond-8,5,100));}],
  sign:['pr','팬 사인회','pen','팬 만족도 +10 · 팬 +15','에이스 컨디션 -8',()=>{S.fanMood=clamp(S.fanMood+10,0,100);S.fans+=15;const a=topP();a.cond=clamp(a.cond-8,5,100);}],
  kids:['pr','어린이 교실','star','팬 +25 · 전원 유대 +2','예산 -10만',()=>{money('other',-10,'어린이 교실');S.fans+=25;allP(p=>addBond(p,2));}],
  camp:['gr','집중 합숙','tent','일정 훈련 성장 +60%','전원 컨디션 -10',()=>{allP(p=>p.cond=clamp(p.cond-10,5,100));return {grow:1.6};}],
  guest:['gr','특별 코치','grad','일정 훈련 성장 +100%','예산 -60만',()=>{money('staff',-60,'특별 코치 초청');return {grow:2};}],
  dinner:['gr','회식','dinner','전원 유대 +5 · 사기 +6','예산 -20만',()=>{money('other',-20,'회식');allP(p=>{addBond(p,5);p.morale=clamp(p.morale+6,0,100);});}],
  off:['gr','단체 휴가','sun','전원 컨디션 +25','일정 훈련 성장 절반',()=>{allP(p=>p.cond=clamp(p.cond+25,0,100));return {grow:.5};}],
  bonus:['wn','승리 수당','coin','이기면 전원 사기 +12','이기면 예산 -30만',()=>({vb:1})],
  allin:['wn','배수의 진','flame','이기면 예산 +80만','지면 이사회 신임 -5',()=>({allin:1})],
  scout:['wn','정보전','search','1 · 3단식 승산 상승','예산 -20만',()=>{money('other',-20,'상대 분석');return {team:.35};}],
  crowd:['wn','원정 응원단','bus','단식 승산 상승 · 팬 +10','예산 -25만',()=>{money('other',-25,'응원단 버스');S.fans+=10;return {team:.25,win:.02};}]};
const allP=f=>S.players.forEach(f);const topP=()=>[...S.players].sort((a,b)=>ovr(b)-ovr(a))[0];
const wkId=()=>S.season*100+S.week;
const weekFx=()=>S&&S.wfx&&S.wfx.wk===wkId()?S.wfx:{};
const cardDone=()=>!!(S.wfx&&S.wfx.wk===wkId());
function drawCards(){if(S.deal&&S.deal.wk===wkId())return S.deal.c;const c=[];const cols=Object.keys(CC).sort(()=>Math.random()-.5);const last=S.lastCard;for(const col of cols.slice(0,3)){const ks=Object.keys(CARDS).filter(k=>CARDS[k][0]===col&&k!==last);c.push(pick(ks));}S.deal={wk:wkId(),c};save();return c;}
function openCards(cb){if(cardDone()){cb&&cb();return;}const cs=drawCards();S.cset=S.cset||{};let sel=null;
  showModal(`<div class="cards" data-nopage><span class="lbl">WEEK ${S.week} MANAGEMENT</span><h2 class="h">이번 주 경영 방침</h2><p class="small muted" style="margin:0">한 장을 고름. 같은 색 세 장을 모으면 보너스를 받음.</p>
    <div class="cgrid">${cs.map((k,i)=>{const C=CARDS[k],c=CC[C[0]];return `<button type="button" class="cd" data-c="${k}" style="--cc:${c[1]};--i:${i}"><span class="cdk">${c[0]}</span>${ic(C[2],'transparent')}<b>${C[1]}</b><span class="g">${C[3]}</span><span class="d">${C[4]}</span></button>`;}).join('')}</div>
    <div class="csets">${Object.entries(CC).map(([k,c])=>`<div style="--cc:${c[1]}"><b>${c[0]}</b><span>${[0,1,2].map(i=>`<i class="${i<(S.cset[k]||0)?'on':''}"></i>`).join('')}</span><small>${c[2]}</small></div>`).join('')}</div>
    <button class="btn gold block" id="cGo" disabled>카드를 고르세요</button><button class="btn ghost block" data-close>나중에</button></div>`,()=>{
    mbox.querySelectorAll('.cd').forEach(b=>b.onclick=()=>{sel=b.dataset.c;sfx('hit');mbox.querySelectorAll('.cd').forEach(x=>x.classList.toggle('on',x===b));const g=$('#cGo');g.disabled=false;g.textContent=`「${CARDS[sel][1]}」 실행`;});
    $('#cGo').onclick=()=>{if(!sel)return;const C=CARDS[sel];const r=C[5]()||{};S.wfx={wk:wkId(),k:sel,...r};S.lastCard=sel;const n=S.cset[C[0]]=(S.cset[C[0]]||0)+1;let msg=`${C[1]}: ${C[3]}`;sfx('coin');
      let set=null;if(n>=3){S.cset[C[0]]=0;set=C[0];if(set==='op')money('bonus',120,'운영 세트 보너스');else if(set==='pr')S.fans+=120;else if(set==='gr')allP(p=>{initP(p);p.skp++;});else{S.trust=clamp(S.trust+8,0,100);S.fame+=3;}}
      save();modalOnClose=null;closeModal();renderAll();if(set){sfx('win');showModal(`<div class="setb" data-nopage style="--cc:${CC[set][1]}"><span class="lbl">SET BONUS</span><div class="big win">${CC[set][0]} 세트 완성</div><b>${CC[set][2]}</b><button class="btn block" data-close>확인</button></div>`,null,{nopage:true,onClose:cb});}else{toast(msg);cb&&cb();}};},{nopage:true});}
function weekFxResult(won){const f=weekFx();if(f.vb&&won){money('other',-30,'승리 수당');allP(p=>p.morale=clamp(p.morale+12,0,100));}if(f.allin){if(won)money('bonus',80,'배수의 진 성공');else S.trust=clamp(S.trust-5,0,100);}save();}
{const _tr=weekFinance;weekFinance=function(m){const f=weekFx();const b=S.fin.inc.ticket||0;const st0=S.merch.sold;const r=_tr.apply(this,arguments);if(f.ticket&&m.home){const add=Math.round(((S.fin.inc.ticket||0)-b)*(f.ticket-1));if(add>0)money('ticket',add,'묶음 티켓 추가 수입');}
    const l=S.fac.shop||0;if(l){const ex=Math.min(S.merch.stock,Math.round((S.merch.sold-st0)*l*.25));if(ex>0){S.merch.stock-=ex;S.merch.sold+=ex;money('merch',ex*1.5,`굿즈샵 추가 판매 ${ex}개`);}}
    if(S.fac.lounge)allP(p=>p.morale=clamp(p.morale+S.fac.lounge,0,100));return r;};}
/* ----- 스폰서 협상 ----- */
acceptSponsor=(_as=>function(i){const o=S.spOffers[i];if(!o||slotUsed(o.slot)>=SLOTS[o.slot].cap)return;const ng=o.ng=o.ng||{base:o.weekly,cur:o.weekly,pat:3,used:{}};const base=ng.base;let cur=ng.cur,pat=ng.pat,say='저희 제안입니다. 좋은 관계가 되면 좋겠네요.',mood='',end=false;const cap=Math.round(base*1.9);
  const tries={fans:['팬이 이만큼 늘었습니다',()=>.45+clamp((S.fans-S.startFans)/S.startFans,0,1)*.35,.14],rec:['성적으로 보답하겠습니다',()=>.35+clamp((S.streak||0)*.08,-.2,.3)+(myRank()<=3?.15:0),.2],push:['두 배는 받아야겠습니다',()=>.22+(S.staff.marketer?.12:0),.38]};const used=ng.used;
  const render=()=>showModal(`<div class="nego" data-nopage><div class="ngbg"></div><div class="ngt"><span class="lbl">NEGOTIATION</span><b>${esc(o.name)} · ${SLOTS[o.slot].ko}</b></div><img class="ngp ${mood}" src="img/staff/sponsor.webp" alt=""><div class="ngsay">${say}</div>
      <div class="ngm"><div><small>주간 후원금</small><b>${cur}만</b><span class="${cur>base?'pos':'muted'}">${cur>base?'+'+(cur-base)+'만':'첫 제안'}</span></div><div><small>인내심</small><b class="ngh">${[0,1,2].map(j=>`<i class="${j<pat?'on':''}"></i>`).join('')}</b><span class="muted">${o.left}시즌 계약</span></div></div>
      ${o.cond?`<div class="tiny muted">추가 조건: ${o.cond.ko} 달성 시 +${o.cond.bonus}만</div>`:''}
      ${end?`<button class="btn block" data-close>확인</button>`:`<div class="ngb">${Object.entries(tries).map(([k,t])=>`<button class="btn ghost" data-n="${k}" ${used[k]||cur>=cap?'disabled':''}>${t[0]}<small>성공 ${Math.round(clamp(t[1](),.05,.9)*100)}% · +${Math.round(t[2]*100)}%</small></button>`).join('')}</div><button class="btn gold block" id="ngOk">${cur}만에 계약</button><button class="btn ghost block" data-close>다음에</button>`}</div>`,()=>{
      mbox.querySelectorAll('[data-n]').forEach(b=>b.onclick=()=>{const t=tries[b.dataset.n];used[b.dataset.n]=1;if(Math.random()<clamp(t[1](),.05,.9)){cur=Math.min(cap,Math.round(cur*(1+t[2]))+1);mood='hap';say=pick(['그 말씀, 설득력이 있네요.','좋습니다. 본사를 설득해 보죠.','감독님 눈빛을 믿어 보겠습니다.']);sfx('coin');}
        else{pat-=b.dataset.n==='push'?2:1;mood='mad';sfx('lose');if(pat<=0){end=true;cur=base;say='이번 이야기는 없던 걸로 하겠습니다.';S.spOffers.splice(i,1);save();render();renderAll();return;}say=pick(['그건 좀 곤란합니다.','예산이 정해져 있어서요.','조금 무리한 말씀이네요.']);}ng.cur=cur;ng.pat=pat;save();render();});
      const ok=$('#ngOk');if(ok)ok.onclick=()=>{o.weekly=cur;delete o.ng;modalOnClose=null;closeModal();_as(i);};},{nopage:true});render();})(acceptSponsor);

/* ----- 구단 건물 ----- */
let ROOM=null,NOPG=false;
const ROOMS=[['board','이사회실','img/scene/board.webp',['BOARD']],['money','재무실','img/ui/bg_home.webp',['KPI','SEASON P&L']],['spon','스폰서 라운지','img/ui/bg_market.webp',['SPONSORS']],['ticket','매표소','img/ui/bg_league.webp',['TICKETING']],['shop','굿즈샵','img/ui/bg_squad.webp',['MERCHANDISE']],['staff','스태프룸','img/ui/bg_club.webp',['STAFF']],['fac','시설 공사','img/arena/training_bg.webp',['FACILITIES']]];
{const _rc=renderClub;renderClub=function(){raiseInit();NOPG=true;let r;try{r=_rc.apply(this,arguments);}finally{NOPG=false;}const el=$('#scr-club');const boxes=[...el.querySelectorAll(':scope>.box')];const of=b=>{const t=(b.querySelector('.lbl')||{}).textContent||'';return ROOMS.find(R=>R[3].some(k=>t.startsWith(k)));};
    const h=el.querySelector(':scope>h2');if(h)h.remove();boxes.forEach(b=>{const R=of(b);b.hidden=!ROOM||!R||R[0]!==ROOM;});
    const info={board:`신임 ${S.trust}`,money:won(S.budget),spon:`${S.sponsors.length}건 · 주 ${sponsorWeekly()}만`,ticket:`${(S.ticket*1000).toLocaleString('ko-KR')}원`,shop:`재고 ${S.merch.stock}개`,staff:`${Object.values(S.staff).filter(Boolean).length}명`,fac:`Lv 합계 ${sum(Object.values(S.fac))}`};const nw={spon:S.spOffers.length,board:S.trust<30,shop:S.merch.stock===0};
    const d=document.createElement('div');d.className='nopg';
    if(!ROOM){const tr=S.trust;d.innerHTML=`<div class="hall"><div class="hallt"><div><span>${CITY[S.city].ko}</span><h2>${esc(S.club.name)}</h2></div><div class="fl"><small>팬</small><b>${fmt(S.fans)}</b></div><div class="fl"><small>명성</small><b>${S.fame}</b></div></div></div>
        <div class="rooms">${ROOMS.map(R=>`<button type="button" class="room r-${R[0]}" data-r="${R[0]}" style="--bg:url(${R[2]})"><b>${R[1]}</b><span>${info[R[0]]}</span>${nw[R[0]]?'<i class="dot"></i>':''}</button>`).join('')}</div>
        <div class="box small"><b>단장 브리핑</b>${briefing().slice(0,2).map(([c,t])=>`<div class="brl ${c}">${esc(t)}</div>`).join('')}</div>`;}
    else{const R=ROOMS.find(x=>x[0]===ROOM);const P={board:'chairman',money:'analyst',spon:'sponsor',ticket:'sponsor',shop:'trainer',staff:'coach',fac:'coach'}[ROOM];const talk={board:tr0(),money:revTotal()>=expTotal()?'이번 시즌은 흑자입니다. 투자할 여유가 있어요.':'지출이 수입보다 많아요. 고정비를 살펴봐 주세요.',spon:S.spOffers.length?`새 제안이 ${S.spOffers.length}건 있습니다. 협상해 보시죠.`:'지금은 들어온 제안이 없네요. 팬이 늘면 달라질 거예요.',ticket:S.ticket>12?'가격이 높아서 팬들 불만이 있어요.':'지금 가격은 적당해 보여요.',shop:S.merch.stock?'연승 중일 때 굿즈가 제일 잘 팔려요!':'재고가 없어요. 홈경기 전에 채워 두면 좋아요!',staff:'좋은 스태프는 선수보다 오래 남는다네.',fac:'시설은 매주 유지비가 드니 순서를 잘 정하게.'}[ROOM];
      d.innerHTML=`<div class="rmh" style="--bg:url(${R[2]})"><button class="btn ghost sm" id="rmBack">◀ 건물</button><h2>${R[1]}</h2><img src="img/staff/${P}.webp" alt=""><p>${talk}</p></div>`;}
    el.prepend(d);d.querySelectorAll('[data-r]').forEach(b=>b.onclick=()=>{ROOM=b.dataset.r;sfx('hit');renderClub();$('#main').scrollTop=0;});const bk=d.querySelector('#rmBack');if(bk)bk.onclick=()=>{ROOM=null;sfx('hit');renderClub();$('#main').scrollTop=0;};
    // 시설은 공사 카드로
    if(ROOM==='fac'){const b=boxes.find(x=>!x.hidden);if(b){b.innerHTML=`<div class="facs">${Object.entries(FAC).map(([k,f])=>{const lv=S.fac[k]||0;return `<div class="fc1">${ic({stand:'stad',train:'racket',med:'med',acad:'grad',shop:'bag',lounge:'sofa',lab:'chart'}[k],{stand:'#1787c9',train:'#e0522c',med:'#1fa566',acad:'#7a4fd0',shop:'#d9861a',lounge:'#c2489a',lab:'#3f6fd8'}[k])}<b>${f.ko}</b><span class="lvb">${[0,1,2].map(i=>`<u class="${i<lv?'on':''}"></u>`).join('')}</span><small>${f.desc(lv)}</small>${lv<3?`<small class="nx">다음: ${f.desc(lv+1)}</small><button class="btn sm" data-fac="${k}" ${S.budget<FAC_COST[lv]?'disabled':''}>${FAC_COST[lv]}만</button>`:'<span class="pill good">최고 단계</span>'}</div>`;}).join('')}</div><div class="tiny muted">시설 레벨 합계 × 4만 = 매주 유지비 (${facMaint()}만)</div>`;b.querySelectorAll('[data-fac]').forEach(x=>x.onclick=()=>upgradeFac(x.dataset.fac));}}
    return r;};}
function tr0(){return S.trust<30?'이대로라면 자리를 지키기 어렵습니다, 감독.':S.trust<60?'성과로 증명해 주시오. 지켜보고 있겠소.':'훌륭하오. 이 구단의 미래가 밝구려.';}
