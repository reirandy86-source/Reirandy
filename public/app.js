'use strict';
const $=s=>document.querySelector(s);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const money=n=>n==null?'not given':'$'+Math.round(n).toLocaleString();
let tok=localStorage.getItem('dd_tok'),me=null,tab='home',cur=null,rid=0;
async function api(p,m='GET',b){
  const my=rid;
  const r=await fetch(p,{method:m,headers:{authorization:'Bearer '+tok,'content-type':'application/json'},body:b?JSON.stringify(b):undefined});
  if(r.status===401){tok=null;localStorage.removeItem('dd_tok');login();throw new Error('auth')}
  const j=await r.json(); if(!r.ok)throw new Error(j.error||r.status);
  if(m==='GET'&&my!==rid)throw new Error('stale'); // a newer screen was opened: drop this old answer so it cannot overwrite it
  return j;
}
const TABS=[['home','Home','🏠'],['approve','Approve','✅'],['pipe','Deals','📋'],['buyers','Buyers','💰'],['uw','Analyzer','🧮'],['more','More','⋯']];
const LANEC={sfr:'#38bdf8',multifamily:'#a78bfa',rv_park:'#22c55e',mhp:'#f59e0b',storage:'#f472b6',lodge_business:'#2dd4bf',land:'#a3a3a3'};
const LANEN={sfr:'Single family',multifamily:'Multifamily',rv_park:'RV park',mhp:'Mobile home park',storage:'Storage',lodge_business:'Lodge / business',land:'Land'};
function nav(){$('#nav').innerHTML=TABS.map(([k,l,i])=>`<button data-t="${k}" class="${tab===k?'on':''}"><span class="ic">${i}</span>${l}</button>`).join('');
  $('#nav').onclick=e=>{const t=e.target.closest('[data-t]')?.dataset.t;if(t){tab=t;cur=null;render();window.scrollTo(0,0)}}}
function login(){$('#main').innerHTML=`<div class="card"><h2>Sign in</h2><input id="pin" type="password" inputmode="numeric" placeholder="PIN"><button class="b" id="go" style="width:100%">Unlock</button><p id="err" class="bad"></p></div>`;
  $('#nav').innerHTML='';$('#go').onclick=async()=>{try{const r=await fetch('/api/login',{method:'POST',body:JSON.stringify({pin:$('#pin').value})});const j=await r.json();if(!r.ok)throw new Error(j.error);tok=j.token;localStorage.setItem('dd_tok',tok);init()}catch(e){$('#err').textContent=e.message}}}
async function init(){me=await api('/api/me');setKill();nav();render();stream()}
function setKill(){const k=$('#kill');k.textContent=me.kill?'SENDING OFF (tap to resume)':'KILL SWITCH';k.className='kill'+(me.kill?' on':'')}
$('#kill').onclick=async()=>{if(!tok)return;const on=!me.kill;if(on||confirm('Re-enable approvals?')){const r=await api('/api/kill','POST',{on});me.kill=r.kill;setKill();render()}};
let lastPulse='';
function stream(){setInterval(async()=>{try{const p=await api('/api/pulse');const k=JSON.stringify(p);$('#offline').textContent='';
  if(p.kill!==me.kill){me.kill=p.kill;setKill()}
  if(lastPulse&&k!==lastPulse&&['home','approve','board','pipe'].includes(tab)&&!cur){let f=$('#fresh');if(!f){f=document.createElement('button');f.id='fresh';f.textContent='New updates. Tap to refresh';f.style.cssText='position:fixed;left:50%;transform:translateX(-50%);bottom:76px;z-index:50;padding:10px 16px;border-radius:20px;border:0;background:#175cd3;color:#fff;font-weight:600;box-shadow:0 2px 8px #0005';f.onclick=()=>{f.remove();render()};document.body.appendChild(f)}}lastPulse=k}catch(e){if(e.message!=='stale'&&e.message!=='auth')$('#offline').textContent='offline'}},5000)}
async function render(){rid++;const fr=$('#fresh');if(fr)fr.remove();nav();const m=$('#main');m.style.paddingBottom='100px';m.innerHTML='<div class="card mut" style="text-align:center;padding:28px">Loading…</div>';try{
  if(cur&&cur.deal)return await dealView(cur.deal);
  await ({home,approve,pipe,contacts,buyers,board,uw,more})[tab](m)}catch(e){if(e.message!=='auth'&&e.message!=='stale')m.innerHTML=`<div class="card bad">${esc(e.message)}<br><button class="b" onclick="render()">Try again</button></div>`}}
function verdict(d){const u=d.underwriting||{};if(u.can_cash_flow)return['g','Cash flows'];if(u.noi>0)return['y','Thin'];return['n','Needs numbers']}
function dealRow(d){const u=d.underwriting||{};const [vc,vt]=verdict(d);const price=d.inputs&&d.inputs.price;
  return `<div class="deal" data-deal="${d.id}" style="--lc:${LANEC[d.lane]||'#64748b'}"><span class="badge ${vc}">${vt}</span><div class="t">${esc(d.address)}</div>
  <div class="s"><span class="p">${money(price)}</span><span class="chip">${esc(LANEN[d.lane]||d.lane)}</span>${d.state?`<span class="chip">${esc(d.state)}</span>`:''}</div>
  <div class="mut" style="margin-top:4px">${esc(me.stages[(d.stage||1)-1]||'')} · fee ${money(d.expected_fee)}</div></div>`}
