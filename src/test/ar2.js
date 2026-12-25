// 구장 6곳: 광고판 · 관중 · 상대 확인 (직접 경기 화면)
const L=require('./lib');const D=process.argv[2];require('fs').mkdirSync(D,{recursive:true});(async()=>{const {b,p,errs}=await L.start({dpr:2,vp:{width:360,height:780}});const E=(f,a)=>p.evaluate(f,a);const w=t=>p.waitForTimeout(t);await L.newGame(p);await L.enter(p);
for(const k of ['busan','daegu','gwangju','daejeon','incheon','jeju']){await E(k=>{S.flags.tutDone=1;S.week=3;const i=S.clubs.findIndex(c=>CITY[c.city].k===k);const mm={opp:i,home:false,homeIdx:i};myMatch=()=>mm;if(CUT.on)endCut();stopPlay();startMatch(S.players[0].id,'basic',{});endCut();},k);await w(3300);await E(()=>{if(CUT.on)endCut();});await w(1500);await p.screenshot({path:D+k+'.png'});}
console.log(errs);await b.close();})();
