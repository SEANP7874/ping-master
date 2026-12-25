import sys;from PIL import Image
o=sys.argv[1];h=int(sys.argv[2]);ims=[Image.open(f).convert('RGB') for f in sys.argv[3:]];ims=[m.resize((m.width*h//m.height,h),Image.LANCZOS) for m in ims]
W=Image.new('RGB',(sum(m.width+5 for m in ims),h),(255,0,255));x=0
for m in ims:W.paste(m,(x,0));x+=m.width+5
W.save(o,quality=90)
