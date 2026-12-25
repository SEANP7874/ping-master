// 실제 흐름으로 1~N주 진행하며 창이 바뀔 때마다 캡처. node weeks.js <출력폴더> <최대 단계> [html]
const L=require('./lib');const fs=require('fs');const [,,out='/tmp/wk',N='60',pg='index.html']=process.argv;fs.rmSync(out,{recursive:true,force:true});fs.mkdirSync(out,{recursive:true});
(async()=>{const {b,p,errs}=await L.start({dpr:2,vp:{width:360,height:780},page:pg});const E=(f,a)=>p.evaluate(f,a);const w=t=>p.waitForTimeout(t);await L.newGame(p);await L.enter(p);
await E(()=>{const _sm=startMatch;startMatch=function(id,gm){const r=_sm.apply(this,arguments);setTimeout(()=>{if(!M)return;endCut&&CUT.on&&0;const win=Math.random()<.6;M.games=win?[2,1]:[0,2];M.log=win?[[11,5],[8,11],[11,9]]:[[5,11],[7,11]];M.won=win;M.perfects=12;finishMatch();},300);return r;};});
let n=0,last='';const log=[];
for(let i=0;i<+N;i++){await w(900);const o=await E(()=>{if(!S)return {t:'OVER'};if(mode==='match')return {t:'match'};const st='S'+S.season+'W'+S.week;if(!modal.hidden)return {t:'M:'+mbox.innerText.replace(/\s+/g,' ').slice(0,60),st};return {t:'home',st};});
 const key=o.t;if(key!==last&&o.t!=='match'){await p.screenshot({path:`${out}/${String(n).padStart(2,'0')}.png`});log.push(n+' '+(o.st||'')+' '+o.t);n++;}last=key;
 await E(()=>{if(mode==='match')return;const vis=x=>x&&!x.disabled&&x.offsetParent!==null;if(!modal.hidden){const go=mbox.querySelector('#cGo');if(go&&go.disabled){mbox.querySelector('.cd').click();}const opt=mbox.querySelector('.vnopt.wait');if(opt){mbox.querySelector('.vnbox').click();}
   const cand=[...mbox.querySelectorAll('.pgnext,#cGo,#pGo,#go,[data-o],[data-close],#evA,.btn,.pick,button')].filter(vis);const pr=x=>x.matches('.pgnext')?0:x.matches('#cGo,#pGo,#go')?1:x.matches('[data-t]')?1.5:x.matches('[data-o],#evA')?2:x.matches('#cFast')?4:x.matches('[data-close]')?3:5;cand.sort((a,b)=>pr(a)-pr(b));if(cand[0])cand[0].click();return;}
   if(!S.wfx||S.wfx.wk!==S.season*100+S.week){openCards();return;}if(!planDone()){openPlan();return;}document.querySelector('#btnMatch').click();});}
fs.writeFileSync(out+'/log.txt',log.join('\n'));console.log(log.join('\n'));console.log(errs);await b.close();})();
