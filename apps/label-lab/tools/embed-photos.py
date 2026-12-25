#!/usr/bin/env python3
"""Embed assets/*.webp into index.html as window.PH (data URIs). Safe to re-run."""
import base64,glob,os,re,json
root=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
ph={}
for f in sorted(glob.glob(root+'/assets/*-*.webp')):
    n=os.path.basename(f)[:-5]; g,v=n.rsplit('-',1)
    ph[g+'_'+('b' if v=='back' else 'f')]='data:image/webp;base64,'+base64.b64encode(open(f,'rb').read()).decode()
blk='<script id="phdata">window.PH='+json.dumps(ph,separators=(',',':'))+';</script>'
p=root+'/index.html'; s=open(p).read()
if '<script id="phdata">' in s: s=re.sub(r'<script id="phdata">.*?</script>',lambda m:blk,s,count=1,flags=re.S)
else: s=s.replace('<script>\n(function(){',blk+'\n<script>\n(function(){',1)
open(p,'w').write(s); print(len(ph),'photos',len(blk))
