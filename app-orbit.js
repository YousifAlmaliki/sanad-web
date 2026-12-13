'use strict';
/* Theme 3 "Orbit": a different UI *structure* on the same data and features —
   a floating dock with a centre add button, a safe-to-spend gauge, swipeable weather cards and coach stories,
   a spending calendar, an orbit view of the savings circle, a card stack for insights and ring goals.
   Loaded before app.js; it only defines functions and reads app.js globals (S, A, TX, t, M, …) when called. */
let cal3={off:0,day:null}, ai3=0;
const ring3=(f,size)=>{const R=42,C=2*Math.PI*R;return `<svg width="${size}" height="${size}" viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="${R}" fill="none" stroke="var(--track)" stroke-width="10"/><circle cx="50" cy="50" r="${R}" fill="none" stroke="url(#g3)" stroke-width="10" stroke-linecap="round" stroke-dasharray="${C*clamp(f)} ${C}" transform="rotate(-90 50 50)"/></svg>`};
const story=i=>`<div class="story" style="--c:${i.c}"><span class="e">${i.e}</span><h4>${i.h}</h4><p>${i.p}</p>${i.go?`<button class="btn sm" data-go="${i.go}">${i.b}</button>`:''}</div>`;
const ini3=x=>esc((nm(x).trim()[0]||'?').toUpperCase());

function v3Home(){
  const a=A,over=a.left<0,shown=over?Math.max(0,a.tomorrow):a.left,used=clamp(a.spentToday/Math.max(1,a.safe)),R=110,Cc=2*Math.PI*R,arc=Cc*.75;
  const ago=lastBk()?Math.floor((Date.now()-lastBk())/DAY):null, st=HOME.findLast(s=>a.palmDays>=s.min);
  return `<div class="grid fade">
  ${isReal()?'':`<section class="notice"><span>👀 ${t('demo.badge')}</span><button class="btn sm" data-act="onboard">${t('ob.start')}</button></section>`}
  ${isReal()&&!S.added.length?`<section class="notice"><span>✍️ ${t('home.empty')}</span><button class="btn sm" data-act="add" aria-label="${esc(t('add.title'))}">+</button></section>`:''}
  ${S.added.length&&(ago===null||ago>=7)?`<section class="notice"><span>💾 ${ago===null?t('bk.never'):t('bk.ago',days(ago))}</span><button class="btn sm" data-act="backup">${t('bk.now')}</button></section>`:''}
  <section class="c">
    <div class="g3"><svg viewBox="0 0 260 260" role="img" aria-label="${esc(t('safe.meter'))}">
      <circle cx="130" cy="130" r="${R}" fill="none" stroke="var(--track)" stroke-width="20" stroke-linecap="round" stroke-dasharray="${arc} ${Cc}" transform="rotate(135 130 130)"/>
      <circle cx="130" cy="130" r="${R}" fill="none" stroke="${over?'var(--coral)':'url(#g3)'}" stroke-width="20" stroke-linecap="round" stroke-dasharray="${arc*(over?1:1-used)} ${Cc}" transform="rotate(135 130 130)"/></svg>
      <div class="in"><small class="mut">${t(over?'safe.tomorrow':'safe.today')}</small><b data-n="${shown}">${M(shown)}</b>${S.cur!=='USD'?`<small class="mut">≈ ${MU(shown/S.usd)}</small>`:''}<small class="mut">${t('g3.spent',M(a.spentToday),M(a.safe))}</small></div></div>
    <p class="mut" style="text-align:center;font-size:13px">${t('safe.meta',M(a.bal),days(a.toPay))}</p>
  </section>
  <div><div class="sec-h"><h3>${t('wx.title')}</h3></div>
   <div class="h-scroll">${a.wx.map((d,i)=>`<div class="wx3 ${i===0?'on':''} ${S.plan==='free'&&i>2?'lk':''}"><span>${i===0?t('ch.today'):dow(d.d.getDay(),'short')}</span><span class="e">${d.w.e}</span><b>${CH(d.b)}</b><small>${esc(t('wx.'+d.w.k))}</small>${d.bl.length?`<small class="op">${esc(d.bl[0].m)}</small>`:''}</div>`).join('')}
   ${S.plan==='free'?`<button class="wx3 unlock" data-pay><span class="e">🔒</span><small>${t('wx.lock')}</small></button>`:''}</div></div>
  <div><div class="sec-h"><h3>${t('coach.title')}</h3><button class="link" data-go="ai">${t('all')} ${arrow()}</button></div>
   <div class="h-scroll">${a.coach.slice(0,S.plan==='free'?2:a.coach.length).map(story).join('')}</div><p class="mut fin-note">${t('fin.note')}</p></div>
  <div class="mini">
   <button class="c" data-go="ai">${ring3(a.score/100,56)}<span><small class="mut">${t('pulse.title')}</small><b class="stat" style="font-size:22px;display:block">${N(a.score)}</b></span></button>
   <div class="c">${homeSvg(a.palmDays,52)}<span><small class="mut">${t('palm.title')}</small><b style="display:block">${t('palm.'+st.k)}</b><small class="mut">🔥 ${t('palm.streak',days(a.streak))}</small></span></div></div>
  <section class="c"><div class="ch"><h3>${t('bal.title')}</h3></div>${lineChart()}<p class="mut" style="font-size:13px">${a.runOut?t('bal.runout',fDate(a.runOut.d,{day:'numeric',month:'long'})):t('bal.end',M(a.endBal))}</p></section>
  <section class="c"><div class="ch"><h3>${t('recent.title')}</h3><button class="link" data-go="tx">${t('recent.all')} ${arrow()}</button></div>${TX.slice(0,5).map(row).join('')}</section>
  </div>`;
}

