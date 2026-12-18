'use strict';
const $=s=>document.querySelector(s);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const money=n=>n==null?'—':'$'+Math.round(n).toLocaleString();
let tok=localStorage.getItem('dd_tok'),me=null,tab='home',cur=null;
async function api(p,m='GET',b){
  const r=await fetch(p,{method:m,headers:{authorization:'Bearer '+tok,'content-type':'application/json'},body:b?JSON.stringify(b):undefined});
  if(r.status===401){tok=null;localStorage.removeItem('dd_tok');login();throw new Error('auth')}
  const j=await r.json(); if(!r.ok)throw new Error(j.error||r.status); return j;
}
const TABS=[['home','Home'],['pipe','Pipeline'],['contacts','People'],['buyers','Buyers'],['board','Bots'],['uw','Numbers'],['more','More']];
function nav(){$('#nav').innerHTML=TABS.map(([k,l])=>`<button data-t="${k}" class="${tab===k?'on':''}">${l}</button>`).join('');
  $('#nav').onclick=e=>{const t=e.target.dataset.t;if(t){tab=t;cur=null;render()}}}
function login(){$('#main').innerHTML=`<div class="card"><h2>Sign in</h2><input id="pin" type="password" inputmode="numeric" placeholder="PIN"><button class="b" id="go" style="width:100%">Unlock</button><p id="err" class="bad"></p></div>`;
  $('#nav').innerHTML='';$('#go').onclick=async()=>{try{const r=await fetch('/api/login',{method:'POST',body:JSON.stringify({pin:$('#pin').value})});const j=await r.json();if(!r.ok)throw new Error(j.error);tok=j.token;localStorage.setItem('dd_tok',tok);init()}catch(e){$('#err').textContent=e.message}}}
async function init(){me=await api('/api/me');setKill();nav();render();stream()}
function setKill(){const k=$('#kill');k.textContent=me.kill?'SENDING OFF (tap to resume)':'KILL SWITCH';k.className='kill'+(me.kill?' on':'')}
$('#kill').onclick=async()=>{if(!tok)return;const on=!me.kill;if(on||confirm('Re-enable approvals?')){const r=await api('/api/kill','POST',{on});me.kill=r.kill;setKill();render()}};
let lastPulse='';
function stream(){setInterval(async()=>{try{const p=await api('/api/pulse');const k=JSON.stringify(p);$('#offline').textContent='';
  if(p.kill!==me.kill){me.kill=p.kill;setKill()}
  if(lastPulse&&k!==lastPulse&&['home','board','pipe'].includes(tab)&&!cur&&!document.activeElement?.matches('input,textarea,select'))render();lastPulse=k}catch{$('#offline').textContent='offline'}},5000)}
async function render(){nav();const m=$('#main');try{
  if(cur&&cur.deal)return dealView(cur.deal);
  ({home,pipe,contacts,buyers,board,uw,more})[tab](m)}catch(e){if(e.message!=='auth')m.innerHTML=`<div class="card bad">${esc(e.message)}</div>`}}
function dealRow(d){const u=d.underwriting||{};return `<div class="card" data-deal="${d.id}"><b>${esc(d.address)}</b> <span class="pill">${esc(d.lane)}</span><span class="pill">${esc(d.state)}</span><div class="mut">${esc(d.status)} · score ${d.score} · fee ${money(d.expected_fee)} · ${u.can_cash_flow?'<span class="good">cash flows</span>':'<span class="warn">no cash flow yet</span>'}</div></div>`}
function bindDeals(m){m.querySelectorAll('[data-deal]').forEach(e=>e.onclick=async()=>{cur={deal:+e.dataset.deal};render()})}
async function home(m){const d=await api('/api/dashboard');
  m.innerHTML=`<h3>Waiting on you (${d.waiting_on_randy.length})</h3>`+(d.waiting_on_randy.map(x=>`<div class="card"><div class="mut">${esc(x.kind)} via ${esc(x.channel)} · by ${esc(x.author)}</div><textarea data-ed="${x.id}" rows="5">${esc(x.edited_body||x.body)}</textarea>
  <div class="row"><button class="b ok" data-a="approve" data-id="${x.id}">Approve</button><button class="b ghost" data-a="edit" data-id="${x.id}">Save edit</button><button class="b no" data-a="reject" data-id="${x.id}">Reject</button></div></div>`).join('')||'<div class="card mut">Nothing waiting.</div>')+
  `<h3>Top deals by speed to fee</h3>`+(d.top.map(dealRow).join('')||'<div class="card mut">No deals yet.</div>')+`<div class="card">New leads (24h): <b>${d.new_leads_24h}</b></div>`+
  `<h3>Bots</h3><div class="card">`+(d.bots.map(b=>`<div><b>${esc(b.bot)}</b> <span class="mut">${esc(b.line||'')} · ${esc((b.last_seen||'').slice(11,16))}Z</span></div>`).join('')||'<span class="mut">No activity yet.</span>')+`</div>`;
  bindDeals(m);m.onclick=async e=>{const a=e.target.dataset.a;if(!a)return;const id=e.target.dataset.id;try{await api(`/api/drafts/${id}/${a}`,'POST',{body:m.querySelector(`[data-ed="${id}"]`).value});render()}catch(x){alert(x.message)}}}