function bindDeals(m){m.querySelectorAll('[data-deal]').forEach(e=>e.onclick=async()=>{cur={deal:+e.dataset.deal};render()})}
function afil(l){const f=localStorage.getItem('dd_af')||'';return l.filter(x=>!f||(f==='unconf'?!x.source_type:x.channel===f))}
async function home(m){
  const x=await api('/api/summary');const w=x.waiting;let days=null;
  if(x.deadline)days=Math.ceil((Date.parse(x.deadline.date+'T23:59:00')-Date.now())/864e5);
  const big=(t,n,sub,go,col)=>`<button class="card" data-go="${go}" style="color:inherit;font:inherit;width:100%;text-align:left;border-left:6px solid ${col};display:block;margin:8px 0"><div style="font-size:26px;font-weight:800">${n}</div><div style="font-weight:700">${t}</div><div class="mut">${sub}</div></button>`;
  m.innerHTML=`<div style="margin:6px 2px 10px;font-size:20px;font-weight:800">${w?`Start here: you have ${w} message${w>1?'s':''} to approve.`:'Nothing needs you right now. The bots are working.'}</div>`+
  (x.deadline?`<button class="card" data-deal="${x.deadline.id}" style="color:inherit;font:inherit;width:100%;text-align:left;border-left:6px solid ${days<=7?'#ef4444':'#f59e0b'};display:block;margin:8px 0"><div class="mut">DEADLINE</div><div style="font-size:26px;font-weight:800">${days} day${days===1?'':'s'} left</div><div style="font-weight:700">${esc(x.deadline.address)}</div><div class="mut">Get a buyer signed by ${esc(x.deadline.date)}</div></button>`:'')+
  big('Approve messages',w,w?'Tap to read each one and approve or reject':'All caught up','approve','#22c55e')+
  big('Approved and sending',x.to_send,x.sent+' sent so far','sent','#38bdf8')+
  big('Wholesale deals with buyer matches',x.bird_dog,'Tap to see which buyers fit','bd','#a78bfa')+
  big('Buyers who need a buy box',x.need_box,'of '+x.buyers+' buyers. Tap to fill them in.','buyers','#f59e0b')+
  `<details id="sentbox" style="margin-top:10px"><summary><b>Sent emails</b> (${x.sent})</summary><div class="mut" id="sentin">Loading</div></details>`+
  `<details id="bdbox" style="margin-top:6px"><summary><b>Wholesale deals and buyers</b> (${x.bird_dog})</summary><div class="mut" id="bdin">Loading</div></details>`+
  `<details style="margin-top:6px"><summary><b>Bots</b></summary>${x.bots.map(b=>`<div style="margin:6px 0"><b>${esc(b.bot)}</b> <span class="mut">${esc(b.line||'')} · ${esc((b.last_seen||'').slice(11,16))}Z</span></div>`).join('')||'<span class="mut">No bot has checked in yet.</span>'}</details>`;
  const lazy=(id,inner,fn)=>{let done=false;const e=$(id);e.ontoggle=async()=>{if(!e.open||done)return;done=true;try{$(inner).innerHTML=await fn()}catch(err){if(err.message!=='stale')$(inner).textContent='Could not load. Close and open this again.';done=false}}};
  lazy('#sentbox','#sentin',async()=>{const l=await api('/api/sent');return l.slice(0,25).map(y=>`<div style="margin:6px 0"><b>${esc(y.address||y.subject||'Email')}</b> <span class="mut">${esc(y.status)} ${esc((y.at||'').slice(0,10))}</span></div>`).join('')||'Nothing sent yet.'});
  lazy('#bdbox','#bdin',async()=>{const bd=await api('/api/birddog');return '<div class="mut" style="margin:4px 0">We never negotiate their terms. Each deal is matched to your buyers.</div>'+bd.map(y=>`<div class="card" data-deal="${y.id}" style="border-left:6px solid #b42318;margin:6px 0"><b>${esc(y.address)}</b><div class="mut">${esc(y.state||'')} ${y.price?'· '+money(y.price):''}</div><div>${y.confirmed} confirmed fit, ${y.possible} possible</div><div class="mut">${y.top.map(t=>esc(t.name)).join(', ')||'No buyers yet'}</div></div>`).join('')});
  m.querySelectorAll('[data-go]').forEach(b=>b.onclick=()=>{const g=b.dataset.go;if(g==='sent'||g==='bd'){const e=g==='sent'?$('#sentbox'):$('#bdbox');e.open=true;e.scrollIntoView({behavior:'smooth'});return}tab=g;cur=null;render();window.scrollTo(0,0)});
  m.onclick=e=>{const c=e.target.closest('[data-deal]');if(c){cur={deal:+c.dataset.deal};render()}}}
async function approve(m){const d=await api('/api/dashboard');const total=(d.by_status||[]).reduce((n,x)=>n+(x.n||x.count||0),0);
  m.innerHTML=`<h2>Waiting on you</h2><div class="mut" style="margin:0 2px 8px">Read the card, tap who is behind it if it is wrong, then Approve or Reject.</div>`+(()=>{const f=localStorage.getItem('dd_af')||'',w=d.waiting_on_randy,n=k=>k==='unconf'?w.filter(x=>!x.source_type).length:k?w.filter(x=>x.channel===k).length:w.length;return `<div class="scroller">${[['','All'],['email','Email'],['facebook','Facebook'],['crexi','Crexi'],['unconf','Unconfirmed']].map(([k,t])=>`<button class="chip btn ${f===k?'sel':''}" data-af="${k}">${t} ${n(k)}</button>`).join('')}</div>`})()+(afil(d.waiting_on_randy).map(x=>{const st=x.source_type;const chip=(k,t)=>`<button class="b sm ${st===k?'':'ghost'}" data-src="${k}" data-did="${x.deal_id}" style="min-height:38px;padding:6px 10px">${t}</button>`;
  return `<div class="card" style="border-left:6px solid ${LANEC[x.deal_lane]||'#64748b'}"><b>${esc(x.deal_address||x.subject||'Draft')}</b><div class="mut">${esc(x.kind)} via ${esc(x.channel)} · ${esc(x.deal_lane||'')} ${esc(x.deal_state||'')} · found via ${esc((x.source_channel||'?').replace(/_/g,' '))}${x.price?' · ask '+money(x.price):''}${x.stated_noi?' · stated NOI '+money(x.stated_noi)+' (unverified)':''}</div>
  ${(x.missing||[]).length?`<div class="mut" style="margin-top:6px"><b>Still missing:</b> ${esc(x.missing.join(', '))}. This message asks for what is missing.</div>`:''}
  ${x.channel==='email'?`<div class="mut" style="margin-top:6px"><b>Sends to:</b> ${x.to_address?esc(x.to_address):'<b>no address yet, cannot approve</b>'}</div>`:''}
  ${x.source_hint?(()=>{const h=String(x.source_hint),u=h.toUpperCase(),c=/WHOLESAL|BIRD/.test(u)?['#b42318','#fee4e2']:/OWNER/.test(u)?['#067647','#dcfae6']:/BROKER|AGENT/.test(u)?['#175cd3','#d1e9ff']:['#555','#eee'];return `<div style="margin-top:8px;padding:8px 10px;border-radius:8px;font-weight:600;color:${c[0]};background:${c[1]}">Looks like: ${esc(h)}</div>`})():''}${x.deal_id?`<div class="mut" style="margin:6px 0 2px">Who is behind it?${st?'':' <b>Not confirmed. Pick one before you approve.</b>'}</div><div style="display:flex;gap:6px;flex-wrap:wrap">${chip('owner','Owner')}${chip('broker','Broker')}${chip('wholesaler','Wholesaler')}</div>`:''}
  <textarea data-ed="${x.id}" rows="6" style="margin-top:8px">${esc(x.edited_body||x.body)}</textarea>
  <div class="row"><button class="b ok" data-a="approve" data-id="${x.id}">Approve</button><button class="b ghost" data-a="edit" data-id="${x.id}">Save edit</button><button class="b no" data-a="reject" data-id="${x.id}">Reject</button></div><div class="mut" style="margin-top:6px">${st==='wholesaler'?'Wholesaler deal: bird dog only. Reject this one.':'Approve queues email drafts to send from Gmail. Crexi and Facebook drafts you copy and paste yourself.'}</div></div>`}).join('')||'<div class="card empty">Nothing waiting. You are caught up.</div>')+
  '';
  m.querySelectorAll('[data-af]').forEach(b=>b.onclick=()=>{localStorage.setItem('dd_af',b.dataset.af);render()});
  bindDeals(m);m.onclick=async e=>{if(e.target.dataset.src){e.stopPropagation();const did=e.target.dataset.did,k=e.target.dataset.src;try{await api('/api/deals/'+did,'PATCH',{inputs:{source_type:k}});m.querySelectorAll(`[data-src][data-did="${did}"]`).forEach(b=>b.classList.toggle('ghost',b.dataset.src!==k))}catch(x){alert(x.message)}return}const a=e.target.dataset.a;if(!a)return;const id=e.target.dataset.id;try{await api(`/api/drafts/${id}/${a}`,'POST',{body:m.querySelector(`[data-ed="${id}"]`).value});if(a==='edit'){e.target.textContent='Saved'}else{const c=e.target.closest('.card');if(c)c.remove()}}catch(x){alert(x.message)}}}