function v3Tx(){
  const now=new Date(),base=new Date(now.getFullYear(),now.getMonth()+cal3.off,1),Y=base.getFullYear(),Mo=base.getMonth(),dim=new Date(Y,Mo+1,0).getDate();
  const inMonth=x=>{const d=new Date(x.t);return d.getFullYear()===Y&&d.getMonth()===Mo};
  const spent=Array(dim+1).fill(0),cats={};
  TX.forEach(x=>{if(x.a<0&&x.cat!=='save'&&inMonth(x)){spent[new Date(x.t).getDate()]-=x.a;cats[x.cat]=(cats[x.cat]||0)-x.a}});
  const mx=Math.max(...spent)||1,isCur=cal3.off===0,sel=cal3.day&&cal3.day<=dim?cal3.day:(isCur?now.getDate():dim),lead=new Date(Y,Mo,1).getDay();
  const cells='<span></span>'.repeat(lead)+Array.from({length:dim},(_,i)=>{const d=i+1,h=spent[d]/mx,future=isCur&&d>now.getDate();
    return `<button ${future?'disabled':''} class="${d===sel?'sel':''} ${isCur&&d===now.getDate()?'today':''}" data-day="${d}" style="background:color-mix(in srgb,var(--a1) ${Math.round(h*80)}%,var(--card2));${h>.55?'color:#fff':''}" aria-label="${esc(fDate(new Date(Y,Mo,d),{day:'numeric',month:'long'}))}">${N(d)}</button>`}).join('');
  const s=new Date(Y,Mo,sel).getTime(),L=TX.filter(x=>x.t>=s&&x.t<s+DAY);
  const top=Object.entries(cats).sort((a,b)=>b[1]-a[1]).slice(0,5),tm=top.length?top[0][1]:1,tot=sum(Object.values(cats));
  return `<div class="grid fade">
  <section class="c"><div class="ch"><button class="btn ghost sm" data-calm="-1" ${cal3.off<=-2?'disabled':''} aria-label="${esc(t('ai3.prev'))}">${isRtl()?'→':'←'}</button><h3 style="text-align:center">${fDate(base,{month:'long',year:'numeric'})}<br><small class="mut" style="font-weight:400">${t('cal.title')} · ${M(tot)}</small></h3><button class="btn ghost sm" data-calm="1" ${isCur?'disabled':''} aria-label="${esc(t('ai3.next'))}">${isRtl()?'←':'→'}</button></div>
   <div class="cal">${Array.from({length:7},(_,i)=>`<span class="wd3">${dow(i,'narrow')}</span>`).join('')}${cells}</div></section>
  <section class="c"><div class="ch"><h3>${fDate(new Date(Y,Mo,sel),{weekday:'long',day:'numeric',month:'long'})}</h3></div>
   <p class="mut" style="font-size:13px;margin:-6px 0 6px">${t('cal.day',M(spent[sel]))}</p>
   ${L.map(row).join('')||`<p class="mut">${t('cal.none')}</p>`}</section>
  <section class="c"><div class="ch"><h3>${t('cal.top')}</h3></div>
   ${top.map(([k,v])=>`<div class="part" style="margin-bottom:10px"><span>${CATS[k].e} ${cn(k)}</span><span>${M(v)}</span><div class="bar"><i style="width:${v/tm*100}%;background:${CATS[k].c}"></i></div></div>`).join('')}</section>
  </div>`;
}

