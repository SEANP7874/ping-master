// 생성 선수가 상대일 때 앞모습 동작 확인
const L=require('./lib');(async()=>{const {b,p,errs}=await L.start({dpr:3,vp:{width:360,height:780}});const E=(f,a)=>p.evaluate(f,a);const w=t=>p.waitForTimeout(t);await L.newGame(p);await L.enter(p);await E(()=>{S.flags.tutDone=1;startMatch(S.players[0].id,'basic');const R=rivalMates(M.oi);const o=R[0];M.oDef=rigDef({...o,uni:M.oUni});M.oLook=actorLook(o);});await w(6500);await p.mouse.click(180,300);await w(1800);
let i=0;for(const a of ['idle','fh','bh','cut','smash','win']){for(const d of [60,190,330]){await E(a=>{M.state='hold';setAnim(M.o,a);},a);await w(d);await p.screenshot({path:`rv${i++}.png`,clip:{x:60,y:40,width:240,height:240}});}}
console.log(errs);await b.close();})();