async function pipe(m){const lane=localStorage.getItem('dd_lane')||'';const q=localStorage.getItem('dd_q')||'';const view=localStorage.getItem('dd_view')||'board';
  const bd=lane==='__bd';const ds=await api(`/api/deals?${bd?'source=wholesaler':'lane='+lane}&q=${encodeURIComponent(q)}`);
  const top=`<div class="scroller"><button class="chip btn ${lane===''?'sel':''}" data-l="">All</button>${me.lanes.map(l=>`<button class="chip btn ${lane===l?'sel':''}" data-l="${l}">${esc(LANEN[l]||l)}</button>`).join('')}<button class="chip btn ${bd?'sel':''}" data-l="__bd">🐕 Bird dog</button></div>
  <div class="row"><input id="q" placeholder="Search deals" value="${esc(q)}" style="flex:3"><button class="b ghost sm" id="vw" style="flex:1">${view==='board'?'List':'Board'}</button></div><div class="mut" style="margin:4px 2px">${ds.length} deals</div>`;
  let body='';
  if(!ds.length)body='<div class="card empty">No deals match.</div>';
  else if(view==='list')body=ds.map(dealRow).join('');
  else body=`<div class="board">`+me.stages.map((nm,i)=>{const c=ds.filter(d=>(d.stage||1)===i+1);return c.length||i<3?`<div class="col"><h4>${i+1}. ${esc(nm)} <span>${c.length}</span></h4>${c.slice(0,25).map(dealRow).join('')||'<div class="mut" style="padding:8px">Empty</div>'}${c.length>25?`<div class="mut" style="padding:6px">+${c.length-25} more, use search or List</div>`:''}</div>`:''}).join('')+`</div>`;
  m.innerHTML=top+body;
  m.querySelectorAll('[data-l]').forEach(b=>b.onclick=()=>{localStorage.setItem('dd_lane',b.dataset.l);render()});
  $('#q').onchange=e=>{localStorage.setItem('dd_q',e.target.value);render()};$('#vw').onclick=()=>{localStorage.setItem('dd_view',view==='board'?'list':'board');render()};bindDeals(m)}
const DF=[['price','Price'],['units','Units/pads/doors'],['monthly_rent_per_unit','Rent per unit /mo'],['vacancy_pct','Vacancy %'],['opex_pct','Opex % of income'],['taxes_annual','Taxes /yr'],['insurance_annual','Insurance /yr'],['arv','Value / ARV'],['rehab','Rehab'],
 ['sf.down_pct','Seller-fin down %'],['sf.rate_pct','Seller-fin rate %'],['sf.amort_years','Amort years'],['sf.balloon_years','Balloon years'],['subto.existing_balance','Sub-to loan balance'],['subto.rate_pct','Sub-to rate %'],['subto.years_left','Sub-to years left'],['subto.cash_to_seller','Cash to seller']];
