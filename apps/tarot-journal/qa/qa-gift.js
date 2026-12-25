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
 const t=await p.textContent('#tcjgift'); ok('everyone gets the first time welcome, with her name, never what-is-new wording', /Welcome to your tarot and crystal journal/.test(t)&&/quiet corner, Mia/.test(t)&&/78 cards/.test(t)&&/Fortune book/.test(t)&&!/has grown|still here|is new for you/.test(t));
 await p.click('#tcjgo'); await p.waitForTimeout(500);
 ok('Open my journal closes it', !(await p.$('#tcjgift')));
 ok('the app underneath works', (await p.textContent('#view')).length>100);
 const s=await p.evaluate(()=>JSON.parse(localStorage.getItem('tcj1')));
 ok('her saved journal is untouched and the gift is marked seen', s.readings.length===1&&s.readings[0].note==='keep me'&&s.giftSeen>0);
 await p.reload(); await p.waitForTimeout(800); ok('it does not show again', !(await p.$('#tcjgift')));

 // a brand new person (she has never seen it): first time welcome, no 'grown' or 'still here' wording
 const p2=await (await b.newContext({viewport:{width:390,height:844}})).newPage(); await p2.goto(process.argv[2]); await p2.waitForTimeout(900);
 await p2.click('#tcjgb',{force:true}); await p2.waitForTimeout(1100); const t2=await p2.textContent('#tcjgift');
 ok('first time welcome for someone who has never used it', /Welcome to your tarot and crystal journal/.test(t2)&&/78 cards/.test(t2)&&!/has grown|still here|is new for you/.test(t2), t2.slice(0,60));
 await p2.click('#tcjgo'); await p2.waitForTimeout(400); ok('fresh user reaches the app', (await p2.textContent('#view')).length>100);

 // install button: shows plain steps (not a real install in a test browser)
 const p3=await (await b.newContext({viewport:{width:390,height:844},userAgent:'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 Version/17.0 Mobile/15E148 Safari/604.1',hasTouch:true,isMobile:true})).newPage(); await p3.goto(process.argv[2]); await p3.waitForTimeout(900);
 await p3.click('#tcjgb',{force:true}); await p3.waitForTimeout(1100); ok('welcome has a Put it on my phone button', !!(await p3.$('#tcjinst')));
 await p3.click('#tcjinst',{force:true}); await p3.waitForTimeout(200); const im=await p3.textContent('#tcjinstmsg'); ok('iPhone gets Add to Home Screen steps', /Add to Home Screen/.test(im), im.slice(0,50));
 await p3.click('#tcjgo'); await p3.waitForTimeout(400); await p3.click('[data-act="settings"]',{force:true}).catch(async()=>{await p3.click('[data-act="tab"][data-k="journal"]',{force:true});await p3.waitForTimeout(300);await p3.click('[data-act="settings"]',{force:true})}); await p3.waitForTimeout(300);
 ok('Settings also has the install button', !!(await p3.$('#sheetbox #tcjinst')));

 // short phone screen (app bars eat space): title must be visible at the top, buttons reachable by scrolling
 const p4=await (await b.newContext({viewport:{width:360,height:560}})).newPage(); await p4.goto(process.argv[2]); await p4.waitForTimeout(900);
 await p4.click('#tcjgb',{force:true}); await p4.waitForTimeout(1100);
 const geo=await p4.evaluate(()=>{const o=document.querySelector('#tcjgift'),h=o.querySelector('h2').getBoundingClientRect();o.scrollTop=0;const top=o.querySelector('h2').getBoundingClientRect().top;o.scrollTop=o.scrollHeight;const bt=document.querySelector('#tcjinst').getBoundingClientRect();return{top,scrollable:o.scrollHeight>o.clientHeight,btnBottom:bt.bottom,vh:innerHeight}});
 ok('title is not cut off at the top on a short screen', geo.top>=0, JSON.stringify(geo));
 ok('buttons can be reached by scrolling', geo.btnBottom<=geo.vh+1, JSON.stringify(geo));
 ok('no console errors', errs.length===0, errs.slice(0,2).join('|'));
 await b.close(); const f=R.filter(x=>!x).length; console.log(f?`FAILED ${f} of ${R.length}`:`ALL ${R.length} PASSED`); process.exit(f?1:0);
})().catch(e=>{console.log('CRASH',e.message.split('\n')[0]);process.exit(2)});
