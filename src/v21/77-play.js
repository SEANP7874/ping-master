/* ================= v23 경기 조작과 손맛 =================
   · 톡 누르기: 타이밍에 맞춰 바로 침 (코스는 자동) · 친 직후 좌우로 튕기면 그쪽으로 보냄
   · 미리 누르고 있기: 힘을 모음 → 좌우로 밀어 코스를 정하고 → 타이밍에 떼면 강타. 끝까지 안 떼면 안전하게 넘기기만 함
   · 상대는 내가 자주 보낸 쪽을 미리 지킴 → 반대쪽이 비면 역동작
   · PERFECT를 이어 가면 공에 불이 붙음 */
const SH={id:null,a:null,el:null,x0:0,dx:0,fired:false,ft:0,hold:false,ht:0,fl:false,u:null,ut:0};
const SHOT_COL={drive:'#ff5b4d',cut:'#3f93ff',block:'#35c06f',smash:'#ffae1f'};
const incoming=()=>{const b=M&&M.ball;return b&&b.from==='o'&&!b.resolved&&!b.err?b:null;};
const shotAim=()=>{const k=Math.abs(SH.dx);return k<9?null:Math.sign(SH.dx)*clamp((k-6)/36,.2,1);};
const buzz=ms=>{try{if(buzzOn&&navigator.vibrate)navigator.vibrate(ms);}catch(e){}};
function shotReset(){SH.id=null;SH.hold=false;SH.fired=false;if(SH.el){SH.el.classList.remove('hold','on','la','ra');SH.el.style.removeProperty('--c');SH.el=null;}}
function shotDown(el,e){const a=el.dataset.a;if(mode!=='match'||!M||M.auto||M.mode!=='basic'||!SHOTS.includes(a))return false;if(CUT.on||M.state!=='rally')return true;
  shotReset();Object.assign(SH,{id:e.pointerId,a,el,x0:e.clientX,dx:0,fl:false,ht:CLOCK});const b=incoming();
  if(b){const dt=CLOCK-(b.t0+b.dur),w=windows();if(dt>=-w.good&&dt<=w.good){SH.fired=true;SH.ft=CLOCK;onShot(a,null,{});return true;}}
  if(CLOCK<M.lock)return true;SH.hold=true;el.classList.add('hold');return true;}
function shotMove(e){if(SH.id==null||e.pointerId!==SH.id)return;SH.dx=e.clientX-SH.x0;if(SH.el){SH.el.classList.toggle('la',SH.hold&&SH.dx<-9);SH.el.classList.toggle('ra',SH.hold&&SH.dx>9);}
  // 친 직후 튕기기: 막 떠난 공의 코스를 바꿈
  if(SH.fired&&!SH.fl&&CLOCK-SH.ft<.2&&Math.abs(SH.dx)>13){const b=M&&M.ball;if(b&&b.from==='p'&&!b.err&&b.auto&&b.t0>=SH.ft-.03){SH.fl=true;const u=clamp(.5+Math.sign(SH.dx)*clamp((Math.abs(SH.dx)-4)/34,.45,1)*.44,.06,.94),d=u-b.u1;b.u1=u;b.uMid+=d*((b.vb-b.v0)/(b.v1-b.v0));b.auto=false;M.cs[M.cs.length-1]=u>.5?1:-1;aiPlan(b);SH.u=u;SH.ut=CLOCK;}}}
const chargeOf=b=>b?clamp((CLOCK-Math.max(SH.ht,b.t0)-.1)/.4,0,1):0;
function shotUp(e){if(SH.id==null||e.pointerId!==SH.id)return false;const was=SH.hold,a=SH.a,aim=shotAim();const b=incoming(),c=chargeOf(b);shotReset();if(!was||mode!=='match'||!M||M.state!=='rally'||!b)return true;
  const dt=CLOCK-(b.t0+b.dur),w=windows();
  if(dt<-w.good){if(dt>-.9){addPop(M.pops,'빠름',80,172,'#aab7e3');M.lock=CLOCK+.1;}return true;}
  onShot(a,aim,{chg:c,held:true});return true;}
