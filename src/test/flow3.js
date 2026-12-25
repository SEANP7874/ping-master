// 단체전 전체 흐름: 직접 칠 경기를 0,1,2,3(모두 관전)로 바꿔 가며 한 주씩 끝까지
const L=require('./lib');const D=process.argv[2]||'/home/claude/v23/fl/';require('fs').mkdirSync(D,{recursive:true});(async()=>{const {b,p,errs}=await L.start({dpr:2,vp:{width:360,height:780}});const E=(f,a)=>p.evaluate(f,a);const w=t=>p.waitForTimeout(t);let n=0;const s=async t=>{await p.screenshot({path:D+String(n++).padStart(2,'0')+'_'+t+'.png'});};
await L.newGame(p);await L.enter(p);await E(()=>{S.flags.tutDone=1;S.week=3;ensurePlanRun=f=>f();});
for(const d of (process.argv[3]||'0,3').split(',').map(Number)){await E(()=>{S.flags.tutDone=1;S._cardWk=S.week;});await E(()=>document.querySelector('#btnMatch').click());await w(500);await E(()=>{const c=document.querySelector('.cd');if(c){c.click();document.querySelector('#cGo').click();}});await w(700);
 await E(()=>document.querySelector('#oNext').click());await w(200);await E(d=>document.querySelector(`[data-d="${d}"]`).click(),d);await w(200);await s('ord'+d);await E(()=>document.querySelector('#go').click());
 for(let i=0;i<60;i++){await w(700);const st=await E(()=>({m:mode,w:M&&M.watch?M.watch.ph+M.watch.no:null,s:M&&M.state,c:CUT.on,mod:!document.querySelector('#modal').hidden,at:TM&&TM.at,no:M&&M.no}));
   if(st.mod)break;if(st.c){await E(()=>endCut());continue;}
   if(st.w){if(/load|intro/.test(st.w)){continue;}if(!/done|end/.test(st.w)){await w(900);await s('d'+d+'_'+st.w);await E(()=>document.querySelector('#wS').click());}else{const o=await E(()=>{const o=document.querySelector('#wOk');if(o)o.click();return !!o;});}}
   else if(st.m==='match'){await w(1200);await s('d'+d+'_direct'+st.no);await E(()=>{M.games=[2,0];M.log=[[7,4],[7,5]];M.won=true;finishMatch();});}}
 await w(1500);await s('res'+d);console.log(d,JSON.stringify(await E(()=>({r:S.results[S.results.length-1],w:S.week,rec:S.players.map(p=>[p.name,p.w,p.l,p.cond])}))));await E(()=>{modalOnClose=null;closeModal();advanceWeek(()=>{});});await w(900);await E(()=>{modalOnClose=null;closeModal();S.tab='home';renderAll();});await w(500);}
console.log(errs);await b.close();})();
