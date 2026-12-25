# 생성 선수 앞모습 머리 매트 (머리카락 + 얼굴 + 목) → img/gen/heads.webp + 메타
import re,json,sys
sys.path.insert(0,'/home/claude/fb')
from fbody import *
P='/home/claude/ping-master/img/pool/'
EYE=json.loads(re.search(r'const GEN_EYE=(\{.*?\});',open('/home/claude/v21/70-mix.js').read()).group(1))
def matte(k):
    im=np.array(Image.open(f'{P}{k}_front.webp').convert('RGBA'));m=np.round(np.array(Image.open(f'{P}{k}_front_m.png').convert('L').resize((im.shape[1],im.shape[0]),Image.NEAREST))/30).astype(int)
    h,w=m.shape;xl,y1,xr,y2,r=EYE[k][0];cx,cy,d=(xl+xr)/2,(y1+y2)/2,xr-xl
    sk=m==6;l,n=ndi.label(sk,E3);yy,xx=np.mgrid[0:h,0:w]
    # 코 부근의 피부 덩어리 = 얼굴 + 목
    j=l[int(cy+d*.45),int(cx)] or l[int(cy+d*.6),int(cx)];face=(l==j)&(yy<cy+d*3.2)
    hair=(m==1)&(yy<cy+d*4.2)
    q=face|hair;q=cl(q,cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(15,15)))
    hole=ndi.binary_fill_holes(q)
    A=im[...,3]>20;ink=(m==0)&A
    q=(hole|(dil(hole,cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(9,9)))&ink))&A&~(m==2)&~((m>2)&(m!=6)&(m!=1))
    q=largest(q)|(hair&A&dil(largest(q),np.ones((25,25),np.uint8)))
    return im,m,q,(cx,cy,d),face
if __name__=='__main__':
    from PIL import ImageDraw
    W=Image.new('RGB',(6*330,2*330),(150,160,180));dr=ImageDraw.Draw(W)
    for t,k in enumerate(EYE):
        im,m,q,(cx,cy,d),f=matte(k);o=im.copy();o[~q,3]=0
        s=330/(d*7.5);X0,Y0=cx-d*3.75,cy-d*3.3;c=Image.fromarray(o).crop((int(X0),int(Y0),int(X0+d*7.5),int(Y0+d*7.5))).resize((330,330),Image.LANCZOS);x,y=t%6*330,t//6*330
        W.paste(c,(x,y),c);dr.text((x+4,y+4),k,fill='yellow')
        for g in np.arange(-1,4,.5):
            Y=y+(3.3+g)*d*s;dr.line((x,Y,x+(12 if g%1 else 24),Y),fill='yellow');dr.text((x+26,Y-5),str(g),fill='white') if g%1==0 else 0
    W.save('/tmp/hd.png')
