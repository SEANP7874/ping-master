import sys,time;sys.path.insert(0,'/home/claude/w')
import numpy as np,cv2,onnxruntime as ort
from PIL import Image
im=np.array(Image.open('/home/claude/sr/mot_src/neunggeum_front_0.webp').convert('RGBA'));print(im.shape)
fw,fh=230,406;f=im[:fh,3*fw:4*fw];a=f[...,3:]/255.;rgb=(f[...,:3]*a+np.array([120,130,150])*(1-a)).astype(np.uint8)
so=ort.SessionOptions();so.intra_op_num_threads=2
o=[cv2.resize(rgb,None,fx=4,fy=4,interpolation=cv2.INTER_CUBIC)]
for m in ('/home/claude/sr/sr.onnx','/home/claude/v24/sr6.onnx'):
    S=ort.InferenceSession(m,so);t=time.time();r=S.run(None,{'x':rgb.transpose(2,0,1)[None].astype(np.float32)/255})[0][0].transpose(1,2,0);print(m,time.time()-t);o.append(np.clip(r*255,0,255).astype(np.uint8))
Image.fromarray(np.hstack([x[100:1300] for x in o])).save('/tmp/c.jpg',quality=93)