async function pipe(m){const lane=localStorage.getItem('dd_lane')||'';const q=localStorage.getItem('dd_q')||'';const ds=await api(`/api/deals?lane=${lane}&q=${encodeURIComponent(q)}`);
  m.innerHTML=`<div class="row"><select id="ln"><option value="">All lanes</option>${me.lanes.map(l=>`<option ${l===lane?'selected':''}>${l}</option>`).join('')}</select><input id="q" placeholder="Search" value="${esc(q)}"></div>`+ds.map(dealRow).join('');
  $('#ln').onchange=e=>{localStorage.setItem('dd_lane',e.target.value);render()};$('#q').onchange=e=>{localStorage.setItem('dd_q',e.target.value);render()};bindDeals(m)}
async function dealView(id){const d=await api('/api/deals/'+id);const u=d.underwriting,m=$('#main');const s=u.structures||{};
  m.innerHTML=`<button class="b ghost" id="bk">← Back</button><div class="card"><h3>${esc(d.address)} <span class="pill">${esc(d.lane)}</span></h3>
  <div class="mut">${esc(d.state)} · price ${money(d.inputs.price)} · cap ${u.cap_rate_pct??'—'}% · best: ${esc(u.best_structure)}</div>
  ${(u.flags||[]).map(f=>`<div class="warn">⚠ ${esc(f)}</div>`).join('')}${d.gate.allowed?'':`<div class="bad">${esc(d.gate.reason)}</div>`}
  <div class="mut">${esc(d.gate.state_rule?.note||'')}</div></div>
  <div class="card"><label>Stage</label><select id="stg">${me.stages.map((x,i)=>`<option value="${i+1}" ${d.stage===i+1?'selected':''}>${i+1}. ${esc(x)}</option>`).join('')}</select>
  <label>Status</label><select id="sts">${me.statuses.map(x=>`<option ${d.status===x?'selected':''}>${x}</option>`).join('')}</select>
  <label>Expected fee</label><input id="fee" inputmode="decimal" value="${d.expected_fee||''}"><label>Notes</label><textarea id="nt" rows="4">${esc(d.notes)}</textarea>
  <label><input type="checkbox" id="keep" style="width:auto" ${d.keep_for_myself?'checked':''}> Keep for myself (investor shortlist)</label><button class="b" id="sv" style="width:100%">Save</button></div>
  <div class="card"><h4>Structures</h4>${Object.values(s).map(x=>`<div class="msg"><b>${esc(x.name)}</b> cash in ${money(x.cash_in)} · cash flow ${money(x.cash_flow_monthly)}/mo · DSCR ${x.dscr??'—'} · CoC ${x.coc_pct??'—'}%
  ${x.stress_25?`<div class="mut">25% income stress: ${money(x.stress_25.cash_flow_monthly)}/mo ${x.stress_25.survives?'<span class="good">ok</span>':'<span class="bad">fails</span>'}</div>`:''}
  ${x.balloon?`<div class="mut">Balloon yr ${x.balloon.year}: owe ${money(x.balloon.balance_due)} vs refi ${money(x.balloon.refi_capacity_at_0pct_appreciation)} ${x.balloon.passes?'<span class="good">passes</span>':'<span class="bad">fails</span>'}</div>`:''}
  ${(x.risk_flags||[]).map(f=>`<div class="warn">⚠ ${esc(f)}</div>`).join('')}</div>`).join('')}</div>
  <div class="card"><h4>Buyer matches</h4>${d.buyers.map(b=>`<div>${esc(b.name)} <span class="mut">${b.match_score} · ${esc(b.why.join(', '))}</span></div>`).join('')||'<span class="mut">None yet.</span>'}
  <button class="b ghost" id="dp" style="width:100%;margin-top:8px">Draft buyer pitch (goes to approval queue)</button></div>
  <div class="card"><h4>History</h4>${d.history.map(h=>`<div class="mut">${esc(h.at.slice(0,16))} ${esc(h.actor)} ${esc(h.action)}</div>`).join('')}</div>`;
  $('#bk').onclick=()=>{cur=null;render()};
  $('#sv').onclick=async()=>{await api('/api/deals/'+id,'PATCH',{stage:+$('#stg').value,status:$('#sts').value,expected_fee:+$('#fee').value||0,notes:$('#nt').value,keep_for_myself:$('#keep').checked?1:0});dealView(id)};
  $('#dp').onclick=async()=>{const best=d.buyers[0];await api('/api/drafts','POST',{deal_id:id,kind:'buyer_pitch',channel:'facebook',body:`DRAFT — ${d.lane} in ${d.state}, ${money(d.inputs.price)}. Cash flow est. ${money((s[u.best_structure]||{}).cash_flow_monthly)}/mo (${u.best_structure}). [Randy: edit before approving; no income claims.]`});alert('Drafted. Find it on Home.')}}
