/* ---------- family plan: every member publishes one encrypted file in their own Google Drive ----------
   Google's non-sensitive Drive permission (drive.file) only opens files the app created for that same account, so a
   family can't share one writable file (tested: a file shared with another account reads as "not found"). Instead each
   member writes only their own file, shares it "anyone with the link" as reader, and encrypts it with AES-GCM under a
   family key that exists only inside the invite code. The founder's file also carries the member list (max 5), the
   household goals and circle. No server of ours; without the key a file is noise.
   Loaded before app.js: everything here runs on user actions / timers, after app.js has defined S, t(), save()… */
var FAM_MAX=5,famBusy=0,famLastPut='';
const FAM_NAME='sanad-family.json';
const b64e=a=>btoa(String.fromCharCode(...a)).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');
const utf8=s=>new TextEncoder().encode(s);
const famHttp=()=>{try{return window.Capacitor&&Capacitor.Plugins&&Capacitor.Plugins.CapacitorHttp||null}catch(e){return null}};
const famAvail=()=>!!(fsys()&&gd()&&famHttp());
const famSt=()=>REAL||S;

async function famKey(k){return crypto.subtle.importKey('raw',b64d(k),'AES-GCM',false,['encrypt','decrypt'])}
async function famSeal(k,obj){
  const iv=crypto.getRandomValues(new Uint8Array(12));
  const ct=new Uint8Array(await crypto.subtle.encrypt({name:'AES-GCM',iv},await famKey(k),utf8(JSON.stringify(obj))));
  return {app:'sanad',fam:1,iv:b64e(iv),ct:b64e(ct)};
}
// untrusted input: anything that isn't our envelope or doesn't decrypt with this key is rejected
async function famOpen(k,env){
  if(!env||env.app!=='sanad'||typeof env.iv!=='string'||typeof env.ct!=='string')throw new Error('bad');
  const pt=await crypto.subtle.decrypt({name:'AES-GCM',iv:b64d(env.iv)},await famKey(k),b64d(env.ct));
  const o=JSON.parse(new TextDecoder().decode(pt));if(!o||typeof o!=='object')throw new Error('bad');return o;
}
/* key rotation: each member makes a personal key when joining and hands it to the founder only (inside the reply code).
   On every add/remove the founder makes a fresh family key and puts, next to the ciphertext of their file, one copy of it
   wrapped with each remaining member's personal key. A removed member (or anyone holding an old invite code) has no
   wrapped copy, so they can't follow the new key; they keep only what they could already read. */
const famRand=()=>b64e(crypto.getRandomValues(new Uint8Array(32)));
async function famWrap(mk,k){const e=await famSeal(mk,{k});return {iv:e.iv,ct:e.ct}}
async function famUnwrap(mk,w){const o=await famOpen(mk,{app:'sanad',...w});if(typeof o.k!=='string')throw new Error('bad');return o.k}
async function famEnvelope(st){
  const F=st.fam,env=await famSeal(F.k,famPayload(st));
  if(F.own===F.me){env.keys={};for(const m of F.members||[])if(m.m&&m.f!==F.me)env.keys[m.f]=await famWrap(m.m,F.k)}
  return env;
}
function famRotate(F){F.k0=F.k;F.k=famRand();famLastPut=''}
// what this member shares: last ~2 months of real transactions with their notes, never the ones marked private
function famPayload(st){
  const F=st.fam,from=Date.now()-62*864e5;
  const tx=st.mode!=='real'?[]:st.added.filter(x=>x.t>=from&&!(st.meta[x.id]||{}).priv)
    .map(x=>({t:x.t,a:x.a,cat:x.cat,m:String(x.m).slice(0,40),note:((st.meta[x.id]||{}).note||'').slice(0,140)}));
  const o={v:1,n:F.my,at:Date.now(),cur:st.cur,usd:st.usd,tx};
  // the member list is published without the personal keys
  if(F.own===F.me)Object.assign(o,{fam:F.n,members:(F.members||[]).map(m=>({f:m.f,n:m.n})),goals:(st.goals||[]).map(g=>({n:nm(g.n),e:g.e,target:g.target,saved:g.saved})),
    circle:st.circle?{n:nm(st.circle.n),amt:st.circle.amt,members:st.circle.members.map(nm)}:null});
  return o;
}
// files are public-by-link, read through the native HTTP client (the WebView's fetch is blocked by CORS on that URL)
async function famFetch(id){
  if(!/^[A-Za-z0-9_-]{10,}$/.test(id))throw new Error('bad');
  const r=await famHttp().get({url:'https://drive.google.com/uc?export=download&id='+id,responseType:'text'});
  if(r.status===404)throw new Error('gone');if(r.status!==200)throw new Error('http '+r.status);
  let env=r.data;if(typeof env==='string'){try{env=JSON.parse(env)}catch(e){throw new Error('bad')}}
  return env;
}
// ks: keys to try in order (current, then previous: a member may not have re-published since the last rotation)
async function famGet(id,...ks){
  const env=await famFetch(id);let err;
  for(const k of ks.filter(Boolean)){try{return await famOpen(k,env)}catch(e){err=e}}
  throw err||new Error('bad');
}
async function famNewFile(tok,st){
  const fd=new FormData();
  fd.append('m',new Blob([JSON.stringify({name:FAM_NAME})],{type:'application/json'}));
  fd.append('f',new Blob([JSON.stringify(await famEnvelope(st))],{type:'application/json'}));
  const id=(await (await driveFetch(tok,'upload/drive/v3/files?uploadType=multipart&fields=id',{method:'POST',body:fd})).json()).id;
  await driveFetch(tok,'drive/v3/files/'+id+'/permissions',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({role:'reader',type:'anyone'})});
  return id;
}
async function famPut(tok,st){
  const cmp=JSON.stringify({...famPayload(st),at:0,k:st.fam.k});if(cmp===famLastPut)return;
  await driveFetch(tok,'upload/drive/v3/files/'+st.fam.me+'?uploadType=media',{method:'PATCH',headers:{'Content-Type':'application/json'},body:JSON.stringify(await famEnvelope(st))});
  famLastPut=cmp;
}
const famView=()=>{try{return JSON.parse(lsGet('sanad-fam-view')||'null')}catch(e){return null}};