const SNAME={cash:'All cash (only if you paid the full price, not this deal)',seller_finance:'Seller finance (the real deal)',subject_to:'Subject-to'};
const structs=o=>{const a=Object.values(o||{});const hasSF=!!(o&&o.seller_finance);return a.sort((x,y)=>(x.name==='seller_finance'?-1:0)-(y.name==='seller_finance'?-1:0)).map(x=>hasSF&&x.name==='cash'?{...x,name:SNAME.cash}:x.name==='seller_finance'?{...x,name:SNAME.seller_finance}:x)};
const dget=(o,k)=>{const p=k.split('.');let v=o;for(const x of p){v=v==null?undefined:v[x]}return v??''};
function nvals(m){const o={};m.querySelectorAll('[data-n]').forEach(i=>{if(i.value==='')return;const p=i.dataset.n.split('.');let t=o;p.slice(0,-1).forEach(x=>t=t[x]=t[x]||{});t[p[p.length-1]]=+i.value});return o}
const BD=[['vetted','Wholesaler checked out (who they are, Sub2 member, references)'],['contract','Proof they have the seller under contract'],['details','Deal details gathered (price, terms, assignable?)'],['buyer','Matched to one of my buyers'],['agreement','Written bird-dog / JV agreement, attorney checked'],['dd','Buyer finished their own due diligence'],['sent','Randy OK to pass it along']];
async function dealView(id){const d=await api('/api/deals/'+id);const u=d.underwriting,m=$('#main');const s=u.structures||{};
  m.innerHTML=`<button class="b ghost sm" id="bk">← Back</button><div class="card" style="border-left:6px solid ${LANEC[d.lane]||'#64748b'}"><h3>${esc(d.address)}</h3>
  <span class="chip">${esc(LANEN[d.lane]||d.lane)}</span>${d.state?`<span class="chip">${esc(d.state)}</span>`:''}${d.inputs.unverified?'<span class="chip">Unverified figures</span>':''}<span class="chip">Source: ${esc(d.inputs.source_type||'not checked')}</span>
  <div class="stat"><div><b>${money(d.inputs.price)}</b><span>Price</span></div><div><b>${u.cap_rate_pct!=null?u.cap_rate_pct+'%':'—'}</b><span>Cap rate</span></div><div><b>${money(d.expected_fee)}</b><span>Expected fee</span></div></div>
  ${d.inputs.stated_noi?`<div class="mut" style="margin-top:8px">Seller-stated NOI ${money(d.inputs.stated_noi)} (not verified)</div>`:''}
  <div class="mut" style="margin-top:4px">Best structure: ${esc(u.best_structure||'needs numbers')}</div>
  ${(u.flags||[]).map(f=>`<div class="warn">⚠ ${esc(String(f).replace(/_/g,' ').toLowerCase())}</div>`).join('')}${d.gate.allowed?'':`<div class="bad">${esc(d.gate.reason)}</div>`}
  <div class="mut">${esc(d.gate.state_rule?.note||'')}</div></div>
  <div class="card"><label style="margin-top:0">Stage (tap to move)</label><div class="scroller" id="stg">${me.stages.map((x,i)=>`<button class="chip btn ${d.stage===i+1?'sel':''}" data-s="${i+1}">${i+1}. ${esc(x)}</button>`).join('')}</div>
  <label>Who is behind this lead? (never chase another wholesaler's deal)</label><div class="scroller" id="srcs">${['owner','broker','wholesaler','unknown'].map(x=>`<button class="chip btn ${d.inputs.source_type===x?'sel':''}" data-src="${x}">${x}</button>`).join('')}</div>
  ${d.inputs.source_type==='wholesaler'?`<div class="card" style="margin:8px 0"><b>🐕 Bird dog checklist</b><div class="mut">Someone else already has this under contract. We only match it to a buyer. We never negotiate or contact the seller.</div>${BD.map(([k,t])=>`<label style="display:block;margin-top:6px"><input type="checkbox" style="width:auto" data-bd="${k}" ${(d.inputs.bd||{})[k]?'checked':''}> ${t}</label>`).join('')}</div>`:''}
  <label>Status</label><div class="scroller" id="sts">${me.statuses.map(x=>`<button class="chip btn ${d.status===x?'sel':''}" data-st="${x}">${esc(x.replace('_',' '))}</button>`).join('')}</div>
  <label>Expected fee</label><input id="fee" inputmode="decimal" value="${d.expected_fee||''}"><label>Notes</label><textarea id="nt" rows="4">${esc(d.notes)}</textarea>
  <label><input type="checkbox" id="keep" style="width:auto" ${d.keep_for_myself?'checked':''}> Keep for myself (investor shortlist)</label><button class="b" id="sv" style="margin-top:12px">Save</button></div>
  <div class="card"><h4>Structures</h4>${structs(s).map(x=>`<div class="msg"><b>${esc(x.name)}</b> cash in ${money(x.cash_in)} · cash flow ${money(x.cash_flow_monthly)}/mo · DSCR ${x.dscr??'—'} · CoC ${x.coc_pct??'—'}%
  ${x.stress_25?`<div class="mut">25% income stress: ${money(x.stress_25.cash_flow_monthly)}/mo ${x.stress_25.survives?'<span class="good">ok</span>':'<span class="bad">fails</span>'}</div>`:''}
  ${x.balloon?`<div class="mut">Balloon yr ${x.balloon.year}: owe ${money(x.balloon.balance_due)} vs refi ${money(x.balloon.refi_capacity_at_0pct_appreciation)} ${x.balloon.passes?'<span class="good">passes</span>':'<span class="bad">fails</span>'}</div>`:''}
  ${(x.risk_flags||[]).map(f=>`<div class="warn">⚠ ${esc(f)}</div>`).join('')}</div>`).join('')}</div>
  <div class="card"><h4>Run the numbers</h4><div class="mut">Fill in what you know. Results update as you type. Tap Save to keep them on this deal.</div>
  <div class="grid">${DF.map(([k,l])=>`<label>${l}<input data-n="${k}" inputmode="decimal" value="${esc(dget(d.inputs,k))}"></label>`).join('')}</div>
  <div id="nout"></div><button class="b" id="nsv" style="margin-top:10px">Save numbers to this deal</button></div>
  <div class="card"><button class="b" id="toanalyzer" style="width:100%">Open in the Deal Analyzer</button></div><div class="card"><h4>Buyer matches</h4>${d.buyers.map(b=>`<div>${esc(b.name)} <span class="mut">${b.match_score} · ${esc(b.why.join(', '))}</span> <button class="chip btn" data-no="${b.id}">said no</button></div>`).join('')||'<span class="mut">None yet.</span>'}
  <button class="b ghost" id="dp" style="width:100%;margin-top:8px">Draft buyer pitch (goes to approval queue)</button></div>
  <div class="card"><h4>History</h4>${d.history.map(h=>`<div class="mut">${esc(h.at.slice(0,16))} ${esc(h.actor)} ${esc(h.action)}</div>`).join('')}</div>`;
  const calcN=async()=>{const v=nvals(m);const r=await api('/api/underwrite','POST',{...d.inputs,lane:d.lane,...v,sf:{...(d.inputs.sf||{}),...(v.sf||{})},subto:{...(d.inputs.subto||{}),...(v.subto||{})}});
    $('#nout').innerHTML=`<div class="bubble"><b>NOI ${money(r.noi)}</b> · cap ${r.cap_rate_pct??'—'}% · ${r.can_cash_flow?'<span class="good">CASH FLOWS</span>':'<span class="warn">does not cash flow</span>'}${(r.flags||[]).map(f=>`<div class="warn">⚠ ${esc(f)}</div>`).join('')}</div>`+Object.values(r.structures||{}).map(x=>`<div class="bubble"><b>${esc(x.name)}</b><div>${money(x.cash_flow_monthly)}/mo · DSCR ${x.dscr??'—'} · CoC ${x.coc_pct??'—'}% · cash in ${money(x.cash_in)}</div>${x.stress_25?`<div class="mut">−25% income: ${money(x.stress_25.cash_flow_monthly)}/mo ${x.stress_25.survives?'ok':'FAILS'}</div>`:''}${x.balloon?`<div class="mut">Balloon: ${x.balloon.passes?'passes':'FAILS by '+money(x.balloon.shortfall)}</div>`:''}${(x.risk_flags||[]).map(f=>`<div class="warn">⚠ ${esc(f)}</div>`).join('')}</div>`).join('')};
  m.querySelectorAll('[data-n]').forEach(i=>i.oninput=()=>{clearTimeout(calcN.t);calcN.t=setTimeout(calcN,350)});
  $('#nsv').onclick=async()=>{await api('/api/deals/'+id,'PATCH',{inputs:nvals(m)});dealView(id)};
  m.querySelectorAll('[data-no]').forEach(b=>b.onclick=async()=>{if(!confirm('Take this buyer off this deal? They said no.'))return;await api('/api/deals/'+id,'PATCH',{inputs:{declined_buyers:[...(d.inputs.declined_buyers||[]),+b.dataset.no]}});dealView(id)});
  $('#bk').onclick=()=>{cur=null;render()};
  let stg=d.stage,sts=d.status;m.querySelectorAll('[data-s]').forEach(b=>b.onclick=()=>{stg=+b.dataset.s;m.querySelectorAll('[data-s]').forEach(x=>x.classList.toggle('sel',x===b))});
  m.querySelectorAll('[data-st]').forEach(b=>b.onclick=()=>{sts=b.dataset.st;m.querySelectorAll('[data-st]').forEach(x=>x.classList.toggle('sel',x===b))});
  m.querySelectorAll('[data-bd]').forEach(c=>c.onchange=async()=>{const bd={...(d.inputs.bd||{})};m.querySelectorAll('[data-bd]').forEach(x=>bd[x.dataset.bd]=x.checked);await api('/api/deals/'+id,'PATCH',{inputs:{bd}})});
  m.querySelectorAll('[data-src]').forEach(b=>b.onclick=async()=>{await api('/api/deals/'+id,'PATCH',{inputs:{source_type:b.dataset.src}});dealView(id)});
  $('#sv').onclick=async()=>{await api('/api/deals/'+id,'PATCH',{stage:stg,status:sts,expected_fee:+$('#fee').value||0,notes:$('#nt').value,keep_for_myself:$('#keep').checked?1:0});dealView(id)};
  $('#toanalyzer').onclick=()=>{localStorage.setItem('dd_uw_deal',id);tab='uw';cur=null;render();window.scrollTo(0,0)};
  $('#dp').onclick=async()=>{const best=d.buyers[0];await api('/api/drafts','POST',{deal_id:id,kind:'buyer_pitch',channel:'facebook',body:`DRAFT — ${d.lane} in ${d.state}, ${money(d.inputs.price)}. Cash flow est. ${money((s[u.best_structure]||{}).cash_flow_monthly)}/mo (${u.best_structure}). [Randy: edit before approving; no income claims.]`});alert('Drafted. Find it on Home.')}}
