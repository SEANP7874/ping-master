const fs=require('fs'),L=require('./lib');const H=/[가-힣]/;
for(const l of ['en','zh']){const a=L.lits(L.split(fs.readFileSync('index.old.html','utf8'))[1]),b=L.lits(L.split(fs.readFileSync(l+'.old.html','utf8'))[1]);console.log(l,a.length,b.length);
 const whole={},run={};let bad=0,conf=0;const n=Math.min(a.length,b.length);
 let off=0;const ok=(i,o)=>{let c=0;for(let t=i;t<i+14&&t<a.length;t++){if(H.test(a[t].v))continue;if(!b[t+o]||a[t].v!==b[t+o].v)return false;c++;}return c>0;};
 for(let i=0;i<a.length;i++){if(!H.test(a[i].v)&&(!b[i+off]||a[i].v!==b[i+off].v)){for(const d of [1,2,-1,3,-2])if(ok(i+1,off+d)){off+=d;break;}}if(!b[i+off])continue;b[i]=0||b[i];const B=b[i+off];if(!H.test(a[i].v)){if(a[i].v!==B.v)bad++;continue;}const k=a[i].v;if(whole[k]!==undefined&&whole[k]!==B.v)conf++;(whole[k]=whole[k]??B.v);const ra=k.split(/([<>"])/),rb=B.v.split(/([<>"])/);if(ra.length===rb.length)ra.forEach((x,j)=>{if(H.test(x)&&run[x]===undefined)run[x]=rb[j];});}
 console.log('bad',bad,'conf',conf,'whole',Object.keys(whole).length,'run',Object.keys(run).length);fs.writeFileSync(l+'.dict.json',JSON.stringify({whole,run}));}
