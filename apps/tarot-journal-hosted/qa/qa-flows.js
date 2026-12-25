const { chromium } = require('playwright');
const URL = process.argv[2] || 'http://127.0.0.1:8766/index.html';
const R = []; const ok = (n, c, d='') => { R.push([c, n, d]); console.log((c?'PASS ':'FAIL ')+n+(d?' - '+d:'')); };
(async()=>{
  const b = await chromium.launch();
  const ctx = await b.newContext({ viewport:{width:390,height:844}, deviceScaleFactor:1, serviceWorkers:'allow', permissions:['clipboard-read','clipboard-write'] });
  const p = await ctx.newPage(); const errs=[], ext=[];
  p.on('pageerror',e=>errs.push(e.message)); p.on('console',m=>{if(m.type()==='error')errs.push('console: '+m.text())});
  p.on('request',r=>{const u=r.url(); if(!u.startsWith('http://127.0.0.1')&&!u.startsWith('data:')&&!u.startsWith('blob:'))ext.push(u)});
  const tab = async k => { await p.click(`[data-act="tab"][data-k="${k}"]`,{force:true}); await p.waitForTimeout(250); };
  const txt = async () => p.evaluate(()=>document.body.innerText);
  const store = async () => p.evaluate(()=>JSON.parse(localStorage.getItem('tcj1')||'{}'));
  await p.goto(URL); await p.waitForTimeout(800);
  ok('loads and shows Today', /Today|daily/i.test(await txt()));
  // every tab renders
  for (const k of ['today','draw','journal','crystals','moon']) { await tab(k); ok('tab '+k+' renders', (await txt()).length>200); }
  // daily card pull
  await tab('today'); const pull = await p.$('[data-act="pull"]'); if (pull) { await pull.click({force:true}); await p.waitForTimeout(900); }
  ok('daily card pull saves a reading', (await store()).readings?.some(r=>String(r.id).startsWith('d-')) === true);
  // adopt a cat
  const adopt = await p.$('[data-act="adopt"]'); 
  if (!adopt) { await p.click('[data-act="catedit"]',{force:true}).catch(()=>{}); }
  let a2 = await p.$('[data-act="adopt"]');
  if (a2) { await p.fill('#catName','Mochi').catch(()=>{}); await a2.click({force:true}); await p.waitForTimeout(600); }
  ok('cat adopted with a name', (await store()).cat?.name === 'Mochi', JSON.stringify((await store()).cat||null));
  // spread draw and save
  await tab('draw'); await p.click('[data-act="spread"][data-k="ppf"]',{force:true}); await p.waitForTimeout(300); await p.click('[data-act="draw"]',{force:true}); await p.waitForTimeout(2500);
  const picks = await p.$$('[data-act="pick"]'); ok('card picker shows a fan of cards', picks.length>=10, String(picks.length));
  for (let i=0;i<3;i++){ const pk = await p.$('[data-act="pick"]:not(.gone)'); if(pk){ await pk.click({force:true}); await p.waitForTimeout(900);} }
  const fa = await p.$('#flipall'); if (fa) { await fa.click({force:true}); await p.waitForTimeout(1500); }
  const sv = await p.$('#svbtn'); const dis = sv ? await sv.isDisabled() : true; ok('save is enabled after cards are turned over', sv && !dis, 'disabled='+dis);
  if (sv && !dis) { await sv.click({force:true}); await p.waitForTimeout(700); }
  const before = (await store()).readings?.length||0; ok('reading saved', before>=2, 'readings='+before);
  // journal shows it, search, delete
  await tab('journal'); await p.click('[data-act="jv"][data-k="read"]',{force:true}).catch(()=>{}); await p.waitForTimeout(300); ok('journal lists readings', (await p.$$('[data-act="del"]')).length>=1);
  await p.fill('#search','zzzzzqq'); await p.waitForTimeout(300); ok('search filters to nothing', (await p.$$('[data-act="del"]')).length===0); await p.fill('#search',''); await p.waitForTimeout(300);
  // dream
  await p.click('[data-act="jv"][data-k="dream"]',{force:true}).catch(()=>{}); await p.waitForTimeout(300);
  await p.fill('#dtitle','Test dream').catch(()=>{}); await p.fill('#dtext','Flying over a lake.').catch(()=>{});
  const sd = await p.$('[data-act="savedream"]'); if (sd) { await sd.click({force:true}); await p.waitForTimeout(500); }
  ok('dream saved', ((await store()).dreams||[]).length>=1, 'dreams='+((await store()).dreams||[]).length);
  // moon: fishing x3 then limit
  await tab('moon'); let casts=0; for(let i=0;i<4;i++){ const c=await p.$('[data-act="cast"]:not([disabled])'); if(!c)break; await c.click({force:true}); casts++; await p.waitForFunction(()=>{const b=document.querySelector('[data-act="cast"]');return b&&(!b.disabled||/No casts/.test(b.textContent))},null,{timeout:15000}).catch(()=>{}); await p.waitForTimeout(400);} 
  ok('fishing works and is limited to 3 a day', casts===3, 'casts='+casts);
  ok('cat is on the dock', await p.evaluate(()=>!!document.querySelector('#pond svg svg')));
  // backup then wipe then restore
  await tab('journal'); const bk = await p.$('[data-act="backup"]'); let backupText=null;
  
  if (bk) { await bk.click({force:true}); await p.waitForTimeout(900); }
  backupText = await p.evaluate(()=>navigator.clipboard.readText()).catch(()=>null);
  ok('backup produces text', !!backupText && backupText.length>50, String((backupText||'').length));
  const snapshot = await store();
  if (backupText) {
    await p.evaluate(()=>localStorage.removeItem('tcj1')); await p.reload(); await p.waitForTimeout(700);
    ok('after wipe the journal is empty', ((await store()).readings||[]).length===0);
    await tab('journal'); const ro = await p.$('[data-act="restoreopen"]'); if (ro) { await ro.click({force:true}); await p.waitForTimeout(400); }
    const box = await p.$('#rs'); if (box) { await box.fill(backupText); const rs = await p.$('[data-act="restore"]'); if (rs) { await rs.scrollIntoViewIfNeeded(); await p.waitForTimeout(300); const reach = await rs.evaluate(e=>{const r=e.getBoundingClientRect();const el=document.elementFromPoint(r.x+r.width/2,r.y+r.height/2);return el===e||e.contains(el)}); ok('Restore button is reachable by a thumb (not hidden under the tab bar)', reach); await rs.click(); await p.waitForTimeout(900);} }
    const after = await store(); ok('restore brings readings back', (after.readings||[]).length===(snapshot.readings||[]).length, (after.readings||[]).length+' vs '+(snapshot.readings||[]).length);
    ok('restore brings the cat back', after.cat?.name==='Mochi');
  }
  // restore garbage is refused and nothing is lost
  const keep = JSON.stringify(await store());
  await p.evaluate(()=>{}); const ro2 = await p.$('[data-act="restoreopen"]'); if (ro2) { await ro2.click({force:true}); await p.waitForTimeout(300); const box=await p.$('#rs'); if(box){ await box.fill('{"not":"a backup"}'); const rs=await p.$('[data-act="restore"]'); if(rs){ await rs.scrollIntoViewIfNeeded(); await rs.click(); await p.waitForTimeout(600);} } }
  ok('a bad backup is refused and data is kept', JSON.stringify(await store())===keep);
  // persistence across reload
  await p.reload(); await p.waitForTimeout(700); ok('data survives reload', ((await store()).readings||[]).length>=2);
  // offline
  await p.waitForTimeout(1200); const sw = await p.evaluate(async()=>{const r=await navigator.serviceWorker?.getRegistration(); return !!(r&&(r.active||r.waiting))});
  ok('service worker is active', sw);
  await ctx.setOffline(true); await p.reload(); await p.waitForTimeout(800); ok('works offline after reload', /Today|Moon|Journal/.test(await txt())); await ctx.setOffline(false);
  // pin
  // theme/settings open
  const st = await p.$('[data-act="settings"]'); if (st) { await st.click({force:true}); await p.waitForTimeout(400); ok('settings opens', (await txt()).length>200); await p.keyboard.press('Escape'); }
  ok('no console or page errors', errs.length===0, errs.slice(0,3).join(' | '));
  ok('no outside requests (fonts and all are inside the file)', ext.length===0, ext.slice(0,3).join(' | '));
  const f = R.filter(x=>!x[0]).length; console.log('\nFAILED', f, 'of', R.length); await b.close(); process.exit(f?1:0);
})().catch(e=>{console.log('CRASH',e.message);process.exit(2)});