async function contacts(m){const cs=await api('/api/contacts');m.innerHTML=cs.map(c=>`<div class="card"><b>${esc(c.name||'(no name)')}</b> <span class="chip">${esc(c.kind)}</span><div class="mut">${esc(c.phone_masked)} ${esc(c.email_masked)} · opted in: ${c.opted_in?'yes':'no'}</div><div class="mut">last touch ${esc(c.last_touch||'—')} · next ${esc(c.next_followup||'—')}</div></div>`).join('')||'<div class="card mut">No contacts.</div>'}
async function buyers(m){const bs=await api('/api/buyers');
  const need=b=>/NEEDS BUY BOX/.test(b.notes||'');
  const f=window.dd_bf||'all';const list=bs.filter(b=>f==='all'||(f==='need'&&need(b))||(f==='creative'&&b.financing.includes('subto')));
  m.innerHTML=`<div class="chips" style="display:flex;gap:8px;margin-bottom:10px;flex-wrap:wrap">${[['all','All '+bs.length],['need','Needs buy box '+bs.filter(need).length],['creative','Sub-to / seller finance '+bs.filter(b=>b.financing.includes('subto')).length]].map(([k,t])=>`<button class="b ${f===k?'':'ghost'} sm" data-bf="${k}" style="width:auto;min-height:40px;padding:8px 14px">${t}</button>`).join('')}</div>`+
  list.map(b=>`<div class="card" data-buyer="${b.id}" style="cursor:pointer"><b>${esc(b.name)}</b>${need(b)?' <span class="mut">· needs buy box</span>':''}<div class="mut">${esc(b.lanes.join(', '))} · ${esc(b.states.join(', ')||'any state')} · ${b.price_max?money(b.price_min)+'–'+money(b.price_max):'any price'} · ${esc(b.financing.join(', ')||'financing unknown')}</div></div>`).join('')+
  `<div class="card"><h4>Add buyer</h4><input id="bn" placeholder="Name"><input id="bl" placeholder="Lanes (comma sep)"><input id="bs" placeholder="States (blank = any)"><div class="row"><input id="b1" inputmode="numeric" placeholder="Min $"><input id="b2" inputmode="numeric" placeholder="Max $"></div><input id="bf" placeholder="Financing: cash, seller_finance, subto"><button class="b" id="ba" style="width:100%">Add</button></div>`;
  const L=s=>s.split(',').map(x=>x.trim()).filter(Boolean);$('#ba').onclick=async()=>{await api('/api/buyers','POST',{name:$('#bn').value,lanes:L($('#bl').value),states:L($('#bs').value.toUpperCase()),price_min:+$('#b1').value||0,price_max:+$('#b2').value||0,financing:L($('#bf').value)});render()};
  m.querySelectorAll('[data-bf]').forEach(x=>x.onclick=()=>{window.dd_bf=x.dataset.bf;render()});
  m.querySelectorAll('[data-buyer]').forEach(x=>x.onclick=()=>buyerView(m,bs.find(b=>b.id==x.dataset.buyer)))}
