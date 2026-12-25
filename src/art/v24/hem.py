import numpy as np,cv2;from PIL import Image
for k in ('m_big','f_big'):
    for p in range(4):
        fn=f'genb/{k}_{p}.webp';im=np.array(Image.open(fn).convert('RGBA'));H,W=im.shape[:2];fw,fh=W//5,H//4
        for i in range(20):
            f=im[i//5*fh:(i//5+1)*fh,i%5*fw:(i%5+1)*fw];q=cv2.cvtColor(f[...,:3],cv2.COLOR_RGB2HSV);h=q[...,0].astype(int)*2;S=q[...,1]/255.;V=q[...,2].astype(np.float32);on=f[...,3]>60
            g=on&(h>95)&(h<145)&(S>.6);ky=np.zeros((61,5),np.uint8);ky[:31]=1
            nr=cv2.dilate(g.astype(np.uint8),ky,anchor=(2,30))>0
            nr=cv2.dilate(g.astype(np.uint8),cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(41,41)))>0
            b=on&nr&(h>190)&(h<225)&(S>.3)&(V>104)&(np.mgrid[0:fh,0:fw][0]<np.percentile(np.where(g)[0],99.5)+22);s=np.clip(V/205*165,20,170);f[b,0]=0;f[b,2]=0;f[...,1][b]=s[b].astype(np.uint8)
        Image.fromarray(im).save(fn,quality=84,method=4,alpha_quality=88)
im=Image.open('genb/m_big_1.webp');W,H=im.size;fw,fh=W//5,H//4;o=Image.new('RGB',(fw*5,fh),(120,130,160))
for j,i in enumerate((0,5,10,15,16)):
    c=im.crop((i%5*fw,i//5*fh,(i%5+1)*fw,(i//5+1)*fh));o.paste(c,(j*fw,0),c)
o.save('/tmp/a.jpg',quality=90)
