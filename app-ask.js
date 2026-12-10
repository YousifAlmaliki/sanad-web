/* "Ask Sanad" — an on-device money assistant (Plus and Family plans).
   No network and no model: it reads a short question with keyword and entity matching (intent, category, amount,
   period, goal name) in the user's language, then answers with real calculations over the user's own data
   (the same figures the rest of the app shows: A from analyze(), TX, S.goals, S.debts).
   Loaded before app.js; everything it uses from app.js is reached lazily, inside functions. */

const ASK={log:[]};   // the conversation lives in memory only; nothing here is saved or sent anywhere
const canAsk=()=>['life','fam'].includes(S.plan);

// Arabic-script spelling variants and diacritics should not stop a keyword from matching
const askNorm=s=>String(s||'').normalize('NFC').toLowerCase()
  .replace(/[ً-ٰٟـ]/g,'').replace(/[أإآٱ]/g,'ا').replace(/ة/g,'ه').replace(/ى/g,'ي').replace(/ک/g,'ك').replace(/ی/g,'ي');
const askHas=(q,list)=>(Array.isArray(list)?list:[]).some(w=>w&&q.includes(askNorm(w)));

// what the question is about: one intent, plus the entities the answer needs
function askRead(text){
  const q=askNorm(text),kw=t('ask.kw')||{},amt=amountOf(text),ck=t('kw')||{};
  // the same wide vocabulary as quick add (app-cats.js): "كم صرفت على الدكتور؟" → health; category names as a fallback
  const g=guessCat(text,ck,[]);
  const cat=(g&&g!=='income'&&g!=='save'?g:null)||Object.keys(CATS).find(k=>k!=='income'&&q.includes(askNorm(cn(k))))||null;
  const period=askHas(q,kw.today)?'today':askHas(q,kw.week)?'week':askHas(q,kw.last)?'last':'month';
  const goal=S.goals.find(g=>q.includes(askNorm(nm(g.n))))||null;
  const hit=k=>askHas(q,kw[k]);
  // most specific first: "subscriptions" must not read as "buy" (Arabic اشتراك starts like اشتر)
  let intent=['subs','afford','save','why','debt','goal','end','top','spend'].find(hit)||null;
  if(goal)intent='goal';
  if(!intent&&amt)intent='afford';                  // a bare amount reads as "can I spend this?"
  if(!intent&&cat)intent='spend';
  if(intent==='spend'&&!cat&&hit('top'))intent='top';
  return {intent:intent||'help',cat,period,amount:amt?amt.a:0,goal};
}

/* ---------- the algorithms ---------- */
const DAYMS=24*3600*1000;
function askRange(p){
  const n=new Date(),d0=new Date(n.getFullYear(),n.getMonth(),n.getDate()).getTime(),m0=new Date(n.getFullYear(),n.getMonth(),1).getTime();
  if(p==='today')return {a:d0,b:Infinity,pa:d0-DAYMS,pb:d0,lab:'ask.p.today',plab:'ask.p.yday'};
  if(p==='week')return {a:d0-6*DAYMS,b:Infinity,pa:d0-13*DAYMS,pb:d0-6*DAYMS,lab:'ask.p.week',plab:'ask.p.pweek'};
  if(p==='last')return {a:new Date(n.getFullYear(),n.getMonth()-1,1).getTime(),b:m0,pa:new Date(n.getFullYear(),n.getMonth()-2,1).getTime(),pb:new Date(n.getFullYear(),n.getMonth()-1,1).getTime(),lab:'ask.p.last',plab:'ask.p.plast'};
  return {a:m0,b:Infinity,pa:new Date(n.getFullYear(),n.getMonth()-1,1).getTime(),pb:new Date(n.getFullYear(),n.getMonth()-1,Math.min(n.getDate(),new Date(n.getFullYear(),n.getMonth(),0).getDate())+1).getTime(),lab:'ask.p.month',plab:'ask.p.pmonth'};
}
// money that left: bills included (people mean everything they paid), savings and income excluded
const askOut=(a,b,cat)=>TX.filter(x=>x.a<0&&x.cat!=='save'&&x.cat!=='income'&&x.t>=a&&x.t<b&&(!cat||x.cat===cat));
const askSum=L=>L.reduce((s,x)=>s-x.a,0);
const askList=items=>`<ul>${items.map(i=>`<li>${i}</li>`).join('')}</ul>`;