// publish mine, then read everyone (the founder's file is the member list); runs on open, every 3 minutes and on "refresh"
async function famSync(interactive){
  const st=famSt(),F=st.fam;if(!F||famBusy||!famAvail())return false;famBusy=1;
  try{
    const {accessToken:tok}=await driveToken(!!interactive,true);
    let own=null;
    if(F.own!==F.me){
      try{
        const env=await famFetch(F.own);
        // follow the founder's latest key if there is a copy wrapped for me
        if(F.mk&&env.keys&&env.keys[F.me]){const k=await famUnwrap(F.mk,env.keys[F.me]);if(k!==F.k){F.k0=F.k;F.k=k;famLastPut=''}}
        own=await famOpen(F.k,env);F.members=Array.isArray(own.members)?own.members.slice(0,FAM_MAX):[];F.n=own.fam||F.n;F.ok=F.members.some(m=>m.f===F.me)?1:0;F.gone=0;F.lost=0;
      }catch(e){
        if(e.message==='gone'){F.gone=1;F.ok=0}
        else if(!/^http/.test(e.message)&&e.name==='OperationError'){F.lost=1;F.ok=0}   // can't decrypt: removed, or the invite went stale
      }
    }
    if(!F.lost&&!F.gone)await famPut(tok,st);
    const people=F.lost||F.gone?[]:await Promise.all((F.members||[]).map(async m=>{
      if(m.f===F.me)return {...famPayload(st),f:m.f,me:1};
      if(own&&m.f===F.own)return {...own,f:m.f};
      try{return {...await famGet(m.f,F.k,F.k0),f:m.f}}catch(e){return {f:m.f,n:m.n,err:1}}
    }));
    lsSet('sanad-fam-view',JSON.stringify({at:Date.now(),people}));
    save();await checkLicense();if(view==='circle')render();
    return true;
  }catch(e){if(interactive)toast(t('cloud.fail'));return false}finally{famBusy=0}
}