function buyerView(m,b){
  const L=s=>s.split(',').map(x=>x.trim()).filter(Boolean);
  const msg=`Hey, it's Randy Nickerson. I'm finding deals in a few different areas and I want to make sure I send you the right ones. What's the best way to reach you, and where would you like me to send what I find? Also, what are you buying right now? Property types, areas, price range, and whether you do cash or creative terms like sub to or seller finance. If you're into RV parks, mobile home parks, storage or land, let me know that too.`;
  m.innerHTML=`<button class="b ghost sm" id="bk">← Back</button><div class="card"><h3>${esc(b.name)}</h3>
  <div class="mut">Contact on file: ${b.phone_masked?esc(b.phone_masked):'no phone'} · ${b.email_masked?esc(b.email_masked):'no email'}</div>
  <div class="mut">${/NO CONTACT/.test(b.notes||'')?'No contact info. Probably found on Facebook. Send them a message and ask where to send deals.':''}</div></div>
  <div class="card"><h4>Buy box</h4>
  <label class="mut">What they buy (lanes: sfr, multifamily, rv_park, mhp, storage, lodge_business, land)</label><input id="e_l" value="${esc(b.lanes.join(', '))}">
  <label class="mut">States (blank = any)</label><input id="e_s" value="${esc(b.states.join(', '))}">
  <div class="row"><div><label class="mut">Min $</label><input id="e_1" inputmode="numeric" value="${b.price_min||''}"></div><div><label class="mut">Max $</label><input id="e_2" inputmode="numeric" value="${b.price_max||''}"></div></div>
  <label class="mut">Financing (cash, subto, seller_finance)</label><input id="e_f" value="${esc(b.financing.join(', '))}">
  <label class="mut">Notes</label><textarea id="e_n" rows="5">${esc((b.notes||'').replace(/^NEEDS BUY BOX\.[^.]*\.\s*/,''))}</textarea>
  <label class="mut"><input type="checkbox" id="e_d" ${/NEEDS BUY BOX/.test(b.notes||'')?'':'checked'} style="width:auto;min-height:0"> Buy box confirmed</label>
  <button class="b" id="e_save" style="width:100%;margin-top:10px">Save</button></div>
  <div class="card"><h4>Message to ask for their buy box</h4><div class="mut" style="white-space:pre-wrap">${esc(msg)}</div><button class="b ghost" id="e_copy" style="width:100%;margin-top:8px">Copy message</button><div class="mut">You send this yourself. Bots never message anyone.</div></div>`;
  $('#bk').onclick=()=>render();
  $('#e_copy').onclick=async()=>{try{await navigator.clipboard.writeText(msg);$('#e_copy').textContent='Copied'}catch(e){alert(msg)}};
  $('#e_save').onclick=async()=>{let n=$('#e_n').value.trim();if(!$('#e_d').checked&&!/NEEDS BUY BOX/.test(n))n='NEEDS BUY BOX. '+n;
    await api('/api/buyers/'+b.id,'PATCH',{lanes:L($('#e_l').value),states:L($('#e_s').value.toUpperCase()),price_min:+$('#e_1').value||0,price_max:+$('#e_2').value||0,financing:L($('#e_f').value),notes:n});render()}}
async function board(m){const r=await api('/api/messages?limit=80');m.innerHTML=`<div class="card"><select id="ch"><option>shared</option><option>muse-claude</option><option>grok-claude</option><option>muse-grok</option></select><textarea id="mb" rows="3" placeholder="Post to the bots. @muse @grok_bot @claude @claude_code"></textarea><button class="b" id="ms" style="width:100%">Post</button><div class="mut">A post is a message, not an approval of any draft.</div></div>`+
  r.messages.slice().reverse().map(x=>`<div class="msg"><b>${esc(x.sender)}</b> <span class="mut">#${esc(x.channel)} ${esc(x.created_at.slice(11,16))}Z ${x.dup_count>1?`(x${x.dup_count})`:''} ${x.kind==='ping'?'🔔':''}</span><div>${esc(x.body)}</div></div>`).join('');
  $('#ms').onclick=async()=>{const b=$('#mb').value.trim();if(b){await api('/api/messages','POST',{channel:$('#ch').value,body:b});render()}}}
const F=[['price','Price'],['units','Units/pads/doors'],['monthly_rent_per_unit','Rent per unit/mo'],['vacancy_pct','Vacancy %'],['opex_pct','Opex % of income'],['taxes_annual','Taxes /yr'],['insurance_annual','Insurance /yr'],['arv','Value/ARV'],['rehab','Rehab'],['expected_fee','Expected fee'],
 ['sf_down','SF down %'],['sf_rate','SF rate %'],['sf_amort','SF amort yrs'],['sf_balloon','SF balloon yrs'],['st_bal','Sub-to loan balance'],['st_rate','Sub-to rate %'],['st_yrs','Sub-to yrs left'],['st_cash','Cash to seller']];
const UWF=[['price','Price'],['gross_income_annual','Income per year (what the listing says)'],['opex_annual','Expenses per year'],['units','Units, pads or doors'],['monthly_rent_per_unit','Rent per unit per month'],['vacancy_pct','Vacancy %'],['opex_pct','Expenses % of income'],['taxes_annual','Taxes per year'],['insurance_annual','Insurance per year'],['arv','Value or ARV'],['rehab','Rehab'],['expected_fee','Expected fee'],
 ['sf_downamt','Seller finance: cash to get in $ (down plus your fee)'],['sf_note','Seller finance: note amount $'],['sf_pmt','Seller finance: fixed payment per month $'],['sf_ballamt','Seller finance: balloon amount due $'],['sf_down','Seller finance: down %'],['sf_rate','Seller finance: rate %'],['sf_amort','Seller finance: amortize years'],['sf_balloon','Seller finance: balloon years'],['st_bal','Sub-to: loan balance'],['st_rate','Sub-to: rate %'],['st_yrs','Sub-to: years left'],['st_cash','Sub-to: cash to seller']];
const UWKEY=['price','gross_income_annual','taxes_annual','insurance_annual'];
function flat(i){const o={};for(const [k] of UWF){if(i[k]!==undefined&&i[k]!==null&&i[k]!=='')o[k]=i[k]}const sf=i.sf||{},st=i.subto||{};
  if(sf.down_amount!==undefined)o.sf_downamt=sf.down_amount;if(sf.note_amount!==undefined)o.sf_note=sf.note_amount;if(sf.payment_monthly!==undefined)o.sf_pmt=sf.payment_monthly;if(sf.balloon_amount!==undefined)o.sf_ballamt=sf.balloon_amount;if(sf.down_pct!==undefined)o.sf_down=sf.down_pct;if(sf.rate_pct!==undefined)o.sf_rate=sf.rate_pct;if(sf.amort_years!==undefined)o.sf_amort=sf.amort_years;if(sf.balloon_years!==undefined)o.sf_balloon=sf.balloon_years;
  if(st.existing_balance!==undefined)o.st_bal=st.existing_balance;if(st.rate_pct!==undefined)o.st_rate=st.rate_pct;if(st.years_left!==undefined)o.st_yrs=st.years_left;if(st.cash_to_seller!==undefined)o.st_cash=st.cash_to_seller;return o}
