/* ===== STUDY ADD-ON v1: deep card pages, spread library, card connections, reflection prompts =====
   Additive only. Uses the existing storage key (tcj1). Adds optional fields to saved readings
   (refl, tags, fav) and S.revisit. Never edits a saved draw (cards, order, orientation). */
(function(){
"use strict";
if(typeof DECK==="undefined"||typeof S==="undefined")return;
if(!S.revisit||typeof S.revisit!=="object")S.revisit={};
const cap2=s=>{s=String(s||"");return s.charAt(0).toUpperCase()+s.slice(1)};
const ix=id=>byId(id);

/* ---------- major arcana depth (reflection and learning, not prediction) ---------- */
const MD=[
/*0 Fool*/{h:"The Fool stands for beginnings, curiosity and trust in the unknown. It is the start of the whole journey, so it carries both courage and inexperience.",g:"When you are ready to try something new and can accept not knowing how it will go.",t:"When enthusiasm skips the planning, or fear keeps you at the edge of a choice you already want.",s:"A cliff edge, a small bag, a white rose, a little dog and a bright sun behind the traveler.",r:"One way to read this card is as an invitation to take a first step, even a small one.",q:"What would I try if I did not need to be good at it yet?",e:"Signing up for a class, starting a project, or asking a question you were nervous to ask.",l:["The Magician","The World","Ace of Wands"]},
/*1 Magician*/{h:"The Magician is about using what you already have. The tools of every suit are on the table, so it points to focus, skill and intention.",g:"When you have the means and need to commit your attention to one thing.",t:"When talent is spread thin, or you promise more than you follow through on.",s:"One hand raised and one pointing down, an infinity sign over the head, and a cup, sword, wand and coin on the table.",r:"This card can suggest that the resources are closer than they feel.",q:"What is one thing I can actually start with the tools I have today?",e:"Choosing one skill and practicing it instead of waiting for the perfect setup.",l:["The Fool","The High Priestess","Ace of Pentacles"]},
/*2 High Priestess*/{h:"The High Priestess is about quiet knowing, patience and what has not been said yet. It values listening over acting.",g:"When you need stillness and want to hear your own first reaction.",t:"When you ignore a gut feeling, or keep something hidden longer than is good for you.",s:"Black and white pillars, a crescent moon at her feet, a scroll and a veil with pomegranates.",r:"One way to read this card is that the answer may come through patience and noticing.",q:"What do I already sense but have not said out loud?",e:"Sleeping on a decision, or noticing that something feels off in a plan that looks good on paper.",l:["The Moon","The Hermit","Queen of Cups"]},
/*3 Empress*/{h:"The Empress is about nurturing, creativity and growth. She links to comfort, nature, making things and caring for people, including yourself.",g:"When you want to create, rest, or look after something so it can grow.",t:"When care turns into smothering, or you are too tired to make anything.",s:"A garden of wheat, a crown of stars, a heart shaped shield and a river running through the scene.",r:"This card can suggest that something grows better with warmth than with pressure.",q:"What in my life needs more care and less pushing?",e:"Cooking for friends, planting something, or taking a real day off.",l:["The Emperor","Ace of Cups","Queen of Pentacles"]},
/*4 Emperor*/{h:"The Emperor is about structure, boundaries and steady responsibility. It speaks to the rules and routines that make things feel safe.",g:"When a plan needs a clear framework or you need to set a boundary.",t:"When structure becomes control, or rules are used to avoid feeling.",s:"A stone throne with ram heads, armor under the robe and a barren mountain behind him.",r:"One way to read this card is as a prompt to build a routine or hold a limit.",q:"Where would one clear boundary or routine help me?",e:"Making a weekly schedule, or saying no to something that keeps draining you.",l:["The Empress","Justice","King of Wands"]},
/*5 Hierophant*/{h:"The Hierophant is about tradition, teaching and shared values. It can point to mentors, school and the ways of doing things that have been tested.",g:"When you could learn from someone more experienced or a proven method.",t:"When you follow a rule only because it is the rule, or you resist all guidance on principle.",s:"Two keys at his feet, two students, a triple crown and a raised hand in blessing.",r:"This card can suggest asking for guidance or looking at what you were taught.",q:"Which belief that I was taught do I still agree with, and which do I want to rethink?",e:"Asking a mentor, joining a group, or deciding whether a family tradition still fits.",l:["The High Priestess","Justice","Four of Pentacles"]},
/*6 Lovers*/{h:"The Lovers is about a choice made from your values, and about honest connection. It is as much about integrity as romance.",g:"When you are choosing and want the decision to match who you are.",t:"When you avoid choosing, or a relationship is out of step with what you say you want.",s:"Two figures under an angel, a tree of flames and a tree of fruit, and a mountain between them.",r:"One way to read this card is that a decision is also a statement of what you value.",q:"Which option fits my values, even if it is harder?",e:"Choosing between two schools, two jobs, or being honest in a close friendship.",l:["The Devil","Two of Cups","The Hierophant"]},
/*7 Chariot*/{h:"The Chariot is about drive and direction. Two forces pull at once, and the card asks how you will steer them toward one goal.",g:"When you have a clear aim and the will to stay on course.",t:"When you push forward without a destination, or your energy pulls in opposite ways.",s:"A canopy of stars, two sphinxes of different color, a city behind and a charioteer with no reins.",r:"This card can suggest that focus and self-discipline matter more than speed.",q:"What is my real goal, and what are the two pulls I need to line up?",e:"Training for something, finishing a project, or balancing school and a job.",l:["Strength","Eight of Wands","The Tower"]},
/*8 Strength*/{h:"Strength is about gentle courage. Patience, kindness and calm often work where force does not, including with your own feelings.",g:"When you need to be patient with yourself or someone else.",t:"When self-doubt gets loud, or you are trying to muscle through something that needs softness.",s:"A woman calmly holding a lion's jaws, an infinity sign over her head and a wreath of flowers.",r:"One way to read this card is as courage that looks quiet.",q:"Where could patience work better than pressure?",e:"Staying calm in a hard conversation, or keeping a practice going when progress is slow.",l:["The Chariot","The Hermit","Queen of Wands"]},
/*9 Hermit*/{h:"The Hermit is about stepping back to think. It values solitude, study and a personal light to see by.",g:"When you need quiet time to understand what you want.",t:"When time alone turns into pulling away from people who would help.",s:"A lantern with a six pointed star, a staff, a gray cloak and a snowy peak.",r:"This card can suggest that some answers come from slowing down and reflecting.",q:"What do I need quiet time to figure out?",e:"Taking a walk without your phone, or journaling before making a big decision.",l:["The High Priestess","Strength","Four of Swords"]},
/*10 Wheel*/{h:"The Wheel of Fortune is about cycles and change. Things rise and fall, and some of it is outside your control.",g:"When you can accept a change and look for what is yours to do within it.",t:"When you resist a shift that is already underway, or feel at the mercy of luck.",s:"A turning wheel with letters and symbols, four winged figures in the corners and a snake, a jackal and a sphinx.",r:"One way to read this card is as a reminder that situations are not permanent.",q:"What is changing, and what part of it can I influence?",e:"A schedule changing, a friend group shifting, or a season of life ending.",l:["Death","The World","Justice"]},
/*11 Justice*/{h:"Justice is about fairness, honesty and consequences. It asks you to look at the facts and take responsibility for your part.",g:"When you want a clear, fair look at a situation.",t:"When you avoid accountability, or judge yourself or others too harshly.",s:"A sword held upright, balanced scales, a red robe and two pillars with a veil behind.",r:"This card can suggest that a decision is easier when you separate facts from feelings.",q:"What is the honest, fair way to see this?",e:"Owning a mistake, resolving a disagreement, or reading the fine print.",l:["The Emperor","Eight of Pentacles","Two of Swords"]},
/*12 Hanged Man*/{h:"The Hanged Man is about pausing and seeing a situation from a new angle. Waiting can be a choice, not a failure.",g:"When stepping back could show you something you missed.",t:"When waiting turns into stalling, or you sacrifice something that gains you nothing.",s:"A figure hanging upside down from a living tree, a calm face and a glow around the head.",r:"One way to read this card is as a pause that changes your view.",q:"What would I notice if I looked at this the other way around?",e:"Waiting a day before answering, or trying a different method on a stuck problem.",l:["The Hermit","Eight of Swords","Death"]},
/*13 Death*/{h:"Death is mostly about endings and transformation, not literal death. Something finishes so something else can have room.",g:"When you are ready to let a chapter close.",t:"When you hold on to something long after it stopped fitting.",s:"A skeleton in armor on a white horse, a rising sun between two towers and a white rose on a black flag.",r:"This card can suggest that closing one thing opens space. It is not a prediction of harm.",q:"What has run its course, and what could use that space?",e:"Leaving a habit, a group or a role you have outgrown.",l:["Wheel of Fortune","The Tower","Judgement"]},
/*14 Temperance*/{h:"Temperance is about balance and blending. It asks for patience, moderation and mixing different things into something that works.",g:"When you are looking for a steady, sustainable pace.",t:"When you swing between extremes, or rush a process that needs time.",s:"An angel pouring water between two cups, one foot on land and one in water, and a path to the mountains.",r:"One way to read this card is as a nudge toward moderation and patience.",q:"Where in my life would a middle path feel better?",e:"Balancing school and rest, or compromising in a group project.",l:["The Devil","Strength","Two of Cups"]},
/*15 Devil*/{h:"The Devil is about attachment, habit and feeling stuck. The chains are loose, which hints that the way out is often your own choice.",g:"When you are ready to notice what has a hold on you.",t:"When you stay in a pattern because it is familiar, even though it costs you.",s:"A horned figure on a pedestal, two figures with loose chains around their necks and an inverted torch.",r:"This card can suggest looking honestly at a habit or pattern. It is not about evil.",q:"What am I holding on to that I could actually loosen?",e:"Noticing a screen habit, a draining friendship or an all-or-nothing way of thinking.",l:["The Lovers","Temperance","Eight of Swords"]},
/*16 Tower*/{h:"The Tower is about sudden change and truth coming out. What was not solid falls, which can be shocking and also clearing.",g:"When something false falls away and you can rebuild on firmer ground.",t:"When you resist an obvious shake-up, or keep patching something that is cracking.",s:"A tall tower struck by lightning, a crown falling off and two figures tumbling from the windows.",r:"One way to read this card is as an abrupt change that can open honesty. It does not point to any specific event.",q:"What truth have I been avoiding, and what would be solid to build on?",e:"A plan collapsing, a surprise, or finally admitting something is not working.",l:["Death","The Star","Five of Pentacles"]},
/*17 Star*/{h:"The Star is about hope and gentle renewal. After difficulty, it offers a calm, open feeling and a reason to keep going.",g:"When you need to rest, refill and trust that things can improve.",t:"When you feel discouraged or disconnected from what inspires you.",s:"A woman pouring water onto land and into a pool under a large star surrounded by seven smaller ones.",r:"This card can suggest taking care of yourself and keeping hope alive in small ways.",q:"What gives me hope, and how can I make time for it?",e:"Resting after a hard stretch, or returning to a hobby you love.",l:["The Tower","The Moon","Temperance"]},
/*18 Moon*/{h:"The Moon is about uncertainty, dreams and the imagination. Things are not fully clear, and feelings can be louder than facts.",g:"When you let yourself notice feelings without rushing to a conclusion.",t:"When fears feel like facts, or worry spins stories that are not proven.",s:"A full moon between two towers, a path, a dog and a wolf howling and a crayfish crawling out of a pool.",r:"One way to read this card is as a reminder to check what is real before reacting.",q:"What is a feeling and what is a fact in this situation?",e:"Overthinking a text, or waking up anxious about something unclear.",l:["The High Priestess","The Star","Seven of Cups"]},
/*19 Sun*/{h:"The Sun is about joy, vitality and clarity. It points to what is going well and to simple enjoyment.",g:"When you can let yourself enjoy a good moment and share it.",t:"When you downplay your wins, or expect everything to be bright all the time.",s:"A bright sun, a child on a white horse, sunflowers and a red banner.",r:"This card can suggest noticing and savoring what is working.",q:"What is going well that I could appreciate more?",e:"Celebrating a small success or spending a day outside with people you like.",l:["The Star","The World","Six of Cups"]},
/*20 Judgement*/{h:"Judgement is about a wake-up call and self-forgiveness. It asks you to look back honestly and respond to a calling.",g:"When you are ready to forgive yourself and make a fresh commitment.",t:"When harsh self-criticism keeps you from moving on.",s:"An angel blowing a trumpet, figures rising from coffins with arms open and mountains behind.",r:"One way to read this card is as a moment of review and a chance to start again.",q:"What would I like to forgive myself for, and what is calling me forward?",e:"Reviewing a year, apologizing, or finally deciding to pursue something.",l:["Death","The World","Eight of Cups"]},
/*21 World*/{h:"The World is about completion and wholeness. A cycle finishes, and you can recognize what you have learned.",g:"When you can mark an ending and enjoy what you completed.",t:"When you are nearly done but cannot finish, or you skip celebrating.",s:"A dancer in a wreath, the four creatures of the corners and ribbons in an infinity shape.",r:"This card can suggest finishing, integrating and noticing how far you have come.",q:"What have I completed, and what did it teach me?",e:"Finishing a school year, a project or a long goal.",l:["The Fool","The Sun","Ten of Pentacles"]}];

/* ---------- minor arcana depth: composed from suit and number, plus each card's own meanings ---------- */
const SD={
wands:{d:"ideas, energy and action",o:"a project or goal you care about",sym:"a living wand with leaves, desert and fire colors",sc:"a creative project or a goal",ex:"starting a project or sports season"},
cups:{d:"feelings, relationships and imagination",o:"a relationship or a feeling",sym:"cups, water and flowing colors",sc:"a friendship or a feeling",ex:"a conversation with a friend"},
swords:{d:"thoughts, truth and decisions",o:"a decision or a worry",sym:"swords, clouds and sharp light",sc:"a decision or a hard conversation",ex:"a test, an argument or a big choice"},
pentacles:{d:"work, money, health and daily routines",o:"a practical goal or routine",sym:"coins with a star, gardens and tools",sc:"a routine, a job or a savings plan",ex:"school, a job or a budget"}};
const RD=[
{t:"a seed and a new beginning",g:"when a fresh start is offered and you can begin small",h:"when you hesitate to begin, or the start does not get follow-up",q:"What new beginning around {o} is open to me?",s:"a single hand holding the symbol out of a cloud"},
{t:"a choice, balance or a partnership",g:"when you weigh two options calmly",h:"when you stall because you do not want to choose",q:"What are the two options around {o}, and what does each give me?",s:"two of the suit's symbols in balance"},
{t:"early growth and working together",g:"when you can see first results and share the work",h:"when early progress is not shared or not recognized",q:"What first results around {o} can I notice and build on?",s:"three symbols grouped together as a team"},
{t:"stability and rest",g:"when you want to stabilize and rest",h:"when stability turns into stagnation",q:"Where around {o} do I need rest or a steady base?",s:"four symbols in a solid, balanced arrangement"},
{t:"conflict and challenge",g:"when friction shows what actually matters",h:"when conflict is avoided, or it keeps repeating",q:"What disagreement around {o} would be worth working through?",s:"five symbols in a scattered or tense arrangement"},
{t:"moving on and some relief",g:"when you are ready to let go and travel lighter",h:"when you carry the past with you",q:"What around {o} am I ready to leave behind?",s:"six symbols and a journey or a gift between people"},
{t:"testing, patience and reflection",g:"when you pause to assess before the next push",h:"when doubt makes you quit before the result",q:"What around {o} is asking for patience, and what is worth keeping?",s:"seven symbols that suggest a test or a choice"},
{t:"focus and effort",g:"when steady practice is paying off",h:"when you rush, or repeat work without learning",q:"What around {o} would benefit from steady, focused effort?",s:"eight symbols in motion or in a row"},
{t:"nearly there and resilience",g:"when you can use what you have learned to finish",h:"when fatigue or worry makes the end feel farther away",q:"What have I learned about {o} that helps me finish?",s:"nine symbols and a figure that has come a long way"},
{t:"completion and carrying a full load",g:"when you can mark a finished cycle and set something down",h:"when you hold more than you should",q:"What around {o} is complete, and what could I put down?",s:"ten symbols showing a full cycle"},
{t:"curiosity and a message from a learner",g:"when you can approach something with beginner's curiosity",h:"when inexperience leads to a rush or a mistake",q:"What do I want to learn about {o}?",s:"a young figure holding the symbol and looking at it"},
{t:"action, movement and pursuing a goal",g:"when you can pursue something with energy",h:"when speed outruns thought",q:"How do I move toward {o} without rushing?",s:"a figure on a horse, charging or advancing"},
{t:"mastery and nurturing through the suit's lens",g:"when you can bring care and skill to something",h:"when care becomes control, or it is withheld",q:"How can I bring steady care to {o}?",s:"a seated figure on a throne holding the symbol"},
{t:"leadership and responsibility through the suit's lens",g:"when you can lead with clear values",h:"when authority becomes rigid or is dodged",q:"What responsibility around {o} is mine to own?",s:"a seated, crowned figure holding the symbol"}];
const NUMN=["an Ace","a Two","a Three","a Four","a Five","a Six","a Seven","an Eight","a Nine","a Ten","a Page","a Knight","a Queen","a King"];
function deep(c){
 if(c.kind==="major"){const m=MD[c.n];return{kind:"major",ctx:"Major Arcana, number "+c.n+" of 21 (the Fool is 0)",heart:m.h,good:m.g,hard:m.t,sym:m.s,read:m.r,q:m.q,ex:m.e,rel:m.l}}
 const sd=SD[c.suit],r=RD[c.n],su=SUITS.find(x=>x.k===c.suit);
 const el=su.el.charAt(0).toUpperCase()+su.el.slice(1);
 const court=c.n>=10;
 const ctx=su.n+" ("+el+"), "+(court?RANKS[c.n]+", a court card":RANKS[c.n]+", number "+(c.n+1));
 const heart=cap2(RANKS[c.n])+(court?" cards describe a way of approaching "+sd.d+". ":" cards are about "+r.t+". ")+"In "+su.n+", this plays out around "+sd.d+". One short way to say it: "+cap2(c.up)+".";
 const good="Can feel supportive "+r.g+". Here that could show up in "+sd.d+".";
 const hard="Can feel harder "+r.h+". Reversed, it can point to "+c.rev+".";
 const sym="The "+su.n+" suit uses "+sd.sym+". In this card, look for "+r.s+".";
 const read=court?"In a reading, this card can describe a person or a way of acting. It might be a part of you, and it does not have to be a specific person.":"In a reading, this card can suggest a focus on "+r.t+" in the area of "+sd.d+".";
 const rel=[];["wands","cups","swords","pentacles"].forEach(k=>{if(k!==c.suit)rel.push(RANKS[c.n]+" of "+SUITS.find(x=>x.k===k).n)});
 if(c.n>0)rel.push(RANKS[c.n-1]+" of "+su.n);if(c.n<13)rel.push(RANKS[c.n+1]+" of "+su.n);
 return{kind:"minor",ctx,heart,good,hard,sym,read,q:r.q.replace("{o}",sd.o),ex:cap2(r.g.replace(/^when /,""))+" in "+sd.ex+". Think of "+sd.sc+" where this might matter.",rel:rel.slice(0,4)};
}
window.CARD_DEEP=deep;

/* ---------- learn mode: card page ---------- */
let learnOnly=false;
function secs(d,c,rev){
 const sec=(k,title,body,open)=>`<details class="dsec"${open?" open":""}><summary>${E(title)}</summary><p>${E(body)}</p></details>`;
 return sec("h","At its heart",d.heart,true)+
  sec("u",rev?"Reversed, in this reading":"Upright",rev?cap2(c.rev)+".":cap2(c.up)+".",true)+
  sec("g","When this energy feels helpful",d.good)+sec("t","When it feels challenging",d.hard)+
  sec("s","Symbols to notice",d.sym)+sec("r","In a reading",d.read)+
  sec("q","A question to sit with",d.q)+sec("e","A real life example",d.ex)+
  `<details class="dsec"><summary>Related cards</summary><p>${d.rel.map(n=>`<span class="cc">${E(n)}</span>`).join(" ")}</p></details>`;
}
function studySheet(id,rev){
 const c=ix(id);if(!c)return;const d=deep(c),pc=pulledCounts()[id]||0,rv=!!S.revisit[id];
 openSheet(`<div style="width:150px;margin:0 auto 10px">${flip(c,!!rev,true,"")}</div><h2 style="text-align:center;margin-bottom:2px">${E(c.name)}</h2><p class="mute" style="text-align:center;margin:0 0 6px;font-size:13px">${E(d.ctx)}</p>
 <div class="chips" role="group" aria-label="Orientation" style="justify-content:center"><button class="chip" data-act="studyori" data-id="${E(id)}" data-r="0" aria-pressed="${!rev}">Upright</button><button class="chip" data-act="studyori" data-id="${E(id)}" data-r="1" aria-pressed="${!!rev}">Reversed</button></div>
 ${secs(d,c,rev)}<p class="mute" style="font-size:12.5px">Tarot traditions differ and meanings are interpretive, not facts. This is for reflection and entertainment. Pulled ${pc?pc+" time"+(pc>1?"s":""):"not yet"}.</p>
 <div class="btns"><button class="btn small" data-act="studyrev" data-id="${E(id)}" data-r="${rev?1:0}">${rv?"Marked to revisit (tap to unmark)":"Mark to revisit"}</button><button class="btn ghost small" data-act="deck">Back to the deck</button><button class="btn ghost small" data-act="close">Close</button></div>`);
 const sb=document.querySelector("#sheetbox");if(sb){sb.scrollTop=0;if(sb.parentElement)sb.parentElement.scrollTop=0}
}
window.cardSheet=function(id){studySheet(id,false)};
window.deckSheetLearn=function(){learnOnly=!learnOnly;deckSheet()};
const _deckSheet=window.deckSheet;
window.deckSheet=function(){_deckSheet();const b=document.querySelector("#sheetbox .grid");if(!b)return;
 const n=Object.keys(S.revisit).length;
 b.insertAdjacentHTML("beforebegin",`<div class="chips" role="group" aria-label="Learn"><button class="chip" data-act="learnmode" aria-pressed="${learnOnly}">Cards to revisit (${n})</button></div>`);
 if(learnOnly)b.querySelectorAll(".tile").forEach(t=>{if(!S.revisit[t.dataset.id])t.style.display="none"});
};

/* ---------- spread library ---------- */
const LIB={
checkin:{n:"One card check-in",pos:["Right now"],d:["What is the main energy around me right now?"],q:"What do I need to know about today?",time:1,topic:"daily"},
ppd:{n:"Past, present, possible direction",pos:["Past influence","Present","A possible direction"],d:["Something from before that still shapes this.","What is going on now.","One direction that could be explored. It is not a forecast."],q:"How did I get here, and where might I go?",time:3,topic:"reflect"},
sch:{n:"Situation, challenge, helpful perspective",pos:["The situation","The challenge","A helpful perspective"],d:["What is happening, as plainly as possible.","What makes this harder.","A way of seeing it that might help."],q:"What can I do about this?",time:3,topic:"decide"},
dec:{n:"Decision options",pos:["The decision","Option A: what it offers","Option A: what to watch","Option B: what it offers","Option B: what to watch"],d:["The core of what you are deciding.","What choosing A could bring.","What to keep an eye on with A.","What choosing B could bring.","What to keep an eye on with B."],q:"What matters most to me in choosing between A and B?",time:5,topic:"decide"},
rel:{n:"Relationship dynamics",pos:["Me","The other perspective","The shared pattern"],d:["Where I am coming from.","One way the other person might see it. It is a guess, not a fact about them.","A pattern between us."],q:"How do we relate, and what could help?",time:4,topic:"relate"},
nmoon:{n:"New moon intention",pos:["What I want to plant","What supports it","What may get in the way","One small first step"],d:["An intention for this cycle.","A strength or resource you can use.","A likely obstacle.","One thing you can do this week."],q:"What do I want to grow this month?",time:5,topic:"moon"},
fmoon:{n:"Full moon reflection",pos:["What has grown","What I can celebrate","What I can release","What I learned"],d:["Progress since the last new moon.","A win, even a small one.","Something to let go of.","The lesson that stays."],q:"What has this cycle shown me?",time:5,topic:"moon"},
crea:{n:"Creative block",pos:["The block as it feels","What is underneath","What feeds me","A small experiment"],d:["How the block shows up for you.","A feeling or belief beneath it.","What gives you energy.","One tiny thing to try."],q:"What would help me make things again?",time:5,topic:"create"},
week:{n:"Weekly review",pos:["Last week's lesson","This week's focus","A support","A challenge to watch","An intention"],d:["What last week taught you.","Where your attention could go.","A person, habit or resource that helps.","Something that might test you.","How you want to approach the week."],q:"How do I want this week to go?",time:6,topic:"reflect"},
year:{n:"Year ahead reflection",pos:["A theme for the year","Early in the year","Mid year","Later in the year","The end of the year","A gift to carry"],d:["A word or idea to hold onto.","A focus for the start of the year.","A focus for the middle.","A focus for the second half.","Closing the year with intention.","A strength to carry with you."],q:"What do I want this year to be about?",time:10,topic:"reflect"}};
const TOPICS=[["all","Any topic"],["daily","Daily"],["decide","Decisions"],["relate","Relationships"],["moon","Moon"],["create","Creative"],["reflect","Review"]];
let fTop="all",fTime=0;
Object.keys(LIB).forEach(k=>{SPREADS[k]={n:LIB[k].n,pos:LIB[k].pos,lib:true}});
const dsc=k=>(LIB[k]&&LIB[k].d)||null;
window.SPREAD_LIB=LIB;
function libSheet(){
 const rows=Object.keys(LIB).filter(k=>(fTop==="all"||LIB[k].topic===fTop)&&(!fTime||LIB[k].time<=fTime));
 openSheet(`<h2>Spread library</h2><p class="mute" style="margin:0;font-size:13.5px">Each spread is for reflection. None of them can tell the future, diagnose anything or replace advice from a professional.</p>
 <div class="chips" role="group" aria-label="Topic">${TOPICS.map(t=>`<button class="chip" data-act="libtop" data-k="${t[0]}" aria-pressed="${fTop===t[0]}">${t[1]}</button>`).join("")}</div>
 <div class="chips" role="group" aria-label="Time">${[[0,"Any time"],[2,"2 minutes"],[5,"5 minutes"],[10,"10 minutes"]].map(t=>`<button class="chip" data-act="libtime" data-k="${t[0]}" aria-pressed="${fTime===t[0]}">${t[1]}</button>`).join("")}</div>
 ${rows.length?rows.map(k=>`<div class="panel" style="margin:8px 0"><h3 style="font-size:19px;margin:0">${E(LIB[k].n)}</h3><p class="mute" style="margin:2px 0 6px;font-size:13px">${LIB[k].pos.length} card${LIB[k].pos.length>1?"s":""}, about ${LIB[k].time} minute${LIB[k].time>1?"s":""}. Try asking: ${E(LIB[k].q)}</p><p style="margin:0 0 6px;font-size:14px">${LIB[k].pos.map((p,i)=>`<b>${i+1}.</b> ${E(p)}`).join("  ")}</p><button class="btn small" data-act="libuse" data-k="${k}">Use this spread</button></div>`).join(""):`<p class="mute">Nothing matches. Try another time or topic.</p>`}
 <div class="btns"><button class="btn ghost small" data-act="close">Close</button></div>`);
}
const _viewDraw=window.viewDraw;
window.viewDraw=function(){let h=_viewDraw();
 h=h.replace(/<button class="chip" data-act="spread" data-k="([a-z]+)" aria-pressed="(true|false)">[^<]*<\/button>/g,(m,k,p)=>(LIB[k]&&p!=="true")?"":m);
 h=h.replace('<button class="chip" data-act="mkspread">','<button class="chip" data-act="libopen">Spread library</button><button class="chip" data-act="mkspread">');
 const k=D.spread,L=LIB[k];
 if(L&&(typeof stg==="function"?stg():"ask")==="ask")h=h.replace('<label for="q">',`<div class="panel" style="margin:10px 0"><h3 style="font-size:18px;margin:0">${E(L.n)}</h3><p style="margin:4px 0;font-size:14px">${L.pos.map((p,i)=>`<b>${E(p)}:</b> ${E(L.d[i])}`).join("<br>")}</p><p class="mute" style="margin:4px 0 0;font-size:12.5px">For reflection. Try asking: ${E(L.q)}</p></div><label for="q">`);
 return h};
const _readout=window.readout;
window.readout=function(){_readout();const L=LIB[D.spread],box=document.querySelector("#readout");if(!box||!D.cards)return;
 if(L)box.querySelectorAll(".meaning").forEach((m,i)=>{if(L.d[i]&&!m.querySelector(".pdesc"))m.querySelector(".o").insertAdjacentHTML("afterend",`<p class="mute pdesc" style="margin:2px 0;font-size:13px">${E(L.d[i])}</p>`)});
 if(allOn()){box.insertAdjacentHTML("beforeend",talkHtml(D.cards))}};

/* ---------- how these cards talk to each other (rule based, shows its evidence) ---------- */
const ELEM={wands:"Fire",cups:"Water",swords:"Air",pentacles:"Earth"};
const ELT={Fire:"energy and action",Water:"feelings and relationships",Air:"thoughts and communication",Earth:"practical, everyday matters"};
function talk(cards){
 const cs=cards.map(x=>({c:ix(x.id),rev:!!x.rev})).filter(x=>x.c),n=cs.length,out=[];
 if(n<2)return out;
 const maj=cs.filter(x=>x.c.kind==="major"),su={};cs.forEach(x=>{if(x.c.suit)su[x.c.suit]=(su[x.c.suit]||0)+1});
 if(maj.length>=2)out.push(["Big themes",maj.length+" of "+n+" cards are Major Arcana ("+maj.map(x=>x.c.name).join(", ")+"). Major cards are often read as bigger life themes."]);
 else if(maj.length===0)out.push(["Everyday focus","None of the "+n+" cards are Major Arcana. That can suggest a spread about day to day matters."]);
 Object.keys(su).forEach(k=>{if(su[k]>=2){const nm=SUITS.find(s=>s.k===k).n;out.push([nm+" repeating",su[k]+" "+nm+" cards ("+ELEM[k]+"). One way to read this is an emphasis on "+ELT[ELEM[k]]+"."])}});
 const courts=cs.filter(x=>x.c.kind==="minor"&&x.c.n>=10);if(courts.length>=2)out.push(["Court cards",courts.length+" court cards ("+courts.map(x=>x.c.name).join(", ")+"). Courts are often read as people or ways of acting, which could be parts of you."]);
 const nums={};cs.forEach(x=>{if(x.c.kind==="minor"&&x.c.n<10)nums[x.c.n]=(nums[x.c.n]||0)+1});
 Object.keys(nums).forEach(k=>{if(nums[k]>=2)out.push(["Repeated number",nums[k]+" cards share the number "+(+k+1)+". "+RD[k].t.charAt(0).toUpperCase()+RD[k].t.slice(1)+" may be a thread running through this."])});
 const e=new Set(Object.keys(su).map(k=>ELEM[k]));
 if(e.has("Fire")&&e.has("Water"))out.push(["Fire and Water","Energy and feeling are both present. They can fuel or dampen each other, so notice which one leads."]);
 if(e.has("Air")&&e.has("Earth"))out.push(["Air and Earth","Ideas and practical matters are both present. One way to read this is to ask whether plans match what is realistic."]);
 if(e.has("Fire")&&e.has("Air"))out.push(["Fire and Air","Action and thought are present together. They tend to support each other."]);
 if(e.has("Water")&&e.has("Earth"))out.push(["Water and Earth","Feelings and practicalities are present together. They tend to support each other."]);
 const rv=cs.filter(x=>x.rev).length;if(rv>=2)out.push(["Reversed cards",rv+" of "+n+" cards are reversed. One way to read this is as a prompt to look inward or slow down."]);
 const aces=cs.filter(x=>x.c.kind==="minor"&&x.c.n===0).length,tens=cs.filter(x=>x.c.kind==="minor"&&x.c.n===9).length;
 if(aces)out.push(["Beginnings",aces+" Ace"+(aces>1?"s":"")+". Aces often mark a new start or an offer."]);
 if(tens)out.push(["Completions",tens+" Ten"+(tens>1?"s":"")+". Tens often mark the end of a cycle."]);
 return out;
}
window.CARD_TALK=talk;
function talkHtml(cards){const t=talk(cards);if(!t.length)return"";
 return `<div class="panel" style="margin:10px 0"><h3 style="font-size:19px;margin:0 0 4px">How these cards talk to each other</h3>${t.map(x=>`<p style="margin:6px 0;font-size:14.5px"><b>${E(x[0])}.</b> ${E(x[1])}</p>`).join("")}<p class="mute" style="font-size:12.5px;margin:6px 0 0">These notes come from simple rules about suits, numbers and orientation. They show why a pattern was noticed. They are prompts for you to think about, not predictions.</p></div>`}

/* ---------- reflection prompts, tags and favorites on saved readings ---------- */
const PR=[["stood","What stood out?"],["unc","What felt uncomfortable?"],["remind","What does this remind me of?"],["ctrl","What is within my control?"],["step","What small action could I take?"],["rev","What would I like to revisit?"]];
const _entryText=window.entryText;
window.entryText=function(r){let t=_entryText(r);if(r.tags&&r.tags.length)t+=" Tags: "+r.tags.join(", ");if(r.refl)PR.forEach(p=>{if(r.refl[p[0]])t+=" | "+p[1]+" "+r.refl[p[0]]});return t};
function rid(id){return S.readings.find(r=>r.id===id)}
const _list=window.list;
window.list=function(){_list();const box=document.querySelector("#list");if(!box||(typeof jv!=="undefined"&&jv==="dream"))return;
 box.querySelectorAll("article.entry").forEach(a=>{const ta=a.querySelector("textarea[data-note]");if(!ta||a.querySelector(".reflbox"))return;
  const id=ta.dataset.note,r=rid(id);if(!r)return;const f=r.refl||{},has=PR.some(p=>f[p[0]]);
  const L=LIB[r.spread];
  const html=`<div class="reflbox" style="margin-top:8px"><div class="btns" style="margin:0 0 6px"><button class="btn ghost small" data-act="favread" data-id="${E(id)}" aria-pressed="${!!r.fav}">${r.fav?"★ Favorite":"☆ Favorite"}</button><button class="btn ghost small" data-act="synth" data-id="${E(id)}">Cards together</button><button class="btn ghost small" data-act="dupread" data-id="${E(id)}">Duplicate</button></div>
  <input type="text" data-tags="${E(id)}" maxlength="60" aria-label="Tags" placeholder="Tags, separated by commas" value="${E((r.tags||[]).join(", "))}" style="margin-bottom:6px">
  <details class="dsec"${has?" open":""}><summary>Reflect (optional, skip any)</summary>${PR.map(p=>`<label style="margin-top:8px;font-size:13px">${E(p[1])}</label><textarea data-refl="${E(id)}|${p[0]}" maxlength="500" aria-label="${E(p[1])}" style="min-height:48px">${E(f[p[0]]||"")}</textarea>`).join("")}</details></div>`;
  ta.insertAdjacentHTML("afterend",html)});
};
document.addEventListener("input",e=>{const t=e.target;if(!t||!t.dataset)return;
 if(t.dataset.refl){const [id,k]=t.dataset.refl.split("|"),r=rid(id);if(!r||!PR.some(p=>p[0]===k))return;r.refl=r.refl||{};r.refl[k]=t.value.slice(0,500);save()}
 else if(t.dataset.tags){const r=rid(t.dataset.tags);if(!r)return;r.tags=t.value.split(",").map(x=>x.trim().slice(0,20)).filter(Boolean).slice(0,8);save()}});
document.addEventListener("click",e=>{const t=e.target.closest&&e.target.closest("[data-act]");if(!t)return;const a=t.dataset.act,k=t.dataset.k;
 if(a==="libopen"){libSheet()}
 else if(a==="libtop"){fTop=k;libSheet()}
 else if(a==="libtime"){fTime=+k;libSheet()}
 else if(a==="libuse"){if(!SPREADS[k])return;D={spread:k,cards:null,q:"",note:"",stage:"ask",picks:[]};saveDraft();closeSheet();go("draw")}
 else if(a==="studyori"){studySheet(t.dataset.id,t.dataset.r==="1")}
 else if(a==="studyrev"){const id=t.dataset.id;if(S.revisit[id])delete S.revisit[id];else S.revisit[id]=Date.now();save();studySheet(id,t.dataset.r==="1")}
 else if(a==="learnmode"){learnOnly=!learnOnly;deckSheet()}
 else if(a==="favread"){const r=rid(t.dataset.id);if(!r)return;r.fav=!r.fav;save();render()}
 else if(a==="dupread"){const r=rid(t.dataset.id);if(!r)return;const c=JSON.parse(JSON.stringify(r));c.id="r-"+Date.now();c.ts=Date.now();c.due=0;delete c.outcome;c.note=(r.note||"")+(r.note?"\n\n":"")+"(copy)";S.readings.push(c);save();toast("Duplicated");render()}
 else if(a==="synth"){const r=rid(t.dataset.id);if(!r)return;const L=LIB[r.spread];
  openSheet(`<h2>${E(L?L.n:"Reading")}</h2><p class="mute" style="margin:0 0 8px">${E(new Date(r.ts).toLocaleDateString())}${r.q?" · "+E(r.q):""}</p>${r.cards.map((x,i)=>{const c=ix(x.id);if(!c)return"";return `<div class="panel" style="margin:8px 0"><div class="o">${E(x.pos||"")}${x.rev?", reversed":", upright"}</div><b>${E(c.name)}</b><p style="margin:2px 0 0;font-size:14px">${E(cap2(say(c,x.rev)))}.</p></div>`}).join("")}${talkHtml(r.cards)}<div class="btns"><button class="btn ghost small" data-act="close">Close</button></div>`)}
},false);
const _doRestore=window.doRestore;
window.doRestore=function(text){try{const o=JSON.parse(String(text).trim());if(o&&o.app==="tcj"&&o.data&&o.data.revisit&&typeof o.data.revisit==="object")for(const id in o.data.revisit)if(ix(id)&&!S.revisit[id])S.revisit[id]=+o.data.revisit[id]||Date.now()}catch(e){}return _doRestore(text)};
try{render()}catch(e){}
})();
