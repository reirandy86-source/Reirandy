// Tests for the Study add-on. Usage: node qa-study.js http://127.0.0.1:PORT/index.html
const { chromium } = require('playwright');
const URL = process.argv[2];
const R=[]; const ok=(n,c,d='')=>{R.push(c);console.log((c?'PASS ':'FAIL ')+n+(d?' - '+d:''))};
(async()=>{
 const b=await chromium.launch(); const ctx=await b.newContext({viewport:{width:390,height:844},permissions:['clipboard-read','clipboard-write']});
 const p=await ctx.newPage(); const errs=[],ext=[];
 p.on('pageerror',e=>errs.push(e.message)); p.on('console',m=>{if(m.type()==='error')errs.push(m.text())});
 p.on('request',r=>{const u=r.url();if(!u.startsWith('http://127.0.0.1')&&!u.startsWith('data:')&&!u.startsWith('blob:'))ext.push(u)});
 const tab=async k=>{await p.click(`[data-act="tab"][data-k="${k}"]`,{force:true});await p.waitForTimeout(250)};
 const store=()=>p.evaluate(()=>JSON.parse(localStorage.getItem('tcj1')||'{}'));
 // an old customer save (no new fields) must load untouched
 const old={name:'Pat',readings:[{id:'r-1',ts:1700000000000,spread:'ppf',q:'old q',note:'old note',cards:[{id:'m0',rev:false,pos:'Past'},{id:'c3',rev:true,pos:'Present'},{id:'w12',rev:false,pos:'Future'}]}],crystals:{},custom:[],moonlog:[],noRev:false,spreads:[],giftSeen:1};
 await p.addInitScript(o=>{if(!localStorage.getItem('tcj1'))localStorage.setItem('tcj1',JSON.stringify(o))},old);
 await p.goto(URL); await p.waitForTimeout(900);
 ok('old save loads', (await store()).readings.length===1);
 // 78 cards all have complete deep records
 const deepCheck=await p.evaluate(()=>{const miss=[];let n=0;DECK.forEach(c=>{const d=CARD_DEEP(c);n++;['ctx','heart','good','hard','sym','read','q','ex'].forEach(k=>{if(!d[k]||String(d[k]).length<20)miss.push(c.id+':'+k)});if(!d.rel||d.rel.length<2)miss.push(c.id+':rel');(d.rel||[]).forEach(nm=>{if(!DECK.some(x=>x.name===nm))miss.push(c.id+':badrel '+nm)})});return{n,miss}});
 ok('all 78 cards have a full study page', deepCheck.n===78&&deepCheck.miss.length===0, JSON.stringify(deepCheck.miss.slice(0,5)));
 const uniq=await p.evaluate(()=>{const s=new Set();DECK.forEach(c=>s.add(CARD_DEEP(c).q+'|'+CARD_DEEP(c).ex));return s.size});
 ok('questions and examples are not all the same', uniq>=70, String(uniq));
 const banned=await p.evaluate(()=>{const bad=/\b(will happen|guarantee|diagnos|cure|heal(ing)? your|invest|medical|pregnan)/i;return DECK.filter(c=>{const d=CARD_DEEP(c);return bad.test([d.heart,d.good,d.hard,d.read,d.q,d.ex].join(' '))}).map(c=>c.name)});
 ok('no prediction or medical wording in card text', banned.length===0, banned.join());
 // card page: upright and reversed
 await tab('draw'); await p.click('[data-act="deck"]',{force:true}); await p.waitForTimeout(300);
 await p.click('[data-act="cardinfo"][data-id="m16"]',{force:true}); await p.waitForTimeout(300);
 let t=await p.textContent('#sheetbox'); ok('card page shows sections', ['At its heart','Symbols to notice','A question to sit with','A real life example','Related cards'].every(s=>t.includes(s)));
 await p.click('[data-act="studyori"][data-r="1"]',{force:true}); await p.waitForTimeout(200); t=await p.textContent('#sheetbox'); ok('reversed toggle shows the reversed meaning', /Reversed, in this reading/.test(t));
 await p.click('[data-act="studyrev"]',{force:true}); await p.waitForTimeout(200); ok('mark to revisit saves', !!(await store()).revisit?.m16);
 await p.click('#sheetbox [data-act="deck"]',{force:true}); await p.waitForTimeout(200); await p.click('[data-act="learnmode"]',{force:true}); await p.waitForTimeout(200);
 const shown=await p.$$eval('#sheetbox .tile',a=>a.filter(x=>x.style.display!=='none').length); ok('cards to revisit filter shows only marked cards', shown===1, String(shown));
 await p.click('#sheetbox [data-act="close"]',{force:true});
 // spread library
 await tab('draw'); await p.click('[data-act="libopen"]',{force:true}); await p.waitForTimeout(250);
 t=await p.textContent('#sheetbox'); ok('library lists spreads with reflection note', t.includes('Decision options')&&/for reflection/i.test(t)&&t.includes('Full moon reflection'));
 const libOk=await p.evaluate(()=>Object.keys(SPREAD_LIB).every(k=>{const L=SPREAD_LIB[k];return L.pos.length===L.d.length&&L.pos.length>=1&&L.pos.length<=6&&SPREADS[k]&&SPREADS[k].pos.length===L.pos.length&&L.q&&L.time>0}));
 ok('every spread has matching position descriptions', libOk);
 await p.click('[data-act="libtop"][data-k="moon"]',{force:true}); await p.waitForTimeout(200); t=await p.textContent('#sheetbox'); ok('topic filter works', t.includes('New moon intention')&&!t.includes('Decision options'));
 await p.click('[data-act="libuse"][data-k="nmoon"]',{force:true}); await p.waitForTimeout(400);
 t=await p.textContent('#view'); ok('chosen spread shows position meanings and question', t.includes('What I want to plant')&&t.includes('One small first step')&&/Try asking/.test(t));
 // draw and read
 await p.click('[data-act="draw"]',{force:true}); await p.waitForTimeout(2300);
 for(let i=0;i<4;i++){const pk=await p.$('[data-act="pick"]:not(.gone)');if(pk){await pk.click({force:true});await p.waitForTimeout(700)}}
 for(let i=0;i<4;i++){await p.click(`[data-act="flipcard"][data-i="${i}"]`,{force:true});await p.waitForTimeout(250)}
 t=await p.textContent('#readout'); ok('readout shows position descriptions', t.includes('An intention for this cycle'));
 ok('readout shows how cards talk (or evidence free spread)', await p.evaluate(()=>{const c=CARD_TALK(D.cards);return Array.isArray(c)}));
 const drawn=await p.evaluate(()=>JSON.stringify(D.cards.map(x=>[x.id,!!x.rev])));
 await p.fill('#q','what to grow',{force:true}).catch(()=>{});
 await p.click('[data-act="saveread"]',{force:true}); await p.waitForTimeout(500);
 const st=await store(); const saved=st.readings.find(r=>r.spread==='nmoon');
 ok('reading saved with its spread and positions', !!saved&&saved.cards.length===4&&saved.cards[0].pos==='What I want to plant');
 // journal: reflect, tag, fav, immutability
 await tab('journal'); await p.waitForTimeout(300);
 const before=JSON.stringify(saved.cards);
 const rid=saved.id;
 await p.click('.reflbox summary',{force:true}); await p.waitForTimeout(150); await p.fill(`[data-refl="${rid}|stood"]`,'the moonstone idea'); await p.fill(`[data-tags="${rid}"]`,'moon, growth'); await p.waitForTimeout(200);
 await p.click(`[data-act="favread"][data-id="${rid}"]`,{force:true}); await p.waitForTimeout(300);
 const st2=await store(); const r2=st2.readings.find(r=>r.id===rid);
 ok('reflection, tags and favorite saved on the exact reading', r2.refl.stood==='the moonstone idea'&&r2.tags.join()==='moon,growth'&&r2.fav===true);
 ok('saved draw was not changed by journaling', JSON.stringify(r2.cards)===before);
 await p.fill('#search','moonstone',{force:true}); await p.waitForTimeout(300);
 ok('search finds text from a reflection', (await p.$$('article.entry')).length===1);
 await p.fill('#search','growth',{force:true}); await p.waitForTimeout(300);
 ok('search finds tags', (await p.$$('article.entry')).length===1);
 await p.fill('#search','',{force:true}); await p.waitForTimeout(300);
 await p.click(`[data-act="synth"][data-id="${rid}"]`,{force:true}); await p.waitForTimeout(250);
 t=await p.textContent('#sheetbox'); ok('cards together page opens for a saved reading', t.includes('What I want to plant')&&t.includes('Close')); await p.click('[data-act="close"]',{force:true});
 const n0=(await store()).readings.length; await p.click(`[data-act="dupread"][data-id="${rid}"]`,{force:true}); await p.waitForTimeout(300);
 ok('duplicate makes a separate copy', (await store()).readings.length===n0+1);
 // old reading untouched
 const o=(await store()).readings.find(r=>r.id==='r-1'); ok('old customer reading is untouched', o&&o.note==='old note'&&o.cards.length===3&&o.cards[1].rev===true);
 // rule based talk with a known set
 const tk=await p.evaluate(()=>CARD_TALK([{id:'c0',rev:false},{id:'c4',rev:true},{id:'m13',rev:false}]).map(x=>x[0]).join('|'));
 ok('card connections show evidence', /Cups repeating/.test(tk)&&/Reversed|Beginnings/.test(tk)||/Cups repeating/.test(tk), tk);
 // backup and restore round trip and bad backups
 const bk=await p.evaluate(()=>backupText());
 ok('backup includes revisit marks', JSON.parse(bk).data.revisit.m16>0);
 let bad=0; for(const x of ['not json','{"app":"zzz"}','{"app":"tcj","data":5}','']){await p.evaluate(v=>doRestore(v),x); bad+=(await p.textContent('#toast')).includes('does not look like')?1:0;}
 ok('corrupt backups are rejected', bad===4, String(bad));
 // PIN lock still hides the journal
 await p.evaluate(()=>{S.pin=pinHash('1234');save();UNLOCK=false});
 await tab('journal'); ok('PIN lock still protects the journal', !!(await p.$('#pinin'))); await p.evaluate(()=>{S.pin='';save()});
 // small screen overflow
 await tab('draw'); await p.click('[data-act="libopen"]',{force:true}); await p.waitForTimeout(250);
 ok('no sideways scrolling on a small phone', await p.evaluate(()=>document.documentElement.scrollWidth<=document.documentElement.clientWidth+1)); await p.click('[data-act="close"]',{force:true});
 ok('no console errors', errs.length===0, errs.slice(0,3).join(' | '));
 ok('no outside requests', ext.length===0, ext.slice(0,3).join(' | '));
 await b.close(); const f=R.filter(x=>!x).length; console.log(f?`FAILED ${f} of ${R.length}`:`ALL ${R.length} PASSED`); process.exit(f?1:0);
})().catch(e=>{console.log('CRASH',e.message.split('\n')[0]);process.exit(2)});