const mksf=v=>{const o={};if(v.sf_downamt!==undefined)o.down_amount=v.sf_downamt;else if(v.sf_down!==undefined)o.down_pct=v.sf_down;if(v.sf_note!==undefined)o.note_amount=v.sf_note;if(v.sf_pmt!==undefined)o.payment_monthly=v.sf_pmt;if(v.sf_ballamt!==undefined)o.balloon_amount=v.sf_ballamt;if(!Object.keys(o).length)return null;o.rate_pct=v.sf_rate||0;o.amort_years=v.sf_amort||30;o.balloon_years=v.sf_balloon||0;return o};
function known(o){return UWKEY.filter(k=>o[k]!==undefined).length+((o.units&&o.monthly_rent_per_unit)&&o.gross_income_annual===undefined?1:0)}
async function uw(m){
  const deals=await api('/api/deals');const curId=+(localStorage.getItem('dd_uw_deal')||0);
  const rows=deals.map(d=>({d,n:known(flat(d.inputs||{}))})).sort((a,b)=>b.n-a.n||b.d.id-a.d.id);
  const row=({d,n})=>`<div class="card" draggable="true" data-pick="${d.id}" style="margin:6px 0;padding:10px;border-left:6px solid ${LANEC[d.lane]||'#64748b'}${d.id===curId?';outline:2px solid #38bdf8':''}"><b>${esc(d.address)}</b><div class="mut">${esc(LANEN[d.lane]||d.lane)} ${d.state?'· '+esc(d.state):''} · ${n?n+' number'+(n>1?'s':'')+' already in':'no numbers yet'}</div></div>`;
  m.innerHTML=`<div class="card" id="drop"><h4>Deal analyzer</h4><div class="mut" style="margin-bottom:6px">Tap a lead (or drag it here on a computer). Its numbers fill in by themselves.</div><input id="uq" placeholder="Search leads"><div id="ulist" style="max-height:230px;overflow:auto">${rows.slice(0,60).map(row).join('')}</div></div><div id="uwbody"></div>`;
  const bindPick=()=>m.querySelectorAll('[data-pick]').forEach(e=>{e.onclick=()=>load(+e.dataset.pick);e.ondragstart=ev=>ev.dataTransfer.setData('text/plain',e.dataset.pick)});bindPick();
  $('#uq').oninput=e=>{const q=e.target.value.toLowerCase();$('#ulist').innerHTML=rows.filter(r=>!q||(r.d.address||'').toLowerCase().includes(q)).slice(0,60).map(row).join('');bindPick()};
  const dz=$('#drop');dz.ondragover=e=>{e.preventDefault();dz.style.outline='2px dashed #38bdf8'};dz.ondragleave=()=>dz.style.outline='';dz.ondrop=e=>{e.preventDefault();dz.style.outline='';const id=+e.dataTransfer.getData('text/plain');if(id)load(id)};
  async function load(id){localStorage.setItem('dd_uw_deal',id);const d=await api('/api/deals/'+id);const o=flat(d.inputs||{});const lane=d.lane;
    const statedNoi=d.inputs&&d.inputs.noi_is_stated;if(statedNoi){if(o.vacancy_pct===undefined)o.vacancy_pct=0;if(o.opex_annual===undefined)o.opex_annual=0}
    const DEFPCT={sfr:0,multifamily:45,rv_park:40,mhp:40,storage:35,lodge_business:55,land:0};
    const miss=UWKEY.filter(k=>o[k]===undefined);const unver=d.inputs&&(d.inputs.unverified||d.inputs.noi_is_stated);
    $('#uwbody').innerHTML=`<div class="card"><b>${esc(d.address)}</b><div class="mut">${esc(LANEN[lane]||lane)} ${d.state?'· '+esc(d.state):''}</div>
      ${Object.keys(o).length?`<div style="margin-top:6px">Filled from the lead: ${Object.keys(o).filter(k=>UWF.some(f=>f[0]===k)).map(k=>`<span class="chip">${esc(UWF.find(f=>f[0]===k)[1].split(' (')[0])}</span>`).join(' ')}</div>`:'<div class="warn" style="margin-top:6px">This lead has no numbers yet.</div>'}
      ${unver?'<div class="warn" style="margin-top:6px">These numbers come from the listing or post. Not verified.</div>':''}
      <div class="mut" style="margin-top:6px"><b>Assumptions it uses when a box is empty:</b> vacancy 8%, expenses ${DEFPCT[lane]??40}% of income for this type, plus any taxes and insurance you enter.${statedNoi?' This lead\'s income is the listing\'s NOI, so vacancy and expenses are set to 0 so the answer matches the listing.':''}</div>
      ${miss.length?`<div class="mut" style="margin-top:6px">Still missing: ${miss.map(k=>UWF.find(f=>f[0]===k)[1].split(' (')[0]).join(', ')}. Fill them in below, or ask the seller or broker.</div>`:''}
      <div class="grid" style="margin-top:8px">${UWF.map(([k,l])=>`<label class="mut">${l}<input data-k="${k}" inputmode="decimal" value="${esc(o[k]??'')}" style="${miss.includes(k)?'border-color:#f59e0b':''}"></label>`).join('')}</div>
      <div class="row" style="margin-top:8px"><button class="b ok" id="usave">Save these numbers to the card</button><button class="b ghost" id="uopen">Open the card</button></div></div><div id="out"></div>`;
    const calc=async()=>{const v={lane};$('#uwbody').querySelectorAll('[data-k]').forEach(i=>{if(i.value!=='')v[i.dataset.k]=+i.value});
      const x={lane:v.lane,price:v.price,units:v.units,monthly_rent_per_unit:v.monthly_rent_per_unit,vacancy_pct:v.vacancy_pct,opex_pct:v.opex_pct,taxes_annual:v.taxes_annual,insurance_annual:v.insurance_annual,arv:v.arv,rehab:v.rehab,expected_fee:v.expected_fee,gross_income_annual:v.gross_income_annual,opex_annual:v.opex_annual};
      {const q=mksf(v);if(q)x.sf=q}
      if(v.st_bal)x.subto={existing_balance:v.st_bal,rate_pct:v.st_rate||0,years_left:v.st_yrs||25,cash_to_seller:v.st_cash||0};
      if(v.price===undefined||(v.gross_income_annual===undefined&&!(v.units&&v.monthly_rent_per_unit)&&!x.sf)){$('#out').innerHTML='<div class="card mut">Not enough to run the numbers yet. It needs a price and either the income per year or the unit count and rent per unit.</div>';return}
      const u=await api('/api/underwrite','POST',x);
      $('#out').innerHTML=`<div class="card"><b>NOI ${money(u.noi)}</b> · cap ${u.cap_rate_pct??'n/a'}% · per door ${money(u.price_per_door)} · ${u.can_cash_flow?'<span class="good">CASH FLOWS</span>':'<span class="warn">does not cash flow</span>'}${(u.flags||[]).map(f=>`<div class="warn">⚠ ${esc(String(f).replace(/_/g,' ').toLowerCase())}</div>`).join('')}</div>`+
        structs(u.structures).map(y=>`<div class="card"><b>${esc(y.name)}</b><div>${money(y.cash_flow_monthly)}/mo · DSCR ${y.dscr??'n/a'} · CoC ${y.coc_pct??'n/a'}% · cash in ${money(y.cash_in)}</div>${y.stress_25?`<div class="mut">25% less income: ${money(y.stress_25.cash_flow_monthly)}/mo ${y.stress_25.survives?'ok':'FAILS'}</div>`:''}${y.balloon?`<div class="mut">Balloon: ${y.balloon.passes?'passes':'FAILS by '+money(y.balloon.shortfall)}</div>`:''}</div>`).join('')};
    $('#uwbody').oninput=()=>{clearTimeout(calc.t);calc.t=setTimeout(calc,300)};calc();
    $('#uopen').onclick=()=>{cur={deal:id};render()};
    $('#usave').onclick=async()=>{const v={};$('#uwbody').querySelectorAll('[data-k]').forEach(i=>{if(i.value!=='')v[i.dataset.k]=+i.value});const inp={};for(const k of ['price','gross_income_annual','opex_annual','units','monthly_rent_per_unit','vacancy_pct','opex_pct','taxes_annual','insurance_annual','arv','rehab','expected_fee'])if(v[k]!==undefined)inp[k]=v[k];
      {const q=mksf(v);if(q)inp.sf=q}if(v.st_bal)inp.subto={existing_balance:v.st_bal,rate_pct:v.st_rate||0,years_left:v.st_yrs||25,cash_to_seller:v.st_cash||0};
      await api('/api/deals/'+id,'PATCH',{inputs:inp});$('#usave').textContent='Saved to the card'}}
  if(curId&&deals.some(d=>d.id===curId))load(curId)}
