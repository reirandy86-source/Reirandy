#!/usr/bin/env python3
"""Put addon/study.js (plus its CSS) into the daughter's app and the store bundle. Safe to re-run."""
import re,sys,os
root=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
import glob
js='\n'.join(open(f).read() for f in sorted(glob.glob(os.path.join(root,'addon','*.js')),key=lambda f:(os.path.basename(f)!='study.js',f)))
css="""<style>.dsec{border-top:1px solid rgba(220,189,114,.25);padding:8px 0}.dsec summary{cursor:pointer;font-weight:500;color:var(--gold);min-height:32px;display:flex;align-items:center}.dsec p{margin:6px 0 2px;font-size:14.5px;line-height:1.5}.reflbox textarea{width:100%}.pdesc{font-style:italic}</style>"""
block="<!--STUDY-ADDON-->"+css+"<script>"+js+"</script><!--/STUDY-ADDON-->\n"
for rel,anchor in (("apps/tarot-journal/index.html",'<script type="module">'),("apps/tarot-journal-hosted/index.html","<script>if('serviceWorker'")):
    p=os.path.join(os.path.dirname(root),'..',rel) if False else os.path.join(root,'..','..',rel)
    s=open(p).read()
    s=re.sub(r"<!--STUDY-ADDON-->.*?<!--/STUDY-ADDON-->\n","",s,flags=re.S)
    assert s.count(anchor)==1,(rel,s.count(anchor))
    s=s.replace(anchor,block+anchor)
    open(p,'w').write(s); print("updated",rel,len(s))
