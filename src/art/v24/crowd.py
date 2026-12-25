from heads2 import *
import cairocffi as C,math,os
CW,CH,K=150,180,3
INK=(.055,.045,.10);GREEN=(0,.62,0);TRIM=(.62,0,.62)
SK={0:(1,.83,.71),1:(.94,.74,.6),2:(.86,.63,.46),3:(.73,.49,.32),4:(.53,.33,.21)}
SM={0:None,1:(.97,.9,.85),2:(.9,.77,.64),3:(.77,.6,.45),4:(.56,.39,.28)}
W1=(1,1,1)
def rgb(h):h=h.lstrip('#');return tuple(int(h[i:i+2],16)/255 for i in (0,2,4))
class G:
    def __init__(s,w,h,k):
        s.k=k;s.sf=C.ImageSurface(C.FORMAT_ARGB32,w*k,h*k);s.c=C.Context(s.sf);s.c.scale(k,k);s.c.set_line_join(C.LINE_JOIN_ROUND);s.c.set_line_cap(C.LINE_CAP_ROUND)
    def arr(s):
        s.sf.flush();a=np.frombuffer(s.sf.get_data(),np.uint8).reshape(s.sf.get_height(),s.sf.get_stride()//4,4).astype(np.float32);al=a[...,3:];o=np.zeros_like(a);o[...,:3]=a[...,2::-1]*255/np.maximum(al,1);o[...,3]=a[...,3];return np.clip(o,0,255).astype(np.uint8)
    def put(s,im,x,y,sc):
        h,w=im.shape[:2];p=im.astype(np.float32);p[...,:3]*=p[...,3:]/255;b=np.zeros((h,w,4),np.uint8);b[...,:3]=p[...,2::-1];b[...,3]=im[...,3];b=np.ascontiguousarray(b);sf=C.ImageSurface.create_for_data(bytearray(b.tobytes()),C.FORMAT_ARGB32,w,h,w*4);c=s.c;c.save();c.translate(x,y);c.scale(sc,sc);c.set_source_surface(sf,0,0);c.get_source().set_filter(C.FILTER_BEST);c.paint();c.restore()
    def path(s,p,close=True):
        c=s.c;c.new_path()
        for q in p:
            if len(q)==2:(c.line_to if c.has_current_point() else c.move_to)(*q)
            else:c.curve_to(*q)
        if close:c.close_path()
    def fs(s,col,lw=2.1,ink=INK,a=1):
        c=s.c;c.set_source_rgba(*col,a);c.fill_preserve()
        if lw:c.set_source_rgb(*ink);c.set_line_width(lw);c.stroke()
        else:c.new_path()
    def ell(s,x,y,rx,ry,rot=0):
        c=s.c;c.new_path();c.save();c.translate(x,y);c.rotate(rot);c.scale(rx,ry);c.arc(0,0,1,0,2*math.pi);c.restore()
    def line(s,p,col,lw):
        s.path(p,False);s.c.set_source_rgb(*col);s.c.set_line_width(lw);s.c.stroke()
    def rr(s,x,y,w,h,r):
        c=s.c;c.new_path();c.arc(x+w-r,y+r,r,-math.pi/2,0);c.arc(x+w-r,y+h-r,r,0,math.pi/2);c.arc(x+r,y+h-r,r,math.pi/2,math.pi);c.arc(x+r,y+r,r,math.pi,1.5*math.pi);c.close_path()
def face(o,E,hm,ex,gl):
    """표정 다시 그리기 (512 공간)"""
    d=E[2]-E[0];cx,cy=(E[0]+E[2])/2,(E[1]+E[3])/2;an=math.atan2(E[3]-E[1],d)
    q=o[int(cy+d*.5):int(cy+d*.62),int(cx-d*.55):int(cx+d*.35)].reshape(-1,4);q=q[q[:,3]>200][:,:3];sk=np.median(q,0) if len(q) else np.array([240,190,160.]);lt=np.clip(sk,0,255)
    m=np.zeros((512,512),np.uint8);R=lambda x,y:(cx+x*d*math.cos(an)-y*d*math.sin(an),cy+x*d*math.sin(an)+y*d*math.cos(an))
    def e(x,y,rx,ry):a,b=R(x,y);cv2.ellipse(m,(int(a),int(b)),(int(rx*d),int(ry*d)),math.degrees(an),0,360,255,-1)
    e(.02,.93,.40,.21)
    if not gl:
        for sx in(-.5,.5):
            e(sx,-.33,.40,.17)
            if ex in('joy',):e(sx,0,.37,.25)
    w=(cv2.GaussianBlur(m,(0,0),d*.035)/255.)[...,None]*(~dil(hm,3))[...,None]*(o[...,3:]>200);o=o.copy();o[...,:3]=(o[...,:3]*(1-w)+lt*w).astype(np.uint8)
    g=G(512,512,1);c=g.c;c.translate(cx,cy);c.rotate(an);c.scale(d,d);B=.075
    dark=tuple(np.clip(sk*.32,0,255)/255)
    if not gl:
        for sx in(-1,1):
            y={'joy':-.47,'smile':-.40,'sad':-.36}[ex];t={'joy':.02,'smile':.03,'sad':-.10}[ex]
            g.path([(sx*.27,y+(-t if ex=='sad' else .02)),(sx*.42,y-.12,sx*.62,y-.10,sx*.80,y+(.10 if ex!='sad' else .13))],False)
            if ex=='sad':g.path([(sx*.27,y-.10),(sx*.45,y-.10,sx*.62,y-.02,sx*.80,y+.08)],False)
            c.set_source_rgb(*dark);c.set_line_width(B*1.05);c.stroke()
            if ex=='joy':
                g.path([(sx*.5-.24,.08),(sx*.5-.13,-.16,sx*.5+.13,-.16,sx*.5+.24,.08)],False);c.set_source_rgb(*INK);c.set_line_width(.095);c.stroke()
    if ex=='joy':
        g.path([(-.30,.80),(-.1,.85,.14,.85,.34,.80),(.32,1.16,-.26,1.16,-.30,.80)]);c.set_source_rgb(.42,.07,.1);c.fill_preserve();c.save();c.clip_preserve();c.new_path();g.ell(.02,1.12,.17,.11);c.set_source_rgb(.95,.45,.45);c.fill();c.rectangle(-.4,.7,.9,.165);c.set_source_rgb(1,1,1);c.fill();c.restore()
        g.path([(-.30,.80),(-.1,.85,.14,.85,.34,.80),(.32,1.16,-.26,1.16,-.30,.80)]);c.set_source_rgb(*INK);c.set_line_width(.05);c.stroke()
        for sx in(-1,1):g.ell(sx*.62,.42,.15,.08);c.set_source_rgba(1,.35,.35,.35);c.fill()
    elif ex=='smile':
        g.path([(-.20,.88),(-.06,1.0,.12,1.0,.26,.86)],False);c.set_source_rgb(*dark);c.set_line_width(.055);c.stroke()
    else:
        g.path([(-.16,1.0),(-.05,.88,.10,.88,.20,1.0)],False);c.set_source_rgb(*dark);c.set_line_width(.06);c.stroke()
        g.path([(.86,-.35),(.98,-.12,1.02,-.02,.88,.0),(.74,-.02,.78,-.14,.86,-.35)]);g.fs((.6,.86,1),.035)
    a=g.arr();w=a[...,3:].astype(np.float32)/255;o[...,:3]=(o[...,:3]*(1-w)+a[...,:3]*w).astype(np.uint8);return o
def star(g,x,y,r,col,lw=1.4,n=5):
    g.path([(x+math.cos(-math.pi/2+i*math.pi/n)*(r if i%2==0 else r*.46),y+math.sin(-math.pi/2+i*math.pi/n)*(r if i%2==0 else r*.46)) for i in range(2*n)]);g.fs(col,lw)
def hand(g,x,y,sk,up=1,open_=False):
    if open_:
        for a in(-.9,-.45,0,.45):g.line([(x,y),(x+math.sin(a)*9,y-up*math.cos(a)*9)],INK,5.2)
        for a in(-.9,-.45,0,.45):g.line([(x,y),(x+math.sin(a)*8.6,y-up*math.cos(a)*8.6)],sk,2.9)
    g.ell(x,y,6.4,6.4);g.fs(sk,2)
    if not open_:
        for i in(-2.6,0,2.6):g.line([(x+i,y-up*5),(x+i,y-up*1.2)],INK,.9)
def arm(g,sx,sy,hx,hy,sk,sl,long,bend,open_=False,cuff=None):
    mx,my=(sx+hx)/2+bend,(sy+hy)/2+4;P=[(sx,sy),(mx*.6+sx*.4,my*.6+sy*.4,mx*.6+hx*.4,my*.6+hy*.4,hx,hy)]
    g.line(P,INK,15.5);g.line(P,sl if long else sk,11.6)
    sd=tuple(v*.82 for v in(sl if long else sk));P2=[(sx+1.5,sy+3),(mx*.6+sx*.4+2,my*.6+sy*.4+3,mx*.6+hx*.4+2,my*.6+hy*.4+2,hx+1,hy+2)];g.line(P2,sd,3.4)
    if not long:
        t=.45;qx=(1-t)**2*sx+2*(1-t)*t*mx+t*t*hx;qy=(1-t)**2*sy+2*(1-t)*t*my+t*t*hy;g.line([(sx,sy),(qx,qy)],INK,18.5);g.line([(sx,sy),(qx,qy)],sl,14.6)
        if cuff:g.line([(qx-.1*(qx-sx),qy-.1*(qy-sy)),(qx,qy)],cuff,14.6)
    hand(g,hx,hy,sk,1 if hy<sy else -1,open_)
def torso(g,cl,W,sk,col,col2):
    c=g.c;x=75;top=101
    T=[(x-10,top),(x-W*.55,top+3,x-W*.9,top+5,x-W,top+15),(x-W*1.04,150,x-W*.98,170,x-W*.98,184),(x+W*.98,184),(x+W*.98,170,x+W*1.04,150,x+W,top+15),(x+W*.9,top+5,x+W*.55,top+3,x+10,top)]
    g.path([(x-9,92),(x-9,108),(x+9,108),(x+9,92)]);g.fs(tuple(v*.86 for v in sk),1.6)
    g.path(T);g.fs(col,2.4);c.save();g.path(T);c.clip();c.new_path()
    def st(y,h,k):c.rectangle(0,y,150,h);c.set_source_rgb(*k);c.fill()
    if cl=='stripe':
        for i in range(7):st(108+i*12,6,col2)
    elif cl=='check':
        for i in range(8):c.rectangle(0,104+i*12,150,5);c.set_source_rgba(*col2,.6);c.fill();c.rectangle(x-48+i*13,100,5,90);c.set_source_rgba(*col2,.6);c.fill()
    elif cl=='hawaii':
        R=np.random.RandomState(5)
        for i in range(16):
            px,py=x-W+R.rand()*2*W,106+R.rand()*72
            for a in range(5):g.ell(px+math.cos(a*1.257)*3.4,py+math.sin(a*1.257)*3.4,2.7,2.7);c.set_source_rgb(*col2);c.fill()
            g.ell(px,py,1.6,1.6);c.set_source_rgb(1,.8,.2);c.fill()
    elif cl=='jersey':
        for s in(-1,1):g.path([(x+s*W*.62,100),(x+s*W*.78,184),(x+s*W*1.1,184),(x+s*W*1.1,100)]);c.set_source_rgb(*col2);c.fill()
    elif cl=='heart':
        g.path([(x,150),(x-26,132,x-13,114,x,127),(x+13,114,x+26,132,x,150)]);g.fs(col2,1.6)
    elif cl=='padding':
        for i in range(6):g.line([(x-W-4,116+i*13),(x-W*.4,122+i*13,x+W*.4,122+i*13,x+W+4,116+i*13)],tuple(v*.62 for v in col),1.6)
    # 그늘
    c.set_source_rgba(.05,.03,.2,.26);g.path([(x+W*.35,100),(x+W*.75,130,x+W*.45,160,x+W*.6,186),(x+W+9,186),(x+W+9,100)]);c.fill()
    g.path([(x-16,100),(x-10,114,x+10,114,x+16,100)]);c.set_source_rgba(.05,.03,.2,.22);c.fill()
    if cl in('suit','coat','lab','school'):
        sh=(1,1,1);g.path([(x-13,99),(x,142),(x+13,99)]);g.fs(sh,1.4)
        g.path([(x-3.5,107),(x+3.5,107),(x+4.5,134),(x,141),(x-4.5,134)]);g.fs(col2,1.2)
        for s in(-1,1):g.path([(x+s*11,97),(x+s*22,112),(x+s*15,118),(x+s*18,122),(x,150),(x+s*2,140)]);g.fs(tuple(min(1,v*1.18+.03) for v in col),1.5)
        g.line([(x,148),(x,184)],INK,1.5)
    elif cl=='hoodie':
        g.path([(x-19,100),(x-24,118,x-8,124,x,124),(x+8,124,x+24,118,x+19,100),(x+10,112,x-10,112,x-19,100)]);g.fs(tuple(v*.86 for v in col),1.6)
        for s in(-1,1):g.line([(x+s*7,119),(x+s*8,138)],W1,1.8)
    elif cl=='hanbok':
        for s in(-1,1):g.path([(x+s*13,98),(x-s*6,136),(x-s*12,132),(x+s*4,98)]);g.fs(W1,1.3)
        g.path([(x-2,134),(x-9,150,x-7,166,x-12,182),(x-3,182),(x+1,164,x+2,150,x+4,134)]);g.fs(col2,1.4)
    elif cl=='dobok':
        for s in(1,-1):g.path([(x+s*15,98),(x-s*8,150),(x-s*17,146),(x+s*4,98)]);g.fs((.94,.95,1),1.5)
        c.rectangle(x-W-4,158,2*W+8,9);g.fs(col2,1.6)
    elif cl=='zip':
        g.line([(x,108),(x,184)],INK,2.6);g.line([(x,108),(x,184)],W1,1)
        for s in(-1,1):g.path([(x+s*2,110),(x+s*17,98),(x+s*14,112),(x+s*3,122)]);g.fs(col2,1.5)
    elif cl=='apron':
        g.path([(x-15,112),(x+15,112),(x+20,184),(x-20,184)]);g.fs(col2,1.7);g.line([(x-15,112),(x-19,99)],INK,2);g.line([(x+15,112),(x+19,99)],INK,2)
    elif cl=='hero':
        g.path([(x-13,120),(x+13,120),(x+9,133),(x,142),(x-9,133)]);g.fs((1,.82,.2),1.6);star(g,x,129,6,(.9,.15,.2),1)
    elif cl in('tee','jersey','stripe','hawaii','check'):
        g.path([(x-13,99),(x-9,111,x+9,111,x+13,99)],False);c.set_source_rgb(*INK);c.set_line_width(4.6);c.stroke_preserve();c.set_source_rgb(*(col2 if cl!='tee' else tuple(v*.8 for v in col)));c.set_line_width(2.6);c.stroke()
        if cl in('hawaii','check'):g.line([(x,111),(x,184)],INK,1.3)
    c.restore();g.path(T);c.set_source_rgb(*INK);c.set_line_width(2.4);c.stroke()
def hat(g,h,x,y,W,hc=None):
    """x,y: 이마 가운데, W: 머리 반폭"""
    c=g.c;H=W
    if h=='cap':
        g.path([(x-H,y),(x-H*1.02,y-H*1.0,x+H*1.02,y-H*1.0,x+H,y)]);g.fs(GREEN);g.path([(x-H*1.0,y),(x-H*.4,y-7,x+H*.4,y-7,x+H*1.0,y),(x+H*.9,y+9,x-H*.9,y+9,x-H*1.0,y)]);g.fs((0,.45,0));star(g,x,y-H*.42,5.5,W1,1)
    elif h=='bucket':
        g.path([(x-H*.8,y-3),(x-H*.68,y-H*.85),(x+H*.68,y-H*.85),(x+H*.8,y-3)]);g.fs(hc);g.path([(x-H*.8,y-6),(x+H*.8,y-6),(x+H*1.25,y+7),(x+H*.4,y+2,x-H*.4,y+2,x-H*1.25,y+7)]);g.fs(tuple(v*.88 for v in hc))
    elif h=='beanie':
        g.path([(x-H,y),(x-H,y-H*1.15,x+H,y-H*1.15,x+H,y)]);g.fs(hc);g.rr(x-H*1.04,y-5,H*2.08,9,4);g.fs(tuple(v*.8 for v in hc));g.ell(x,y-H*.92,6,6);g.fs(W1)
    elif h=='cat':
        for s in(-1,1):g.path([(x+s*H*.95,y-H*.45),(x+s*H*.80,y-H*1.35),(x+s*H*.2,y-H*.92)]);g.fs(hc);g.path([(x+s*H*.80,y-H*.6),(x+s*H*.74,y-H*1.1),(x+s*H*.40,y-H*.85)]);c.set_source_rgb(1,.7,.78);c.fill()
        g.path([(x-H*1.0,y-H*.2),(x-H*.7,y-H*.95,x+H*.7,y-H*.95,x+H*1.0,y-H*.2)],False);c.set_source_rgb(*INK);c.set_line_width(4.5);c.stroke_preserve();c.set_source_rgb(*hc);c.set_line_width(2.4);c.stroke()
    elif h=='bunny':
        for s in(-1,1):g.ell(x+s*H*.42,y-H*1.35,5.6,15,s*.16);g.fs(W1);g.ell(x+s*H*.42,y-H*1.33,2.6,10,s*.16);c.set_source_rgb(1,.68,.78);c.fill()
        g.path([(x-H*1.0,y-H*.2),(x-H*.7,y-H*.95,x+H*.7,y-H*.95,x+H*1.0,y-H*.2)],False);c.set_source_rgb(*INK);c.set_line_width(4.2);c.stroke_preserve();c.set_source_rgb(1,1,1);c.set_line_width(2.2);c.stroke()
    elif h=='party':
        g.path([(x-H*.55,y-H*.55),(x+2,y-H*1.75),(x+H*.55,y-H*.6)]);g.fs((1,.82,.2));c.save();g.path([(x-H*.55,y-H*.55),(x+2,y-H*1.75),(x+H*.55,y-H*.6)]);c.clip();[g.line([(x-20,y-H*.4-i*9),(x+20,y-H*.8-i*9)],(.95,.3,.45),3.2) for i in range(5)];c.restore();star(g,x+2,y-H*1.75,6,(.35,.8,1),1.2)
    elif h=='afro':
        cols=[(.95,.25,.3),(1,.6,.15),(1,.88,.2),(.3,.8,.35),(.25,.6,1),(.65,.35,.95)]
        for i in range(13):
            a=math.pi*(1.08-i/12*1.16);px,py=x+math.cos(a)*H*1.12,y-H*.05-math.sin(a)*H*.95;g.ell(px,py,9.5,9.5);g.fs(cols[i%6],1.8)
        for i in range(7):px=x-H*.75+i*H*.25;g.ell(px,y-H*.62-abs(3-i)*-1.5,8.5,8.5);g.fs(cols[(i+2)%6],1.2)
    elif h=='crown':
        g.path([(x-H*.72,y-H*.42),(x-H*.86,y-H*1.15),(x-H*.42,y-H*.82),(x,y-H*1.35),(x+H*.42,y-H*.82),(x+H*.86,y-H*1.15),(x+H*.72,y-H*.42)]);g.fs((1,.8,.18));[ (g.ell(x+q*H*.42,y-H*.6,2.6,2.6),g.fs((.95,.2,.3),1)) for q in(-1,0,1)]
    elif h=='straw':
        g.path([(x-H*.72,y-4),(x-H*.7,y-H*1.0,x+H*.7,y-H*1.0,x+H*.72,y-4)]);g.fs((.98,.84,.5));g.ell(x,y-2,H*1.55,7.5);g.fs((.95,.78,.42));g.path([(x-H*.73,y-9),(x-H*.3,y-5,x+H*.3,y-5,x+H*.73,y-9),(x+H*.72,y-15),(x+H*.3,y-11,x-H*.3,y-11,x-H*.72,y-15)]);g.fs((.88,.2,.2),1.3)
    elif h=='grad':
        g.path([(x-H*.8,y-H*.3),(x-H*.78,y-H*.8),(x+H*.78,y-H*.8),(x+H*.8,y-H*.3)]);g.fs((.14,.15,.24));g.path([(x-H*1.35,y-H*.88),(x,y-H*1.3),(x+H*1.35,y-H*.88),(x,y-H*.5)]);g.fs((.18,.2,.32));g.line([(x,y-H*.9),(x+H*1.0,y-H*.8),(x+H*1.05,y-H*.25)],(1,.8,.2),2);g.ell(x+H*1.05,y-H*.2,2.8,4.5);g.fs((1,.8,.2),1)
    elif h=='gat':
        g.path([(x-H*.52,y-6),(x-H*.46,y-H*1.35),(x+H*.46,y-H*1.35),(x+H*.52,y-6)]);g.fs((.13,.12,.18));g.ell(x,y-5,H*1.75,6.6);g.fs((.13,.12,.18),1.6);g.ell(x,y-6,H*1.3,3.4);c.set_source_rgba(1,1,1,.13);c.fill()
        for s in(-1,1):g.line([(x+s*H*.95,y),(x+s*H*.75,y+26,x+s*8,y+44,x,y+48)],(.2,.2,.32),1.5)
    elif h=='phones':
        g.path([(x-H*1.02,y+8),(x-H*1.15,y-H*1.25,x+H*1.15,y-H*1.25,x+H*1.02,y+8)],False);c.set_source_rgb(*INK);c.set_line_width(7);c.stroke_preserve();c.set_source_rgb(*hc);c.set_line_width(4);c.stroke()
        for s in(-1,1):g.rr(x+s*H*1.05-5,y+2,10,17,4.5);g.fs(hc)
    elif h=='santa':
        g.path([(x-H*.98,y),(x-H*.7,y-H*1.3,x+H*.3,y-H*1.6,x+H*1.35,y-H*.72),(x+H*.9,y-H*.8,x+H*.9,y-H*.3,x+H*.98,y)]);g.fs((.9,.16,.2));g.rr(x-H*1.08,y-6,H*2.16,11,5.5);g.fs(W1);g.ell(x+H*1.38,y-H*.62,6.4,6.4);g.fs(W1)
    elif h=='chick':
        g.path([(x-H*1.08,y+16),(x-H*1.3,y-H*1.35,x+H*1.3,y-H*1.35,x+H*1.08,y+16),(x+H*.95,y-H*.55,x-H*.95,y-H*.55,x-H*1.08,y+16)]);g.fs((1,.86,.25));[ (g.ell(x+s*H*.42,y-H*.62,2.8,3.4),g.fs((.1,.08,.15),0)) for s in(-1,1)];g.path([(x-6,y-H*.5),(x+6,y-H*.5),(x,y-H*.28)]);g.fs((1,.5,.15),1.4)
        for k in(-6,0,6):g.path([(x+k-3,y-H*.98),(x+k*1.5,y-H*1.35),(x+k+3,y-H*.98)]);g.fs((.95,.25,.2),1.3)
    elif h=='bear':
        for s in(-1,1):g.ell(x+s*H*.78,y-H*.85,8.5,8.5);g.fs(hc);g.ell(x+s*H*.78,y-H*.83,4,4);c.set_source_rgb(1,.85,.7);c.fill()
        g.path([(x-H*1.08,y+18),(x-H*1.32,y-H*1.3,x+H*1.32,y-H*1.3,x+H*1.08,y+18),(x+H*.95,y-H*.5,x-H*.95,y-H*.5,x-H*1.08,y+18)]);g.fs(hc)
    elif h=='band':
        g.path([(x-H*1.0,y-H*.12),(x-H*.4,y-H*.34,x+H*.4,y-H*.34,x+H*1.0,y-H*.12),(x+H*1.0,y+H*.12),(x+H*.4,y-H*.06,x-H*.4,y-H*.06,x-H*1.0,y+H*.12)]);g.fs(hc or GREEN,1.8);g.ell(x,y-H*.19,2.8,2.8);c.set_source_rgb(.9,.15,.2);c.fill()
        g.path([(x+H*.98,y-2),(x+H*1.4,y-4),(x+H*1.3,y+4),(x+H*1.45,y+9),(x+H*.98,y+4)]);g.fs(hc or GREEN,1.5)
    elif h=='flower':
        for a in range(5):g.ell(x+H*.62+math.cos(a*1.257)*6,y-H*.42+math.sin(a*1.257)*6,4.8,4.8);g.fs((1,.5,.65),1.2)
        g.ell(x+H*.62,y-H*.42,3.4,3.4);g.fs((1,.85,.25),1)
def eyewear(g,k,x,y,d,face_y=None):
    c=g.c
    if k=='sun':
        for s in(-1,1):g.rr(x+s*d*.5-d*.42,y-d*.26,d*.84,d*.55,d*.2);g.fs((.1,.1,.18),1.4)
        g.line([(x-d*.1,y-d*.1),(x+d*.1,y-d*.1)],INK,2);[g.line([(x+s*d*.5-d*.2,y-d*.12),(x+s*d*.5,y+d*.08)],(.75,.8,1),1) for s in(-1,1)]
    elif k=='star':
        for s in(-1,1):star(g,x+s*d*.52,y,d*.5,(1,.35,.6),1.4);star(g,x+s*d*.52,y,d*.27,(.35,.12,.3),.4)
    elif k=='round':
        for s in(-1,1):g.ell(x+s*d*.5,y,d*.38,d*.38);c.set_source_rgba(.8,.92,1,.3);c.fill_preserve();c.set_source_rgb(*INK);c.set_line_width(1.5);c.stroke()
        g.line([(x-d*.13,y),(x+d*.13,y)],INK,1.4)
    elif k=='paint':
        for s in(-1,1):
            for j,q in enumerate((GREEN,TRIM)):g.line([(x+s*d*.72-3.6,y+d*(.38+j*.17)),(x+s*d*.72+3.6,y+d*(.36+j*.17))],q,2.6)
    elif k=='mask':
        g.path([(x-d*1.02,y-d*.3),(x-d*.5,y-d*.55,x-d*.1,y-d*.3,x,y-d*.2),(x+d*.1,y-d*.3,x+d*.5,y-d*.55,x+d*1.02,y-d*.3),(x+d*.95,y+d*.32,x+d*.3,y+d*.42,x,y+d*.12),(x-d*.3,y+d*.42,x-d*.95,y+d*.32,x-d*1.02,y-d*.3)]);g.fs((.88,.15,.22),1.4);[ (g.ell(x+s*d*.5,y,d*.22,d*.14),g.fs(W1,1.2),g.ell(x+s*d*.5,y,d*.09,d*.11),g.fs((.1,.1,.2),0)) for s in(-1,1)]
def pet(g,k,x,y,up):
    c=g.c
    if k=='dog':
        g.ell(x,y+20,14,17);g.fs((.96,.86,.7));
        for s in(-1,1):g.path([(x+s*10,y-8),(x+s*22,y-6-up*8,x+s*20,y+12,x+s*12,y+6)]);g.fs((.72,.5,.32))
        g.ell(x,y,14,12.5);g.fs((.98,.9,.76));g.ell(x,y+5,6,4.8);g.fs(W1,1);g.ell(x,y+3,2.6,2);g.fs((.1,.08,.12),0);[ (g.ell(x+s*5.5,y-2.5,1.9,2.3),g.fs((.1,.08,.12),0)) for s in(-1,1)]
        if up:g.ell(x,y+10.5,2.4,3.6);g.fs((1,.5,.55),1)
    elif k=='cat':
        g.ell(x,y+20,12,16);g.fs((.55,.56,.64))
        for s in(-1,1):g.path([(x+s*12,y-4),(x+s*12,y-19),(x+s*3,y-10)]);g.fs((.55,.56,.64))
        g.ell(x,y,13.5,11.5);g.fs((.62,.63,.7));[ (g.ell(x+s*5.4,y-1,2.6,3),g.fs((.98,.86,.3),1),g.ell(x+s*5.4,y-1,1,2.6),g.fs((.1,.08,.12),0)) for s in(-1,1)];g.path([(x-1.6,y+3),(x+1.6,y+3),(x,y+5)]);g.fs((1,.6,.65),.6)
        [g.line([(x+s*6,y+4),(x+s*17,y+2+j*4)],(.95,.95,1),.9) for s in(-1,1) for j in(0,1)]
    elif k=='baby':
        g.ell(x,y+22,13,17);g.fs((1,.8,.3));g.ell(x,y,14.5,13.5);g.fs((1,.85,.73));[ (g.ell(x+s*5.6,y+1,2,2.8),g.fs((.1,.08,.12),0)) for s in(-1,1)];[ (g.ell(x+s*9,y+5,2.6,1.6),c.set_source_rgba(1,.4,.4,.5),c.fill()) for s in(-1,1)]
        g.path([(x-3,y-12),(x-7,y-21,x+7,y-21,x+2,y-14)],False);c.set_source_rgb(*INK);c.set_line_width(2.4);c.stroke()
        if up:
            g.ell(x,y+7,3.6,3.2);g.fs((.6,.1,.15),1.2)
            for s in(-1,1):g.line([(x+s*11,y+14),(x+s*20,y+1)],INK,7);g.line([(x+s*11,y+14),(x+s*20,y+1)],(1,.85,.73),4)
        else:g.ell(x,y+7,3.6,2.8);g.fs((.4,.75,1),1.1)
POSE=[((56,150),(94,150)),((67,130),(83,130)),((30,46),(120,38)),((38,32),(113,54)),((55,95),(95,95))]
def prop(g,k,p,L,R,sk):
    c=g.c;up=p in(2,3)
    if k=='sticks' and p!=4:
        for (hx,hy),s in((L,-1),(R,1)):
            a=s*(.28 if p==2 else .05 if p==3 else -.35 if p==1 else -.55);ex,ey=hx+math.sin(a)*40,hy-math.cos(a)*40;g.line([(hx,hy),(ex,ey)],INK,12.5);g.line([(hx,hy),(ex,ey)],GREEN if s<0 else TRIM,9.2);g.line([(hx-2,hy-3),(ex-2,ey+2)],W1,1.8)
    elif k=='foam' and p!=4:
        x,y=R;y-=6;g.path([(x-11,y+8),(x-13,y-12),(x-5,y-14),(x-5,y-36),(x-4,y-43,x+5,y-43,x+5,y-36),(x+6,y-14),(x+13,y-10),(x+12,y+8)]);g.fs(GREEN);g.line([(x+1,y-13),(x+1,y-6)],INK,1.4);g.line([(x+7,y-11),(x+7,y-5)],INK,1.4);g.path([(x-13,y-9),(x-21,y-8,x-20,y+2,x-11,y+2)]);g.fs(GREEN,1.8)
    elif k=='mega':
        x,y=R if up else (84,112);g.path([(x-14,y-3),(x+12,y-14),(x+12,y+12),(x-14,y+4)]);g.fs((.95,.25,.25));g.ell(x+12,y-1,4.5,13);g.fs((1,.92,.8));g.path([(x-6,y+5),(x-4,y+14),(x+1,y+14),(x+1,y+7)]);g.fs((.2,.2,.3),1.4)
        if up:[g.line([(x+22,y-1+q*9),(x+30,y-1+q*14)],(1,.85,.25),2.4) for q in(-1,0,1)]
    elif k=='popcorn':
        x,y=(75,140) if not up else (L[0],L[1]-4);g.path([(x-11,y-6),(x+11,y-6),(x+8,y+15),(x-8,y+15)]);g.fs(W1);[g.path([(x-7+i*6,y-6),(x-4+i*6,y-6),(x-4+i*5,y+15),(x-6+i*5,y+15)]) or g.fs((.9,.2,.2),0) for i in range(3)]
        for i in range(6):g.ell(x-9+i*3.6,y-8-(i%2)*4,4,4);g.fs((1,.92,.6),1.1)
        if up:[ (g.ell(x-14+i*7,y-24-(i%3)*7,3.2,3.2),g.fs((1,.92,.6),1)) for i in range(5)]
    elif k=='camera' and p!=4:
        x,y=75,(80 if p==0 else 78) if not up else 78
        g.rr(x-17,y-9,34,21,4);g.fs((.16,.17,.24));g.ell(x,y+2,10.5,10.5);g.fs((.3,.32,.44));g.ell(x,y+2,6,6);g.fs((.45,.72,.95),1.4);g.rr(x-8,y-14,16,6,2);g.fs((.16,.17,.24),1.4)
        if p in(1,2):star(g,x+12,y-14,11,(1,1,.8),.8,4)
    elif k=='bino' and p!=4:
        for s in(-1,1):g.rr(75+s*9-7,62,14,16,5);g.fs((.2,.22,.3));g.ell(75+s*9,71,4.6,4.6);g.fs((.55,.8,1),1)
    elif k=='drum':
        g.ell(75,162,31,11);g.fs(GREEN);g.ell(75,150,31,10);g.fs((1,.96,.86));q=-10 if p in(1,3) else 0
        for (hx,hy),s in((L,-1),(R,1)):
            if not up and p!=4:g.line([(hx,hy-10),(75+s*8,146+(q if s<0 else -10-q))],INK,5);g.line([(hx,hy-10),(75+s*8,146+(q if s<0 else -10-q))],(.8,.55,.3),2.6)
    elif k=='trumpet' and p!=4:
        y=88;g.line([(78,y),(112,y-8-(6 if up else 0))],INK,7);g.line([(78,y),(112,y-8-(6 if up else 0))],(1,.8,.2),4);e=y-8-(6 if up else 0);g.path([(110,e-3),(128,e-15),(128,e+12),(110,e+3)]);g.fs((1,.8,.2));g.rr(86,y-14,14,9,3);g.fs((.95,.7,.12),1.4)
        if up:g.ell(137,e-16,2.8,2.4);g.fs((.2,.15,.3),0);g.line([(139.6,e-16),(139.6,e-27),(145,e-24)],(.2,.15,.3),1.6)
    elif k=='chicken':
        x,y=(R[0],R[1]-8) if p in(2,3) else (90,122);g.line([(x-1,y+9),(x+3,y-1)],INK,6.4);g.line([(x-1,y+9),(x+3,y-1)],W1,3.4);g.ell(x+5,y-10,9.5,12.5,.35);g.fs((.84,.5,.2));g.ell(x+3,y-13,3,4,.35);c.set_source_rgba(1,.85,.55,.7);c.fill()
    elif k=='fan' and p!=4:
        x,y=R;x-=4;y-=12;a=.25 if p in(0,2) else -.2;c.save();c.translate(x,y);c.rotate(a);g.line([(0,12),(0,0)],INK,5);g.line([(0,12),(0,0)],(.9,.75,.5),2.6);g.ell(0,-13,16,15);g.fs(W1);g.ell(0,-13,11,10);g.fs(GREEN,0);star(g,0,-13,6.5,W1,.6);c.restore()
    elif k=='towel':
        y0=(R[1]-6) if up else 118 if p!=4 else 0
        if up:g.path([(L[0],L[1]-8),(55,L[1]+6,95,R[1]+4,R[0],R[1]-9),(R[0],R[1]+10),(95,R[1]+23,55,L[1]+25,L[0],L[1]+11)]);g.fs(GREEN);g.path([(L[0]+6,L[1]+2),(55,L[1]+16,95,R[1]+14,R[0]-6,R[1]+1)],False);c.set_source_rgb(1,1,1);c.set_line_width(4);c.stroke()
        elif p!=4:g.path([(52,102),(56,120,94,120,98,102),(105,108),(100,134,50,134,45,108)]);g.fs(GREEN);g.line([(52,113),(60,126,90,126,98,113)],W1,3)
    elif k=='phone' and p!=4:
        x,y=R if up else (92,112);y-=9;g.rr(x-7,y-13,14,25,3);g.fs((.12,.13,.2));g.rr(x-5,y-11,10,20,1.6);g.fs((.5,.85,1),0)
        if up:star(g,x,y-14,8,(1,1,.85),.4,4)
    elif k=='coffee' and p!=4:
        x,y=(94,128) if not up else (R[0],R[1]-9);g.path([(x-8,y-10),(x+8,y-10),(x+5.5,y+13),(x-5.5,y+13)]);g.fs(W1);g.rr(x-9.5,y-14,19,5.5,2);g.fs((.45,.28,.18),1.5);c.rectangle(x-7,y-3,14,8);c.set_source_rgb(*GREEN);c.fill()
    elif k in('dog','cat','baby'):
        x,y=(75,128) if not up else (75,29);pet(g,k,x,y,up)
    elif k=='tablet' and p!=4:
        g.rr(56,118,38,27,3);g.fs((.13,.14,.22));g.rr(59,121,32,21,1.5);g.fs((.1,.35,.6),0);[g.line([(63+i*6,139),(63+i*6,136-[4,7,5,10,12][i])],(.4,.95,1),3) for i in range(5)]
    elif k=='lantern' and p!=4:
        for (hx,hy) in(R,):g.line([(hx,hy),(hx,hy-14)],INK,2);g.ell(hx,hy-25,10,12);g.fs((1,.45,.25));[g.line([(hx+q,hy-35),(hx+q*1.4,hy-25),(hx+q,hy-15)],(.85,.25,.15),1.2) for q in(-4,0,4)]
WID={'m':32,'f':26.5,'big':44,'kid':24,'mus':36}
def spect(sp,p):
    hk,hc,h2,sk,wt,cl,col,col2,ht,htc,ew,pr=sp;g=G(CW,CH,K);c=g.c;S=SK[sk];W=WID[wt];ex=['smile','smile','joy','joy','sad'][p]
    gl=hk=='analyst' or ew in('sun','star','mask');bin_=pr in('camera','bino') and p!=4
    key=('H',hk,hc,h2,sk)
    if key not in _H:_H[key]=head(hk,hc,h2,SM[sk])
    o,E,hm=_H[key];o=face(o,E,hm,ex,gl or (pr=='bino'));d=E[2]-E[0];s=17.4/d
    if hk.endswith('kid'):s=18.6/d
    kid=wt=='kid';c.save()
    if kid:c.translate(75,180);c.scale(.84,.84);c.translate(-75,-180)
    if p in(2,3):c.translate(0,-3 if p==2 else -7)
    ex_,ey_=75,72;L,R=POSE[p];long=cl in('suit','coat','lab','hoodie','padding','hanbok','dobok','zip','school','hero','check')
    if pr in('camera','bino') and p!=4:L,R=(57,84),(93,84)
    if pr=='trumpet' and p!=4:L,R=(84,92),(98,88)
    if pr=='mega' and p in(0,1):L,R=(56,150),(80,122)
    if pr in('popcorn','tablet') and p in(0,1):L,R=(58,138),(92,138)
    if pr in('dog','cat','baby'):L,R=((62,152),(88,152)) if p in(0,1) else ((57,48),(93,48)) if p in(2,3) else (L,R)
    if pr=='drum' and p in(0,1):L,R=(52,142),(98,142)
    if pr=='chicken' and p in(0,1):R=(90,126)
    if pr=='coffee' and p in(0,1):R=(94,136)
    if pr=='fan' and p in(0,1):R=(104,124)
    if pr=='foam' and p in(0,1):R=(112,96)
    if pr=='sticks' and p==0:L,R=(50,140),(100,140)
    if pr=='lantern' and p in(0,1):R=(112,112)
    if pr=='phone' and p in(0,1):R=(92,118)
    if cl=='hero':g.path([(48,104),(30,140,26,170,20,186),(130,186),(124,170,120,140,102,104)]);g.fs((.85,.12,.2))
    # 뒤로 넘어가는 긴 머리는 몸 앞에 그려도 자연스러움
    upp=p in(2,3) and not(pr in('camera','bino','trumpet'))
    torso(g,cl,W,S,col,col2);SH=((75-W+5,115),(75+W-5,115));cf=col2 if cl in('jersey','tee') else None
    def arms():
        arm(g,*SH[0],*L,S,col,long,-13 if not upp else -9,pr is None and upp,cf);arm(g,*SH[1],*R,S,col,long,13 if not upp else 9,pr is None and upp,cf)
    if upp:
        if pr=='towel':arms();prop(g,pr,p,L,R,S)
        else:prop(g,pr,p,L,R,S) if pr in('sticks','foam') else 0;arms()
    cx,cy=(E[0]+E[2])/2,(E[1]+E[3])/2;tilt={0:0,1:-.03,2:.06,3:-.07,4:.04}[p];c.save();c.translate(ex_,ey_+(3 if p==4 else 0));c.rotate(tilt)
    g.put(o,-cx*s,-cy*s,s);dd=d*s
    if ew:eyewear(g,ew,0,0,dd)
    if ht:
        hw=np.where(o[int(E[1]-d*.35),:,3]>120)[0];H=min(27,(hw.max()-hw.min())/2*s+1);hx=((hw.max()+hw.min())/2-cx)*s;hat(g,ht,hx*.6,-dd*.78,H,htc)
    c.restore()
    if not upp:
        if pr in('camera','bino') and p!=4:prop(g,pr,p,L,R,S);arms()
        elif pr in('popcorn','tablet','dog','cat','baby','drum','towel') :prop(g,pr,p,L,R,S);arms()
        else:prop(g,pr,p,L,R,S) if pr in('sticks','foam','fan','lantern') else 0;arms();prop(g,pr,p,L,R,S) if pr not in('sticks','foam','fan','lantern') else 0
    elif pr in('dog','cat','baby'):prop(g,pr,p,L,R,S);[hand(g,*q,S,1) for q in(L,R)]
    elif pr not in('sticks','foam','towel'):prop(g,pr,p,L,R,S)
    c.restore();a=g.arr().astype(np.float32);a[...,:3]*=a[...,3:]/255;b=cv2.resize(a,(CW,CH),interpolation=cv2.INTER_AREA);b[...,:3]=b[...,:3]*255/np.maximum(b[...,3:],1);return np.clip(b,0,255).astype(np.uint8)
_H={}
T=GREEN;M_=TRIM;N=None
def h(x):return tuple(int(v*255) for v in rgb(x)) if x else None
SP=[('m_average',N,N,0,'m','jersey',T,M_,'cap',N,'paint','sticks'),('f_slim',h('#f08ab0'),N,0,'f','heart',W1,(.95,.25,.4),'cat',rgb('#2a2233'),N,'fan'),
('m_elder',N,N,1,'m','hanbok',rgb('#dfe9f7'),rgb('#3b6fd0'),'gat',N,N,'fan'),('trainer',h('#2a2a33'),N,1,'mus','tee',T,M_,'band',T,'paint','mega'),
('f_kid',h('#4a3026'),N,0,'kid','jersey',T,M_,'bunny',N,N,'sticks'),('m_big',N,N,1,'big','hawaii',rgb('#ff8a3c'),W1,'straw',N,'sun','chicken'),
('f_elder',h('#cfd3dc'),N,1,'f','hanbok',rgb('#f7a8c0'),rgb('#8a2a6a'),N,N,N,'towel'),('coach',h('#6a5a4a'),N,2,'m','suit',rgb('#39425c'),(.85,.15,.2),N,N,'round','coffee'),
('m_kid',h('#d8402e'),N,0,'kid','stripe',W1,rgb('#2f6fd8'),'party',N,N,'foam'),('f_average',h('#dcb45c'),N,1,'f','hoodie',T,M_,N,N,N,'phone'),
('m_muscular',N,N,3,'mus','tee',T,M_,'afro',N,'star','drum'),('scout',N,N,0,'f','coat',rgb('#caa36a'),rgb('#3a3a4a'),N,N,N,'bino'),
('m_slim',h('#8a5ad0'),h('#46c0a8'),0,'m','hoodie',rgb('#2a2c3c'),M_,'phones',rgb('#ff4f7a'),N,N),('sponsor',N,N,0,'f','suit',rgb('#5a6a94'),rgb('#ffb030'),N,N,N,'tablet'),
('chairman',N,N,1,'m','suit',rgb('#2c2c36'),rgb('#c79200'),N,N,N,N),('f_muscular',h('#3a2320'),N,3,'f','jersey',T,M_,N,N,'paint','trumpet'),
('m_average',h('#d8a040'),N,0,'m','check',rgb('#c8412f'),rgb('#2a2233'),'beanie',rgb('#2f6f5a'),N,'popcorn'),('f_big',h('#8a2a3a'),N,1,'big','heart',rgb('#ffd23f'),(.9,.2,.3),'flower',N,N,'dog'),
('m_elder',h('#9aa0ac'),N,2,'m','padding',T,M_,'bucket',rgb('#4c5a7a'),N,'sticks'),('f_slim',N,N,0,'f','school',rgb('#2c3a66'),rgb('#d8402e'),N,N,'round','fan'),
('m_kid',N,N,2,'kid','hero',rgb('#2f6fd8'),(.9,.2,.2),N,N,'mask',N),('trainer',h('#e8c860'),N,0,'m','hawaii',rgb('#2aa6a0'),W1,'bucket',rgb('#f4e2b0'),'sun','camera'),
('f_elder',h('#7a5ad0'),N,0,'f','apron',rgb('#e85a5a'),rgb('#fff1d0'),N,N,'round','mega'),('m_big',h('#38343f'),N,0,'big','padding',rgb('#3a3f58'),M_,'chick',N,N,'popcorn'),
('f_average',N,N,2,'f','lab',rgb('#f2f5fb'),rgb('#2a8f6a'),'grad',N,N,'tablet'),('m_slim',N,N,1,'m','dobok',rgb('#f4f6ff'),(.12,.12,.18),'band',(.9,.15,.2),N,N),
('coach',h('#e8e8ee'),N,0,'mus','hoodie',rgb('#e23b3b'),W1,'santa',N,N,'lantern'),('f_kid',h('#f1e2ae'),N,0,'kid','padding',rgb('#ff8fb4'),M_,'bear',rgb('#a9764a'),N,'popcorn'),
('analyst',h('#5a3a2a'),N,1,'f','zip',T,M_,N,N,N,'cat'),('m_average',h('#3f74d8'),N,1,'m','tee',W1,T,'crown',N,N,'foam'),
('sponsor',h('#a8703c'),N,1,'f','stripe',rgb('#fff4e0'),rgb('#e0523a'),N,N,N,'baby'),('m_muscular',h('#dcb45c'),N,1,'mus','jersey',T,M_,N,N,'sun','towel'),
('scout',h('#d85a8a'),h('#ffd0a0'),0,'f','jersey',T,M_,'cap',N,'star','phone'),('chairman',h('#4a3026'),N,2,'m','apron',rgb('#f4f6ff'),rgb('#2c2c36'),'bucket',(1,1,1),N,'chicken'),
('f_muscular',h('#46c0a8'),N,0,'f','zip',rgb('#232842'),rgb('#ff5a7a'),'phones',rgb('#46c0a8'),N,'camera'),('m_kid',h('#7a4a2a'),N,1,'kid','jersey',T,M_,'chick',N,'paint','fan')]
if __name__=='__main__':
    n=len(SP);print(n);o=np.zeros((CH*n if 0 else CH*(-(-n//4)),CW*5*4,4),np.uint8)
    for i,q in enumerate(SP):
        for p in range(5):o[i//4*CH:(i//4+1)*CH,(i%4*5+p)*CW:(i%4*5+p+1)*CW]=spect(q,p)
    os.makedirs(P+'crowd',exist_ok=True);Image.fromarray(o).save(P+'crowd/fans.webp',quality=88,method=5,alpha_quality=90);print(os.path.getsize(P+'crowd/fans.webp')//1024);b=(o[...,:3]*(o[...,3:]/255.)+np.array([70,80,120])*(1-o[...,3:]/255.)).astype(np.uint8);Image.fromarray(b).save('/tmp/i.png');print(o.shape)
