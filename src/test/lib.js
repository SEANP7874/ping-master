const {chromium}=require('playwright');const fs=require('fs');
exports.start=async(o={})=>{const b=await chromium.launch({args:['--use-gl=swiftshader']});const c=await b.newContext({viewport:o.vp||{width:390,height:844},deviceScaleFactor:o.dpr||2,serviceWorkers:'block',locale:o.locale||'ko-KR',hasTouch:true,isMobile:true});const p=await c.newPage();
 await p.addInitScript(l=>{window.__noTut=1;try{sessionStorage.setItem('pm.op','1');localStorage.setItem('pm.lang',l)}catch(e){}},o.lang||'ko');
 // 실제 게임 글꼴을 로컬 파일로 대신 내려줌 (작업 환경에서는 구글 글꼴 서버에 닿지 않음)
 const FB='/home/claude/fonts/node_modules/@fontsource/';if(fs.existsSync(FB)){const css=[['black-han-sans',['400']],['do-hyeon',['400']],['teko',['500','600']],['noto-sans-kr',['400','500','700','900']],['press-start-2p',['400']]].map(([f,w])=>w.map(x=>fs.readFileSync(FB+f+'/'+x+'.css','utf8').replace(/url\(\.\/files\//g,'url(https://fonts.gstatic.com/'+f+'/files/')).join('')).join('');
  await c.route('https://fonts.googleapis.com/**',r=>r.fulfill({status:200,contentType:'text/css',headers:{'access-control-allow-origin':'*'},body:css}));
  await c.route('https://fonts.gstatic.com/**',r=>{const u=new URL(r.request().url()).pathname.slice(1);const f=FB+u;if(fs.existsSync(f))r.fulfill({status:200,contentType:'font/woff2',headers:{'access-control-allow-origin':'*'},body:fs.readFileSync(f)});else r.abort();});}
 const errs=[];p.on('pageerror',e=>console.log('PAGEERR',e.message,(e.stack||'').split('\n').slice(1,4).join('|')));p.on('pageerror',e=>errs.push(e.message+' '+(e.stack||'').split('\n').slice(1,3).join('|')));
 await p.goto('http://127.0.0.1:8770/'+(o.page||'index.html'));await p.waitForTimeout(2500);return {b,p,errs};};
exports.newGame=async(p)=>{await p.click('#mNew');await p.waitForTimeout(400);await p.click('#selNext');await p.click('#btnNew');await p.waitForTimeout(1000);};
exports.enter=async(p)=>{await p.evaluate(()=>{const r=document.getElementById('rkOk');if(r)r.click();});await p.waitForTimeout(700);await p.evaluate(()=>{if(!document.getElementById('modal').hidden)closeModal();S.flags.tut=1;});await p.waitForTimeout(800);};
