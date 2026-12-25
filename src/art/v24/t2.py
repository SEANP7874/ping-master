import sys;sys.path.insert(0,'/home/claude/w')
from fr import *
import numpy as np
L=[]
R2='/home/claude/sr/mot_src/'
for n in ('mapado','jeongmil','neunggeum','gobaram','baekcut'):
    d=mot[n]['front'];im=Image.open(f'{R2}{n}_front_0.webp').convert('RGBA');im2=Image.open(f'{R2}{n}_front_1.webp').convert('RGBA');print(n,d)
    row=Image.new('RGB',(16*200,350),(120,130,150))
    for j,i in enumerate([0,5,12,16,22,26,34,42,45,48,56,60,66,72,82,94]):
        s=im if i<50 else im2;q=i%50;c=s.crop((q%10*d['fw'],q//10*d['fh'],(q%10+1)*d['fw'],(q//10+1)*d['fh']));c=c.resize((c.width*350//c.height,350));row.paste(c,(j*200,0),c)
    L.append(np.array(row))
Image.fromarray(np.vstack(L)).save('/tmp/d.jpg',quality=85)