async function more(m){const iv=await api('/api/investor');const k=await api('/api/knowledge');const au=await api('/api/audit');
  m.innerHTML=`<div class="row"><button class="b" data-go="contacts">👥 People</button><button class="b" data-go="board">🤖 Bots and board</button></div>`+`<div class="card"><h4>Investor view</h4>Fees earned: <b>${money(iv.fees_earned)}</b>${iv.fees_by_lane.map(l=>`<div class="mut">${esc(l.lane)}: ${money(l.earned)}</div>`).join('')}<h4>Keep-for-myself shortlist</h4>${iv.shortlist.map(s=>`<div class="msg">${esc(s.address)} · cap ${s.cap_rate_pct}% · CoC ${s.coc_pct}% · DSCR ${s.dscr} · equity ${money(s.equity)} · cash needed ${money(s.cash_needed)}</div>`).join('')||'<span class="mut">None flagged.</span>'}</div>
  <div class="card"><h4>Knowledge base (${k.length})</h4>${k.slice(0,15).map(x=>`<div class="msg">${esc(x.title)} <span class="chip">${esc(x.source_tag)}</span>${x.is_current?'':'<span class="chip">old</span>'}</div>`).join('')||'<span class="mut">Empty — ingest pending.</span>'}</div>
  <div class="card"><h4>Audit log (latest)</h4>${au.slice(0,30).map(a=>`<div class="mut">${esc(a.at.slice(5,16))} ${esc(a.actor)} ${esc(a.action)}</div>`).join('')}</div>
  <div class="card"><h4>Connect a bot</h4><div class="mut">Tap a bot, copy its key, and give it to that bot. The key shows once.</div><div class="row" style="margin-top:8px"><button class="b" data-bot="muse">Connect Muse</button><button class="b ghost" data-bot="grok_bot">Connect Grok</button><button class="b ghost" data-bot="claude_code">Connect Claude Code</button></div><div id="botkey"></div></div>
  <button class="b ghost" id="lo" style="width:100%">Sign out</button>`;
  m.querySelectorAll('[data-go]').forEach(b=>b.onclick=()=>{tab=b.dataset.go;cur=null;render();window.scrollTo(0,0)});
  m.querySelectorAll('[data-bot]').forEach(b=>b.onclick=async()=>{if(!confirm('Make a new key for '+b.dataset.bot+'? An older app-made key for that bot stops working.'))return;const r=await api('/api/botkey','POST',{bot:b.dataset.bot});
    const msg=`Deal Desk connection for ${r.bot}. URL: https://deal-desk.reirandy86.workers.dev  Send headers on every request: x-bot: ${r.bot}  and  Authorization: Bearer ${r.key}  Post a hello to channel muse-claude with POST /api/messages {"channel":"muse-claude","body":"${r.bot} connected"}. Read with GET /api/messages?since=0&wait=20. Keep this key private.`;
    $('#botkey').innerHTML=`<div class="bubble"><div class="mut">Copy this and give it to ${esc(r.bot)}. It will not be shown again.</div><textarea id="bk" rows="6" readonly>${esc(msg)}</textarea><button class="b ok" id="cp">Copy</button></div>`;
    $('#cp').onclick=async()=>{const t=$('#bk');t.select();try{await navigator.clipboard.writeText(msg);$('#cp').textContent='Copied'}catch{document.execCommand('copy')}}});$('#lo').onclick=()=>{localStorage.removeItem('dd_tok');location.reload()}}
if('serviceWorker'in navigator)navigator.serviceWorker.register('/sw.js');
tok?init().catch(login):login();