async function famCreate(n,my){
  const st=famSt(),{accessToken:tok}=await driveToken(true,true);
  st.fam={k:famRand(),n,my,lic:st.lic,members:[],ok:1};
  const id=await famNewFile(tok,st);
  st.fam.me=st.fam.own=id;st.fam.members=[{f:id,n:my}];famLastPut='';save();
  await famSync(false);
}
function famReadCode(code,tag){
  const m=new RegExp('^'+tag+'\\.([A-Za-z0-9_-]+)$').exec(String(code||'').replace(/\s+/g,''));if(!m)throw 'bad';
  let j;try{j=JSON.parse(new TextDecoder().decode(b64d(m[1])))}catch(e){throw 'bad'}
  if(!j||typeof j!=='object')throw 'bad';return j;
}
const famInviteCode=F=>'SF1.'+b64e(utf8(JSON.stringify({k:F.k,o:F.own,n:F.n,l:F.lic})));
const famReplyCode=F=>'SJ1.'+b64e(utf8(JSON.stringify({f:F.me,n:F.my,m:F.mk})));
async function famJoin(code,my){
  const j=famReadCode(code,'SF1');if(typeof j.k!=='string'||typeof j.o!=='string')throw 'bad';
  let own;try{own=await famGet(j.o,j.k)}catch(e){throw e.message==='gone'?'gone':'bad'}   // proves the key and that the family exists
  const st=famSt(),{accessToken:tok}=await driveToken(true,true);
  st.fam={k:j.k,mk:famRand(),n:own.fam||String(j.n||''),own:j.o,my,lic:typeof j.l==='string'?j.l:'',members:Array.isArray(own.members)?own.members:[],ok:0};
  st.fam.me=await famNewFile(tok,st);famLastPut='';save();
  return famReplyCode(st.fam);
}
async function famAdd(code){
  const F=famSt().fam,j=famReadCode(code,'SJ1');if(typeof j.f!=='string'||typeof j.m!=='string'||b64d(j.m).length!==32)throw 'bad';
  if(F.members.some(m=>m.f===j.f))throw 'dup';if(F.members.length>=FAM_MAX)throw 'full';
  try{await famGet(j.f,F.k,F.k0)}catch(e){throw 'bad'}   // only someone who held our key could have made that file
  const n=String(j.n||'?').slice(0,20);F.members.push({f:j.f,n,m:j.m});
  famRotate(F);save();await famSync(true);return n;   // new key: an invite code that leaked stops working
}
async function famRemove(f){const F=famSt().fam;F.members=F.members.filter(m=>m.f!==f);famRotate(F);save();await famSync(true)}
async function famLeave(){
  const st=famSt(),F=st.fam;
  try{const {accessToken:tok}=await driveToken(true,true);await driveFetch(tok,'drive/v3/files/'+F.me,{method:'DELETE'})}catch(e){}
  st.fam=null;famLastPut='';try{localStorage.removeItem('sanad-fam-view')}catch(e){}save();await checkLicense();render();
}

