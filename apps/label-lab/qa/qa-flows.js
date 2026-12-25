const { chromium } = require('playwright');
const R=[]; const ok=(n,c,d='')=>{R.push(c);console.log((c?'PASS ':'FAIL ')+n+(d?' - '+d:''))};
(async()=>{
  const b = await chromium.launch(); const ctx = await b.newContext({ viewport:{width:390,height:844}, permissions:['clipboard-read','clipboard-write'], acceptDownloads:true }); const p = await ctx.newPage(); const errs=[];
  p.on('pageerror',e=>errs.push('PAGE '+e.message)); p.on('console',m=>{if(m.type()==='error'&&!/sw\.js|manifest|icon/.test(m.text()))errs.push('CON '+m.text())});
  const URL=process.argv[2]||'http://127.0.0.1:8770/index.html';
  const ext=[]; p.on('request',r=>{if(!/^(http:\/\/127\.0\.0\.1|file:|data:|blob:)/.test(r.url()))ext.push(r.url())});
  await p.addInitScript(()=>{if(!localStorage.getItem('labellab1'))localStorage.setItem('labellab1',JSON.stringify({v:1,pro:false}))});
  await p.goto(URL); await p.waitForTimeout(500);
  const st=()=>p.evaluate(()=>JSON.parse(localStorage.getItem('labellab1')||'{}'));
  ok('gift screen shows first', !!(await p.$('#gbox')));
  await p.click('#gbox',{force:true}); await p.waitForTimeout(1400); await p.click('#gnext'); await p.waitForTimeout(300);
  await p.fill('#myname','Mia'); await p.fill('#lname','Luna Lane'); await p.click('[data-a="onok"]'); await p.waitForTimeout(400);
  const skipTour=async()=>{if(await p.$('[data-a="tourskip"]')){await p.click('[data-a="tourskip"]');await p.waitForTimeout(150)}};
  await skipTour();
  let s=await st(); ok('onboarding saved name and label', s.me==='Mia'&&s.label.name==='Luna Lane');
  const tool=async k=>{await p.click(`[data-a="tool"][data-k="${k}"]`);await p.waitForTimeout(150)};
  // garments
  for (const g of ['tee','hoodie','crop','skirt','leggings','dress']) { await tool('garment'); await p.click(`[data-a="garment"][data-k="${g}"]`); await p.waitForTimeout(120); }
  s=await st(); ok('garment switches (dress last)', s.designs[0].garment==='dress');
  await p.click('[data-a="garment"][data-k="hoodie"]');
  // colors
  await tool('color'); await p.click('[data-a="c1"][data-c="#ff3d9a"]'); await p.click('[data-a="trim"][data-c="#111111"]');
  // patterns
  await tool('pattern'); let pc=0; for (const k of ['stripes','diag','pin','dots','checks','plaid','hearts','stars','zig','flowers','camo','leo','tie','fade','rain','galaxy','grid','waves']) { await p.click(`[data-a="pat"][data-k="${k}"]`); await p.waitForTimeout(60); const f=await p.evaluate(()=>{const e=document.querySelector('#stage svg path[fill^="url"],#stage svg rect[fill^="url"]');return e?e.getAttribute('fill'):null}); if(f)pc++; }
  ok('all 18 patterns render a fill', pc===18, pc+'');
  await p.click('[data-a="pat"][data-k="hearts"]');
  await p.screenshot({path:'05-hearts.png'});
  // stickers
  await tool('stickers'); await p.click('[data-a="ink"][data-c="#c6ff3d"]');
  const keys=await p.evaluate(()=>Object.keys(window.__LL.STK)); let added=0;
  for (const k of keys.slice(0,6)) { await tool('stickers'); await p.click(`[data-a="addst"][data-k="${k}"]`); await p.waitForTimeout(80); added++; }
  s=await st(); ok('stickers add as layers', s.designs[0].layers.length>=8, s.designs[0].layers.length+'');
  ok('edit tab appears when something is selected', !!(await p.$('[data-a="tool"][data-k="edit"]')));
  // drag the selected layer
  const before=(await st()).designs[0].layers.slice(-1)[0];
  const box=await p.evaluate(()=>{const g=document.querySelector('#stage [data-lid]:last-of-type .in')||document.querySelector('#stage .layers [data-lid]:last-child .in');const r=g.getBoundingClientRect();return{x:r.x+r.width/2,y:r.y+r.height/2}});
  await p.mouse.move(box.x,box.y); await p.mouse.down(); await p.mouse.move(box.x+60,box.y+40,{steps:6}); await p.mouse.up(); await p.waitForTimeout(150);
  const after=(await st()).designs[0].layers.slice(-1)[0]; ok('dragging moves a sticker', after.x!==before.x||after.y!==before.y, `${before.x},${before.y} -> ${after.x},${after.y}`);
  // size/rotate
  await p.evaluate(()=>{const r=document.querySelector('[data-a="esize"]');r.value=250;r.dispatchEvent(new Event('input',{bubbles:true}))}); await p.waitForTimeout(500);
  ok('size slider changes size', (await st()).designs[0].layers.slice(-1)[0].s===2.5);
  await p.click('[data-a="eout"]'); await p.click('[data-a="eflip"]'); await p.click('[data-a="edup"]'); await p.waitForTimeout(100);
  s=await st(); ok('outline, flip, copy work', s.designs[0].layers.length===9 && s.designs[0].layers.some(l=>l.f===-1&&l.o===1));
  await p.click('[data-a="edel"]'); s=await st(); ok('delete works', s.designs[0].layers.length===8);

  // --- realism: fabric, details, back view
  await tool('fabric'); await p.click('[data-a="fabric"][data-k="denim"]'); s=await st(); ok('fabric type saves', s.designs[0].fabric==='denim');
  const hasTex=await p.evaluate(()=>!!document.querySelector('#stage pattern[id$="f"]')); ok('fabric texture renders', hasTex);
  await p.click('[data-a="det"][data-k="stitch"]'); await p.click('[data-a="det"][data-k="zip"]'); s=await st(); ok('details toggle on', s.designs[0].det.stitch===1&&s.designs[0].det.zip===1);
  const nF=(await st()).designs[0].layers.filter(l=>(l.v||'f')==='f').length;
  await p.click('[data-a="view"]'); await p.waitForTimeout(150); ok('back view shows no front layers', (await p.$$('#stage [data-lid]')).length===0);
  await tool('stickers'); await p.click('[data-a="addst"][data-k="star"]'); s=await st(); ok('sticker added on back is tagged back', s.designs[0].layers.slice(-1)[0].v==='b');
  await p.click('[data-a="view"]'); await p.waitForTimeout(150); ok('front view hides the back sticker', (await p.$$('#stage [data-lid]')).length===nF);
  await tool('fabric'); await p.click('[data-a="det"][data-k="zip"]');

  // --- spec sheet and sizes
  await tool('spec'); await p.click('[data-a="size"][data-k="L"]'); await p.fill('#notes','Make it soft please'); await p.waitForTimeout(700); s=await st(); ok('size and notes save', s.designs[0].size==='L'&&s.designs[0].notes==='Make it soft please');
  ok('measurements show for the size', /Chest around.*38/.test(await p.textContent('#panel')));
  await p.click('[data-a="specpic"]'); await p.waitForSelector('#sin img',{timeout:8000}); const spb=await p.evaluate(async()=>{const r=await fetch(document.querySelector('#sin img').src);return (await r.blob()).size}); ok("spec sheet png is real", spb>30000, spb+" bytes");
  const [dls]=await Promise.all([p.waitForEvent('download',{timeout:8000}).catch(()=>null),p.click('[data-a="specsave"]')]); ok('spec sheet downloads', !!dls&&/spec\.png$/.test(dls.suggestedFilename()), dls&&dls.suggestedFilename()); await p.click('[data-a="close"]');
  // text
  await tool('text'); await p.fill('#txt','LUNA'); await p.click('[data-a="font"][data-i="1"]'); await p.click('[data-a="addtxt"]'); await p.waitForTimeout(150);
  s=await st(); const tl=s.designs[0].layers.filter(l=>l.t==='t').pop(); ok('text added with font', tl&&tl.txt==='LUNA'&&tl.fi===1);
  await p.fill('#etxt','LUNA LANE'); await p.waitForTimeout(600); ok('edit text live', (await st()).designs[0].layers.filter(l=>l.t==='t').pop().txt==='LUNA LANE');
  // draw
  await tool('draw'); await p.click('[data-a="drawtog"]'); await p.waitForTimeout(100);
  const sb=await p.evaluate(()=>{const r=document.querySelector('#stage svg').getBoundingClientRect();return{x:r.x,y:r.y,w:r.width,h:r.height}});
  await p.mouse.move(sb.x+sb.w*.35,sb.y+sb.h*.6); await p.mouse.down(); for(let i=0;i<12;i++) await p.mouse.move(sb.x+sb.w*(.35+i*.03),sb.y+sb.h*(.6+Math.sin(i)*.04)); await p.mouse.up(); await p.waitForTimeout(200);
  s=await st(); ok('freehand stroke saved', s.designs[0].layers.some(l=>l.t==='d'&&l.pts.length>5));
  await p.click('[data-a="drawtog"]');
  // undo redo
  const n0=(await st()).designs[0].layers.length; await p.click('#bu'); await p.waitForTimeout(150); ok('undo removes last change', (await st()).designs[0].layers.length===n0-1);
  await p.click('#br'); await p.waitForTimeout(150); ok('redo brings it back', (await st()).designs[0].layers.length===n0);
  await p.screenshot({path:'06-designed.png'});
  // dice
  await p.click('[data-a="dice"]'); await p.waitForTimeout(300); s=await st(); ok('surprise me makes a new look with layers', s.designs[0].layers.length>=2);
  if(!['tee','hoodie','crop','dress'].includes(s.designs[0].garment)){await tool('garment'); await p.click('[data-a="garment"][data-k="hoodie"]');}
  await p.screenshot({path:'07-dice.png'});
  // rename
  await tool('garment'); await p.click('[data-a="rename"]'); await p.fill('#ask','Pink Hearts Hoodie'); await p.click('[data-a="askok"]'); await p.waitForTimeout(150); ok('rename works', (await st()).designs[0].name==='Pink Hearts Hoodie');
  await tool('garment'); await p.click('[data-a="garment"][data-k="tee"]');
  // second design skirt and third dress
  await p.click('[data-a="newd"]'); await p.waitForTimeout(200); await tool('garment'); await p.click('[data-a="garment"][data-k="skirt"]'); await tool('pattern'); await p.click('[data-a="pat"][data-k="plaid"]');
  await p.click('[data-a="tab"][data-k="closet"]'); await p.waitForTimeout(300); await p.screenshot({path:'08-closet.png'});
  s=await st(); ok('two designs in closet', s.designs.length===2 && (await p.$$('.card[data-a="dmenu"]')).length===2);
  // design menu: copy
  await p.click('.card[data-a="dmenu"]'); await p.waitForTimeout(200); await p.click('[data-a="ddup"]'); await p.waitForTimeout(200); ok('copy a design', (await st()).designs.length===3);
  // mix
  await p.click('[data-a="tab"][data-k="mix"]'); await p.waitForTimeout(300); await p.screenshot({path:'09-mix.png'});
  await p.click('[data-a="saveoutfit"]'); await p.waitForTimeout(200); ok('save an outfit', (await st()).outfits.length===1);
  await p.click('[data-a="mt"][data-d="1"]'); await p.click('[data-a="dicemix"]'); await p.waitForTimeout(200);
  // runway
  await p.click('[data-a="tab"][data-k="run"]'); await p.waitForTimeout(300); await p.click('#rp'); await p.waitForTimeout(1800); await p.screenshot({path:'10-runway.png'});
  ok('runway show running with a look', (await p.evaluate(()=>document.querySelector('#look').innerHTML.length))>200);
  await p.click('#rp'); await p.waitForTimeout(200); ok('runway can stop', (await p.textContent('#rp')).includes('Start'));
  // export
  await p.click('[data-a="tab"][data-k="studio"]'); await p.waitForTimeout(300); await p.click('[data-a="savepic"]'); await p.click('[data-a="pic1"]');
  const dl=await p.waitForEvent('download',{timeout:8000}).catch(()=>null); ok('save picture downloads a PNG', !!dl&&/\.png$/.test(dl.suggestedFilename()), dl&&dl.suggestedFilename());
  if(dl){const path=await dl.path();const fs=require('fs');const buf=fs.readFileSync(path);ok('PNG is real and not tiny', buf.slice(1,4).toString()==='PNG'&&buf.length>8000, buf.length+' bytes')}
  await p.click('[data-a="close"]'); await p.click('[data-a="savepic"]'); await p.click('[data-a="pic2"]'); const dl2=await p.waitForEvent('download',{timeout:8000}).catch(()=>null); ok('artwork only PNG downloads', !!dl2); await p.waitForTimeout(300); ok('picture preview sheet shows for press and hold', !!(await p.$('#sin img'))); await p.click('[data-a="close"]');
  // backup / restore
  await p.click('[data-a="settings"]'); await p.click('[data-a="backup"]'); await p.waitForTimeout(300);
  const clip=await p.evaluate(()=>navigator.clipboard.readText()); ok('backup text copied', clip.includes('"app":"labellab"'), clip.length+'');
  await p.click('[data-a="reset"]'); await p.click('[data-a="reset2"]'); await p.waitForTimeout(400); ok('start over wipes back to the starter design', (await st()).designs?.length===1);
  await p.reload(); await p.waitForTimeout(500); if(await p.$('#gbox')){ await p.click('#gbox',{force:true}); await p.waitForTimeout(1400); await p.click('#gnext'); await p.waitForTimeout(200); await p.click('[data-a="onok"]'); await p.waitForTimeout(300); await skipTour();}
  await p.click('[data-a="settings"]'); await p.click('[data-a="restoreopen"]'); await p.fill('#rs',clip);   await p.click('[data-a="restore"]'); await p.waitForTimeout(400); await skipTour();
  s=await st(); ok('restore brings designs and outfit back', s.designs.length>=4&&s.outfits.length===1, s.designs.length+' designs '+s.outfits.length+' outfits');
  await p.click('[data-a="settings"]'); await p.fill('#rs','junk').catch(()=>{}); await p.click('[data-a="restoreopen"]'); await p.fill('#rs','not json'); await p.click('[data-a="restore"]'); await p.waitForTimeout(200); ok('bad backup refused', (await st()).designs.length>=3);
  await p.keyboard.press('Escape'); 
  await p.reload(); await p.waitForTimeout(500); ok('data survives reload', (await st()).designs.length>=3);

  // --- fashion studio upgrades
  await skipTour();
  await p.click('[data-a="mute"]'); s=await st(); ok('mute toggle turns sound off', s.mute===true);
  await p.click('[data-a="mute"]'); s=await st(); ok('mute toggle turns sound back on', s.mute===false);
  await p.click('[data-a="help"]'); await p.waitForTimeout(200); ok('help replays the studio tour', !!(await p.$('[data-a="tournext"]')) && (await p.textContent('#tour')).includes('Front and back'));
  await p.click('[data-a="tournext"]'); await p.waitForTimeout(100); ok('tour step 2 covers tech packs', (await p.textContent('#tour')).includes('Tech packs'));
  await p.click('[data-a="tourskip"]'); await p.waitForTimeout(100); s=await st(); ok('tour skip is remembered', s.tour===true && !(await p.$('#tour.on')));

  if(!(await st()).outfits.length){
    await p.click('[data-a="tab"][data-k="mix"]'); await p.waitForTimeout(250);
    if(await p.$('[data-a="saveoutfit"]')) await p.click('[data-a="saveoutfit"]');
    await p.waitForTimeout(200);
  }
  await p.click('[data-a="tab"][data-k="closet"]'); await p.waitForTimeout(200);
  await p.click('[data-a="seg"][data-k="o"]'); await p.waitForTimeout(200);
  await p.click('.card[data-a="omenu"]'); await p.waitForTimeout(200);
  await p.click('[data-a="opack"]'); await p.waitForTimeout(300);
  const packTxt=await p.textContent('#pack');
  ok('tech pack shows front and back previews', /FRONT/.test(packTxt)&&/BACK/.test(packTxt));
  ok('tech pack shows BOM, colorways and care', /BILL OF MATERIALS/.test(packTxt)&&/COLORWAYS/.test(packTxt)&&/CARE/.test(packTxt)&&/LL-/.test(packTxt));
  await p.fill('#pack .tpnotes','Coverstitch the hem and tack the label.'); await p.waitForTimeout(200);
  s=await st(); ok('construction notes save on the outfit', (s.outfits[0].notes||'').includes('Coverstitch'));
  await p.click('[data-a="packprint"]'); await p.waitForTimeout(150);
  ok('print layout fills a tech pack page', (await p.evaluate(()=>document.querySelector('#printroot').innerHTML)).includes('Fashion tech pack'));
  const packDl=p.waitForEvent('download',{timeout:8000}).catch(()=>null);
  await p.click('[data-a="packpng"]');
  const pdl=await packDl; ok('tech pack PNG card downloads', !!pdl&&/\.png$/.test(pdl.suggestedFilename()), pdl&&pdl.suggestedFilename());
  if(await p.$('[data-a="close"]')) await p.click('[data-a="close"]');
  await p.click('[data-a="packclose"]'); await p.waitForTimeout(150);

  await p.click('.card[data-a="omenu"]'); await p.waitForTimeout(200);
  await p.click('[data-a="osize"]'); await p.waitForTimeout(200);
  ok('sizes sheet shows grading table', !!(await p.$('.sztable')) && (await p.$$('.sztable input')).length===20);
  await p.click('[data-a="fit"][data-k="Oversized"]'); await p.waitForTimeout(150);
  await p.click('[data-a="unit"][data-k="cm"]'); await p.waitForTimeout(150);
  s=await st(); ok('fit style and unit save with the outfit', s.outfits[0].fit==='Oversized'&&s.unit==='cm'&&s.outfits[0].sizes&&s.outfits[0].sizes.M);
  await p.click('[data-a="close"]'); await p.waitForTimeout(150);

  await p.click('[data-a="seg"][data-k="c"]'); await p.waitForTimeout(200);
  await p.click('[data-a="newcol"]'); await p.fill('#ask','Winter Capsule'); await p.click('[data-a="askok"]'); await p.waitForTimeout(250);
  s=await st(); ok('named collection is saved', (s.collections||[]).some(c=>c.name==='Winter Capsule'));
  await p.click('[data-a="addtocol"]'); await p.waitForTimeout(200);
  await p.click('[data-a="coladd"]'); await p.waitForTimeout(150); if(await p.$('#sheet.on [data-a="close"]')) await p.click('#sheet.on [data-a="close"]');
  s=await st(); ok('outfit can join a collection', (s.collections[0].outfitIds||[]).length>=1);

  await p.click('[data-a="tab"][data-k="book"]'); await p.waitForTimeout(250);
  await p.click('[data-a="lbedit"]'); await p.waitForTimeout(200);
  await p.fill('#lbtitle','Runway 01'); await p.fill('#lbseason','Winter 2026'); await p.fill('#lbissue','07');
  await p.click('[data-a="lbtheme"][data-k="gold"]'); await p.waitForTimeout(150);
  await p.click('[data-a="lbsave"]'); await p.waitForTimeout(250);
  const cover=await p.textContent('#lbcover');
  s=await st(); ok('lookbook cover shows label, title, season and issue', /Luna Lane/.test(cover)&&/Runway 01/.test(cover)&&/Winter 2026/.test(cover)&&/07/.test(cover)&&s.lookbook.theme==='gold');
  await p.click('[data-a="lbnext"]'); await p.waitForTimeout(200);
  ok('lookbook pages are swipeable or clickable', (await p.textContent('#main')).includes('LOOK 1'));
  await p.click('[data-a="lbprint"]'); await p.waitForTimeout(150);
  ok('print layout fills lookbook pages', (await p.evaluate(()=>document.querySelector('#printroot').innerHTML)).includes('ISSUE'));
  const covDl=p.waitForEvent('download',{timeout:8000}).catch(()=>null);
  await p.click('[data-a="lbpng"]');
  const cdl=await covDl; ok('lookbook cover PNG downloads', !!cdl&&/\.png$/.test(cdl.suggestedFilename()), cdl&&cdl.suggestedFilename());
  if(await p.$('[data-a="close"]')) await p.click('[data-a="close"]');

  await p.setViewportSize({width:375,height:812}); await p.waitForTimeout(200);
  const overflow=await p.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth+1 && document.body.scrollWidth<=window.innerWidth+1);
  ok('no horizontal overflow on a 375px phone', overflow, await p.evaluate(()=>document.documentElement.scrollWidth+'/'+window.innerWidth));

  const oldCtx=await b.newContext({viewport:{width:390,height:844}});
  const op=await oldCtx.newPage();
  await op.addInitScript(()=>{localStorage.setItem('labellab1',JSON.stringify({v:1,intro:true,me:'Mia',label:{name:'Luna Lane',logo:'circle',color:'#ff3d9a',color2:'#ffffff'},designs:[{id:'old1',name:'Saved tee',garment:'tee',fill:{pat:'solid',c1:'#ffffff',c2:'#ff3d9a',sc:1},sleeve:{same:true,color:'#ffffff'},trim:'#111111',layers:[],ts:1}],outfits:[{id:'oo1',top:'old1',bottom:null,name:'Outfit 1'}],cur:'old1',tab:'studio',closetSeg:'d',mute:false}))});
  await op.goto(URL); await op.waitForTimeout(500);
  const old=await op.evaluate(()=>JSON.parse(localStorage.getItem('labellab1')||'{}'));
  ok('old labellab1 saves still load without data loss', old.designs&&old.designs[0].name==='Saved tee'&&old.outfits[0].name==='Outfit 1'&&old.me==='Mia');
  await oldCtx.close();


  // --- print art, tags, palettes, quests
  await p.click('[data-a="tab"][data-k="studio"]').catch(()=>{}); await p.waitForTimeout(300);
  await p.click('[data-a="savepic"]'); await p.click('[data-a="printart"]'); await p.waitForSelector('#sin img',{timeout:8000}); ok('print art shows size in inches', /About [\d.]+ × [\d.]+ inches/.test(await p.textContent('#sin')));
  const [prdl]=await Promise.all([p.waitForEvent("download",{timeout:8000}).catch(()=>null),p.click('[data-a="printsave"]')]); ok("print art png downloads", !!prdl&&/print-front\.png$/.test(prdl.suggestedFilename()), prdl&&prdl.suggestedFilename());
  await p.click('[data-a="close"]');
  await tool('spec'); await p.click('[data-a="tags"]'); await p.waitForSelector('#sin img'); await p.fill('#slg','Shine on'); await p.click('[data-a="tagsupd"]'); await p.waitForSelector('#sin img'); s=await st(); ok('slogan saves', s.label.slogan==='Shine on');
  const [tdl]=await Promise.all([p.waitForEvent('download',{timeout:8000}).catch(()=>null),p.click('[data-a="tagssave"]')]); ok('tags png downloads', !!tdl, tdl&&tdl.suggestedFilename()); await p.click('[data-a="close"]');
  await tool('color'); await p.click('[data-a="savepal"]'); await p.fill('#ask','Test Pal'); await p.click('[data-a="askok"]'); await p.waitForTimeout(250); s=await st(); ok('palette saves', s.palettes.length===1&&s.palettes[0].colors.length>=2);
  await p.click('[data-a="usepal"]'); ok('palette applies', (await st()).designs[0].fill.c1===s.palettes[0].colors[0]);
  if(await p.evaluate(()=>window.__LL.S().pro))await p.click('#hd [data-a="pro"]'); await tool('garment'); await p.click('[data-a="idea"]'); ok('quest shows', (await p.textContent('#sin')).includes('Design quest')); await p.click('[data-a="qdone"]'); await p.waitForTimeout(200); ok('quest counts', (await st()).qdone===1);
  // --- mix surprise always makes something new
  await p.click('[data-a="tab"][data-k="mix"]'); await p.waitForTimeout(300); const nMix=(await st()).designs.length; await p.click('[data-a="dicemix"]'); await p.waitForTimeout(400); ok('mix surprise makes new pieces', (await st()).designs.length>nMix, nMix+' -> '+(await st()).designs.length);
  // --- make it real checklist
  await p.click('[data-a="tab"][data-k="studio"]'); await p.waitForTimeout(300); await tool('spec'); await p.click('[data-a="mkreal"]'); await p.waitForTimeout(200); const mk=await p.textContent('#sin'); ok('make it real sheet shows checklist and print shop questions', mk.includes('Your checklist')&&mk.includes('Questions to ask a print shop')); await p.click('[data-a="close"]');
  ok('no console or page errors', errs.length===0, errs.slice(0,3).join(' | '));
  ok('no outside requests', ext.length===0, ext.slice(0,2).join(','));
  const f=R.filter(x=>!x).length; console.log('\nFAILED',f,'of',R.length); await b.close(); process.exit(f?1:0);
})().catch(e=>{console.log('CRASH',e.message.slice(0,400));process.exit(2)});
