const { chromium } = require('playwright');
const R=[]; const ok=(n,c,d='')=>{R.push(c);console.log((c?'PASS ':'FAIL ')+n+(d?' - '+d:''))};
(async()=>{
  const b = await chromium.launch(); const ctx = await b.newContext({ viewport:{width:390,height:844}, reducedMotion:'reduce' }); const p = await ctx.newPage(); const errs=[];
  p.on('pageerror',e=>errs.push(e.message)); p.on('console',m=>{if(m.type()==='error')errs.push(m.text())});
  const tab=async k=>{await p.click(`[data-act="tab"][data-k="${k}"]`,{force:true});await p.waitForTimeout(300)};
  const store=async()=>p.evaluate(()=>JSON.parse(localStorage.getItem('tcj1')||'{}'));
  // 1. use the OLD build the way an early buyer did
  await p.goto('http://127.0.0.1:8768/old.html'); await p.waitForTimeout(700);
  await tab('today'); await p.click('[data-act="pull"]',{force:true}).catch(()=>{}); await p.waitForTimeout(900);
  if (await p.$('[data-act="adopt"]')) { await p.fill('#catName','Biscuit'); await p.click('[data-act="adopt"]',{force:true}); await p.waitForTimeout(500); }
  await tab('moon'); for (let i=0;i<2;i++){ const c=await p.$('[data-act="cast"]:not([disabled])'); if(c){await c.click({force:true}); await p.waitForTimeout(1500);} }
  await tab('journal'); await p.click('[data-act="jv"][data-k="dream"]',{force:true}).catch(()=>{}); await p.waitForTimeout(200);
  await p.fill('#dtitle','Old dream').catch(()=>{}); await p.fill('#dtext','From the old version.').catch(()=>{}); const sd=await p.$('[data-act="savedream"]'); if(sd){await sd.click({force:true});await p.waitForTimeout(400)}
  const old = await store(); ok('old build saved data', (old.readings||[]).length>=1 && old.cat?.name==='Biscuit', JSON.stringify({r:(old.readings||[]).length,cat:old.cat?.name,d:(old.dreams||[]).length,fish:old.fish?.total}));
  // 2. same phone opens the NEW build
  await p.goto('http://127.0.0.1:8768/index.html'); await p.waitForTimeout(900);
  const nw = await store();
  ok('readings kept', (nw.readings||[]).length===(old.readings||[]).length);
  ok('cat kept', nw.cat?.name==='Biscuit'); ok('dream kept', (nw.dreams||[]).length===(old.dreams||[]).length);
  ok('fishing count kept', (nw.fish?.total|0)===(old.fish?.total|0));
  for (const k of ['today','draw','journal','crystals','moon']) { await tab(k); ok('new build tab '+k+' renders with old data', (await p.evaluate(()=>document.body.innerText)).length>200); }
  ok('cat named Biscuit shown on the dock page', /Biscuit is fishing/.test(await p.evaluate(()=>document.body.innerText)));
  ok('dock and cat drawn', await p.evaluate(()=>!!document.querySelector('#pond svg svg')));
  // 3. pin flow
  await tab('journal'); await p.click('[data-act="settings"]',{force:true}); await p.waitForTimeout(400);
  const np = await p.$('#pinnew'); if (np) { await np.fill('4821'); await p.click('[data-act="setpin"]',{force:true}); await p.waitForTimeout(600); }
  await p.reload(); await p.waitForTimeout(800);
  const locked = await p.$('#pinin'); ok('PIN locks the journal after reload', !!locked);
  if (locked) { await p.fill('#pinin','0000'); await p.keyboard.press('Enter'); await p.waitForTimeout(500); ok('wrong PIN stays locked', !!(await p.$('#pinin')));
    await p.fill('#pinin','4821'); await p.keyboard.press('Enter'); await p.waitForTimeout(700); ok('right PIN opens it', !(await p.$('#pinin')) && (await store()).readings?.length>=1); }
  // 4. a big journal stays fast
  await p.evaluate(()=>{const s=JSON.parse(localStorage.getItem('tcj1'));const base=s.readings[0];for(let i=0;i<400;i++)s.readings.push({...base,id:'x'+i,ts:Date.now()-i*1e6});localStorage.setItem('tcj1',JSON.stringify(s))});
  await p.reload(); await p.waitForTimeout(500); const t0=Date.now(); await tab('journal'); const dt=Date.now()-t0; ok('journal with 400 readings opens fast', dt<3000, dt+'ms');
  ok('no errors during any of it', errs.length===0, errs.slice(0,3).join(' | '));
  const f=R.filter(x=>!x).length; console.log('\nFAILED',f,'of',R.length); await b.close(); process.exit(f?1:0);
})().catch(e=>{console.log('CRASH',e.message);process.exit(2)});
