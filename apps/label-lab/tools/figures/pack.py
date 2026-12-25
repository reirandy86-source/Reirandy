# Packs the renders from render.py (run it inside FIG_DIR/w) into mdl.html, the window.MDL block of index.html.
import base64,io,json,sys
import numpy as np
from PIL import Image,ImageFilter,ImageChops
def uri(im,**k):
    b=io.BytesIO();im.save(b,'WEBP',**k);print(im.size,len(b.getvalue()));return'data:image/webp;base64,'+base64.b64encode(b.getvalue()).decode()
o={}
for s in'fm':
    im=Image.open(f'full_{s}.png').convert('RGBA')
    # smooth the fabric of the base layer top
    W,H=im.size;k=W/400
    y0,y1=(188,240) if s=='f' else(180,240);x0,x1=(155,245) if s=='f' else (150,250)
    m=Image.new('L',im.size,0);m.paste(255,[int(x0*k),int(y0*k),int(x1*k),int(y1*k)]);m=m.filter(ImageFilter.GaussianBlur(5))
    bl=im.filter(ImageFilter.GaussianBlur(14));bl.putalpha(im.getchannel('A'));im=Image.composite(bl,im,m)
    im=im.resize((800,1400),Image.LANCZOS)
    o[s]=uri(im,quality=86,method=6,alpha_quality=90)
    q=Image.open(f'mask_{s}.png').convert('RGBA').resize((400,700),Image.LANCZOS);a=np.array(q).astype(float);al=a[...,3]
    out=np.zeros((700,400,3),np.uint8)
    out[...,0]=np.clip(a[...,0]*al/255,0,255);out[...,1]=np.clip(a[...,1]*al/255,0,255);out[...,2]=np.clip(a[...,2]*al/255,0,255)
    o[s+'m']=uri(Image.fromarray(out),quality=80,method=6)
    c=np.array(Image.open(f'clay_{s}.png').convert('RGBA')).astype(float);g=c[...,:3].mean(2);w=c[...,3]/255;w=(w>.98)*1.
    # spread shading past the silhouette so loose cloth picks it up
    def blur(z,r):
        k_=np.ones(2*r+1)/(2*r+1);z=np.apply_along_axis(lambda t:np.convolve(np.pad(t,r,'edge'),k_,'valid'),0,z);return np.apply_along_axis(lambda t:np.convolve(np.pad(t,r,'edge'),k_,'valid'),1,z)
    res=g.copy();have=w>0
    for r in(2,4,8,20,60,160):
        n=blur(blur(g*w,r),r);d=blur(blur(w,r),r);fill=n/np.maximum(d,1e-6);t=(~have)&(d>.02);res[t]=fill[t];have|=t
    res=blur(blur(res,2),2)
    print(s,'clay',res[130:200,120:160].mean())
    o[s+'c']=uri(Image.fromarray(np.clip(res,0,255).astype(np.uint8)).convert('RGB').resize((200,350)),quality=70,method=6)
open('mdl.html','w').write('<script id="mdldata">window.MDL='+json.dumps(o,separators=(',',':'))+';</script>')