function v3Circle(){
  if(!S.circle)return noCircle();
  const {c,n,cur,i,k,pot,me,paid}=circleState(),running=i>=0&&i<n,mName=(m,o)=>fDate(new Date(Math.floor(m/12),m%12,1),o);
  const nodes=c.members.map((m,j)=>{const ang=(-90+j*360/n)*Math.PI/180,x=50+40*Math.cos(ang),y=50+40*Math.sin(ang),mo=c.start+j;
    return `<div class="node ${mo===cur?'now':mo<cur?'done':''}" style="left:${x.toFixed(2)}%;top:${y.toFixed(2)}%"><span class="av">${mo<cur?'✓':ini3(m)}</span><small>${esc(nm(m))}</small><small class="mut">${mName(mo,{month:'short'})}</small></div>`}).join('');
  const done=Math.max(0,Math.min(n,i)),R=40,Cc=2*Math.PI*R;
  const open=S.ledger.filter(x=>!x.settled),people={};open.forEach(x=>(people[x.p]=people[x.p]||[]).push(x));
  const mine=sum(open.filter(x=>x.a>0).map(x=>x.a)),owe=-sum(open.filter(x=>x.a<0).map(x=>x.a));
  return `<div class="grid fade">
  <section class="c"><div class="ch"><h3>${esc(nm(c.n))}</h3><span class="ed-row"><span class="bd vio">${t('cir.meta',P('u.member',n),M(c.amt))}</span><button class="btn ghost sm" data-act="edit-circle">✏️ ${t('ed.edit')}</button></span></div>
   <div class="orbit"><svg viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="${R}" fill="none" stroke="var(--track)" stroke-width="1.6" stroke-dasharray="2 2"/><circle cx="50" cy="50" r="${R}" fill="none" stroke="url(#g3)" stroke-width="2.2" stroke-linecap="round" stroke-dasharray="${Cc*done/n} ${Cc}" transform="rotate(-90 50 50)"/></svg>
    <div class="center">${running?`<small class="mut">${t('cir.takesNow')}</small><b>${M(pot)}</b><small>${esc(nm(c.members[k]))}</small>`:`<small>${t(i<0?'cir.notStarted':'cir.finished')}</small>`}</div>${nodes}</div>
   ${me>=0?`<p style="text-align:center">${t('cir.yours',mName(c.start+me,{month:'long',year:'numeric'}))}</p>`:''}
   <div class="row-btns" style="justify-content:center;margin-top:10px">${running&&me>=0?(paid.includes(me)?`<span class="bd ok">${t('cir.youPaid')}</span>`:`<button class="btn" data-act="pay-circle">${t('cir.pay',M(c.amt))}</button>`):''}${running&&k===me&&!c.got[cur]?`<button class="btn lime" data-act="got-circle">${t('cir.got',M(pot))}</button>`:''}<button class="btn ghost" data-act="invite">📨 ${t('cir.invite')}</button></div>
   ${running?`<div class="sec-h" style="margin-top:14px"><small class="mut">${t('cir.orderSub')}</small></div><div class="h-scroll">${c.members.map((m,j)=>j===me?'':`<button class="chip ${paid.includes(j)?'on':''}" data-paid="${j}" aria-pressed="${paid.includes(j)}">${esc(nm(m))} · ${t(paid.includes(j)?'cir.paid':'cir.notPaid')}</button>`).join('')}</div>`:''}
   <form class="form" id="cf"><input name="n" placeholder="${esc(t('cir.newMember'))}" required maxlength="20"><button class="btn sm">${t('add')}</button></form></section>
  <section class="c"><div class="ch"><h3>${t('led.title')}</h3></div>
   <div class="ledger-sum"><div><small class="mut">${t('led.owedToYou')}</small><b class="pos">${M(mine)}</b></div><div><small class="mut">${t('led.youOwe')}</small><b style="color:var(--coral)">${M(owe)}</b></div></div>
   <div class="h-scroll">${Object.entries(people).map(([p,L])=>{const net=sum(L.map(x=>x.a));return `<div class="pcard"><span class="av">${ini3(p)}</span><b>${esc(nm(p))}</b><span class="led-es">${L.map(x=>`<button class="led-e" data-entry="${esc(x.id)}" aria-label="${esc(t('ed.edit'))}">${esc(nm(x.note)||'—')} · ${M(Math.abs(x.a))} ✏️</button>`).join('')}</span><b class="${net>0?'pos':''}" style="${net<0?'color:var(--coral)':''}">${net===0?t('led.even'):t(net>0?'led.theyOwe':'led.iOwe',M(Math.abs(net)))}</b><div class="row-btns" style="justify-content:flex-start">${net>0?`<button class="btn ghost sm" data-act="remind" data-p="${esc(p)}" aria-label="${esc(t('led.remind'))}">💬</button>`:''}<button class="btn sm" data-act="settle" data-p="${esc(p)}">${t('led.settle')}</button></div></div>`}).join('')||`<p class="mut">${t('led.none')}</p>`}</div>
   <form class="form" id="lf"><input name="p" placeholder="${esc(t('led.name'))}" required maxlength="30"><input name="a" data-money inputmode="decimal" placeholder="${esc(t('led.amount'))}" required style="max-width:170px"><select name="d" aria-label="${esc(t('led.dir'))}"><option value="1">${t('led.dirMine')}</option><option value="-1">${t('led.dirTheirs')}</option></select><input name="note" placeholder="${esc(t('led.why'))}" maxlength="40"><button class="btn sm">${t('add')}</button></form></section>
  </div>`;
}

