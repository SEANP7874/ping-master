import openvino as ov,numpy as np,cv2,os
_c={}
_core=ov.Core()
TH=int(os.environ.get('SRT','2'))
def _net(h,w):
    k=(h,w)
    if k not in _c:
        m=_core.read_model('/home/claude/v24/sr6.onnx');m.reshape([1,3,h,w]);_c[k]=_core.compile_model(m,'CPU',{'INFERENCE_PRECISION_HINT':'bf16','PERFORMANCE_HINT':'LATENCY','INFERENCE_NUM_THREADS':TH})
        if len(_c)>4:_c.pop(next(iter(_c)))
    return _c[k]
def raw4(rgb):
    H,W=rgb.shape[:2];h=-(-(H+16)//96)*96;w=-(-(W+16)//64)*64
    p=cv2.copyMakeBorder(rgb,8,h-H-8,8,w-W-8,cv2.BORDER_REPLICATE)
    r=_net(h,w)(p.transpose(2,0,1)[None].astype(np.float32)/255)[0][0].transpose(1,2,0)
    return np.clip(r[32:32+H*4,32:32+W*4]*255+.5,0,255).astype(np.uint8)
def tile4(rgb,T=240,P=12):
    H,W=rgb.shape[:2]
    if H<=T+2*P and W<=T+2*P:return raw4(rgb)
    out=np.zeros((H*4,W*4,3),np.uint8);q=cv2.copyMakeBorder(rgb,P,P+T,P,P+T,cv2.BORDER_REFLECT_101 if min(H,W)>T else cv2.BORDER_REPLICATE)
    for y in range(0,H,T):
        for x in range(0,W,T):
            t=raw4(q[y:y+T+2*P,x:x+T+2*P]);h=min(T,H-y);w=min(T,W-x);out[y*4:(y+h)*4,x*4:(x+w)*4]=t[P*4:(P+h)*4,P*4:(P+w)*4]
    return out
INK=np.array([18,15,26],np.float32)
FAST=False
def up(im,sc,thr=8):
    """RGBA uint8 → sc배 RGBA (선화 · 외곽선을 새로 그리듯 또렷하게)"""
    H,W=im.shape[:2];oh,ow=round(H*sc),round(W*sc);out=np.zeros((oh,ow,4),np.uint8);ys,xs=np.where(im[...,3]>thr)
    if len(ys)==0:return out
    y0,y1,x0,x1=max(0,ys.min()-4),min(H,ys.max()+5),max(0,xs.min()-4),min(W,xs.max()+5);c=im[y0:y1,x0:x1];a=c[...,3:].astype(np.float32)/255
    r=raw4(np.clip(c[...,:3]*a+INK*(1-a),0,255).astype(np.uint8)).astype(np.float32)
    if FAST:A=cv2.GaussianBlur(cv2.resize(c[...,3].astype(np.float32),(r.shape[1],r.shape[0]),interpolation=cv2.INTER_CUBIC),(0,0),2.2);A=np.clip((A-120)*2.6+120,0,255)
    else:A=raw4(np.repeat(c[...,3:],3,2)).astype(np.float32).mean(2);A=np.clip((A-118)*1.7+118,0,255)
    k=4/sc;p=np.dstack([r*(A[...,None]/255),A]).astype(np.float32)
    if k>1.05:p=cv2.GaussianBlur(p,(0,0),k*.30)
    M=np.array([[sc/4,0,x0*sc+sc/8-.5],[0,sc/4,y0*sc+sc/8-.5]],np.float32)
    o=cv2.warpAffine(p,M,(ow,oh),flags=cv2.INTER_LINEAR);oa=np.maximum(o[...,3:],1)/255;o[...,:3]/=oa;o=np.clip(o,0,255).astype(np.uint8);o[o[...,3]<6]=0;return o
