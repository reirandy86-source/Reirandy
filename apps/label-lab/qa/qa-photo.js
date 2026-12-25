const { chromium } = require('playwright');
const R=[]; const ok=(n,c,d='')=>{R.push(c);console.log((c?'PASS ':'FAIL ')+n+(d?' - '+d:''))};
(async()=>{
 const b=await chromium.launch(); const URL=process.argv[2]||'http://127.0.0.1:8770/index.html';
 const mk=(g,c1,x)=>Object.assign({id:'d'+g,name:g,garment:g,fill:{pat:'solid',c1,c2:'#ff3d9a',sc:1},sleeve:{same:true,color:c1},trim:'#e6e3ec',layers:[],ts:1},x||{});
 const GK=['tee','hoodie','crop','skirt','leggings','dress'], ds=GK.map((g,i)=>mk(g,['#3d7bff','#ff3d9a','#c6ff3d','#7a3dff','#111111','#ffd23d'][i]));
 const ctx=await b.newContext({viewport:{width:390,height:844}}); const p=await ctx.newPage(); const errs=[]; p.on('pageerror',e=>errs.push(e.message)); p.on('console',m=>{if(m.type()==='error'&&!/sw\.js|manifest|icon/.test(m.text()))errs.push(m.text())});
 const ext=[]; p.on('request',r=>{if(!/^(http:\/\/127\.0\.0\.1|file:|data:|blob:)/.test(r.url()))ext.push(r.url())});
 await p.addInitScript(d=>{if(!localStorage.getItem('labellab1'))localStorage.setItem('labellab1',JSON.stringify({v:1,intro:true,me:'Mia',designs:d,cur:d[0].id,tab:'studio',tour:true}))},ds);
 await p.goto(URL); await p.waitForTimeout(900);
 ok('photo images are mounted once', await p.evaluate(()=>document.querySelectorAll('#phdefs image').length)===24);
 ok('stage uses a photo mask for the garment', !!(await p.$('#stage svg mask')));
 // every garment, front and back
 for(const g of GK){ for(const v of ['f','b']){ const r=await p.evaluate(([g,v])=>{const L=window.__LL;const d=L.S().designs.find(x=>x.garment===g);const el=document.createElement('div');el.innerHTML=L.gsvg(d,{id:'t'+g+v,view:v});document.body.appendChild(el);const m=el.querySelector('use');const ok=!!m&&m.getAttribute('href')==='#ph_'+g+'_'+v;el.remove();return ok},[g,v]); ok('photo '+g+' '+v,r) } }
 // art layers are clipped to the garment and shaded
 await p.evaluate(()=>{const L=window.__LL,d=L.S().designs[0];d.layers=[{id:'a1',t:'text',x:150,y:150,txt:'HI',sc:1,rot:0,c:'#fff',v:'f',f:'sans'}]});
 const lay=await p.evaluate(()=>{const L=window.__LL,d=L.S().designs[0];const el=document.createElement('div');el.innerHTML=L.gsvg(d,{id:'tl'});const m=el.querySelector('mask');const g=el.querySelector('g[mask] .layers');return {mask:!!m,inMask:!!g,n:g?g.children.length:0}});
 ok('art layers sit inside the garment mask', lay.mask&&lay.inMask&&lay.n>=1, JSON.stringify(lay));
 await p.evaluate(()=>{const d=window.__LL.S().designs[0];window.__saved=d.layers;d.layers=[]});errs.length=0;
 // exports embed the photo (a standalone picture cannot see the page)
 const png=await p.evaluate(async()=>{const L=window.__LL,d=L.S().designs[0];const bl=await L.pngOf(d,false);const u=URL.createObjectURL(bl);const img=new Image();await new Promise((r,j)=>{img.onload=r;img.onerror=j;img.src=u});const c=document.createElement('canvas');c.width=300;c.height=340;const x=c.getContext('2d');x.drawImage(img,0,0,300,340);const px=x.getImageData(150,175,1,1).data;const bg=x.getImageData(8,8,1,1).data;return{px:[...px],bg:[...bg],size:bl.size}});
 ok('exported picture shows the colored garment, not a blank', png.px[2]>150&&png.px[0]<140&&png.size>20000, JSON.stringify(png));
 // drawn look switch + fallbacks
 const looks=await p.evaluate(()=>{const L=window.__LL,d=L.S().designs[0];const a=L.photoOK(d,{});L.S().look='drawn';const b2=L.photoOK(d,{});L.S().look='photo';d.det={pocket:1};const c=L.photoOK(d,{});d.det={stitch:1};const e=L.photoOK(d,{});d.det={};d.sleeve={same:false,color:'#f00'};const f=L.photoOK(d,{});d.sleeve={same:true,color:d.fill.c1};return{a,b2,c,e,f}});
 ok('photo look is the default', looks.a===true);
 ok('drawn look switch turns photos off', looks.b2===false);
 ok('a pocket stays on the photo', looks.c===true);
 ok('top stitching alone keeps the photo', looks.e===true);
 ok('contrast sleeves stay on the photo', looks.f===true);
 // toggle in the UI
 await p.evaluate(()=>{const L=window.__LL;L.S().look='photo'});
 await p.click('[data-a="tool"][data-k="garment"]'); await p.waitForTimeout(150);
 await p.click('[data-a="look"][data-k="drawn"]'); await p.waitForTimeout(250);
 ok('tapping Drawn look saves and redraws', (await p.evaluate(()=>JSON.parse(localStorage.getItem('labellab1')).look))==='drawn' && !(await p.$('#stage svg mask')));
 await p.click('[data-a="look"][data-k="photo"]'); await p.waitForTimeout(250);
 ok('tapping Photo look brings the photo back', !!(await p.$('#stage svg mask')));
 // other tabs still render with photos and no page errors
 for(const t of ['closet','mix','run','book']){ await p.click(`[data-a="tab"][data-k="${t}"]`); await p.waitForTimeout(500); }
 ok('closet, mix, runway and book open without errors', errs.length===0, errs.slice(0,2).join(' | '));
 ok('no outside network calls', ext.length===0, ext.slice(0,2).join(' '));

 // upload your own artwork
 await p.click('[data-a="tab"][data-k="studio"]'); await p.waitForTimeout(300);
 await p.click('[data-a="tool"][data-k="stickers"]'); await p.waitForTimeout(200);
 ok('upload button is on the Stickers tab', !!(await p.$('[data-a="upart"]')));
 await p.setInputFiles('#upf', require('path').join(__dirname,'test-art.png')); await p.waitForTimeout(900);
 const up=await p.evaluate(()=>{const S=JSON.parse(localStorage.getItem('labellab1')),d=S.designs[0],l=d.layers.find(x=>x.t==='i');return{has:!!l,img:l?!!(S.imgs&&S.imgs[l.k]&&/^data:image\//.test(S.imgs[l.k].src)):false,ar:l&&S.imgs[l.k]?S.imgs[l.k].ar:0,dom:!!document.querySelector('#stage image[href^="data:image"]')}});
 ok('uploaded art becomes a layer and is saved', up.has&&up.img&&Math.abs(up.ar-1.5)<.01, JSON.stringify(up));
 ok('uploaded art shows on the garment', up.dom);
 const pr=await p.evaluate(async()=>{try{const L=window.__LL;const bl=await L.pngOf(L.cur(),true);return bl?bl.size:0}catch(e){return -1}});
 ok('print art export includes the upload', pr>3000, String(pr));
 ok('no page errors after upload', errs.length===0, errs.slice(0,2).join(' | '));

 // print-ready exports and colors
 const ci=await p.evaluate(()=>{const L=window.__LL;return{navy:L.colorInfo('#1c2a5a'),red:L.colorInfo('#ff0000'),black:L.colorInfo('#000000'),white:L.colorInfo('#ffffff')}});
 ok('CMYK estimate is right for pure colors', ci.red.cmyk.join()==='0,100,100,0'&&ci.black.cmyk.join()==='0,0,0,100'&&ci.white.cmyk.join()==='0,0,0,0', JSON.stringify([ci.red.cmyk,ci.black.cmyk,ci.white.cmyk]));
 ok('custom colors get a sensible nearest name', ci.navy.name==='Navy', ci.navy.name);
 const pngi=await p.evaluate(async()=>{const L=window.__LL,d=L.cur();const r=await L.printPng(d,'f');if(!r)return null;const dpi=Math.round(r.inf.px/r.inf.W);const b2=await L.pngDpi(r.blob,dpi);const u=new Uint8Array(await b2.arrayBuffer());let off=8,found=null;while(off<u.length){const len=new DataView(u.buffer).getUint32(off),ty=String.fromCharCode(...u.subarray(off+4,off+8));if(ty==='pHYs'){const dv=new DataView(u.buffer,off+8);found={x:dv.getUint32(0),u:u[off+16]}}off+=12+len;if(ty==='IDAT')break}const img=new Image();img.src=URL.createObjectURL(b2);await new Promise((a,b)=>{img.onload=a;img.onerror=b});return{dpi,found,w:img.naturalWidth,okpng:u[1]===0x50}});
 ok('print PNG carries its true dpi and still opens', pngi&&pngi.okpng&&pngi.found&&pngi.found.u===1&&Math.abs(pngi.found.x-Math.round(pngi.dpi/0.0254))<=1&&pngi.w>100, JSON.stringify(pngi));
 const sv=await p.evaluate(async()=>{const L=window.__LL,r=await L.printSvg(L.cur(),'f');if(!r)return null;const t=await r.blob.text();return{inch:/width="[\d.]+in" height="[\d.]+in"/.test(t),vb:/viewBox="/.test(t),img:/<image /.test(t),xml:t.startsWith('<?xml')}});
 ok('vector SVG is sized in real inches and keeps the picture', sv&&sv.inch&&sv.vb&&sv.img&&sv.xml, JSON.stringify(sv));
 await p.click('[data-a="tool"][data-k="spec"]'); await p.waitForTimeout(200);
 ok('Spec tab lists print colors with Pantone boxes', (await p.$$('.pmsin')).length>=2);
 await p.fill('.pmsin >> nth=0','PMS 2767 C'); await p.waitForTimeout(900);
 const pm=await p.evaluate(()=>{const S=JSON.parse(localStorage.getItem('labellab1'));return S.designs[0].pms});
 ok('typed Pantone code is saved on the design', pm&&Object.values(pm).includes('PMS 2767 C'), JSON.stringify(pm));
 const sh=await p.evaluate(()=>{const L=window.__LL;const t=L.specSVG(L.cur());return /Pantone PMS 2767 C/.test(t)&&/C\d+ M\d+ Y\d+ K\d+/.test(t)});
 ok('spec sheet shows CMYK and the Pantone code', sh);
 await p.click('[data-a="mkreal"]'); await p.waitForTimeout(300); await p.click('[data-a="printart"]'); await p.waitForTimeout(1500);
 ok('print sheet shows save PNG and save SVG buttons', !!(await p.$('[data-a="printsave"]'))&&!!(await p.$('[data-a="printsvg"]')));
 await p.screenshot({path:'/tmp/print-sheet.png'}); await p.evaluate(()=>{document.querySelector('#sheet').classList.remove('on')}); await p.waitForTimeout(200);
 ok('no page errors in print and color tools', errs.length===0, errs.slice(0,2).join(' | '));

 // chunk 2: garment charts, colorways, placement in inches, pro mode
 const ch=await p.evaluate(()=>{const L=window.__LL;const rows=g=>L.specSVG(Object.assign({},L.cur(),{garment:g,layers:[]}));return{tee:/Shoulder to shoulder/.test(rows('tee')),leg:/Front rise/.test(rows('leggings'))&&/Inseam/.test(rows('leggings')),hood:/Hood height/.test(rows('hoodie')),skirt:/Hem sweep/.test(rows('skirt')),dress:/Strap spacing/.test(rows('dress')),vb:rows('tee').match(/viewBox="0 0 900 (\d+)"/)[1]}});
 ok('spec sheet size guide is specific to each garment', ch.tee&&ch.leg&&ch.hood&&ch.skirt&&ch.dress, JSON.stringify(ch));
 ok('spec sheet grows to fit the rows', +ch.vb>1300, ch.vb);
 await p.click('[data-a="tab"][data-k="studio"]'); await p.waitForTimeout(250); await p.click('[data-a="tool"][data-k="color"]'); await p.waitForTimeout(250);
 await p.click('[data-a="cwsave"]'); await p.waitForTimeout(200); await p.fill('#ask','Midnight'); await p.click('[data-a="askok"]'); await p.waitForTimeout(300);
 await p.click('[data-a="c1"][data-c="#ff3d9a"]').catch(()=>{}); await p.waitForTimeout(200);
 await p.click('[data-a="cwsave"]'); await p.waitForTimeout(200); await p.fill('#ask','Pink pop'); await p.click('[data-a="askok"]'); await p.waitForTimeout(300);
 const cw=await p.evaluate(()=>{const d=JSON.parse(localStorage.getItem('labellab1')).designs[0];return{n:(d.cw||[]).length,names:(d.cw||[]).map(x=>x.name),c1:d.fill.c1}});
 ok('two named colorways are saved', cw.n===2&&cw.names.join()==='Midnight,Pink pop', JSON.stringify(cw));
 await p.click('[data-a="cwapply"] >> nth=0'); await p.waitForTimeout(300);
 const cw2=await p.evaluate(()=>JSON.parse(localStorage.getItem('labellab1')).designs[0].fill.c1);
 ok('tapping a colorway applies its colors', cw2!==cw.c1, cw2+' vs '+cw.c1);
 // placement inches: select the art layer
 await p.evaluate(()=>{});
 await p.click('[data-a="tool"][data-k="stickers"]'); await p.setInputFiles('#upf', require('path').join(__dirname,'test-art.png')); await p.waitForTimeout(900);
 const plin=await p.$$('.plin');
 ok('selected art shows width, height, across and down in inches', plin.length===4);
 const w0=await p.inputValue('.plin[data-k="w"]'); await p.fill('.plin[data-k="w"]','4'); await p.waitForTimeout(900);
 const w1=await p.evaluate(()=>{const L=window.__LL,d=L.cur(),l=d.layers.find(x=>x.t==='i'&&x.id);return L.S&&l?1:0});
 const w2=await p.inputValue('.plin[data-k="w"]').catch(()=>null);
 await p.click('[data-a="tab"][data-k="closet"]'); await p.click('[data-a="tab"][data-k="studio"]'); await p.waitForTimeout(300);
 const lw=await p.evaluate(()=>{const L=window.__LL,d=L.cur();const l=d.layers.filter(x=>x.t==='i').pop();const el=document.querySelector('#stage [data-lid="'+l.id+'"] .in');const b=el.getBBox();return +(b.width*(l.s||1)*(l.f||1)*(((window.__LL.S().designs[0].size?0:0)||0)||0)).toFixed(2)});
 const wIn=await p.evaluate(()=>{const L=window.__LL,d=L.cur();const l=d.layers.filter(x=>x.t==='i').pop();const el=document.querySelector('#stage [data-lid="'+l.id+'"] .in');const b=el.getBBox();const si=Math.max(0,['XS','S','M','L','XL'].indexOf(d.size||'M'));const m=30+si*2;const k=(m/2)/144;return +(b.width*(l.s||1)*(l.f||1)*k).toFixed(2)});
 ok('typing a width of 4 inches sets the art to about 4 inches', Math.abs(wIn-4)<0.25, String(wIn));
 ok('pro mode is on by default', (await p.evaluate(()=>window.__LL.S().pro))===true);
 await p.click('#hd [data-a="pro"]'); await p.waitForTimeout(250);
 ok('header PRO chip turns it off', (await p.evaluate(()=>window.__LL.S().pro))===false);
 await p.click('[data-a="settings"]'); await p.waitForTimeout(250); await p.click('#sin [data-a="pro"]'); await p.waitForTimeout(250);
 ok('pro mode saves', (await p.evaluate(()=>JSON.parse(localStorage.getItem('labellab1')).pro))===true);
 await p.evaluate(()=>{document.querySelector('#sheet').classList.remove('on')});
 await p.click('[data-a="tool"][data-k="garment"]'); await p.waitForTimeout(250);
 ok('pro mode hides the design quest button', !(await p.$('[data-a="idea"]')));
 ok('no page errors in chunk 2', errs.length===0, errs.slice(0,2).join(' | '));

 // chunk 3: tech pack PDF and client proof
 const pdf=await p.evaluate(async()=>{const L=window.__LL,d=L.cur();d.cw=[{id:'w1',name:'Midnight',fill:Object.assign({},d.fill,{c1:'#141a3a'}),trim:d.trim,sleeve:{same:true,color:'#141a3a'}}];const b=await L.techPackPdf([d]);const u=new Uint8Array(await b.arrayBuffer());const txt=new TextDecoder('latin1').decode(u);const pr=await L.proofHtml(d);return{head:String.fromCharCode(...u.subarray(0,5)),pages:(txt.match(/\/Type \/Page /g)||[]).length,eof:txt.trim().endsWith('%%EOF'),size:u.length,imgs:(pr.match(/data:image\/jpeg/g)||[]).length,ext:/https?:\/\/(?!www\.w3)/.test(pr.replace(/xmlns="[^"]*"/g,'')),mail:/mailto:/.test(pr),cwn:/Midnight/.test(pr)}});
 ok('tech pack is a real 4 page PDF', pdf.head==='%PDF-'&&pdf.pages===4&&pdf.eof&&pdf.size>50000, JSON.stringify(pdf));
 ok('client proof has front and back pictures, colorways and reply buttons, no outside links', pdf.imgs===2&&pdf.mail&&pdf.cwn&&!pdf.ext, JSON.stringify(pdf));
 const pg=await p.evaluate(()=>{const L=window.__LL;const pgs=L.techPackPages(L.cur(),{name:'x',style:'S-1',rev:1,date:'2026-01-01'});return pgs.map(s=>[/ARTWORK PLACEMENT|MEASUREMENTS AND GRADING|COLORWAYS, MATERIALS/.test(s),/TBD/.test(s),s.length])});
 ok('pages 2 to 4 carry their headings', pg[1][0]&&pg[2][0]&&pg[3][0]);
 ok('no page errors in chunk 3', errs.length===0, errs.slice(0,2).join(' | '));

 // chunk 4: layers (lock, hide, order) and brand library
 await p.evaluate(()=>{localStorage.removeItem('x')});
 await p.click('[data-a="tool"][data-k="stickers"]'); await p.waitForTimeout(200);
 const before=await p.evaluate(()=>window.__LL.cur().layers.length);
 await p.click('[data-a="addst"] >> nth=2'); await p.waitForTimeout(300);
 await p.click('[data-a="addst"] >> nth=3').catch(()=>{});
 await p.click('[data-a="tool"][data-k="stickers"]'); await p.waitForTimeout(200);
 await p.click('[data-a="addst"] >> nth=3'); await p.waitForTimeout(300);
 await p.click('[data-a="tool"][data-k="layers"]'); await p.waitForTimeout(250);
 const rows=await p.$$('[data-a="lyrsel"]');
 ok('layers tab lists every piece of art', rows.length>=before+2, rows.length+' vs '+before);
 const top0=await p.evaluate(()=>window.__LL.cur().layers.slice(-1)[0].id);
 await p.click('[data-a="lyrdn"] >> nth=0'); await p.waitForTimeout(250);
 const top1=await p.evaluate(()=>window.__LL.cur().layers.slice(-1)[0].id);
 ok('move down changes the order', top0!==top1);
 await p.click('[data-a="lyrlock"] >> nth=0'); await p.waitForTimeout(250);
 const lk=await p.evaluate(()=>{const d=window.__LL.cur(),l=d.layers.slice(-1)[0];return{lock:!!l.lock,x:l.x,id:l.id}});
 ok('lock is saved on the layer', lk.lock);
 const box=await p.evaluate(id=>{const e=document.querySelector('#stage [data-lid="'+id+'"] .in');const r=e.getBoundingClientRect();return{x:r.x+r.width/2,y:r.y+r.height/2}},lk.id);
 await p.mouse.move(box.x,box.y); await p.mouse.down(); await p.mouse.move(box.x+60,box.y+50,{steps:6}); await p.mouse.up(); await p.waitForTimeout(250);
 const x2=await p.evaluate(id=>window.__LL.cur().layers.find(l=>l.id===id).x,lk.id);
 ok('a locked layer cannot be dragged', x2===lk.x, lk.x+' -> '+x2);
 await p.click('[data-a="tool"][data-k="layers"]').catch(()=>{}); await p.waitForTimeout(200);
 await p.evaluate(()=>{window.scrollTo(0,0)});
 await p.click('[data-a="lyrhide"] >> nth=1'); await p.waitForTimeout(250);
 const hid=await p.evaluate(()=>{const d=window.__LL.cur();const h=d.layers.filter(l=>l.hide);return{n:h.length,drawn:h.length?!!document.querySelector('#stage [data-lid="'+h[0].id+'"]'):null}});
 ok('hidden layer is saved but not drawn', hid.n===1&&hid.drawn===false, JSON.stringify(hid));
 // brand library
 await p.click('[data-a="tool"][data-k="stickers"]'); await p.setInputFiles('#upf', require('path').join(__dirname,'test-art.png')); await p.waitForTimeout(900);
 await p.click('[data-a="brandsave"]'); await p.waitForTimeout(250);
 const br=await p.evaluate(()=>JSON.parse(localStorage.getItem('labellab1')).brand);
 ok('logo saved to the brand library', br&&br.imgs&&br.imgs.length===1, JSON.stringify(br&&br.imgs));
 await p.click('[data-a="tool"][data-k="stickers"]'); await p.waitForTimeout(250);
 const n0=await p.evaluate(()=>window.__LL.cur().layers.length);
 await p.click('[data-a="brandadd"]'); await p.waitForTimeout(300);
 const n1=await p.evaluate(()=>window.__LL.cur().layers.length);
 ok('tapping a brand logo adds it to the design', n1===n0+1);
 await p.click('[data-a="tool"][data-k="color"]'); await p.waitForTimeout(250);
 await p.click('[data-a="brandcolsave"]'); await p.waitForTimeout(250);
 const bc=await p.evaluate(()=>JSON.parse(localStorage.getItem('labellab1')).brand.colors);
 ok('fabric color saved as a brand color', bc&&bc.length===1, JSON.stringify(bc));
 ok('brand library and layers have no page errors', errs.length===0, errs.slice(0,2).join(' | '));

 // chunk 5: six more garments
 const ng=await p.evaluate(async()=>{const L=window.__LL,out={};for(const g of ['longsleeve','tank','polo','jacket','joggers','shorts']){const d=Object.assign({},L.cur(),{garment:g,layers:[{id:'z1',t:'t',txt:'HI',fi:0,c:'#fff',o:0,s:1,x:150,y:120,r:0,v:'f'}],det:{pocket:1,stripe:1,stitch:1},sleeve:{same:false,color:'#ffb703'},trim:'#c6ff3d'});const sf=L.gsvg(d,{id:'q'+g,view:'f'}),sb=L.gsvg(d,{id:'r'+g,view:'b'});const sp=L.specSVG(d);const pg=L.techPackPages(d,{name:g,style:'X',rev:1,date:'2026-01-01'});let png=null;try{const b=await L.pngOf(d,'f');png=b&&b.size}catch(e){png='err '+e.message}out[g]={photo:/ph_/.test(sf)&&/ph_/.test(sb),meas:/Point of measure|SIZE GUIDE/.test(sp),pages:pg.length,png}}return out});
 for(const g in ng) ok('new garment '+g+' draws the photo front and back, spec sheet and tech pack work', ng[g].photo&&ng[g].meas&&ng[g].pages===4, JSON.stringify(ng[g]));
 const tiles=await p.evaluate(()=>{document.querySelector('[data-a="tool"][data-k="garment"]').click();return document.querySelectorAll('.gar button').length});
 ok('garment picker shows 12 garments', tiles===12, String(tiles));
 ok('no page errors in chunk 5', errs.length===0, errs.slice(0,2).join(' | '));

 // chunk 6: pro mode polish
 await p.evaluate(()=>{const L=window.__LL;});
 const prm=await p.evaluate(()=>{const on=document.body.classList.contains('pro');const tabs=[...document.querySelectorAll('#nav button')].map(b=>b.textContent.replace(/\W/g,'').trim());const vis=s=>[...document.querySelectorAll(s)].some(e=>e.offsetParent!==null);return{on,tabs,dice:vis('[data-a="dice"]'),dm:vis('[data-a="dicemix"]')}});
 ok('pro mode is on after the switch', prm.on, JSON.stringify(prm));
 ok('pro mode renames the tabs and hides the dice', prm.tabs.join().includes('Designs')&&prm.tabs.join().includes('Lookbook')&&!prm.dice&&!prm.dm, JSON.stringify(prm));
 await p.evaluate(()=>document.querySelector('#sheet').classList.remove('on'));
 await p.click('[data-a="settings"]'); await p.waitForTimeout(250); await p.click('#sin [data-a="pro"]'); await p.waitForTimeout(250);
 const prm2=await p.evaluate(()=>({on:document.body.classList.contains('pro'),tabs:[...document.querySelectorAll('#nav button')].map(b=>b.textContent.replace(/\W/g,'').trim()).join()}));
 ok('turning pro mode off brings the friendly names back', !prm2.on&&prm2.tabs.includes('Closet'), JSON.stringify(prm2));
 ok('no page errors in chunk 6', errs.length===0, errs.slice(0,2).join(' | '));
 await p.evaluate(()=>document.querySelector('#sheet').classList.remove('on'));

 // chunk 7: share link (service is mocked in the page)
 await p.evaluate(()=>{window.__calls=[];const db={};window.fetch=async(u,o)=>{o=o||{};window.__calls.push([o.method||'GET',u]);const m=o.method||'GET';if(m==='POST'&&/\/api\/proof$/.test(u))return new Response((()=>{const i='abcdefghij'+String(window.__calls.length).padStart(10,'0');return JSON.stringify({id:i,url:'https://share.test/p/'+i,delete_token:'tok'})})(),{status:201});if(/answers$/.test(u))return new Response(JSON.stringify({answers:[{answer:'changes',name:'Sam',note:'Bigger logo',at:'2026-12-25T10:00:00Z'}]}));if(m==='DELETE')return new Response('{}',{status:200});return new Response('{}',{status:404})}});
 await p.click('[data-a="tool"][data-k="spec"]'); await p.waitForTimeout(250);
 await p.click('[data-a="sharemake"]'); await p.waitForTimeout(250);
 ok('share link asks for the service first', !!(await p.$('#shurl')));
 await p.fill('#shurl','http://insecure.test'); await p.fill('#shkey','k1'); await p.click('[data-a="sharesave"]'); await p.waitForTimeout(200);
 ok('service address must be https', !(await p.evaluate(()=>JSON.parse(localStorage.getItem('labellab1')).share)));
 await p.fill('#shurl','https://share.test'); await p.fill('#shkey','k1'); await p.click('[data-a="sharesave"]'); await p.waitForTimeout(250);
 await p.click('[data-a="sharemake"]'); await p.waitForTimeout(250);
 ok('it asks before uploading anything', !!(await p.$('[data-a="sharego"]')) && (await p.evaluate(()=>window.__calls.length))===0);
 await p.click('[data-a="sharego"]'); await p.waitForTimeout(1500);
 const shr=await p.evaluate(()=>({calls:window.__calls,links:(JSON.parse(localStorage.getItem('labellab1')).links||[]).length,txt:document.querySelector('#sin').textContent}));
 ok('link is made and shown', shr.calls.some(c=>c[0]==='POST'&&/share\.test\/api\/proof$/.test(c[1]))&&shr.links===1&&/share\.test\/p\//.test(shr.txt), JSON.stringify(shr).slice(0,200));
 await p.click('[data-a="shareanswers"]'); await p.waitForTimeout(500);
 ok('client answers can be read', /Bigger logo/.test(await p.evaluate(()=>document.querySelector('#sin').textContent)));
 await p.evaluate(()=>document.querySelector('#sheet').classList.remove('on'));
 await p.click('[data-a="sharemake"]'); await p.waitForTimeout(200); await p.click('[data-a="sharego"]'); await p.waitForTimeout(1200);
 await p.click('[data-a="sharedel"]'); await p.waitForTimeout(500);
 ok('deleting a link calls the service and forgets it', (await p.evaluate(()=>window.__calls.some(c=>c[0]==='DELETE')))&&(await p.evaluate(()=>(JSON.parse(localStorage.getItem('labellab1')).links||[]).length))===1);
 await p.evaluate(()=>document.querySelector('#sheet').classList.remove('on'));
 ok('no page errors in chunk 7', errs.length===0, errs.slice(0,2).join(' | '));

 // chunk 8: fixes from the independent test
 const fx=await p.evaluate(()=>{const L=window.__LL;const out={};for(const g of ['joggers','shorts']){const d=L.cur();d.garment='tee';d.layers=[{t:'s',id:'a1',k:'logo',x:118,y:104,s:.5,r:0,c:'#fff',v:'f'},{t:'t',id:'a2',txt:'MY LABEL',fi:0,x:150,y:196,s:.62,r:0,c:'#fff',v:'f'}];out[g]=null}return out});
 await p.evaluate(()=>{const d=window.__LL.cur();d.garment='tee';d.layers=[{t:'s',id:'a1',k:'logo',x:118,y:104,s:.5,r:0,c:'#fff',v:'f'},{t:'t',id:'a2',txt:'MY LABEL',fi:0,x:150,y:196,s:.62,r:0,c:'#fff',v:'f'}]});
 await p.click('[data-a="tool"][data-k="garment"]'); await p.waitForTimeout(250);
 for(const g of ['joggers','shorts']){ await p.click('[data-a="garment"][data-k="'+g+'"]'); await p.waitForTimeout(300);
  const r=await p.evaluate(()=>window.__LL.cur().layers.map(l=>[l.x,l.y]));
  ok('switching to '+g+' lifts the art above the leg gap, no overlap', r.every(q=>q[1]<=116&&Math.abs(q[0]-150)<2)&&Math.abs(r[0][1]-r[1][1])>=30, JSON.stringify(r)); }
 const sl=await p.evaluate(async()=>{const L=window.__LL,d=Object.assign({},L.cur(),{garment:'crop',layers:[],fill:Object.assign({},L.cur().fill,{c1:'#ffffff'}),sleeve:{same:false,color:'#0000ff'}});const mk=bk=>{const h=document.createElement('div');h.innerHTML=L.gsvg(d,{id:'z'+bk,view:bk?'b':'f'});return h};return /clip-rule="evenodd"/.test(L.gsvg(d,{id:'zz',view:'b'}))});
 ok('crop back uses a sleeve mask that stops at the cuff line', sl);
 ok('no page errors in chunk 8', errs.length===0, errs.slice(0,2).join(' | '));
 // speed
 await p.click('[data-a="tab"][data-k="closet"]'); const t0=Date.now(); await p.evaluate(()=>{const L=window.__LL;for(let i=0;i<30;i++){const el=document.createElement('div');el.innerHTML=L.gsvg(L.S().designs[i%6],{id:'sp'+i});document.body.appendChild(el);el.remove()}}); const dt=Date.now()-t0;
 ok('30 thumbnails build fast', dt<400, dt+'ms');
 await b.close(); const f=R.filter(x=>!x).length; console.log(f?`\nFAILED ${f} of ${R.length}`:`\nALL ${R.length} PASSED`); process.exit(f?1:0)})();
