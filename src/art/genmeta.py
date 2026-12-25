from prebake import *
m=json.load(open('gen.json'))
for k,v in m.items():
    hd,(hx,hy)=head(k);t=np.where((hd[...,3]>120).sum(1)>8)[0][0];v['hh']=round((hy-t)*.42*TY[k][3]);v['lg']=1 if k in LONG else 0
open('/home/claude/v21/mixmeta.js','w').write('const GEN_META='+json.dumps(m,separators=(',',':'))+';\n');print({k:(v['hh'],v['fw'],v['fh']) for k,v in m.items()})
