const L=require('./lib');(async()=>{const {b,p,errs}=await L.start();await L.newGame(p);await L.enter(p);
console.log(JSON.stringify(await p.evaluate(()=>{const out={};const cal={};
 // 보정: edge → 승률
 for(const e of [-1.5,-1,-.5,-.25,0,.25,.5,1,1.5]){let w=0;const a={name:'a',stats:{a:5},cond:70,morale:60,form:0},N=3000;const _s=singlesEdge;for(let i=0;i<N;i++){const base=e+rand(-.28,.28);const pp=clamp(.5+base*.055,.3,.7);let x,y,g=0,h=0;while(g<2&&h<2){x=y=0;while(!((x>=11||y>=11)&&Math.abs(x-y)>=2))Math.random()<pp?x++:y++;x>y?g++:h++;}w+=g>h;}cal[e]=[Math.round(w/N*100),edgePct(e)];}
 out.cal=cal;
 // 시즌 진행 시뮬레이션: 자동 일정 + 2회 훈련(보통) 
 const sim=(ace)=>{const res=[];newGame('seoul','t');raiseInit();for(let wk=1;wk<=14;wk++){S.week=wk;S.trainLeft=2;const oi=myMatch().opp,R=rivalMates(oi);S.players.forEach(p=>p.sch=defPlan(p));for(let d=0;d<3;d++)planDay(d);planEnd();
   const L=[...S.players].sort((a,b)=>ovr(b)-ovr(a));for(let t=0;t<2;t++){const p=L[1+t];const k=pick(Object.keys(p.stats));addStat(p,k,.6*growAge(p));p.cond-=10;}
   const s1=simSingles(L[1],R[0],'bal',.1).won,s2=simSingles(L[2],R[1],'bal',.1).won;const o=[s1,s2];L.forEach((p,i)=>{p.cond=clamp(p.cond-(i?13:20)+25,10,100);gainExp(p,25);while(p.pts>0){p.pts--;const k=Object.keys(p.stats).sort((a,b)=>p.stats[a]-p.stats[b])[0];addStat(p,k,.5);}});
   res.push([s1+s2,...S.players.map(p=>ovr(p)),(ovr(R[0])+ovr(R[1]))/2,...S.players.map(p=>p.cond)]);}return res;};
 const A=[];for(let i=0;i<60;i++)A.push(sim());const avg=A[0].map((_,w)=>({w:w+1,any:Math.round(A.filter(r=>r[w][0]>=1).length/60*100),both:Math.round(A.filter(r=>r[w][0]>=2).length/60*100),o:[1,2,3,4,5,6,7].map(k=>+(A.reduce((s,r)=>s+r[w][k],0)/60).toFixed(1)).join(' ')}));out.avg=avg;return out;}),null,0).replace(/\},/g,'},\n'));console.log(errs);await b.close();})();