function askSpend(r){
  const R=askRange(r.period),L=askOut(R.a,R.b,r.cat),cur=askSum(L),prev=askSum(askOut(R.pa,R.pb,r.cat));
  let h=r.cat?t('ask.a.spend',M(cur),cn(r.cat),t(R.lab)):t('ask.a.spendAll',M(cur),t(R.lab));
  if(prev>0&&cur>0){const d=(cur-prev)/prev;h+=' '+(Math.abs(d)<.08?t('ask.a.same',t(R.plab)):t(d>0?'ask.a.more':'ask.a.less',M(Math.abs(cur-prev)),PCT(Math.abs(d)),t(R.plab)))}
  const by={};L.forEach(x=>by[x.m]=(by[x.m]||0)-x.a);
  const top=Object.entries(by).sort((a,b)=>b[1]-a[1]).slice(0,3).filter(e=>e[1]>0);
  if(r.cat&&top.length>1)h+=' '+t('ask.a.where',top.map(([m,v])=>`${esc(nm(m))} (${M(v)})`).join(t('sep')));
  return h;
}
function askTop(){
  const e=Object.entries(A.cm).sort((a,b)=>b[1]-a[1]),tot=e.reduce((s,x)=>s+x[1],0)||1;
  if(!e.length)return t('ask.a.empty');
  const flex=e.find(([k])=>['food','coffee','shopping','fun','transport'].includes(k));
  return t('ask.a.top',e.slice(0,3).map(([k,v])=>`${CATS[k]?CATS[k].e:''} ${cn(k)} ${M(v)} (${PCT(v/tot)})`).join(t('sep')))+(flex?' '+t('ask.a.topTip',cn(flex[0])):'');
}
function askAfford(r){
  const a=r.amount;if(!a)return t('ask.a.affNeed',M(kz(250000)));
  const room=A.bal-A.fixedLeft-SAVE_TARGET,newSafe=(room-a)/A.toPay;
  if(a<=Math.max(0,A.left))return t('ask.a.affYes',M(a),M(A.left));
  if(newSafe>=A.rate*.6)return t('ask.a.affSqueeze',M(A.safe),M(Math.max(0,newSafe)),days(A.toPay));
  // not affordable now: a realistic way to get there (a fifth of the daily safe amount), and the payday option
  const per=Math.max(A.safe*.2,a/120),need=Math.ceil(a/per);
  return t('ask.a.affNo',M(Math.max(0,a-Math.max(0,room-A.rate*.6*A.toPay))))+' '+t('ask.a.affPlan',M(per),days(need),days(A.toPay));
}
function askSave(r){
  const target=r.amount||Math.max(kz(50000),A.in90*.1),steps=[];let got=0;
  const add=(html,v)=>{if(got<target&&v>0){steps.push(html);got+=v}};
  A.unusedSubs.forEach(x=>add(t('ask.a.svSub',esc(nm(x.m)),days(x.unused),M(x.amt)),x.amt));
  if(A.impSum>0)add(t('ask.a.svLate',M(A.impSum*.5)),A.impSum*.5);
  Object.entries(A.var90).filter(([k])=>['food','coffee','shopping','fun','transport','grocery'].includes(k)).sort((a,b)=>b[1]-a[1])
    .forEach(([k,v])=>{const p=k==='grocery'?.1:.2;add(t('ask.a.svCat',cn(k),PCT(p),M(v*p)),v*p)});
  if(!steps.length)return t('ask.a.saveNone');
  return t('ask.a.save',M(target))+askList(steps)+(got>=target?t('ask.a.saveTot',M(got)):t('ask.a.saveShort',M(got),M(target-got)));
}
function askWhy(){
  const now=Date.now(),wk=TX.filter(x=>x.a<0&&x.cat!=='save'&&x.cat!=='income'&&!A.recSet.has(x.m)&&x.t>now-7*DAYMS),spent=askSum(wk),norm=A.rate*7;
  const big=wk.slice().sort((a,b)=>a.a-b.a).slice(0,2),imp=askSum(A.impList.filter(x=>x.t>now-7*DAYMS));
  if(spent<=norm*1.1&&A.fixedLeft<A.safe*3)return t('ask.a.whyOk');
  let h=t('ask.a.why',M(spent),M(norm));
  if(big.length)h+=' '+t('ask.a.whyBig',big.map(x=>`${esc(nm(x.m))} (${M(-x.a)})`).join(t('sep')));
  if(imp>0)h+=' '+t('ask.a.whyImp',M(imp));
  if(A.fixedLeft>0)h+=' '+t('ask.a.whyBills',M(A.fixedLeft));
  return h;
}
function askDebt(){
  if(!S.debts.length)return t('ask.a.debtNone');
  const useAval=A.aval.int<=A.snow.int*.97,res=useAval?A.aval:A.snow,first=S.debts.slice().sort(useAval?AVAL:SNOW)[0];
  let h=t('ask.a.debt',esc(nm(first.n)),M(first.b),t(useAval?'ask.a.aval':'ask.a.snow'),months(res.m),M(res.int));
  const saved=A.base.int-res.int;if(saved>0)h+=' '+t('ask.a.debtSave',M(saved));
  return h;
}
function askGoal(r){
  const g=r.goal||S.goals.find(x=>x.saved<x.target);if(!g)return S.goals.length?t('ask.a.goalAll'):t('ask.a.goalNone');
  const rem=g.target-g.saved;if(rem<=0)return t('ask.a.goalDone',esc(nm(g.n)));
  if(!(g.m>0))return t('ask.a.goalNoRate',esc(nm(g.n)),M(rem));
  const n=Math.ceil(rem/g.m),when=new Date();when.setMonth(when.getMonth()+n);
  return t('ask.a.goal',esc(nm(g.n)),M(rem),M(g.m),months(n),fDate(when,{month:'long',year:'numeric'}));
}
function askEnd(){
  if(A.runOut){const need=Math.max(0,(A.bal-A.fixedLeft)/A.toPay);return t('ask.a.endRun',fDate(A.runOut.d,{day:'numeric',month:'long'}),M(need))}
  return t('ask.a.end',M(A.endBal),days(A.toPay));
}
function askSubs(){
  const L=A.rec.filter(x=>x.cat==='subs');if(!L.length)return t('ask.a.subsNone');
  let h=t('ask.a.subs',L.map(x=>`${esc(nm(x.m))} ${M(x.amt)}`).join(t('sep')),M(L.reduce((s,x)=>s+x.amt,0)));
  const u=L.filter(x=>x.unused>30);if(u.length)h+=' '+t('ask.a.subsUnused',u.map(x=>esc(nm(x.m))).join(t('sep')));
  return h;
}
function askAnswer(r){
  return ({spend:askSpend,top:askTop,afford:askAfford,save:askSave,why:askWhy,debt:askDebt,goal:askGoal,end:askEnd,subs:askSubs}[r.intent]||(()=>t('ask.a.help')))(r);
}

