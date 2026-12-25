// Gift intro tests. Usage: node qa-gift.js URL
const { chromium } = require('playwright');
const R=[]; const ok=(n,c,d='')=>{R.push(c);console.log((c?'PASS ':'FAIL ')+n+(d?' - '+d:''))};
(async()=>{
 const b=await chromium.launch(); const ctx=await b.newContext({viewport:{width:390,height:844}}); const p=await ctx.newPage(); const errs=[];
 p.on('pageerror',e=>errs.push(e.message)); p.on('console',m=>{if(m.type()==='error'&&!/fonts\.g|ERR_|Failed to load resource/.test(m.text()))errs.push(m.text())});
 const saved={name:'Mia',readings:[{id:'r-1',ts:1700000000000,spread:'one',q:'',note:'keep me',cards:[{id:'m0',rev:false,pos:'Your card'}]}],crystals:{},custom:[],moonlog:[],spreads:[]};
 await p.addInitScript(o=>{if(!localStorage.getItem('tcj1'))localStorage.setItem('tcj1',JSON.stringify(o))},saved);
 await p.goto(process.argv[2]); await p.waitForTimeout(900);
 ok('the present shows on first open', !!(await p.$('#tcjgift #tcjgb')));
 ok('it says it is from Dad', /Dad made something just for you/.test(await p.textContent('#tcjgift')));
 await p.click('#tcjgb',{force:true}); await p.waitForTimeout(1100);
 const t=await p.textContent('#tcjgift'); ok('opening shows what is new, with her name', /What|new for you, Mia/.test(t)&&/78 cards/.test(t)&&/Fortune book/.test(t)&&/Everything you already saved is still here/.test(t));
 await p.click('#tcjgo'); await p.waitForTimeout(500);
 ok('Open my journal closes it', !(await p.$('#tcjgift')));
 ok('the app underneath works', (await p.textContent('#view')).length>100);
 const s=await p.evaluate(()=>JSON.parse(localStorage.getItem('tcj1')));
 ok('her saved journal is untouched and the gift is marked seen', s.readings.length===1&&s.readings[0].note==='keep me'&&s.giftSeen>0);
 await p.reload(); await p.waitForTimeout(800); ok('it does not show again', !(await p.$('#tcjgift')));
 ok('no console errors', errs.length===0, errs.slice(0,2).join('|'));
 await b.close(); const f=R.filter(x=>!x).length; console.log(f?`FAILED ${f} of ${R.length}`:`ALL ${R.length} PASSED`); process.exit(f?1:0);
})().catch(e=>{console.log('CRASH',e.message.split('\n')[0]);process.exit(2)});
