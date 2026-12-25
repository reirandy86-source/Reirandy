#!/usr/bin/env python3
"""Build the two single-file builds from index.html.
  single/Label-Lab-single-file.html : gift build (Christmas gift intro, Made for you by Dad). Used for the daughter's copy.
  single/Label-Lab-retail.html      : clean retail build (no gift intro, no personal text, Pro mode on by default).
Both drop the manifest, icons and service worker so each is one self contained file."""
import re,os,sys
root=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
s=open(root+'/index.html').read()
HEAD='<link rel="manifest" href="manifest.webmanifest"><link rel="icon" href="icon-192.png"><link rel="apple-touch-icon" href="icon-192.png">'
assert HEAD in s
base=s.replace(HEAD,'<link rel="icon" href="data:,">',1)
base=re.sub(r"if\('serviceWorker' in navigator&&location\.protocol!=='file:'\)\{window\.addEventListener\('load',\(\)=>navigator\.serviceWorker\.register\('sw\.js'\)\.catch\(\(\)=>\{\}\)\)\}\n?",'',base,count=1)
os.makedirs(root+'/single',exist_ok=True)
open(root+'/single/Label-Lab-single-file.html','w').write(base)
# retail
r=base
r=r.replace('<script>\n(function(){','<script>window.__LL_BUILD="retail";</script>\n<script>\n(function(){',1)
r=re.sub(r'<meta name="claude:search" content="[^"]*">','<meta name="description" content="Label Lab is a clothing design studio. Pick a garment, color it, add your art, set sizes and colorways, and export a tech pack PDF, print files and a client proof.">',r,count=1)
# drop the whole gift intro
r=re.sub(r"function snow\(\)\{.*?\}\nfunction giftBox\(\)\{.*?\}\nfunction showIntro\(\)\{.*?\}\}\n","function showIntro(){S.intro=true;save();if(!S.me)onboard();else render()}\n",r,count=1,flags=re.S)
r=re.sub(r"<button class=\"chip\" data-a=\"intro\">🎁 Replay gift</button>","",r)
r=re.sub(r"\.gift\{[^\n]*\n\.gift h2\{[^\n]*\n\.gift p\{[^\n]*\n","",r)
r=r.replace("if($('#gift')||","if(",1)
open(root+'/single/Label-Lab-retail.html','w').write(r)
bad=[w for w in ['Dad','Merry','Christmas','daughter','Replay gift','giftBox','kids and teens'] if w in re.sub(r'<script id="(?:phdata|mdldata)">.*?</script>','',r,flags=re.S)]
print('gift build',len(base),'retail build',len(r),'forbidden words left in retail:',bad)
sys.exit(1 if bad else 0)
