const L=require('./lib');(async()=>{const {b,p,errs}=await L.start({dpr:2,vp:{width:360,height:780}});const E=(f,a)=>p.evaluate(f,a);const w=t=>p.waitForTimeout(t);await L.newGame(p);await L.enter(p);await E(()=>{S.flags.tutDone=1;S.week=9;});
const A=['jeju','gangneung','busan','gwangju','daejeon','incheon'];let i=0;
for(const k of A){await E(([k,i])=>{const q=S.players[i%3];q.cond=100;q.inj=0;q.lv=9;startMatch(q.id,'basic');M.arena=k;try{M.bg=buildArenaB?null:null;}catch(e){}},[k,i]).catch(()=>{});
 for(let t=0;t<30&&!(await E(()=>M&&M.state==='serve'));t++){await w(400);if(t>12)await p.mouse.click(180,300);}
 await E(k=>{M.arena=k;M.bg=buildArenaB(k,M.spon);},k).catch(e=>console.log(String(e).slice(0,120)));await w(2500);await p.screenshot({path:'ar'+i+'.png'});await E(()=>{stopPlay();M=null;TM=null;});await w(300);i++;}
console.log(errs.slice(0,3));await b.close();})();