// 매 프레임: 준비 자세 · 끝까지 누르고 있으면 안전하게 넘김
function playTick(){if(!M||mode!=='match')return;const b=incoming();
  if(SH.hold){if(M.state!=='rally'||CUT.on){shotReset();}
    else if(b){const c=chargeOf(b);if(SH.el)SH.el.style.setProperty('--c',c.toFixed(2));const w=windows(),dt=CLOCK-(b.t0+b.dur);
      if(!M.p.moving&&dt>-.6){const ax=XU(b.u1,P_V),an=swingAnim(SH.a,(ax-M.p.x)*M.fhP>=0?'fh':'bh');M.p.anim=an;M.p.at=CLOCK-.06;M.p.wind=1;}
      if(c>=1&&!SH.full){SH.full=1;tone&&soundOn&&AC&&tone(880,.06,'triangle',.03,1320);buzz(8);}
      if(dt>=Math.max(.03,w.perf*.92)){const a=SH.a,aim=shotAim();SH.hold=false;SH.fired=true;SH.ft=CLOCK;if(SH.el)SH.el.classList.remove('hold','la','ra');M.p.wind=0;onShot(a,aim,{auto:1,held:true});}}
    else SH.full=0;}
  else{SH.full=0;if(M.p.wind){M.p.wind=0;if(M.state==='rally'&&!(M.ball&&M.ball.from==='p'&&CLOCK-M.ball.t0<.3))setAnim(M.p,'idle');}}}
{const _mu=matchUpdate;matchUpdate=function(dt){const r=_mu.apply(this,arguments);try{playTick();}catch(e){diagLog(e,'play');}return r;};}
{const _ph=playerHit;playerHit=function(type,judge,opts={}){if(M&&M.p)M.p.wind=0;const r=_ph.apply(this,arguments);const lh=M&&M.lastHit;if(lh){const big=lh.type==='smash'||lh.chg>.6;buzz(lh.judge==='P'?(big?34:18):big?16:7);
    if(lh.judge==='P'&&!big)FEEL.stopUntil=Math.max(FEEL.stopUntil,performance.now()+34);if(lh.chg>.6&&lh.type!=='smash'){FEEL.stopUntil=performance.now()+70;M.shake=Math.max(M.shake,.16);FEEL.speedUntil=CLOCK+.32;zoomPunch(.05,M.p.x,HIT_YP(),.12);}
    if(lh.fire&&lh.judge==='P')vfxAdd('shockwave',M.p.x,HIT_YP(),44,.35);}
  return r;};}
/* ----- 받을 자리 표시: 눌러야 할 버튼과 같은 색 고리가 좁아짐 ----- */
function ringFx23(g,b,now){if(!M||M.mode!=='basic'||M.auto){return !!(M&&M.auto);}if(!b||b.from!=='o'||b.err||b.resolved)return true;const rem=b.t0+b.dur-now;if(rem>.95||rem<-.3)return true;const w=windows(),ax=XU(b.u1,P_V),ay=HIT_YP();
  const known=!b.hide,col=known?SHOT_COL[b.chance?'smash':M.rec]||'#ffffff':'#ffffff',R0=8.5;const inP=Math.abs(rem)<=w.perf,inG=Math.abs(rem)<=w.good;const k=clamp(rem/.95,0,1);
  g.save();g.lineJoin='round';
  // 바닥 원판
  g.globalAlpha=.9;g.fillStyle=rgba('#050a22',.42);g.beginPath();g.ellipse(ax,ay,R0+.8,(R0+.8)*.62,0,0,7);g.fill();
  g.globalAlpha=1;g.strokeStyle=inP?'#fff6b0':col;g.lineWidth=inP?2.1:1.5;g.beginPath();g.ellipse(ax,ay,R0,R0*.62,0,0,7);g.stroke();
  g.fillStyle=col;g.globalAlpha=inP?.75:.3;g.beginPath();g.ellipse(ax,ay,R0*.78,R0*.48,0,0,7);g.fill();
  // 좁아지는 고리
  const R=R0+Math.max(0,rem)*42;g.globalAlpha=clamp((1-k)*2.2,0,1);g.strokeStyle='#050a22';g.lineWidth=2.6;g.beginPath();g.ellipse(ax,ay,R,R*.62,0,0,7);g.stroke();g.strokeStyle=inG?'#ffffff':col;g.lineWidth=1.5;g.stroke();
  // 힘 모으는 정도
  if(SH.hold){const c=chargeOf(b);g.globalAlpha=1;g.strokeStyle='#ffd23f';g.lineWidth=2.4;g.lineCap='round';g.beginPath();g.ellipse(ax,ay,R0+3.4,(R0+3.4)*.62,0,-Math.PI/2,-Math.PI/2+Math.PI*2*c);g.stroke();
    if(c>.3){g.globalCompositeOperation='lighter';for(let i=0;i<8;i++){const q=(now*1.7+i/8)%1,a=i*2.4+now*2,rr=(1-q)*18;g.globalAlpha=q*c*.9;g.fillStyle='#ffd98a';g.beginPath();g.arc(M.p.x+M.pdx+M.fhP*9+Math.cos(a)*rr,ay+Math.sin(a)*rr*.8,.9,0,7);g.fill();}g.globalCompositeOperation='source-over';}}
  if(known&&!SH.hold){const t=SHOT_KO[b.chance?'smash':M.rec]||'';g.globalAlpha=1;g.font=`6.4px ${FONT_D}`;g.textAlign='center';g.textBaseline='middle';g.lineWidth=2;g.strokeStyle='#050a22';g.strokeText(t,ax,ay+R0*.62+5.2);g.fillStyle='#ffffff';g.fillText(t,ax,ay+R0*.62+5.2);}
  g.restore();return true;}
