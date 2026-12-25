const L=require('./lib');(async()=>{const {b,p,errs}=await L.start({dpr:2,vp:{width:360,height:780}});const E=(f,a)=>p.evaluate(f,a);const w=t=>p.waitForTimeout(t);await L.newGame(p);await L.enter(p);await E(()=>{S.flags.tutDone=1;});
const K=await E(()=>GEN_KEYS);const V=['ready','drive','cut','smash','serve','win'];let i=0;
for(const k of K){await E(([k,i])=>{const q=S.players[1];q.look=decoLook(mixLook({pool:k,num:i+3}));q.hand=i%3===2?'L':'R';q.lv=9;q.cond=100;q.inj=0;startMatch(q.id,'basic');},[k,i]);
 for(let t=0;t<40&&!(await E(()=>M&&M.state==='serve'&&[...MIX.sheets.values()].some(m=>m.ok)));t++){await w(400);if(t>14)await p.mouse.click(180,300);}
 await w(500);await E(a=>{setAnim(M.p,a);},V[i%6]);await w(170);await p.screenshot({path:'k'+i+'.png'});await E(()=>{stopPlay();M=null;TM=null;});await w(300);i++;}
console.log(errs);await b.close();})();
