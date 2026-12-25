const L=require('./lib');(async()=>{const {b,p,errs}=await L.start({dpr:2,vp:{width:360,height:780}});const E=(f,a)=>p.evaluate(f,a);const w=t=>p.waitForTimeout(t);await L.newGame(p);await L.enter(p);
await E(()=>{window.__r=avRandom;const o=avRandom;avRandom=()=>{const r=o();r.look=decoLook(mixLook({pool:'m_slim',num:9}));Object.assign(r.look,{ey:3,ck:1,pt:2,gl:1,h2:MIX_HAIR[6],bd:2,hc:MIX_HAIR[1]});return r;};openAvatarEditor({onSave:()=>{}});});await w(5000);await p.screenshot({path:'av0.png'});
for(const [i,t] of ['hair','gear','play','stat'].entries()){await p.click(`#avT [data-t="${t}"]`);await w(500);await p.screenshot({path:`av${i+1}.png`});}
await E(()=>{avRandom=window.__r;});console.log(errs);await b.close();})();