/* ---------- the conversation card (AI page, every skin) ---------- */
// chips are plain text (escaped, and sent back as the question): the amount must be text, not the money markup
const MP=n=>{const d=document.createElement("div");d.innerHTML=M(n);return d.textContent.trim()};
const askChips=()=>[['top',t('ask.c.top')],['afford',t('ask.c.afford',MP(kz(250000))),kz(250000)],['save',t('ask.c.save',MP(kz(100000))),kz(100000)],['why',t('ask.c.why')],['debt',t('ask.c.debt')],['end',t('ask.c.end')],['subs',t('ask.c.subs')]];
const askBubble=m=>`<div class="ask-b ${m.me?'me':'bot'}">${m.me?esc(m.text):m.html}</div>`;
function askLogHtml(){return (ASK.log.length?ASK.log:[{html:t('ask.hello')}]).map(askBubble).join('')}
function askCard(){
  const chips=askChips().map(([k,q,a])=>`<button class="chip" data-askq="${k}" data-aska="${a||0}">${esc(q)}</button>`).join('');
  const body=canAsk()
    ?`<div class="ask-log" id="asklog" aria-live="polite">${askLogHtml()}</div><div class="ask-chips">${chips}</div>
      <form id="askf" class="ask-in"><input name="q" autocomplete="off" maxlength="160" placeholder="${esc(t('ask.ph'))}" aria-label="${esc(t('ask.ph'))}"><button class="btn">${t('ask.send')}</button></form>`
    // locked plans see a real, live sample — blurred — and the way to unlock it
    :`<div class="lock"><div class="lock-in" aria-hidden="true"><div class="ask-log">${askBubble({me:1,text:t('ask.c.top')})}${askBubble({html:askTop()})}</div></div>
      <div class="lock-cta"><div><span class="lk">${icon('crown',20)}</span><b>${t('ask.lock')}</b><button class="btn" data-act="activate">${t('act.btn')}</button></div></div></div>`;
  return `<section class="c s12 ask"><div class="ch"><h3>✨ ${t('ask.title')}</h3><span class="bd ok">🔒 ${t('ask.local')}</span></div><p class="mut" style="font-size:13px;margin:-4px 0 8px">${t('ask.sub')}</p>${body}</section>`;
}
function askSend(text,forced){
  text=String(text||'').trim().slice(0,160);if(!text||!canAsk())return;
  const r=askRead(text);if(forced){r.intent=forced.intent;if(forced.amount)r.amount=forced.amount}
  ASK.log.push({me:1,text},{html:askAnswer(r)});if(ASK.log.length>30)ASK.log.splice(0,ASK.log.length-30);
  const box=document.getElementById('asklog');if(box){box.innerHTML=askLogHtml();box.scrollTop=box.scrollHeight}
}