/* ---------- the family card at the top of the circle page ---------- */
function famSection(){
  const st=famSt(),F=st.fam;
  if(!F){
    if(!famAvail())return '';
    const own=st.plan==='fam';
    return `<section class="c s12 fam"><div class="ch"><h3>👨‍👩‍👧 ${t('fam.h')}</h3></div><p class="mut">${t(own?'fam.pitch':'fam.lockP')}</p>
      ${own?`<form class="form" id="famcf"><input name="n" placeholder="${esc(t('fam.name'))}" required maxlength="24"><input name="my" placeholder="${esc(t('fam.my'))}" required maxlength="20"><button class="btn sm">${t('fam.create')}</button></form>`:''}
      <details class="fam-join"><summary class="btn ghost sm">${t('fam.join')}</summary>
        <form class="form" id="famjf" style="display:grid;gap:8px;margin-top:8px"><textarea name="code" rows="3" dir="ltr" placeholder="SF1.…" required autocomplete="off" spellcheck="false" aria-label="${esc(t('fam.code'))}"></textarea><input name="my" placeholder="${esc(t('fam.my'))}" required maxlength="20"><button class="btn sm">${t('fam.go')}</button></form></details>
      ${own?'':`<div class="row-btns" style="justify-content:flex-start;margin-top:8px"><button class="btn ghost sm" data-act="activate">${t('plan.fam')}</button></div>`}</section>`;
  }
  const founder=F.own===F.me;
  if(F.gone||F.lost)return `<section class="c s12 fam"><div class="ch"><h3>👨‍👩‍👧 ${t('fam.title',esc(F.n))}</h3></div><p class="mut">${t(F.gone?'fam.gone':'fam.lost')}</p><div class="row-btns" style="justify-content:flex-start"><button class="btn ghost sm" data-act="fam-leave">${t('fam.leave')}</button></div></section>`;
  if(!founder&&!F.ok)return `<section class="c s12 fam"><div class="ch"><h3>👨‍👩‍👧 ${t('fam.title',esc(F.n))}</h3></div><p class="mut">${t('fam.wait')}</p>
    <div class="row-btns" style="justify-content:flex-start"><button class="btn sm" data-act="fam-reply">📨 ${t('fam.resend')}</button><button class="btn ghost sm" data-act="fam-sync">${t('fam.sync')}</button><button class="btn ghost sm" data-act="fam-leave">${t('fam.cancel')}</button></div></section>`;
  const V=famView(),people=(V&&V.people)||[{...famPayload(st),f:F.me,me:1}],m0=new Date();m0.setDate(1);m0.setHours(0,0,0,0);
  // members may keep books in another currency: convert through their dollar rate into mine
  const conv=p=>a=>p.cur===st.cur||!(p.usd>0)?a:a/p.usd*st.usd;
  const spent=p=>sum((p.tx||[]).filter(x=>x.t>=+m0&&x.a<0&&x.cat!=='save').map(x=>-conv(p)(x.a)));
  const total=sum(people.map(spent));
  const recent=people.flatMap(p=>(p.tx||[]).map(x=>({...x,who:p.me?t('fam.you'):p.n,a:conv(p)(x.a)}))).sort((a,b)=>b.t-a.t).slice(0,8);
  const home=people.find(p=>p.f===F.own)||{};
  return `<section class="c s12 fam"><div class="ch"><h3>👨‍👩‍👧 ${t('fam.title',esc(F.n))}</h3><span class="mut" style="font-size:13px">${t('fam.count',N(people.length),N(FAM_MAX))}</span></div>
    <div class="ledger-sum"><div><small class="mut">${t('fam.month')}</small><b>${M(total)}</b></div></div>
    ${people.map(p=>`<div class="person"><span class="av">${esc((String(p.n||'?').trim()[0]||'?').toUpperCase())}</span><div class="tx-m"><b>${esc(p.me?t('fam.you'):p.n)}</b><small>${p.err?t('fam.err'):p.at?t('fam.updated',fDate(p.at,{day:'numeric',month:'short'})+' '+fTime(p.at)):''}</small></div>
      <div class="tx-a"><b>${M(spent(p))}</b>${founder&&!p.me?`<button class="btn ghost sm" data-act="fam-rm" data-f="${esc(p.f)}" data-n="${esc(p.n||'')}" aria-label="${esc(t('fam.rm'))}">✕</button>`:''}</div></div>`).join('')}
    <h4 style="margin:14px 0 6px">${t('fam.recent')}</h4>
    ${recent.map(x=>{const c=CATS[x.cat]||CATS.other;return `<div class="person"><span class="ic" style="--c:${c.c}">${c.e}</span><div class="tx-m"><b>${esc(x.m)}</b><small>${esc(x.who)} · ${fDate(x.t,{day:'numeric',month:'short'})}${x.note?' · 💬 '+esc(x.note):''}</small></div><div class="tx-a"><b class="${x.a>0?'pos':''}">${x.a>0?'+':''}${M(Math.abs(x.a))}</b></div></div>`}).join('')||`<p class="mut">${t('fam.none')}</p>`}
    ${!founder&&(home.goals||[]).length?`<h4 style="margin:14px 0 6px">${t('fam.goals')}</h4>${home.goals.map(g=>`<div class="person"><span class="av">${esc(g.e||'🎯')}</span><div class="tx-m"><b>${esc(g.n)}</b><div class="meter"><i style="width:${Math.min(100,g.target>0?g.saved/g.target*100:0)}%"></i></div></div><div class="tx-a"><small class="mut">${M(conv(home)(g.saved))} / ${M(conv(home)(g.target))}</small></div></div>`).join('')}`:''}
    ${!founder&&home.circle?`<p class="mut" style="margin-top:10px">🤝 ${t('fam.circle',esc(home.circle.n),M(conv(home)(home.circle.amt)))}</p>`:''}
    <p class="mut" style="font-size:12.5px;margin-top:10px">🔒 ${t('fam.privNote')}</p>
    <div class="row-btns" style="justify-content:flex-start;margin-top:8px"><button class="btn ghost sm" data-act="fam-sync">${t('fam.sync')}</button>
      ${founder&&people.length<FAM_MAX?`<button class="btn sm" data-act="fam-invite">📨 ${t('fam.invite')}</button>`:''}
      <button class="btn ghost sm" data-act="fam-leave">${t(founder?'fam.end':'fam.leave')}</button></div>
    ${founder?(people.length<FAM_MAX?`<form class="form" id="famaf" style="margin-top:8px"><input name="code" dir="ltr" placeholder="SJ1.…" required autocomplete="off" spellcheck="false" aria-label="${esc(t('fam.add'))}"><button class="btn sm">${t('fam.addBtn')}</button></form><small class="mut">${t('fam.add')}</small>`:`<p class="mut">${t('fam.full',N(FAM_MAX))}</p>`):''}
  </section>`;
}
