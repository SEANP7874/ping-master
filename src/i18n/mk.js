const fs=require('fs'),L=require('./lib');const H=/[가-힣]/;const R='/home/claude/ping-master/';const ko=L.split(fs.readFileSync(R+'index.html','utf8'));
const T=fs.readFileSync('todo.txt','utf8').split('\n===\n'),X=fs.readFileSync('tr.txt','utf8').replace(/\n$/,'').split('\n').map(l=>l.split('|').map(s=>s.replace(/^~/,' ').replace(/~$/,' ')).map(s=>s.replace(/ ~$/,' ')));
const css=fs.readdirSync('/home/claude/v21').filter(f=>f.endsWith('.css')).sort().map(f=>fs.readFileSync('/home/claude/v21/'+f,'utf8')).join('');
const stamp=ko[0].match(/__BUILD="(\d+)"/)[1];const left=new Set();
['en','zh'].forEach((l,li)=>{const D=JSON.parse(fs.readFileSync(l+'.dict.json'));const nw={};T.forEach((k,i)=>nw[k]=X[i][li]);const old=L.split(fs.readFileSync(l+'.old.html','utf8'));let js=ko[1];const ls=L.lits(js);let out='',p=0;
 for(const o of ls){out+=js.slice(p,o.s);p=o.e;let v=o.v;if(H.test(v)){const q=js[o.s-1];if(D.whole[v]!==undefined)v=D.whole[v];else v=v.split(/([<>"])/).map(r=>{if(!H.test(r))return r;let t=D.run[r]!==undefined?D.run[r]:nw[r];if(t===undefined){left.add(r);return r;}if(nw[r]!==undefined&&D.run[r]===undefined&&o.k==='s'&&q==="'")t=t.replace(/'/g,"\\'");return t;}).join('');}out+=v;}
 out+=js.slice(p);const rep=(a,b)=>{if(out.split(a).length!==2)throw a;out=out.replace(a,b);};if(l==='en')rep("const rndName=()=>pick(SURNAMES)+pick(GIVEN);","const rndName=()=>pick(GIVEN)+' '+pick(SURNAMES)[0]+'.';");rep("const LANG='ko';/*LANGTAG*/",`const LANG='${l}';`);
 let h=old[0];const i=h.lastIndexOf('</style>');h=h.slice(0,i)+css+h.slice(i);h=h.replace(/__BUILD="\d+"/,`__BUILD="${stamp}"`);const t=old[2].replace(/sw\.js\?v=\d+/,'sw.js?v='+stamp);if(l==='en')out=out.replace(/maxlength="8"/g,'maxlength="12"');fs.writeFileSync(R+l+'.html',h+out+t);
 try{new (require('vm').Script)(out);}catch(e){console.log(l,'SYNTAX',e.message,e.stack.slice(0,300));}});
console.log('left',[...left]);