/* ----- 조준점: 상대 코트에 떨어질 곳 ----- */
function aimFx23(g,now){if(!M||M.mode!=='basic'||M.auto)return;let u=null,al=1,live=false;const b=incoming();
  if(SH.hold&&(b||M.ball)){const a=shotAim();live=true;if(a!=null)u=.5+a*.44;}
  else if(SH.u!=null&&now-SH.ut<.45){u=SH.u;al=1-(now-SH.ut)/.45;}
  if(live&&u==null){ // 아직 밀지 않음: 좌우로 밀 수 있다는 안내
    const v=.24;g.save();g.globalAlpha=.55+.25*Math.sin(now*8);g.fillStyle='#ffffff';for(const d of [-1,1]){const x=XU(.5+d*.3,v),y=VY(v);g.beginPath();g.moveTo(x+d*5,y);g.lineTo(x-d*1.5,y-3.2);g.lineTo(x-d*1.5,y+3.2);g.closePath();g.fill();}g.restore();return;}
  if(u==null)return;const v=SH.a?DEPTH_P[SH.a]||.26:.26,x=XU(u,v),y=VY(v);const ox=UX(M.o.x,O_V);const far=Math.abs(u-ox),open=far>.3;const col=open?'#6dff9a':far>.17?'#ffe27a':'#ff8a7a';
  g.save();g.globalAlpha=al;const p=1+Math.sin(now*12)*.08;const w=9*p;const gr=g.createRadialGradient(x,y,0,x,y,w);gr.addColorStop(0,rgba(col,.75));gr.addColorStop(1,rgba(col,0));g.save();g.translate(x,y);g.scale(1,.45);g.translate(-x,-y);g.fillStyle=gr;g.beginPath();g.arc(x,y,w,0,7);g.fill();g.strokeStyle='#ffffff';g.lineWidth=1.1;g.beginPath();g.arc(x,y,w*.62,0,7);g.stroke();g.restore();
  g.strokeStyle='#ffffff';g.lineWidth=.8;g.beginPath();g.moveTo(x-w*.95,y);g.lineTo(x-w*.4,y);g.moveTo(x+w*.4,y);g.lineTo(x+w*.95,y);g.stroke();
  if(open){g.font=`5.6px ${FONT_D}`;g.textAlign='center';g.lineWidth=1.8;g.strokeStyle='#050a22';g.strokeText('빈 곳',x,y-5);g.fillStyle='#b9ffcf';g.fillText('빈 곳',x,y-5);}
  g.restore();}
/* ----- 승부가 난 뒤에도 공이 날아가거나 네트에 떨어짐 ----- */
function ghostSet(b){if(!b)return;b.gone=true;M.ghost={b,t:CLOCK,net:b.err==='net'};}
function ghostFx23(g,now,near){const G=M&&M.ghost;if(!G)return;const a=now-G.t;if(a>.75){M.ghost=null;return;}const b=G.b;let p=ballPos(b,now);
  if(G.net){if(near===(b.from==='o'?0:1))return;const p0=ballPos(b,b.t0+b.dur);const dir=b.from==='p'?1:-1;const h=Math.max(0,p0.h*(1-a*3.4))+Math.abs(Math.sin(a*14))*2.2*Math.max(0,1-a*2);const v=.5+dir*(.03+a*.05);drawBall(g,XU(p0.u,v),VY(v),h,true,null,now,false,v);return;}
  const isNear=p.v>=.55?1:0;if(isNear!==near)return;g.save();g.globalAlpha=clamp((.75-a)*3,0,1);const drop=b.from==='p'?a*34:a*20;drawTrail(g,b,now);drawBall(g,p.x,p.y+drop*.2,Math.max(0,p.h-drop*.4),false,null,now,false,clamp(p.v,-.6,1.9));g.restore();}
