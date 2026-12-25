/* ===== FORTUNE BOOK ADD-ON: the fishing message now pops up where you can see it and is kept ===== */
(function(){
"use strict";
if(typeof rollFish!=="function"||typeof castAnim!=="function"||typeof S==="undefined")return;
const KL={fortune:"Fortune",golden:"Golden fish",sticker:"Sticker",treasure:"Treasure",junk:"Oops"};
const _roll=window.rollFish;
window.rollFish=function(){const res=_roll();try{if(S.catches&&S.catches[0]&&S.catches[0].k===res.k){S.catches[0].t=String(res.t||"").slice(0,300);save()}}catch(e){}return res};
function pop(res){
 const n=(S.catches||[]).filter(c=>c.t).length;
 openSheet(`<h2 style="text-align:center">${E(KL[res.k]||"Your catch")}</h2><div style="width:90px;margin:0 auto">${fishSvg(res.c)}</div><div class="bubble" style="margin:12px 0;font-size:17px;line-height:1.5">${E(String(res.t).replace(/^A little fish with a message: /,""))}</div><p class="mute" style="text-align:center;margin:0;font-size:13px">Saved in your Fortune book (${n} saved).</p><div class="btns" style="justify-content:center"><button class="btn small" data-act="fbook">Open my Fortune book</button><button class="btn ghost small" data-act="close">Close</button></div>`);
 const sb=document.querySelector("#sheetbox");if(sb){sb.scrollTop=0;if(sb.parentElement)sb.parentElement.scrollTop=0}
}
const _anim=window.castAnim;
window.castAnim=function(done,res){return _anim(function(){try{done()}finally{try{pop(res)}catch(e){}}},res)};
function book(){
 const rows=(S.catches||[]).filter(c=>c.t),old=(S.catches||[]).length-rows.length;
 openSheet(`<h2>Fortune book</h2><p class="mute" style="margin:0;font-size:13.5px">Everything the pond gives you is kept here, newest first. Fortunes are for fun.</p>${rows.length?rows.map(c=>`<div class="panel" style="margin:8px 0"><div class="o">${E(KL[c.k]||"Catch")} · ${E(new Date(c.ts).toLocaleDateString(undefined,{month:"short",day:"numeric"}))}</div><p style="margin:4px 0 0;font-size:15px">${E(String(c.t).replace(/^A little fish with a message: /,""))}</p></div>`).join(""):`<p class="mute">Nothing here yet. Cast the line in the cozy corner on the Moon tab and the message will be saved here.</p>`}${old>0?`<p class="mute" style="font-size:12.5px">${old} older catch${old>1?"es":""} from before this book existed. Their messages were not saved.</p>`:""}<div class="btns"><button class="btn ghost small" data-act="close">Close</button></div>`);
}
const _cozy=window.cozyHtml;
window.cozyHtml=function(){let h=_cozy();const n=(S.catches||[]).filter(c=>c.t).length;
 return h.replace(/(<button class="btn ghost small" data-act="stkbook">)/,`<button class="btn ghost small" data-act="fbook">Fortune book (${n})</button>$1`)};
document.addEventListener("click",e=>{const t=e.target.closest&&e.target.closest('[data-act="fbook"]');if(t)book()},false);
const _dr=window.doRestore;
window.doRestore=function(text){let src=null;try{const o=JSON.parse(String(text).trim());if(o&&o.app==="tcj"&&o.data&&Array.isArray(o.data.catches))src=o.data.catches}catch(e){}
 const r=_dr(text);
 try{if(src&&S.catches){const m=new Map(src.filter(c=>c&&c.t).map(c=>[c.ts+"|"+c.k,String(c.t).slice(0,300)]));S.catches.forEach(c=>{if(!c.t&&m.has(c.ts+"|"+c.k))c.t=m.get(c.ts+"|"+c.k)});save()}}catch(e){}
 return r};
})();
