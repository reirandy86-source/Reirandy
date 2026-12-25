/* ===== GIFT INTRO + INSTALL BUTTON (daughter's version and gift bundle only, never in the store bundle) ===== */
(function(){
"use strict";
if(typeof S==="undefined")return;

/* ---- put it on the home screen (works when opened from a web address in the phone's own browser) ---- */
let dp=null;
window.addEventListener("beforeinstallprompt",e=>{e.preventDefault();dp=e});
const standalone=()=>(window.matchMedia&&matchMedia("(display-mode: standalone)").matches)||navigator.standalone===true;
const inFrame=()=>{try{return window.self!==window.top}catch(e){return true}};
function ios(){return /iphone|ipad|ipod/i.test(navigator.userAgent)||(navigator.platform==="MacIntel"&&navigator.maxTouchPoints>1)}
function installHelp(){
 if(standalone())return "It is already on your home screen. Open it from there.";
 if(inFrame())return "To put it on your phone, open this link in your phone's own browser (Chrome on Android, Safari on iPhone), not inside a chat or another app. Then tap this button again.";
 if(ios())return "On iPhone: tap the Share button at the bottom of Safari, scroll down, tap Add to Home Screen, then Add.";
 return "On Android: tap the three dots at the top of Chrome, then Install app (or Add to Home screen), then Install.";
}
async function install(msgEl){
 if(standalone()){msgEl.textContent=installHelp();return}
 if(dp){try{dp.prompt();const r=await dp.userChoice;dp=null;msgEl.textContent=r&&r.outcome==="accepted"?"Added! Look for it on your home screen.":"No problem. You can try again any time.";return}catch(e){}}
 msgEl.textContent=installHelp();
}
const instBtn=cls=>`<button class="${cls}" id="tcjinst" ${cls==="go"?'style="background:transparent;color:#dcbd72;border:2px solid #dcbd72;margin-top:12px"':""}>Put it on my phone</button><p id="tcjinstmsg" style="font-size:13.5px;line-height:1.45;margin:8px auto 0;max-width:300px;min-height:18px" role="status"></p>`;
document.addEventListener("click",e=>{const b=e.target.closest&&e.target.closest("#tcjinst");if(!b)return;const m=document.querySelector("#tcjinstmsg");if(m)install(m)},false);
const _ss=window.settingsSheet;
if(typeof _ss==="function")window.settingsSheet=function(){_ss.apply(this,arguments);const sb=document.querySelector("#sheetbox");if(!sb||sb.querySelector("#tcjinst"))return;sb.insertAdjacentHTML("beforeend",`<div style="margin:14px 0 4px;text-align:center"><h3 style="font-size:18px;margin:0 0 6px">Keep it on your phone</h3>${instBtn("btn small")}</div>`)};

/* ---- the present ---- */
if(S.giftSeen)return;
const ov=document.createElement("div");ov.id="tcjgift";ov.setAttribute("role","dialog");ov.setAttribute("aria-modal","true");ov.setAttribute("aria-label","A gift for you");
const snow=Array.from({length:36},()=>`<i style="left:${(Math.random()*100).toFixed(1)}%;animation-duration:${(4+Math.random()*6).toFixed(1)}s;animation-delay:-${(Math.random()*8).toFixed(1)}s;width:${(3+Math.random()*4).toFixed(1)}px;height:${(3+Math.random()*4).toFixed(1)}px"></i>`).join("");
const box=`<svg viewBox="0 0 170 170" width="170" height="170" aria-hidden="true"><rect x="20" y="70" width="130" height="85" rx="8" fill="#7a4fc9"/><rect x="14" y="52" width="142" height="30" rx="8" fill="#9b6bd1"/><rect x="74" y="52" width="22" height="103" fill="#dcbd72"/><path d="M85 52C60 14 28 30 50 50ZM85 52C110 14 142 30 120 50Z" fill="#dcbd72" stroke="#b8963f" stroke-width="3"/><circle cx="85" cy="52" r="9" fill="#dcbd72" stroke="#b8963f" stroke-width="3"/><path d="M118 98l3 7 7 1-5 5 1 7-6-4-6 4 1-7-5-5 7-1z" fill="#f4ead2" opacity=".9"/></svg>`;
const css=document.createElement("style");css.textContent=`#tcjgift{position:fixed;inset:0;z-index:99999;background:radial-gradient(80% 60% at 50% 40%,#3a2a78,#120d2a);color:#f4ead2;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;padding:24px;overflow:auto;font-family:inherit}#tcjgift h2{margin:16px 0 6px;font-size:28px;font-weight:500;color:#dcbd72;font-family:"IM Fell English",Georgia,serif}#tcjgift p{max-width:310px;line-height:1.55;margin:6px 0 14px;color:#d9cfee}#tcjgift ul{list-style:none;padding:0;margin:0 0 14px;max-width:320px;text-align:left}#tcjgift li{margin:7px 0;padding-left:20px;position:relative;line-height:1.4;font-size:15px}#tcjgift li:before{content:"\\2726";position:absolute;left:0;color:#dcbd72}#tcjgift .gb{background:none;border:0;cursor:pointer;animation:tcjbob 2s ease-in-out infinite;padding:0}#tcjgift .gb.open{animation:tcjpop .6s forwards}#tcjgift .go{background:#dcbd72;color:#2a1c4a;border:0;border-radius:999px;padding:14px 28px;font-size:17px;font-weight:700;cursor:pointer;min-height:48px}#tcjgift .sn{position:fixed;inset:0;pointer-events:none}#tcjgift .sn i{position:absolute;top:-10px;background:#fff;border-radius:50%;opacity:.8;animation:tcjfall linear infinite}@keyframes tcjfall{to{transform:translateY(110vh)}}@keyframes tcjbob{50%{transform:translateY(-8px)}}@keyframes tcjpop{to{transform:scale(1.5);opacity:0}}@media (prefers-reduced-motion:reduce){#tcjgift .sn i,#tcjgift .gb{animation:none}}`;
document.head.appendChild(css);
ov.innerHTML=`<div class="sn">${snow}</div><button class="gb" id="tcjgb" aria-label="Open your present">${box}</button><h2>Merry Christmas!</h2><p>Dad made something just for you. Tap the present to open it.</p>`;
document.body.appendChild(ov);
const gb=ov.querySelector("#tcjgb");gb.focus();
function done(){S.giftSeen=Date.now();try{save()}catch(e){}ov.remove();css.remove();try{render()}catch(e){}}
function second(){
 const had=(S.readings&&S.readings.length)||(S.dreams&&S.dreams.length),nm=S.name?", "+E(S.name):"";
 const welcome=`<h2>Welcome to your tarot and crystal journal</h2><p>This is your own quiet corner${nm}. Here is what you can do:</p><ul><li>Pull a card each day and see what it makes you think about.</li><li>Learn all 78 cards, with what each one means, what to notice in the picture, and a question to think about.</li><li>Try spreads for new moons, full moons, big choices and your week, then write about them in your journal.</li><li>Collect crystals, log your dreams and follow the moon.</li><li>Meet a cat who keeps you company, and go fishing for little messages that are kept in your Fortune book.</li></ul><p style="font-size:13px;margin-top:0">It is for fun and reflection. Everything stays on your phone.</p>`;
 const whatsnew=`<h2>Your tarot and crystal journal</h2><p>It has grown. Here is what is new for you${nm}:</p><ul><li>A study page for all 78 cards, with what each one means, what to notice in the picture, and a question to think about.</li><li>New spreads for new moons, full moons, big choices and your week.</li><li>Notes on how your cards connect, and little questions to write about after a reading.</li><li>A Fortune book that keeps every message the fish brings you.</li></ul><p style="font-size:13px;margin-top:0">Everything you already saved is still here.</p>`;
 ov.innerHTML=`<div class="sn">${snow}</div>${had?whatsnew:welcome}<button class="go" id="tcjgo">Open my journal</button>${instBtn("go")}`;
 const go=ov.querySelector("#tcjgo");go.addEventListener("click",done);go.focus();
}
gb.addEventListener("click",function(){gb.classList.add("open");try{chime(true)}catch(e){}try{buzz([15,30,15])}catch(e){}setTimeout(second,650)});
})();
