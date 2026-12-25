import re,numpy as np,onnx
from onnx import helper as h,numpy_helper as nh,TensorProto as T
src=open('/home/claude/sr/mk.py').read().replace("'a.pth'","'/tmp/m6/x4a.pth'").replace("sd.get('params',sd)","sd.get('params_ema',sd.get('params',sd))").split('ks=list(sd)')[0]
exec(src)
N=[];I=[];c=[0]
def conv(x,k):
    I.extend([nh.from_array(sd[k+'.weight'],k+'w'),nh.from_array(sd[k+'.bias'],k+'b')]);o=k+'_o';N.append(h.make_node('Conv',[x,k+'w',k+'b'],[o],kernel_shape=[3,3],pads=[1]*4));return o
def nd(op,i,**a):
    c[0]+=1;o=f'n{c[0]}';N.append(h.make_node(op,i,[o],**a));return o
lr=lambda x:nd('LeakyRelu',[x],alpha=.2)
I.append(nh.from_array(np.array(.2,np.float32),'k2'));I.append(nh.from_array(np.array([1,1,2,2],np.float32),'sc'))
add=lambda a,b:nd('Add',[a,b]);sc=lambda a:nd('Mul',[a,'k2'])
f=conv('x','conv_first');b=f
nb=len({k.split('.')[1] for k in sd if k.startswith('body.')});print(nb)
for i in range(nb):
    r0=b
    for j in (1,2,3):
        p=f'body.{i}.rdb{j}.';x=b;fs=[x]
        for q in range(1,5):fs.append(lr(conv(nd('Concat',fs,axis=1) if q>1 else x,p+f'conv{q}')))
        b=add(sc(conv(nd('Concat',fs,axis=1),p+'conv5')),x)
    b=add(sc(b),r0)
f=add(f,conv(b,'conv_body'))
up=lambda x:nd('Resize',[x,'','sc'],mode='nearest',nearest_mode='floor',coordinate_transformation_mode='asymmetric')
f=lr(conv(up(f),'conv_up1'));f=lr(conv(up(f),'conv_up2'));f=lr(conv(f,'conv_hr'));o=conv(f,'conv_last');N[-1].output[0]='y'
g=h.make_graph(N,'g',[h.make_tensor_value_info('x',T.FLOAT,[1,3,None,None])],[h.make_tensor_value_info('y',T.FLOAT,[1,3,None,None])],I)
m=h.make_model(g,opset_imports=[h.make_opsetid('',13)]);m.ir_version=8;onnx.save(m,'sr6.onnx')
