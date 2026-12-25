#!/usr/bin/env python3
"""Build the customer-facing store zip. Usage: build-zip.py OUT.zip [--workbook /path/Printable-Workbook.pdf]
Customer-safe: no internal notes, no 'Made for you by Dad', no gift intro, offline file has no dead links."""
import re,sys,os,zipfile
here=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
out=sys.argv[1]; wb=sys.argv[sys.argv.index('--workbook')+1] if '--workbook' in sys.argv else None
rd=lambda n,m='r':open(os.path.join(here,n),m).read() if m=='r' else open(os.path.join(here,n),'rb').read()
html=rd('index.html')
assert 'Made for you by Dad' not in html and 'tcjgift' not in html, 'store build must not contain gift or Dad text'
off=re.sub(r'<link rel="(manifest|icon|apple-touch-icon)"[^>]*>\s*','',html)
off=re.sub(r"<script>if\('serviceWorker' in navigator[^<]*</script>\s*",'',off)
assert 'manifest.webmanifest' not in off and 'sw.js' not in off
readme="""# Tarot and Crystal Journal

Thank you for your purchase. This is an app you keep and use on your own phone. Nothing is uploaded anywhere, there is no account, and your journal stays on your device.

## The easy way: the offline file
Open Tarot-Crystal-Journal-Offline-App.html in any browser on your phone or computer. It works with no internet. Tip: keep the file somewhere you can find it, and use the same browser each time so your journal is there when you come back.

## Put it on your home screen like a real app
This needs the files in the app folder to be on a web address that starts with https. Free options include Cloudflare Pages, GitHub Pages and Netlify: upload the app folder, open the address on your phone, then tap Share and Add to Home Screen (iPhone) or the Install prompt (Android). After that it works offline and keeps your entries on your phone.

## Your journal and backups
Your journal lives only in the browser on the device you use. Use Copy backup in the Journal tab now and then and paste it somewhere safe, like Notes. If you clear your browser data without a backup, your journal is gone.

## What is inside
A daily card, spreads (including a library of reflection spreads), a study page for all 78 cards, a journal with prompts, tags and search, a dream log, crystals, moon phases, a cat companion with a fishing pond and a Fortune book, and an optional PIN lock.

## Please note
Tarot is for reflection and entertainment. It cannot predict the future, and it is not medical, legal, financial or mental health advice.

Version 5. If you had an earlier version, your saved journal carries over.
"""
files={'app/index.html':html.encode(),'app/sw.js':rd('sw.js','rb'),'app/manifest.webmanifest':rd('manifest.webmanifest','rb'),'app/icon-192.png':rd('icon-192.png','rb'),'app/icon-512.png':rd('icon-512.png','rb'),'Tarot-Crystal-Journal-Offline-App.html':off.encode(),'README.md':readme.encode()}
if wb: files['Printable-Workbook.pdf']=open(wb,'rb').read()
with zipfile.ZipFile(out,'w',zipfile.ZIP_DEFLATED) as z:
    for n,b in files.items():
        i=zipfile.ZipInfo(n,(2026,12,25,0,0,0)); i.compress_type=zipfile.ZIP_DEFLATED; z.writestr(i,b)
print('built',out,sum(len(b) for b in files.values()),'bytes raw;', 'workbook included' if wb else 'NO workbook (add the 17 page PDF when uploading)')
