// 새 게임부터 1주차 끝까지 폰 화면 순서대로 캡처
const L=require('./lib');const D=process.argv[2]||'/home/claude/v23/tour/';(async()=>{const {b,p,errs}=await L.start({dpr:2,vp:{width:360,height:780}});let n=0;const s=async t=>{await p.screenshot({path:D+String(n++).padStart(2,'0')+'_'+t+'.png'});};const E=(f,a)=>p.evaluate(f,a);const w=t=>p.waitForTimeout(t);
await w(1200);await s('title');await p.click('#mNew');await w(600);await s('city');await p.click('#selNext');await w(500);await s('name');await p.click('#btnNew');await w(1300);await s('rookie');
await L.enter(p);await w(1200);await s('home');
await E(()=>openCards());await w(900);await s('cards');await E(()=>{document.querySelector('.cd').click();});await w(300);await s('cards2');await E(()=>document.querySelector('#cGo').click());await w(700);
await E(()=>openPlan());await w(700);await s('plan');await E(()=>document.querySelector('#pGo').click());await w(1500);await s('tday');await w(5400);await s('plres');await E(()=>closeModal());await w(700);await s('home2');
await E(()=>{const q=S.players[0];initP(q);q.bond=20;q.epw=0;playStory(q,()=>{});});await w(3500);await s('story');await E(()=>document.querySelector('[data-o]').click());await w(2500);await s('story2');await E(()=>closeModal());
await E(()=>rankUp(S.players[1],2,()=>{}));await w(900);await s('rank');await E(()=>closeModal());
for(const t of ['stat','skill','story','info']){await E(t=>{SQ.tab=t;S.tab='squad';renderAll();},t);await w(600);await s('sq_'+t);}
await E(()=>{S.tab='club';renderAll();});await w(700);await s('club');for(const r of ['fac','spon','staff']){await p.evaluate(r=>{ROOM=r;renderClub();},r);await w(600);await s('rm_'+r);}
await E(()=>acceptSponsor(0));await w(700);await s('nego');await E(()=>{modalOnClose=null;closeModal();});
await E(()=>{S.tab='market';renderAll();});await w(600);await s('market');await E(()=>{S.tab='league';renderAll();});await w(600);await s('league');await E(()=>{S.tab='home';renderAll();trainModal();});await w(500);await s('train');await E(()=>{modalOnClose=null;closeModal();document.querySelector('#btnMatch').click();});await w(900);await s('order');
console.log(errs);await b.close();})();