function v3Ai(){
  const a=A,L=a.coach,n=L.length;ai3=Math.max(0,Math.min(n-1,ai3));
  const cur=L[ai3],locked=S.plan==='free'&&ai3>=2,subs=a.rec.filter(x=>x.cat==='subs'),mx=Math.max(...a.wkd)||1;
  return `<div class="grid fade">
  ${askCard()}
  <section><div class="sec-h"><h3>${t('ai.coach')}</h3><small class="mut">${t('ai3.of',N(ai3+1),N(n))}</small></div>
   <div class="stack">${cur?(locked?gate(story(cur),t('ai.hidden',N(n-2))):story(cur)):''}</div>
   <div class="dots3" aria-hidden="true">${L.map((_,j)=>`<i class="${j===ai3?'on':''}"></i>`).join('')}</div>
   <div class="row-btns" style="justify-content:center"><button class="btn ghost sm" data-ai3="-1" ${ai3===0?'disabled':''}>${t('ai3.prev')}</button><button class="btn sm" data-ai3="1" ${ai3>=n-1?'disabled':''}>${t('ai3.next')}</button></div></section>
  <section class="c"><div class="ch"><h3>${t('ai.subs')}</h3><span class="mut">${t('u.perYear',M(sum(subs.map(s=>s.amt))*12))}</span></div>
    ${subs.map(s=>`<div class="tx"><div class="ic" style="--c:${s.unused?'var(--coral)':'var(--vio)'}">${s.unused?'🧟':'🔁'}</div><div class="tx-m"><b>${esc(s.m)}</b><small>${t('ai.subDay',N(s.day))}${s.unused?` <span class="bd coral">${t('ai.unused',days(s.unused))}</span>`:''}${s.rise>kz(650)?` <span class="bd warn">${t('ai.rose',M(s.rise))}</span>`:''}</small></div><div class="tx-a"><b>${M(s.amt)}</b>${s.unused&&s.sk?`<button class="btn sm" data-cancel="${esc(s.sk)}">${t('ai.cancel')}</button>`:''}</div></div>`).join('')||`<p class="mut">${t('ai.noSubs')}</p>`}</section>
  <section class="c">${gate(`<div class="ch"><h3>${t('ai.week')}</h3><span class="mut" style="font-size:13px">${t('ai.weekSub')}</span></div>
    <div class="wk">${a.wkd.map((v,i)=>`<div class="${i===a.wkTop?'hi':''}"><span>${C(v)}</span><i style="height:${v/mx*100}%"></i>${dow(i,'short')}</div>`).join('')}</div>`,t('ai.weekLock'))}</section>
  <section class="c">${gate(`<div class="ch"><h3>${t('ai.imp')}</h3><span class="bd coral">${t('ai.impCount',N(a.impList.length))}</span></div>
    <div class="stat">${M(a.impSum)}</div><p class="mut" style="font-size:13.5px;margin-bottom:8px">${t('ai.impSub',hrs(a.impSum))}</p>${a.impList.slice(0,3).map(row).join('')}`,t('ai.impLock'))}</section>
  <p class="mut fin-note">${t('fin.note')}</p>
  </div>`;
}

