const {chromium}=require('playwright');
exports.start=async(o={})=>{const b=await chromium.launch({args:['--use-gl=swiftshader']});const c=await b.newContext({viewport:o.vp||{width:390,height:844},deviceScaleFactor:o.dpr||2,serviceWorkers:'block',locale:o.locale||'ko-KR',hasTouch:true,isMobile:true});const p=await c.newPage();
 await p.addInitScript(l=>{window.__noTut=1;try{sessionStorage.setItem('pm.op','1');localStorage.setItem('pm.lang',l)}catch(e){}},o.lang||'ko');
 const errs=[];p.on('pageerror',e=>console.log('PAGEERR',e.message,(e.stack||'').split('\n').slice(1,4).join('|')));p.on('pageerror',e=>errs.push(e.message+' '+(e.stack||'').split('\n').slice(1,3).join('|')));
 await p.goto('http://127.0.0.1:8770/'+(o.page||'index.html'));await p.waitForTimeout(2500);return {b,p,errs};};
exports.newGame=async(p)=>{await p.click('#mNew');await p.waitForTimeout(400);await p.click('#selNext');await p.click('#btnNew');await p.waitForTimeout(1000);};
exports.enter=async(p)=>{await p.evaluate(()=>{const r=document.getElementById('rkOk');if(r)r.click();});await p.waitForTimeout(700);await p.evaluate(()=>{if(!document.getElementById('modal').hidden)closeModal();S.flags.tut=1;});await p.waitForTimeout(800);};
