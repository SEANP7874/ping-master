import numpy as np,onnxruntime as ort,cv2
from PIL import Image
so=ort.SessionOptions();so.intra_op_num_threads=2;S=ort.InferenceSession('/home/claude/sr/sr.onnx',so)
def up4(a):  # a: HxWx3 uint8
    H,W=a.shape[:2];out=np.zeros((H*4,W*4,3),np.uint8);T=256;P=12;q=np.pad(a,((P,P),(P,P),(0,0)),'reflect')
    for y in range(0,H,T):
        for x in range(0,W,T):
            t=q[y:y+T+2*P,x:x+T+2*P].transpose(2,0,1)[None].astype(np.float32)/255;r=S.run(None,{'x':t})[0][0].transpose(1,2,0);r=np.clip(r*255+.5,0,255).astype(np.uint8)
            h=min(T,H-y);w=min(T,W-x);out[y*4:(y+h)*4,x*4:(x+w)*4]=r[P*4:(P+h)*4,P*4:(P+w)*4]
    return out