/* ----- 득점 · 실점 이유 ----- */
const WHY_W={smash:['스매시 결정타!','못 따라가는 속도'],ace:['서브 에이스!','건드리지도 못함'],wrong:['역동작!','지키던 쪽의 반대로 꽂음'],corner:['코너 공략!','구석으로 빠짐'],speed:['꿰뚫었음!','발이 못 따라옴'],drop:['드롭 성공!','네트 앞에 떨어짐'],sp:['필살기 적중!',''],serve:['서브로 흔들었음','리시브 범실'],weak:['약점 공략!','싫어하는 회전'],run:['몰아붙여 범실 유도','뛰다가 놓침'],force:['강한 공에 범실','회전과 힘에 밀림'],miss:['상대 범실','']};
const WHY_L={late:['놓쳤음','고리가 겹칠 때 누를 것'],push:['힘에 밀림','PERFECT로 받으면 안전함'],aim:['코스가 벗어남','구석을 노릴 땐 PERFECT로'],serveErr:['서브 실수','노란 칸에서 뗄 것'],far:['발이 닿지 않음','미리 움직일 것']};
let ptTm=0;function ptBanner(w,label){const el=$('#ptMsg');if(!el)return;const why=M.why;M.why='';M.pops=(M.pops||[]).filter(q=>q.y<135);let T=w==='p'?WHY_W[why]:WHY_L[why];if(!T&&w==='o'&&why==='spin'){const b=M.ball;const inc=M.lastInc;T=['회전을 잘못 읽음',inc?`${SPIN_KO[inc.k]}엔 ${SHOT_KO[inc.rec]}`:''];}
  if(!T)T=[w==='p'?'득점':'실점',''];const net=label?{'NET!':'네트','OUT!':'아웃','SIDE OUT!':'옆으로 아웃'}[label]||label:'';if(M.auto)T=[T[0],net];
  el.className='ptmsg '+(w==='p'?'w':'l')+(w==='p'&&['smash','wrong','corner','ace','drop','sp','speed'].includes(why)?' hot':'');el.innerHTML=`<b>${esc(T[0])}</b>${T[1]||net?`<small>${esc(T[1]||net)}</small>`:''}`;el.hidden=false;void el.offsetWidth;el.classList.add('on');clearTimeout(ptTm);ptTm=setTimeout(()=>{el.classList.remove('on');ptTm=setTimeout(()=>{el.hidden=true;},220);},1050);
  if(w==='p')buzz([12,30,18]);}
{const _os=onShot;onShot=function(type){if(M&&M.ball)M.lastInc={k:M.ball.chance?'chance':M.ball.spin.k,rec:M.ball.chance?'smash':M.rec};return _os.apply(this,arguments);};}
{const e=document.createElement('div');e.id='ptMsg';e.className='ptmsg';e.hidden=true;e.setAttribute('aria-live','polite');$('#play').appendChild(e);}
/* ----- 결정구 슬로 모션: 상대가 못 닿을 공이면 끝에서 시간이 느려짐 ----- */
{const _fd=feelDt;feelDt=function(dt){let r=_fd.apply(this,arguments);if(r&&mode==='match'&&M&&M.state==='rally'&&!M.fast){const b=M.ball;if(b&&b.from==='p'&&!b.err&&b.load>1.12&&(b.type==='smash'||b.wrong||b.chg>.5||b.fire||b.sp)){const rem=(b.t0+b.dur-CLOCK)/b.dur;if(rem<.42){if(!b.sl){b.sl=1;zoomPunch(.09,XU(b.u1,O_V),VY(O_V)-18,.42);}r*=.42;}}}return r;};}
/* ----- 판정 글자는 한 줄만 남김 ----- */
{const _ap=addPop;addPop=function(list,txt,x,y){if(y===172||y===156||y===166||y===150)for(let i=list.length-1;i>=0;i--)if(list[i].y===y)list.splice(i,1);return _ap.apply(this,arguments);};}
{const _op=openPlay;openPlay=function(){shotReset();SH.u=null;const e=$('#ptMsg');if(e)e.hidden=true;return _op.apply(this,arguments);};}
