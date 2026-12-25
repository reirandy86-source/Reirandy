#!/usr/bin/env python3
"""Put the add-ons into three builds. Safe to re-run.
store bundle (apps/tarot-journal-hosted): study + fish
daughter's app (apps/tarot-journal, the shared artifact source): study + fish + gift intro
gift bundle (apps/tarot-journal-gift, offline, built from the store bundle base): study + fish + gift intro"""
import re,os,shutil,glob
root=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
repo=os.path.abspath(os.path.join(root,'..','..'))
css="""<style>.dsec{border-top:1px solid rgba(220,189,114,.25);padding:8px 0}.dsec summary{cursor:pointer;font-weight:500;color:var(--gold);min-height:32px;display:flex;align-items:center}.dsec p{margin:6px 0 2px;font-size:14.5px;line-height:1.5}.reflbox textarea{width:100%}.pdesc{font-style:italic}</style>"""
def read(f): return open(f).read()
base=[os.path.join(root,'addon','study.js'),os.path.join(root,'addon','fish.js')]
gift=base+[os.path.join(root,'addon-gift','gift.js')]
def block(files): return "<!--STUDY-ADDON-->"+css+"<script>"+"\n".join(read(f) for f in files)+"</script><!--/STUDY-ADDON-->\n"
def strip(s): return re.sub(r"<!--STUDY-ADDON-->.*?<!--/STUDY-ADDON-->\n","",s,flags=re.S)
def put(path,files,anchor,src=None):
    s=strip(read(src or path)); assert s.count(anchor)==1,(path,s.count(anchor))
    s=s.replace(anchor,block(files)+anchor); open(path,'w').write(s); print("updated",os.path.relpath(path,repo),len(s))
SW="<script>if('serviceWorker'"
put(os.path.join(repo,'apps/tarot-journal/index.html'),gift,'<script type="module">')
store=os.path.join(repo,'apps/tarot-journal-hosted/index.html')
put(store,base,SW)
g=os.path.join(repo,'apps/tarot-journal-gift'); os.makedirs(g,exist_ok=True)
for f in ('manifest.webmanifest','icon-192.png','icon-512.png'): shutil.copy(os.path.join(repo,'apps/tarot-journal-hosted',f),os.path.join(g,f))
sw=read(os.path.join(repo,'apps/tarot-journal-hosted/sw.js')).replace("tarot-journal-v4","tarot-gift-v1"); open(os.path.join(g,'sw.js'),'w').write(sw)
put(os.path.join(g,'index.html'),gift,SW,src=store)
_gi=os.path.join(g,'index.html'); _t=read(_gi)
if 'Made for you by Dad' not in _t:
    assert _t.count('<p class="foot">Your journal is saved')==1
    open(_gi,'w').write(_t.replace('<p class="foot">Your journal is saved','<p class="foot">Made for you by Dad. Your journal is saved'))
shutil.copy(os.path.join(g,'index.html'),os.path.join(g,'Tarot-Journal-Gift-single-file.html'))