function v3Plan(){
  const a=A;
  return `<div class="grid fade">
  <div><div class="sec-h"><h3>${t('plan.goals')}</h3></div>${S.goals.length?'':`<p class="mut" style="margin:0 6px 8px">${t('goal.none')}</p>`}<div class="mini">${S.goals.map((g,i)=>{const f=g.saved/g.target,rem=g.target-g.saved,eta=new Date(a.Y,a.Mo+Math.min(1200,Math.ceil(rem/Math.max(1e-9,g.m))),1);
    return `<div class="c ring3"><div style="position:relative;display:grid;place-items:center">${ring3(f,104)}<span style="position:absolute;font-size:28px">${g.e}</span></div><b>${esc(nm(g.n))}</b><small class="mut">${PCT(f)} · ${rem<=0?t('plan.done'):t('plan.eta',fDate(eta,{month:'short',year:'numeric'}))}</small><small>${t('plan.of',M(g.saved),M(g.target))}</small><span class="ed-row"><button class="btn ghost sm" data-dep="${i}">+ ${M(DEP())}</button>${edBtn(`data-goal-ed="${i}"`,nm(g.n))}</span></div>`}).join('')}</div></div>
  <div><div class="sec-h"><h3>${t('cool.title')} ❄️</h3><small class="mut">${t('cool.sub')}</small></div>
   <div class="h-scroll">${S.wish.map((w,i)=>{const left=24-(Date.now()-w.t)/36e5;return `<div class="pcard"><span class="ed-row" style="justify-content:space-between"><span style="font-size:26px">${left>0?'❄️':'✅'}</span>${edBtn(`data-wish-ed="${i}"`,nm(w.n))}</span><b>${esc(nm(w.n))}</b><small class="mut">${M(w.a)} · ${t('u.work',hrs(w.a))}</small>${left>0?`<span class="bd vio" style="justify-self:start">${t('cool.left',P('u.hr0',Math.ceil(left)))}</span>`:`<div class="row-btns" style="justify-content:flex-start"><button class="btn ghost sm" data-wish="buy:${i}">${t('cool.buy')}</button><button class="btn sm lime" data-wish="skip:${i}">${t('cool.skip')}</button></div>`}</div>`}).join('')||`<p class="mut">${t('cool.none')}</p>`}</div>
   <form class="form" id="wf"><input name="n" placeholder="${esc(t('cool.what'))}" required maxlength="40"><input name="a" inputmode="decimal" placeholder="${esc(t('cool.price'))}" required style="max-width:150px"><button class="btn sm">${t('cool.freeze')}</button></form>
   ${S.skipped?`<p class="mut" style="font-size:13px;margin-top:10px">${t('cool.saved',M(S.skipped))}</p>`:''}</div>
  <section class="c">${goalForm()}</section>
  <section class="c">${S.debts.length?gate(`<div class="ch"><h3>${t('debt.title')}</h3><span class="mut">${M(sum(S.debts.map(d=>d.b)))}</span></div>
    <div class="rng"><label for="ex"><span>${t('debt.extra')}</span><b id="exv">${M(S.extra)}</b></label><input id="ex" type="range" min="0" max="${nice(kz(800000))}" step="${nice(kz(25000))}" value="${S.extra}"></div>
    <div id="debtres" style="margin-top:14px">${debtRes()}</div>`,t('debt.lock')):`<div class="ch"><h3>${t('debt.title')}</h3></div><p class="mut">${t('debt.none')}</p>`}${debtList()}${debtForm()}</section>
  <p class="mut fin-note">${t('fin.note')}</p>
  </div>`;
}