async function contacts(m){const cs=await api('/api/contacts');m.innerHTML=cs.map(c=>`<div class="card"><b>${esc(c.name||'(no name)')}</b> <span class="pill">${esc(c.kind)}</span><div class="mut">${esc(c.phone_masked)} ${esc(c.email_masked)} · opted in: ${c.opted_in?'yes':'no'}</div><div class="mut">last touch ${esc(c.last_touch||'—')} · next ${esc(c.next_followup||'—')}</div></div>`).join('')||'<div class="card mut">No contacts.</div>'}
async function buyers(m){const bs=await api('/api/buyers');m.innerHTML=bs.map(b=>`<div class="card"><b>${esc(b.name)}</b><div class="mut">${esc(b.lanes.join(', '))} · ${esc(b.states.join(', ')||'any state')} · ${money(b.price_min)}–${money(b.price_max)} · ${esc(b.financing.join(', '))}</div></div>`).join('')+
  `<div class="card"><h4>Add buyer</h4><input id="bn" placeholder="Name"><input id="bl" placeholder="Lanes (comma sep)"><input id="bs" placeholder="States (blank = any)"><div class="row"><input id="b1" inputmode="numeric" placeholder="Min $"><input id="b2" inputmode="numeric" placeholder="Max $"></div><input id="bf" placeholder="Financing: cash, seller_finance, subto"><button class="b" id="ba" style="width:100%">Add</button></div>`;
  const L=s=>s.split(',').map(x=>x.trim()).filter(Boolean);$('#ba').onclick=async()=>{await api('/api/buyers','POST',{name:$('#bn').value,lanes:L($('#bl').value),states:L($('#bs').value.toUpperCase()),price_min:+$('#b1').value||0,price_max:+$('#b2').value||0,financing:L($('#bf').value)});render()}}
async function board(m){const r=await api('/api/messages?limit=80');m.innerHTML=`<div class="card"><select id="ch"><option>shared</option><option>muse-claude</option><option>grok-claude</option><option>muse-grok</option></select><textarea id="mb" rows="3" placeholder="Post to the bots. @muse @grok_bot @claude @claude_code"></textarea><button class="b" id="ms" style="width:100%">Post</button><div class="mut">A post is a message, not an approval of any draft.</div></div>`+
  r.messages.slice().reverse().map(x=>`<div class="msg"><b>${esc(x.sender)}</b> <span class="mut">#${esc(x.channel)} ${esc(x.created_at.slice(11,16))}Z ${x.dup_count>1?`(x${x.dup_count})`:''} ${x.kind==='ping'?'🔔':''}</span><div>${esc(x.body)}</div></div>`).join('');
  $('#ms').onclick=async()=>{const b=$('#mb').value.trim();if(b){await api('/api/messages','POST',{channel:$('#ch').value,body:b});render()}}}
const F=[['price','Price'],['units','Units/pads/doors'],['monthly_rent_per_unit','Rent per unit/mo'],['vacancy_pct','Vacancy %'],['opex_pct','Opex % of income'],['taxes_annual','Taxes /yr'],['insurance_annual','Insurance /yr'],['arv','Value/ARV'],['rehab','Rehab'],['expected_fee','Expected fee'],
 ['sf_down','SF down %'],['sf_rate','SF rate %'],['sf_amort','SF amort yrs'],['sf_balloon','SF balloon yrs'],['st_bal','Sub-to loan balance'],['st_rate','Sub-to rate %'],['st_yrs','Sub-to yrs left'],['st_cash','Cash to seller']];
