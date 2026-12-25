# HD 시트가 모두 준비되면: 그림 교체 + 크기 정보 갱신
import re,json,glob,shutil;from PIL import Image
G='/home/claude/v24/';R='/home/claude/ping-master/img/'
p='/home/claude/v21/base.js';s=open(p,encoding='utf8').read();i=s.index('mot:{"hangang"')+4;d=json.JSONDecoder();M,e=d.raw_decode(s[i:]);old=json.load(open('/home/claude/w/mot.json'))
for n in M:
    for v in ('front','back'):
        fs=[f'{G}mot/{n}_{v}_{k}.webp' for k in (0,1)]
        try:ims=[Image.open(f).size for f in fs]
        except FileNotFoundError:print('skip',n,v);continue
        o=old[n][v];W,H=ims[0];fw,fh=W//10,H//5;z=fw/o['fw'];q=M[n][v];q.update(fw=fw,fh=fh,ref=round(o['ref']*z,1),foot=round(o['foot']*z,1),cx=round(o['cx']*z,1));[shutil.copy(f,R+'mot/') for f in fs]
s=s[:i]+json.dumps(M,separators=(',',':'))+s[i+e:];open(p,'w',encoding='utf8').write(s)
t=open(G+'mixmeta_v23.js').read();m=re.search(r'GEN_META=(\{.*\});?',t,re.S);X=json.loads(m[1].rstrip(';\n '))
for k,q in X.items():
    fs=[f'{G}genb/{k}_{j}.webp' for j in range(4)]
    try:W,H=[Image.open(f).size for f in fs][0]
    except FileNotFoundError:print('skip',k);continue
    fw,fh=W//5,H//4;z=fw/q['fw'];q.update(fw=fw,fh=fh,**{a:round(q[a]*z,1) for a in('ref','foot','cx','hh')});q['nb']=[[round(v*z) for v in b] for b in q['nb']];q['hk']=[[round(v*z) for v in b] for b in q['hk']];q['z']=round(z,3);[shutil.copy(f,R+'gen/') for f in fs]
open('/home/claude/v21/mixmeta.js','w').write(t[:m.start(1)]+json.dumps(X,separators=(',',':'))+t[m.end(1):]);print('ok')
