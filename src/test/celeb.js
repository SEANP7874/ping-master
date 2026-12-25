// 득점 다시 보기 창 위치 · 게임 획득/승리 띠 · 주간 보고 확인
const L=require('./lib');(async()=>{const D=process.argv[2];const {b,p,errs}=await L.start({dpr:2,vp:{width:360,height:780}});const E=(f,a)=>p.evaluate(f,a),w=t=>p.waitForTimeout(t);let n=0;const s=async t=>p.screenshot({path:D+String(n++).padStart(2,'0')+'_'+t+'.png'});await L.newGame(p);await L.enter(p);
await E(()=>{S.flags.tutDone=1;S.week=3;startMatch(S.players[0].id,'basic');});for(let t=0;t<30&&!(await E(()=>M&&M.state==='serve'));t++){await w(300);if(t>8)await p.mouse.click(180,300);}
await E(()=>{startCeleb('smash');});await w(1100);await s('replay');await w(2200);
await E(()=>{startCeleb('game');});await w(900);await s('game');await w(2600);await E(()=>{startCeleb('win');});await w(900);await s('win');await w(2500);
await E(()=>{M.pops.length=0;M.rally=9;addPop(M.pops,'10구 랠리!',80,112,'#ff9b3f');});await w(250);await s('rally');console.log(errs);await b.close();})();
