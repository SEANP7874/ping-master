const L=require('./lib');(async()=>{const {b,p,errs}=await L.start({page:process.argv[2]||'index.html',lang:process.argv[3]||'ko'});const s=n=>p.screenshot({path:(process.argv[3]||'v')+'_'+n+'.png'});const E=(f,a)=>p.evaluate(f,a);const w=t=>p.waitForTimeout(t);
await s('title');await L.newGame(p);await s('rookie');await L.enter(p);await w(1500);await s('home');
await E(()=>openCards());await w(900);await s('cards');await E(()=>{document.querySelector('.cd').click();});await w(200);await E(()=>document.querySelector('#cGo').click());await w(500);
await E(()=>openPlan());await w(500);await s('plan');await E(()=>document.querySelector('#pGo').click());await w(1200);await s('tday');await w(5400);await s('plres');await E(()=>closeModal());await w(600);await s('home2');
await E(()=>{const q=S.players[0];initP(q);q.bond=20;q.epw=0;playStory(q,()=>{});});await w(3500);await s('story');await E(()=>document.querySelector('[data-o]').click());await w(2500);await s('story2');await E(()=>closeModal());
await E(()=>rankUp(S.players[1],2,()=>{}));await w(900);await s('rank');await E(()=>closeModal());
for(const t of ['stat','skill','story','info']){await E(t=>{SQ.tab=t;S.tab='squad';renderAll();},t);await w(500);await s('sq_'+t);}
await E(()=>{S.tab='club';renderAll();});await w(600);await s('club');for(const r of ['fac','spon','staff']){await E(()=>0);await p.evaluate(r=>{ROOM=r;renderClub();},r);await w(500);await s('rm_'+r);}
await E(()=>acceptSponsor(0));await w(600);await s('nego');await E(()=>{modalOnClose=null;closeModal();});
await E(()=>{S.tab='market';renderAll();});await w(500);await s('market');await E(()=>{S.tab='league';renderAll();});await w(500);await s('league');await E(()=>{S.tab='home';renderAll();trainModal();});await w(400);await s('train');await E(()=>{modalOnClose=null;closeModal();document.querySelector('#btnMatch').click();});await w(800);await s('order');
await E(()=>openAvatarEditor({player:S.players[1],statsLocked:true,onSave(){}}));await w(1200);await s('av');await E(()=>closeModal());
console.log(errs);await b.close();})();
