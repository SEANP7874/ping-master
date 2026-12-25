const L=require('./lib');(async()=>{const {b,p,errs}=await L.start();const s=n=>p.screenshot({path:'s_'+n+'.png'});
await L.newGame(p);await p.waitForTimeout(1500);await s('rookie');await L.enter(p);
await p.evaluate(()=>document.querySelectorAll('.tabs button')[1].click());await p.waitForTimeout(800);await p.evaluate(()=>{const t=[...document.querySelectorAll('button')].find(b=>b.textContent.trim()===S.players[1].name);t&&t.click();});await p.waitForTimeout(900);await s('tab1');
await p.evaluate(()=>document.querySelectorAll('.tabs button')[3].click());await p.waitForTimeout(1500);await s('tab3');
await p.evaluate(()=>{S.week=2;startMatch(S.players[1].id,'basic')});await p.waitForTimeout(3300);await s('vs');
await p.evaluate(()=>{if(CUT.on)endCut();});await p.waitForTimeout(1500);await s('match');
for(let i=0;i<200;i++){const st=await p.evaluate(()=>{if(CUT.on)endCut();if(M.state==='serve'&&curServer()==='p'&&!M.charging){serveDown();setTimeout(()=>serveUp(),300);}
 if(M.state==='rally'&&M.ball&&M.ball.from==='o'){const b=M.ball;const rem=b.t0+b.dur-CLOCK;if(rem<.06&&!b._h){b._h=1;onShot('drive');return 1;}}return 0;});if(st){await p.waitForTimeout(140);await s('hit');break;}await p.waitForTimeout(20);}
console.log(await p.evaluate(()=>[...MIX.sheets.values()].map(m=>m.ok+':'+m.fw).join()),errs);await b.close();})();
