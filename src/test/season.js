// 시즌 전체를 실제 화면 흐름으로 진행 (단식은 결과 강제) · 모든 창을 눌러 막힘 여부 확인
const L=require('./lib');(async()=>{const {b,p,errs}=await L.start({page:process.argv[2]||'index.html'});const E=(f,a)=>p.evaluate(f,a);const w=t=>p.waitForTimeout(t);await L.newGame(p);await L.enter(p);
await E(()=>{window.__fast=1;window.__w=0;const _ws=watchSingles;watchSingles=function(no,pl,o,oi,tac,done){if(window.__w++%5===0)return _ws.apply(this,arguments);const r=simSingles(pl,o,tac,.1);done(r);};const _sm=startMatch;startMatch=function(id,gm,ox={}){const r=_sm.apply(this,arguments);if(ox.watch)return r;setTimeout(()=>{if(!M)return;const win=Math.random()<.65;M.games=win?[2,1]:[0,2];M.log=win?[[11,5],[8,11],[11,9]]:[[5,11],[7,11]];M.won=win;finishMatch();},300);return r;};});
const seen={};let last='',stuck=0,shots=0;const N=+(process.argv[3]||330);let maxS=1;
for(let i=0;i<N;i++){const o=await E(()=>{if(!S)return {t:'OVER'};const st='S'+S.season+'W'+S.week;if(mode==='match'){if(CUT.on)endCut();if(M&&M.watch){if(M.watch.ph==='done')wDone();else if(M.watch.k>1)wFinish(1);return {t:'watch',st};}return {t:'match',st};}if(!modal.hidden){const h=mbox.innerText.replace(/\s+/g,' ').slice(0,34);const vis=x=>x&&!x.disabled&&x.offsetParent!==null;
   const go=mbox.querySelector('#cGo');if(go&&go.disabled){mbox.querySelector('.cd').click();}
   const opt=mbox.querySelector('.vnopt.wait');if(opt){mbox.querySelector('.vnbox').click();}
   const cand=[...mbox.querySelectorAll('.pgnext,#cGo,#pGo,#oNext,#go,[data-o],[data-close],#evA,.btn,.pick,button')].filter(vis);const pr=x=>x.matches('.pgnext')?0:x.matches('#cGo,#pGo,#oNext,#go')?1:x.matches('[data-o],#evA')?2:x.matches('[data-close]')?3:5;cand.sort((a,b)=>pr(a)-pr(b));
   if(cand[0])cand[0].click();return {t:'M:'+h,st,b:cand[0]&&cand[0].innerText.slice(0,14)};}
   if(!S.wfx||S.wfx.wk!==S.season*100+S.week){document.querySelector('#h1').click();return {t:'cards',st};}if(!planDone()){openPlan();return {t:'plan',st};}
   document.querySelector('#btnMatch').click();return {t:'home',st,b:S.budget,tr:S.trust};});
 const key=(o.t||'').slice(0,22);seen[key]=(seen[key]||0)+1;if(o.t==='home')console.log(o.st,'budget',o.b,'trust',o.tr);if(o.t==='OVER'){console.log('OVER');break;}
 const sg=JSON.stringify(o);if(sg===last&&!/match|watch/.test(o.t)){stuck++;if(stuck===12){console.log('STUCK',sg);await p.screenshot({path:'stuck.png'});break;}}else stuck=0;last=sg;
 if(/AWARDS|결산|SEASON/.test(o.t)&&shots<6){await p.screenshot({path:'z'+(shots++)+'.png'});}
 await w(/match|watch/.test(o.t)?900:o.t.includes('SCHEDULE')||o.t==='plan'?300:260);if(o.t.startsWith('M:월')||/^M:.*빠르게/.test(o.t))await w(300);}
console.log(seen);console.log(JSON.stringify(await E(()=>S&&{s:S.season,w:S.week,p:S.players.map(p=>[p.name,ovr(p).toFixed(1),p.lv,p.bond,p.ep,p.rk,p.skp,p.talent])})));console.log(errs);await b.close();})();