async function uw(m){const saved=JSON.parse(localStorage.getItem('dd_uw')||'{"lane":"multifamily"}');
  m.innerHTML=`<div class="card"><select id="lane">${me.lanes.map(l=>`<option ${saved.lane===l?'selected':''}>${l}</option>`).join('')}</select><div class="grid">${F.map(([k,l])=>`<label class="mut">${l}<input data-k="${k}" inputmode="decimal" value="${esc(saved[k]??'')}"></label>`).join('')}</div></div><div id="out"></div>`;
  const calc=async()=>{const v={lane:$('#lane').value};m.querySelectorAll('[data-k]').forEach(i=>{if(i.value!=='')v[i.dataset.k]=+i.value});localStorage.setItem('dd_uw',JSON.stringify(v));
    const d={lane:v.lane,price:v.price,units:v.units,monthly_rent_per_unit:v.monthly_rent_per_unit,vacancy_pct:v.vacancy_pct,opex_pct:v.opex_pct,taxes_annual:v.taxes_annual,insurance_annual:v.insurance_annual,arv:v.arv,rehab:v.rehab,expected_fee:v.expected_fee};
    if(v.sf_down!==undefined)d.sf={down_pct:v.sf_down,rate_pct:v.sf_rate||0,amort_years:v.sf_amort||30,balloon_years:v.sf_balloon||0};
    if(v.st_bal)d.subto={existing_balance:v.st_bal,rate_pct:v.st_rate||0,years_left:v.st_yrs||25,cash_to_seller:v.st_cash||0};
    const u=await api('/api/underwrite','POST',d);
    $('#out').innerHTML=`<div class="card"><b>NOI ${money(u.noi)}</b> · cap ${u.cap_rate_pct??'—'}% · per door ${money(u.price_per_door)} · ${u.can_cash_flow?'<span class="good">CASH FLOWS</span>':'<span class="warn">does not cash flow</span>'}${(u.flags||[]).map(f=>`<div class="warn">⚠ ${esc(f)}</div>`).join('')}</div>`+
    Object.values(u.structures).map(x=>`<div class="card"><b>${esc(x.name)}</b><div>${money(x.cash_flow_monthly)}/mo · DSCR ${x.dscr??'—'} · CoC ${x.coc_pct??'—'}% · cash in ${money(x.cash_in)}</div>${x.stress_25?`<div class="mut">−25% income: ${money(x.stress_25.cash_flow_monthly)}/mo ${x.stress_25.survives?'ok':'FAILS'}</div>`:''}${x.balloon?`<div class="mut">Balloon: ${x.balloon.passes?'passes':'FAILS by '+money(x.balloon.shortfall)}</div>`:''}</div>`).join('')};
  m.oninput=calc;$('#lane').onchange=calc;calc()}
async function more(m){const iv=await api('/api/investor');const k=await api('/api/knowledge');const au=await api('/api/audit');
  m.innerHTML=`<div class="card"><h4>Investor view</h4>Fees earned: <b>${money(iv.fees_earned)}</b>${iv.fees_by_lane.map(l=>`<div class="mut">${esc(l.lane)}: ${money(l.earned)}</div>`).join('')}<h4>Keep-for-myself shortlist</h4>${iv.shortlist.map(s=>`<div class="msg">${esc(s.address)} · cap ${s.cap_rate_pct}% · CoC ${s.coc_pct}% · DSCR ${s.dscr} · equity ${money(s.equity)} · cash needed ${money(s.cash_needed)}</div>`).join('')||'<span class="mut">None flagged.</span>'}</div>
  <div class="card"><h4>Knowledge base (${k.length})</h4>${k.slice(0,15).map(x=>`<div class="msg">${esc(x.title)} <span class="pill">${esc(x.source_tag)}</span>${x.is_current?'':'<span class="pill">old</span>'}</div>`).join('')||'<span class="mut">Empty — ingest pending.</span>'}</div>
  <div class="card"><h4>Audit log (latest)</h4>${au.slice(0,30).map(a=>`<div class="mut">${esc(a.at.slice(5,16))} ${esc(a.actor)} ${esc(a.action)}</div>`).join('')}</div>
  <button class="b ghost" id="lo" style="width:100%">Sign out</button>`;$('#lo').onclick=()=>{localStorage.removeItem('dd_tok');location.reload()}}
if('serviceWorker'in navigator)navigator.serviceWorker.register('/sw.js');
tok?init().catch(login):login();
