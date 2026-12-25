// 시즌 결산 창 모아 찍기
const L=require('./lib');const D=process.argv[2];require('fs').mkdirSync(D,{recursive:true});(async()=>{const {b,p,errs}=await L.start({dpr:2,vp:{width:360,height:780}});const E=(f,a)=>p.evaluate(f,a);const w=t=>p.waitForTimeout(t);let n=0;await L.newGame(p);await L.enter(p);
await E(()=>{S.flags.tutDone=1;S.week=14;S.clubs.forEach((c,i)=>{c.w=[10,7,8,5,6,7,4,9][i];c.l=14-c.w;c.pts=c.w*3;c.gw=c.w*2+3;c.gl=c.l*2+1;});S.hist=[20,-10,30];seasonEnd();});
for(let i=0;i<16;i++){await w(900);const o=await E(()=>modal.hidden?null:mbox.innerText.slice(0,40).replace(/\s+/g,' '));if(!o)break;await p.screenshot({path:D+String(n++).padStart(2,'0')+'.png'});await E(()=>{const vis=x=>x&&!x.disabled&&x.offsetParent;const c=[...mbox.querySelectorAll('.pgnext,[data-close],.btn')].filter(vis);c[0]&&c[0].click();});}
console.log(n,errs);await b.close();})();
