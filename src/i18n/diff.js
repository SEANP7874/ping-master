const fs=require('fs'),L=require('./lib');const blank=(js)=>{const l=L.lits(js);let o='',p=0;for(const x of l){o+=js.slice(p,x.s)+'§';p=x.e;}return o+js.slice(p);};
const a=L.split(fs.readFileSync('index.old.html','utf8'));fs.writeFileSync('a.js',blank(a[1]));fs.writeFileSync('a.h',a[0]);fs.writeFileSync('a.t',a[2]);
for(const l of ['en','zh']){const b=L.split(fs.readFileSync(l+'.old.html','utf8'));fs.writeFileSync(l+'.js',blank(b[1]));fs.writeFileSync(l+'.h',b[0]);fs.writeFileSync(l+'.t',b[2]);}
