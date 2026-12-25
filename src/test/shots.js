const L=require('./lib');(async()=>{const {b,p,errs}=await L.start();const s=n=>p.screenshot({path:'s_'+n+'.png'});
await s('title');await p.click('#mNew');await p.waitForTimeout(600);await s('sel');await p.click('#selNext');await p.click('#btnNew');await p.waitForTimeout(1200);await s('rookie');await L.enter(p);await s('home');
const n=await p.locator('.tabs button').count();for(let i=1;i<n;i++){await p.evaluate(i=>document.querySelectorAll('.tabs button')[i].click(),i);await p.waitForTimeout(700);await s('tab'+i);}
await p.evaluate(()=>{S.week=2;startMatch(S.players[1].id,'basic')});await p.waitForTimeout(3000);await s('match');console.log(errs);await b.close();})();
