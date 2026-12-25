from sr6 import *;from PIL import Image;import json,time
mot=json.load(open('/home/claude/w/mot.json'));L=[]
for n,i in (('mapado',0),('jeongmil',22),('neunggeum',34),('gobaram',34)):
    d=mot[n]['front'];im=np.array(Image.open(f'/home/claude/sr/mot_src/{n}_front_{i//50}.webp').convert('RGBA'));q=i%50;f=im[q//10*d['fh']:(q//10+1)*d['fh'],q%10*d['fw']:(q%10+1)*d['fw']]
    t=time.time();o=up(f,2);print(time.time()-t);np.save(f'/tmp/hd_{n}.npy',o);b=o[...,:3]*(o[...,3:]/255.)+np.array([150,160,190])*(1-o[...,3:]/255.);b=b.astype(np.uint8);L.append(cv2.resize(b,(b.shape[1]*800//b.shape[0],800)))
Image.fromarray(np.hstack(L)).save('/tmp/e.jpg',quality=93)
