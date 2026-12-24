import re,subprocess,sys
V='/home/claude/v21/';R='/home/claude/ping-master/'
js=open(V+'base.js').read()
assert js.count('const POOL_USE=false;')==1
js=js.replace('const POOL_USE=false;','const POOL_USE=true;')
for a,b in eval(open(V+'patch.py').read()):
    assert js.count(a)==1,(a[:80],js.count(a));js=js.replace(a,b)
import os
mods=[open(V+'mixmeta.js').read()]+[open(V+f).read() for f in sorted(os.listdir(V)) if re.match(r'7\w-.*\.js$',f)]
head=open(V+'head.html').read()
css=''.join(open(V+f).read() for f in sorted(os.listdir(V)) if f.endswith('.css'))
i=head.rindex('</style>');head=head[:i]+css+head[i:]
assert js.rstrip().endswith('') 
open(V+'all.js','w').write(js+'\n'+'\n'.join(mods)+'\n')
r=subprocess.run(['node','-e',"const vm=require('vm');new vm.Script(require('fs').readFileSync('/home/claude/v21/all.js','utf8').replace(/^<script>/,''))"],capture_output=True,text=True)
if r.returncode:print(r.stderr[:900]);sys.exit(1)
open(R+'index.html','w').write(head+open(V+'all.js').read()+open(V+'tail.html').read());print('built',os.path.getsize(R+'index.html'))
