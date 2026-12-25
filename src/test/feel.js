// v23 조작 화면 확인: 고리 · 누르고 있기 · 조준 · 강타 · 결과 띠
const L=require('./lib');(async()=>{const {b,p,errs}=await L.start({dpr:2,vp:{width:360,height:780}});const E=(f,a)=>p.evaluate(f,a);const w=t=>p.waitForTimeout(t);await L.newGame(p);await L.enter(p);
await E(()=>{S.flags.tutDone=1;S.week=2;startMatch(S.players[0].id,'basic');});for(let t=0;t<30&&!(await E(()=>M&&M.state==='serve'));t++){await w(300);if(t>8)await p.mouse.click(180,300);}
await w(700);let n=0;const s=async t=>{await p.screenshot({path:(process.argv[2]||'')+`f${n++}_${t}.png`});};
const ev=(sel,t,dx=0)=>E(([sel,t,dx])=>{const b=document.querySelector(sel);const r=b.getBoundingClientRect();b.dispatchEvent(new PointerEvent(t,{bubbles:true,pointerId:7,clientX:r.left+r.width/2+dx,clientY:r.top+r.height/2}));},[sel,t,dx]);
// 상대 공을 직접 만들어 정지 상태로 찍음
const feed=async(o)=>E(o=>{CUT.on=false;M.state='rally';M.rally=3;M.lock=0;if(o.lean!=null)M.o.lean=o.lean;M.ball=makeBall('o',o.type||'drive',.5,o.u||.7,.78,o.sp||1.65,{k:o.k||'top',s:.6},{chance:!!o.chance,pressure:.08});playerPlan(M.ball);if(o.lean!=null)M.o.lean=o.lean;setCtrl('shots');},o);
await feed({k:'top',u:.72});await w(420);await s('ring');
await feed({k:'back',u:.3,lean:1});await w(120);await ev('.cbtn[data-a="cut"]','pointerdown');await w(260);await s('hold');await ev('.cbtn[data-a="cut"]','pointermove',-34);await w(120);await s('aim');
await E(()=>{const q=setInterval(()=>{const b=M.ball;if(!b||b.from!=='o'){clearInterval(q);return;}if(CLOCK>=b.t0+b.dur-.02){clearInterval(q);const el=document.querySelector('.cbtn[data-a="cut"]');el.dispatchEvent(new PointerEvent('pointerup',{bubbles:true,pointerId:7}));}},4);});await w(520);await s('hit');await w(260);await s('fly');await w(500);await s('after');
await E(()=>{M.pc=3;});await feed({k:'top',u:.5,chance:true});await w(300);await s('chance');await E(()=>{const q=setInterval(()=>{const b=M.ball;if(!b||b.from!=='o'){clearInterval(q);return;}if(CLOCK>=b.t0+b.dur-.02){clearInterval(q);onShot('smash',.95,{chg:1,held:true});}},4);});await w(900);await s('smash');await w(300);await s('smash2');await w(500);await s('pt');
await E(()=>{M.score=[2,1];M.state='rally';M.why='late';pointTo('o','');});await w(350);await s('lose');
console.log(errs);await b.close();})();