const V3={home:v3Home,tx:v3Tx,circle:v3Circle,ai:v3Ai,plan:v3Plan,sim:()=>vSim(),plus:()=>vPlus()};

/* floating dock and the "more" sheet */
function renderDock(){
  const d=$('#dock');if(S.skin!==3){d.innerHTML='';return}
  const it=(k,i)=>`<button class="dk ${view===k?'on':''} ${view===k&&navPop?'pop':''}" data-go="${k}" ${view===k?'aria-current="page"':''}>${icon(i,22)}<span>${t('nav.'+k)}</span></button>`;
  d.innerHTML=it('home','home')+it('tx','list')+`<button class="dk-add" data-act="add" aria-label="${esc(t('add.title'))}">+</button>`+it('circle','users')+
    `<button class="dk ${['ai','plan','sim','plus'].includes(view)?'on':''}" data-more>${icon('grid',22)}<span>${t('nav.more')}</span></button>`;
}
function openMore(){
  const d=$('#more');
  d.innerHTML=`<div class="sheet-h"><b>${t('nav.more')}</b><button class="x2" data-act="close-dlg" aria-label="${esc(t('close'))}">✕</button></div>
  <div class="sheet-b"><div class="more-grid">${[['ai','spark'],['plan','target'],['sim','sliders'],['plus','crown']].map(([k,i])=>`<button class="tile ${view===k?'on':''}" data-go="${k}">${icon(i,26)}${t('nav.'+k)}</button>`).join('')}<button class="tile" data-act="settings"><span style="font-size:22px">⚙️</span>${t('set.short')}</button></div></div>`;
  openSheet(d);
}
// registered before app.js's own click handler, so the sheet closes before navigation happens
document.addEventListener('click',e=>{
  const b=e.target.closest('button');if(!b)return;const d=b.dataset;
  if(b.closest('#more')&&(d.go||d.act==='settings'))$('#more').close();
  if('more' in d)openMore();
  else if(d.day){cal3.day=+d.day;render()}
  else if(d.calm){cal3.off=Math.max(-2,Math.min(0,cal3.off+(+d.calm)));cal3.day=null;render()}
  else if(d.ai3){ai3+=+d.ai3;render()}
});
// swipe the insight stack: towards the reading direction = next
let sx3=null;
document.addEventListener('pointerdown',e=>{sx3=e.target.closest('.stack')?e.clientX:null});
document.addEventListener('pointerup',e=>{if(sx3==null)return;const dx=e.clientX-sx3;sx3=null;if(Math.abs(dx)>50){ai3+=((dx<0)!==isRtl())?1:-1;render()}});
