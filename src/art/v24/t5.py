import re,json;from PIL import Image;import numpy as np,sys
import sr6;from sr6 import *
sr6.FAST=True
M=json.loads(re.search(r'GEN_META=(\{.*\});?',open('mixmeta_v23.js').read(),re.S)[1].rstrip(';\n '));L=[]
for k,i in (('m_kid',5),('f_slim',5),('m_average',5),('f_elder',30)):
    m=M[k];im=np.array(Image.open(f'gen_v23/{k}_{i//20}.webp').convert('RGBA'));j=i%20;f=im[j//5*m['fh']:(j//5+1)*m['fh'],j%5*m['fw']:(j%5+1)*m['fw']]
    o=up(f,1.3);a=cv2.resize(f,(o.shape[1],o.shape[0]),interpolation=cv2.INTER_CUBIC)
    for x in (a,o):L.append((x[...,:3]*(x[...,3:]/255.)+np.array([120,130,160])*(1-x[...,3:]/255.)).astype(np.uint8)[60:560,40:440])
Image.fromarray(np.vstack([np.hstack(L[:4]),np.hstack(L[4:])])).save('/tmp/b.jpg',quality=93)
