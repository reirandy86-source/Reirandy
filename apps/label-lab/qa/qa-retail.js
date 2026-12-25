// Retail build: no gift intro, no personal text, Pro mode on by default.
const {chromium}=require('playwright');
const url=process.argv[2]||'http://127.0.0.1:8772/Label-Lab-retail.html';
let fails=0;const ok=(n,c,x)=>{if(!c){fails++;console.log('FAIL',n,x||'')}else console.log('PASS',n)};
(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:390,height:844}});p.setDefaultTimeout(4000);const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.goto(url);await p.waitForTimeout(900);
ok('no gift intro on first open', !(await p.$('#gift'))&&!(await p.$('#gbox')));
ok('first screen is label setup', /Start your label/.test(await p.evaluate(()=>document.querySelector('#sin').textContent)));
await p.fill('#myname','Sam');await p.fill('#lname','Test Label');await p.click('[data-a="onok"]').catch(()=>{});await p.waitForTimeout(500);
if(await p.$('#sheet.on')){const btn=await p.$('#sin .big');if(btn)await btn.click();await p.waitForTimeout(500)}
ok('pro mode is on by default', await p.evaluate(()=>document.body.classList.contains('pro')&&JSON.parse(localStorage.getItem('labellab1')).pro===true));
const tabs=['studio','closet','mix','book','run'];let txt='';
for(const t of tabs){await p.evaluate(()=>document.querySelector('#sheet').classList.remove('on'));await p.click(`[data-a="tab"][data-k="${t}"]`).catch(()=>{});await p.waitForTimeout(300);txt+=await p.evaluate(()=>document.body.innerText)+'\n'}
await p.evaluate(()=>document.querySelector('#sheet').classList.remove('on'));await p.click('[data-a="settings"]').catch(()=>{});await p.waitForTimeout(300);txt+=await p.evaluate(()=>document.body.innerText);
const bad=['Dad','Merry','Christmas','daughter','gift','Replay'].filter(w=>new RegExp(w,'i').test(txt));
ok('no gift or personal words on any screen', bad.length===0, bad.join());
const src=await p.content();
ok('page source has no gift or personal words', !/Merry Christmas|Made for you by Dad|Replay gift|daughter/i.test(src.replace(/<script id="phdata">[\s\S]*?<\/script>/,'')));
ok('no page errors', errs.length===0, errs.join('|'));
await b.close();console.log(fails?'FAILED '+fails:'ALL PASSED');process.exit(fails?1:0)})();
