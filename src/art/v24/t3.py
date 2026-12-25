import openvino as ov,numpy as np,time
c=ov.Core();m=c.read_model('sr6.onnx');m.reshape([1,3,336,208])
x=np.random.rand(1,3,336,208).astype(np.float32)
for cfg in ({},{'INFERENCE_PRECISION_HINT':'bf16'},{'INFERENCE_PRECISION_HINT':'f32'}):
    try:
        q=c.compile_model(m,'CPU',{**cfg,'PERFORMANCE_HINT':'LATENCY','INFERENCE_NUM_THREADS':2});q(x);t=time.time();[q(x) for _ in range(3)];print(cfg,(time.time()-t)/3)
    except Exception as e:print(cfg,str(e)[:200])
