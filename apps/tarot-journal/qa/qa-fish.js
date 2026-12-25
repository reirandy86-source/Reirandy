// Fortune book tests. Usage: node qa-fish.js URL
const { chromium } = require('playwright');
const R=[]; const ok=(n,c,d='')=>{R.push(c);console.log((c?'PASS ':'FAIL ')+n+(d?' - '+d:''))};
(async()=>{
 const b=await chromium.launch(); const ctx=await b.newContext({viewport:{width:390,height:844},reducedMotion:'reduce'}); const p=await ctx.newPage(); const errs=[];
 p.on('pageerror',e=>errs.push(e.message)); p.on('console',m=>{if(m.type()==='error')errs.push(m.text())});
 await p.addInitScript(()=>{if(!localStorage.getItem('tcj1'))localStorage.setItem('tcj1',JSON.stringify({name:'P',readings:[],crystals:{},custom:[],moonlog:[],spreads:[],giftSeen:1,catches:[{ts:1700000000000,k:'fortune'}]}))});
 await p.goto(process.argv[2]); await p.waitForTimeout(800); await p.click('[data-act="tab"][data-k="moon"]',{force:true}); await p.waitForTimeout(300);
 await p.evaluate(()=>{window.__r=Math.random;Math.random=()=>0.9}); // always a plain fortune
 const st=()=>p.evaluate(()=>JSON.parse(localStorage.getItem('tcj1')));
 ok('cozy corner has a Fortune book button', (await p.textContent('#cozy')).includes('Fortune book (0)'));
 await p.click('[data-act="cast"]',{force:true}); await p.waitForTimeout(1500);
 const sheet=await p.textContent('#sheetbox'); ok('the fortune pops up in a window you can see', /Fortune/.test(sheet)&&sheet.length>60&&!(await p.$eval('#sheet',e=>e.hidden)), sheet.slice(0,80));
 const s=await st(); ok('the message is saved with the catch', s.catches[0].k==='fortune'&&s.catches[0].t&&s.catches[0].t.length>10, (s.catches[0].t||'').slice(0,50));
 await p.click('#sheetbox [data-act="fbook"]',{force:true}); await p.waitForTimeout(250);
 const bk=await p.textContent('#sheetbox'); ok('Fortune book lists it, and flags older catches without text', bk.includes(s.catches[0].t.replace(/^A little fish with a message: /,'').slice(0,20))&&/older catch/.test(bk));
 await p.reload(); await p.waitForTimeout(800); await p.click('[data-act="tab"][data-k="moon"]',{force:true}); await p.waitForTimeout(300); await p.click('[data-act="fbook"]',{force:true}); await p.waitForTimeout(250);
 ok('still there after closing and reopening the app', (await p.textContent('#sheetbox')).includes(s.catches[0].t.replace(/^A little fish with a message: /,'').slice(0,20)));
 const bkt=await p.evaluate(()=>backupText()); await p.evaluate(()=>{const o=JSON.parse(localStorage.tcj1);o.catches=[];localStorage.tcj1=JSON.stringify(o)}); await p.reload(); await p.waitForTimeout(600);
 await p.evaluate(t=>doRestore(t),bkt); await p.waitForTimeout(300); ok('restoring a backup brings the fortune text back', (await st()).catches.some(c=>c.t&&c.k==='fortune'));
 ok('no console errors', errs.length===0, errs.slice(0,2).join('|'));
 await b.close(); const f=R.filter(x=>!x).length; console.log(f?`FAILED ${f} of ${R.length}`:`ALL ${R.length} PASSED`); process.exit(f?1:0);
})().catch(e=>{console.log('CRASH',e.message.split('\n')[0]);process.exit(2)});
