'use strict';
/* Sanad — app logic. Every user-facing string comes from a dictionary in locales/*.js (window.I18N[lang]).
   Countries, currencies, numbers and dates are formatted with the browser's Intl APIs. */
const I18N=window.I18N||{};
// self-checks report through console.error with one fixed prefix: iOS's Capacitor bridge forwards error/warn/log to the
// native log but not console.assert, and Android's log drops the "Assertion failed" prefix, so failures were invisible
var selfFails=0;console.assert=(ok,...a)=>{if(!ok){selfFails++;console.error('Assertion failed:',...a.map(x=>typeof x==='string'?x:JSON.stringify(x)))}};
const $=s=>document.querySelector(s);
const sum=a=>a.reduce((s,x)=>s+x,0), avg=a=>a.length?sum(a)/a.length:0;
const sd=a=>{const m=avg(a);return Math.sqrt(avg(a.map(x=>(x-m)**2)))};
const clamp=(x,a=0,b=1)=>Math.min(b,Math.max(a,x));
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const reEsc=s=>s.replace(/[.*+?^${}()|[\]\\]/g,'\\$&');
const DAY=864e5, WORK_HOURS=176;

/* ---------- countries & currencies ---------- */
// ISO 3166-1 country -> default ISO 4217 currency
const CC={};
('AD EUR AE AED AF AFN AG XCD AI XCD AL ALL AM AMD AO AOA AR ARS AS USD AT EUR AU AUD AW AWG AX EUR AZ AZN BA BAM BB BBD BD BDT BE EUR BF XOF BG BGN '+
'BH BHD BI BIF BJ XOF BL EUR BM BMD BN BND BO BOB BQ USD BR BRL BS BSD BT BTN BW BWP BY BYN BZ BZD CA CAD CC AUD CD CDF CF XAF CG XAF CH CHF CI XOF CK NZD '+
'CL CLP CM XAF CN CNY CO COP CR CRC CU CUP CV CVE CW ANG CX AUD CY EUR CZ CZK DE EUR DJ DJF DK DKK DM XCD DO DOP DZ DZD EC USD EE EUR EG EGP EH MAD ER ERN '+
'ES EUR ET ETB FI EUR FJ FJD FK FKP FM USD FO DKK FR EUR GA XAF GB GBP GD XCD GE GEL GF EUR GG GBP GH GHS GI GIP GL DKK GM GMD GN GNF GP EUR GQ XAF GR EUR '+
'GT GTQ GU USD GW XOF GY GYD HK HKD HN HNL HR EUR HT HTG HU HUF ID IDR IE EUR IL ILS IM GBP IN INR IO USD IQ IQD IR IRR IS ISK IT EUR JE GBP JM JMD JO JOD '+
'JP JPY KE KES KG KGS KH KHR KI AUD KM KMF KN XCD KP KPW KR KRW KW KWD KY KYD KZ KZT LA LAK LB LBP LC XCD LI CHF LK LKR LR LRD LS LSL LT EUR LU EUR LV EUR '+
'LY LYD MA MAD MC EUR MD MDL ME EUR MF EUR MG MGA MH USD MK MKD ML XOF MM MMK MN MNT MO MOP MP USD MQ EUR MR MRU MS XCD MT EUR MU MUR MV MVR MW MWK MX MXN '+
'MY MYR MZ MZN NA NAD NC XPF NE XOF NF AUD NG NGN NI NIO NL EUR NO NOK NP NPR NR AUD NU NZD NZ NZD OM OMR PA PAB PE PEN PF XPF PG PGK PH PHP PK PKR PL PLN '+
'PM EUR PN NZD PR USD PS ILS PT EUR PW USD PY PYG QA QAR RE EUR RO RON RS RSD RU RUB RW RWF SA SAR SB SBD SC SCR SD SDG SE SEK SG SGD SH SHP SI EUR SJ NOK '+
'SK EUR SL SLE SM EUR SN XOF SO SOS SR SRD SS SSP ST STN SV USD SX ANG SY SYP SZ SZL TC USD TD XAF TF EUR TG XOF TH THB TJ TJS TK NZD TL USD TM TMT TN TND '+
'TO TOP TR TRY TT TTD TV AUD TW TWD TZ TZS UA UAH UG UGX UM USD US USD UY UYU UZ UZS VA EUR VC XCD VE VES VG USD VI USD VN VND VU VUV WF XPF WS WST XK EUR '+
'YE YER YT EUR ZA ZAR ZM ZMW ZW ZWG').split(' ').forEach((x,i,a)=>{if(i%2===0)CC[x]=a[i+1]});
// shortcut: static, approximate units per 1 USD (late 2025) — used only to scale demo data and default prices
// and to prefill the user's own rate; a real build fetches daily rates. Missing currencies fall back to 1 until the user sets a rate.
const FXU={USD:1,EUR:.92,GBP:.79,CHF:.85,IQD:1520,SAR:3.75,AED:3.67,KWD:.31,QAR:3.64,BHD:.376,OMR:.385,JOD:.709,EGP:49,MAD:9.9,DZD:135,TND:3.1,
  LYD:5.4,LBP:89500,SYP:13000,YER:250,SDG:600,ILS:3.6,TRY:38,IRR:1000000,AFN:70,PKR:280,INR:85,BDT:120,LKR:300,NPR:136,IDR:16200,MYR:4.4,PHP:57,
  THB:34,VND:25500,CNY:7.2,JPY:150,KRW:1400,TWD:31,HKD:7.8,SGD:1.33,AUD:1.53,NZD:1.68,CAD:1.38,MXN:18.5,BRL:5.5,ARS:1200,CLP:940,COP:4100,PEN:3.7,
  UYU:40,NGN:1550,GHS:11,KES:129,ZAR:18,ETB:130,TZS:2600,UGX:3650,XOF:600,XAF:600,RUB:85,UAH:41,KZT:510,UZS:12800,AZN:1.7,GEL:2.75,AMD:390,
  PLN:3.9,CZK:23,HUF:360,RON:4.6,SEK:10,NOK:10.8,DKK:6.9,BGN:1.8,RSD:108,ISK:135,MRU:40,SOS:570,DJF:178};
// every other country's currency, so switching never converts at 1:1. shortcut: approximate 2026 rates (pegs are exact),
// shown in the confirm before any conversion and editable in settings; upgrade to daily rates when that feature lands.
Object.assign(FXU,{XCD:2.7,AWG:1.79,ANG:1.79,BBD:2,BMD:1,BSD:1,BZD:2,PAB:1,KYD:.82,BAM:1.8,XPF:110,KMF:453,CVE:101,STN:22.5,
  BTN:85,BND:1.3,LSL:18,NAD:18,SZL:18,FKP:.79,GIP:.79,SHP:.79,ERN:15,CUP:24,TOP:2.35,MOP:8,TMT:3.5,ALL:92,AOA:910,BIF:2950,
  BOB:6.9,BWP:13.5,BYN:3.3,CDF:2850,CRC:505,DOP:62,FJD:2.25,GMD:72,GNF:8650,GTQ:7.7,GYD:209,HNL:26,HTG:131,JMD:158,KGS:87,
  KHR:4000,LAK:21500,LRD:180,MDL:17.5,MGA:4500,MKD:56,MMK:2100,MNT:3450,MUR:45,MVR:15.4,MWK:1740,MZN:63.9,NIO:36.8,PGK:4,
  PYG:7800,RWF:1420,SBD:8.4,SCR:14,SLE:22.8,SRD:36,SSP:4500,TJS:10.5,TTD:6.8,VES:120,VUV:120,WST:2.75,ZMW:26,ZWG:27,KPW:900});
// generator ("amps") subscriptions are a household bill where the grid is unreliable
const GEN_COUNTRIES=['IQ','LB','SY','YE','LY','SD'];
// Iraq prices come from the research report; elsewhere a reference USD ladder is converted to local currency
// shortcut: one global ladder; a real launch uses per-store, purchasing-power price tiers
// Dec 2026, from market research: manual-entry apps sell for $9–16 one-time (Bluecoins, 1Money) or ~$20/year (Money Manager).
// Pro ('life') is paid once and includes Ask Sanad + Drive sync; Family Pro is yearly (one renewal a year, for five people).
// Iraq: "Forever" costs about one month of Shahid. Not shown in the app (consumption-only on Play): used for payback only.
const PRICES_IQD={life:30000,fam:50000}, PRICES_USD={life:19.99,fam:32.99};

/* ---------- state ---------- */
const KEY='sanad-iqd-v1';
const monthIdx=d=>d.getFullYear()*12+d.getMonth();
function nice(x){if(!(x>0))return 0;const e=10**(Math.floor(Math.log10(x))-1);return Math.round(x/e)*e}
// demo amounts are authored in IQD; k scales them to the user's currency
const DEF=(usd=1520,cur='IQD')=>{const now=Date.now(),m=monthIdx(new Date()),k=usd/1520,r=x=>cur==='IQD'?x:nice(x*k);return {
  added:[],meta:{},plan:'free',theme:null,skin:1,mode:'demo',hide:false,digits:'auto',lic:'',fam:null,del:[],mt:{},extra:r(200000),cuts:{},skipped:0,cancelled:[],bill:'m',profile:null,onboarded:0,lastBackup:0,
  lang:'en',country:'US',cur,usd,
  goals:[{n:'@g.emergency',e:'💾',target:r(8e6),saved:r(2.75e6),m:r(2e5)},{n:'@g.trip',e:'✈️',target:r(2.35e6),saved:r(8.3e5),m:r(1.2e5)}],
  debts:[{n:'@d.card',b:r(4.2e6),r:24,min:r(125000)},{n:'@d.car',b:r(1.1e7),r:7,min:r(340000)},{n:'@d.personal',b:r(1.5e6),r:12,min:r(80000)}],
  wish:[{n:'@w.headphones',a:r(245000),t:now-30*36e5},{n:'@w.shoes',a:r(155000),t:now-5*36e5}],
  circle:{n:'@c.name',amt:r(250000),start:m-1,members:['@p.sara','@p.ali','@p.maryam','@me','@p.hussein','@p.zainab'],paid:{[m]:[0,1,2,5]},got:{}},
  ledger:[{id:1,p:'@p.abuahmad',a:r(150000),note:'@n.car',t:now-12*DAY},{id:2,p:'@p.uncle',a:-r(500000),note:'@n.rent',t:now-40*DAY},{id:3,p:'@p.sara',a:r(35000),note:'@n.dinner',t:now-3*DAY}]}};
// A non-English phone language with a region (ar-IQ, ckb-IQ, fa-IR) is the user's own choice in the phone settings:
// a SIM or network guess (roaming, an emulator's US network) must not replace it. en-US is just the factory default.
const localeCountry=()=>((navigator.languages||[navigator.language||'']).map(String).filter(l=>!/^en\b/i.test(l)).map(l=>(l.split('-')[1]||'').toUpperCase()).find(r=>CC[r]))||null;
function detect(){
  const L=(navigator.languages&&navigator.languages.length?navigator.languages:[navigator.language||'en']).map(String);
  const lang=L.map(l=>l.toLowerCase().split('-')[0]).find(l=>I18N[l])||(I18N.en?'en':Object.keys(I18N)[0]);
  const country=L.map(l=>(l.split('-')[1]||'').toUpperCase()).find(r=>CC[r])||(I18N[lang]&&I18N[lang].country)||'US';
  return {lang,country,cur:CC[country]||'USD'};
}
let S,FRESH=false;
{
  let raw=null;try{raw=JSON.parse(localStorage.getItem(KEY))}catch(e){}
  FRESH=!raw;
  // saves made before languages existed were Arabic / Iraq / dinar
  const d=raw&&!raw.lang?{lang:'ar',country:'IQ',cur:'IQD'}:detect();
  const b=Object.assign({},d,raw||{}),usd=+(b.usd||b.fx||FXU[b.cur]||1);
  S=Object.assign(DEF(usd,b.cur),raw||{},{lang:I18N[b.lang]?b.lang:d.lang,country:CC[b.country]?b.country:d.country,cur:b.cur,usd});
  delete S.fx;
}
console.info('[sanad] boot',FRESH?'fresh':'saved',S.country,S.cur,'onboarded',S.onboarded);
const PLAN_KEYS=['free','life','fam'];
const PRO=k=>k==='plus'?'life':k;   // the retired "Complete" plan was merged into Pro; old codes and saves still say 'plus'
S.plan=PRO(S.plan);
if(!PLAN_KEYS.includes(S.plan))S.plan='free';   // older saves may hold the retired "perf" plan
// "demo" shows generated example money; "real" shows only what the user entered (set when onboarding completes)
const isReal=()=>S.mode==='real';
// While a real user peeks at demo data, their own state waits here untouched and is what gets saved
let REAL=null;
const prefs=()=>{try{return window.Capacitor&&Capacitor.Plugins&&Capacitor.Plugins.Preferences||null}catch(e){return null}};
// saveErr: when the last write failed (storage full / blocked); toast() then says "not saved" instead of the success message
let saveErr=0;
const save=()=>{stampChanges(REAL||S);const s=JSON.stringify(REAL||S);try{localStorage.setItem(KEY,s)}catch(e){saveErr=Date.now();console.error('[sanad] save failed',e&&e.name)}
  // native apps also keep a copy in the OS key-value store, which survives WebView storage eviction (iOS can clear it)
  const P=prefs();if(P)P.set({key:KEY,value:s}).catch(()=>{});
  autoBackup();try{scheduleSync()}catch(e){}};   // try: save() can run before the cloud helpers below are defined
// Backup files are untrusted input: keep only known keys with the expected type, and only well-formed transactions
function restore(o){
  if(!o||typeof o!=='object'||!Array.isArray(o.added))throw new Error('not a sanad backup');
  const d=DEF(+o.usd||1520,typeof o.cur==='string'?o.cur:'IQD'),out={};
  for(const k in d){const v=o[k];if(v!=null&&(Array.isArray(d[k])?Array.isArray(v):d[k]===null||typeof v===typeof d[k]))out[k]=v}
  // 1e12: the same cap as typed amounts (amountOf), so sums of stored amounts can never overflow to Infinity
  out.added=o.added.filter(t=>t&&typeof t.t==='number'&&isFinite(t.t)&&typeof t.a==='number'&&Math.abs(t.a)<=1e12&&typeof t.m==='string'&&CATS[t.cat]);
  const r=Object.assign(d,out);
  r.plan=PRO(r.plan);if(!PLAN_KEYS.includes(r.plan))r.plan='free';
  if(!I18N[r.lang])r.lang=S.lang;
  if(!CC[r.country])r.country=S.country;
  if(!/^[A-Z]{3}$/.test(r.cur))r.cur='USD';
  if(!['auto','arab','latn'].includes(r.digits))r.digits='auto';
  if(!(r.usd>0))r.usd=FXU[r.cur]||1;
  if(r.profile&&!(Number(r.profile.salary)>0))r.profile=null;
  // an explicit "none" must survive: otherwise the demo circle / profile placeholders come back after a restore or a sync
  ['circle','profile'].forEach(k=>{if(o[k]===null)r[k]=null});
  // list contents are untrusted too: goal icons and slider values are printed into markup, so keep them plain
  const num=x=>isFinite(+x)?+x:0;
  r.goals=r.goals.filter(g=>g&&typeof g==='object'&&typeof g.n==='string').map(g=>({...g,n:g.n.slice(0,40),e:String(g.e||'🎯').replace(/[<>"'&`]/g,'').slice(0,8)||'🎯',target:num(g.target),saved:num(g.saved),m:num(g.m)}));
  // every number the money maths reads must be a finite number: a damaged file or synced copy must not crash the app or show NaN
  const obj=x=>x&&typeof x==='object'&&!Array.isArray(x),str=(x,n)=>typeof x==='string'?x.slice(0,n):'';
  r.debts=r.debts.filter(obj).filter(d=>typeof d.n==='string').map(d=>({...d,b:num(d.b),r:num(d.r),min:num(d.min),...(d.day!=null?{day:num(d.day)}:{}),...(d.from!=null?{from:num(d.from)}:{})}));
  r.wish=r.wish.filter(obj).filter(w=>typeof w.n==='string').map(w=>({...w,a:num(w.a),t:num(w.t)}));
  r.ledger=r.ledger.filter(obj).filter(x=>typeof x.p==='string').map(x=>({...x,a:num(x.a),t:num(x.t),note:str(x.note,140)}));
  if(r.circle&&!(obj(r.circle)&&Array.isArray(r.circle.members)&&r.circle.members.every(m=>typeof m==='string')))r.circle=null;
  if(r.circle)r.circle={...r.circle,amt:num(r.circle.amt),start:num(r.circle.start),paid:obj(r.circle.paid)?r.circle.paid:{},got:obj(r.circle.got)?r.circle.got:{}};
  if(r.profile){const p=r.profile;if(!obj(p)||!(isFinite(+p.t0)&&+p.t0>0))r.profile=null;
    else r.profile={...p,...Object.fromEntries(['salary','bal','rent','amps','ampPrice','payday','t0'].map(k=>[k,num(p[k])]))}}
  r.cuts=Object.fromEntries(Object.entries(r.cuts||{}).filter(([k])=>CATS[k]).map(([k,v])=>[k,Math.min(60,Math.max(0,num(v)))]));
  const F=r.fam;if(F&&!(typeof F==='object'&&['k','me','own','my','n'].every(k=>typeof F[k]==='string')&&Array.isArray(F.members)))r.fam=null;
  return r;
}

/* ---------- automatic backup: a file per day in the phone's public Documents/Sanad folder ---------- */
// Android keeps that folder when the app is uninstalled, so a reinstall or a new phone can restore from it (Settings → restore).
// Each install tags its files with its own id: after a reinstall Android no longer lets the app overwrite the old install's files.
const BK_DIR='Sanad',BK_KEEP=14,BK_AT='sanad-auto-at',BK_OFF='sanad-auto-off';   // BK_OFF: this phone's choice, not synced
const fsys=()=>{try{return window.Capacitor&&Capacitor.isNativePlatform&&Capacitor.isNativePlatform()&&Capacitor.Plugins.Filesystem||null}catch(e){return null}};
// iOS deletes an app's Documents with the app (Android keeps the public Documents folder): some texts differ
const isIos=()=>{try{return !!(window.Capacitor&&Capacitor.getPlatform&&Capacitor.getPlatform()==='ios')}catch(e){return false}};
const backupJson=()=>JSON.stringify({app:'sanad',v:2,at:Date.now(),data:REAL||S});
const lsGet=k=>{try{return localStorage.getItem(k)}catch(e){return null}},lsSet=(k,v)=>{try{localStorage.setItem(k,v)}catch(e){}};
const autoAt=()=>+lsGet(BK_AT)||0;
const lastBk=()=>Math.max((REAL||S).lastBackup||0,autoAt());
const localDay=(d=new Date())=>`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
const bkId=()=>{let id=lsGet('sanad-install');if(!id){id=Math.random().toString(36).slice(2,6);lsSet('sanad-install',id)}return id};
const isMyBackup=(n,id)=>new RegExp('^sanad-\\d{4}-\\d\\d-\\d\\d-'+id+'\\.json$').test(n);   // only this install's daily files, never the user's own
let bkTimer=0,bkWarned=0;
function autoBackup(){   // called from save(); debounced so a burst of edits writes once
  const F=fsys(),st=REAL||S;if(!F||st.mode!=='real'||!st.added.length)return;
  clearTimeout(bkTimer);bkTimer=setTimeout(async()=>{
    if(lsGet(BK_OFF))return cloudDaily();   // the user stopped the daily file; a Drive link they made still runs
    try{
      const p=await F.checkPermissions();if(p.publicStorage!=='granted'&&(await F.requestPermissions()).publicStorage!=='granted')throw new Error('denied');
      const id=bkId();
      await F.writeFile({path:`${BK_DIR}/sanad-${localDay()}-${id}.json`,data:backupJson(),directory:'DOCUMENTS',encoding:'utf8',recursive:true});
      const first=!autoAt();lsSet(BK_AT,String(Date.now()));
      if(first&&view==='home'&&!$('dialog[open]'))render();   // drop the "no backup yet" notice as soon as the first copy exists
      cloudDaily();
      const mine=(await F.readdir({path:BK_DIR,directory:'DOCUMENTS'})).files.map(x=>x.name).filter(n=>isMyBackup(n,id)).sort();
      for(const n of mine.slice(0,-BK_KEEP))await F.deleteFile({path:`${BK_DIR}/${n}`,directory:'DOCUMENTS'}).catch(()=>{});
    }catch(e){if(!bkWarned++)toast(t('bk.autoFail'))}
  },3000);
}
// "Send a copy": the Android share sheet saves it to Drive, Telegram, e-mail… On the web it downloads the file instead.
async function shareBackup(){
  const F=fsys(),Sh=window.Capacitor&&Capacitor.Plugins&&Capacitor.Plugins.Share;
  if(!F||!Sh)return backup();
  try{
    const {uri}=await F.writeFile({path:`sanad-backup-${localDay()}.json`,data:backupJson(),directory:'CACHE',encoding:'utf8'});
    await Sh.share({title:t('bk.shareTitle'),files:[uri],dialogTitle:t('bk.share')});
    markBackup();
  }catch(e){if(!/cancel/i.test(String(e&&e.message)))toast(t('bk.autoFail'))}
}
// shared by the file picker and the Drive restore: untrusted text in, validated state out, after the user confirms
async function applyBackupText(txt,when){let o;try{const j=JSON.parse(txt);o=restore(j&&j.app==='sanad'?j.data:j)}catch(_){return toast(t('set.bk.bad'))}
  if(!await ask(t('set.bk.confirm',N(o.added.length))+(when?' ('+when+')':'')))return;
  S=o;REAL=null;save();applyTheme();applySkin();applyLang();$('#set').close();refresh();checkLicense();toast(t('set.bk.ok'))}
function markBackup(){(REAL||S).lastBackup=Date.now();save();render();if($('#set').open)openSettings();toast(t('bk.done'))}


/* ---------- cloud backup: the user's own Google Drive, app-data folder (hidden, visible only to Sanad) ----------
   Optional. The native plugin hands over a short-lived token; Drive is called straight from here, so nothing
   passes through a server of ours. Seven files rotate by weekday, giving a week of history to fall back on. */
const CLOUD='sanad-cloud',DRIVE='https://www.googleapis.com/';
const gd=()=>{try{return window.Capacitor&&Capacitor.Plugins&&Capacitor.Plugins.GoogleDrive||null}catch(e){return null}};
const cloud=()=>{try{return JSON.parse(lsGet(CLOUD))||null}catch(e){return null}};
const setCloud=v=>v?lsSet(CLOUD,JSON.stringify(v)):(()=>{try{localStorage.removeItem(CLOUD)}catch(e){}})();
// after an unlink, the next interactive link first asks which Google account (the user may be switching accounts)
// a silent request shows no UI, and offline Play services may never answer it: without a limit syncBusy stays set until the app restarts
async function driveToken(interactive,family){const pick=!!interactive&&!!lsGet('sanad-cloud-pick'),call=gd().authorize({interactive,pick,family:!!family});
  const r=await (interactive?call:Promise.race([call,new Promise((_,no)=>setTimeout(()=>no(new Error('timeout')),30000))]));
  if(pick)try{localStorage.removeItem('sanad-cloud-pick')}catch(e){}return r}
async function driveFetch(tok,path,opt={}){const r=await fetch(DRIVE+path,{...opt,headers:{Authorization:'Bearer '+tok,...(opt.headers||{})}});if(!r.ok)throw new Error('drive '+r.status);return r}
async function driveList(tok){return (await (await driveFetch(tok,"drive/v3/files?spaces=appDataFolder&fields=files(id,name,modifiedTime)&orderBy=modifiedTime%20desc&pageSize=20")).json()).files||[]}
// the account's address comes from Drive itself (same grant), so no extra "email" permission is asked for
const driveEmail=async tok=>((await (await driveFetch(tok,'drive/v3/about?fields=user(emailAddress)')).json()).user||{}).emailAddress||'';
async function cloudBackup(auth){   // auth: a fresh token, or true/false = may / may not show Google's consent UI
  const st=REAL||S;if(!gd()||st.mode!=='real')return false;
  const tok=typeof auth==='string'?auth:(await driveToken(auth)).accessToken,email=(cloud()||{}).email||await driveEmail(tok).catch(()=>'');
  const name='sanad-backup-'+new Date().getDay()+'.json',body=backupJson(),old=(await driveList(tok)).find(x=>x.name===name);
  if(old)await driveFetch(tok,'upload/drive/v3/files/'+old.id+'?uploadType=media',{method:'PATCH',headers:{'Content-Type':'application/json'},body});
  else{const fd=new FormData();fd.append('m',new Blob([JSON.stringify({name,parents:['appDataFolder']})],{type:'application/json'}));fd.append('f',new Blob([body],{type:'application/json'}));
    await driveFetch(tok,'upload/drive/v3/files?uploadType=multipart',{method:'POST',body:fd})}
  setCloud({email:email||(cloud()||{}).email||'',at:Date.now()});return true;
}
async function cloudLink(){
  // link even with nothing to back up yet (a new phone that only wants to restore), then upload if there is data
  try{const {accessToken:tok}=await driveToken(true),email=await driveEmail(tok);setCloud({...(cloud()||{}),email});   // no email = Drive unreachable: don't record a broken link
    toast(await cloudBackup(tok)?t('cloud.done'):t('cloud.on',email||'Google'));if($('#set').open)openSettings()}
  catch(e){if(!/cancel/i.test(String(e&&e.message)))toast(t('cloud.fail'))}
}
async function cloudRestore(){
  try{const {accessToken:tok}=await driveToken(true),f=(await driveList(tok))[0];
    setCloud({...(cloud()||{}),email:await driveEmail(tok).catch(()=>'')});   // the account picked here stays linked, so daily copies continue on the new phone
    if(!f){if($('#set').open)openSettings();return toast(t('cloud.none'))}
    await applyBackupText(await (await driveFetch(tok,'drive/v3/files/'+f.id+'?alt=media')).text(),fDate(f.modifiedTime,{day:'numeric',month:'long'}))}
  catch(e){if(!/cancel/i.test(String(e&&e.message)))toast(t('cloud.fail'))}
}
async function cloudUnlink(){
  const c=cloud();setCloud(null);syncLastUp='';lsSet('sanad-cloud-pick','1');try{localStorage.removeItem('sanad-sync-at')}catch(e){}   // next account starts with a fresh pull
  // revoke the grant at Google, then drop the dead token from the phone's cache so relinking asks again
  try{if(gd()){const {accessToken:tok}=await driveToken(false);await fetch('https://oauth2.googleapis.com/revoke?token='+encodeURIComponent(tok),{method:'POST'}).catch(()=>{});await gd().clear({token:tok})}}catch(e){}
  toast(t('cloud.unlinked'));if($('#set').open)openSettings();return c;
}
// once a day, after the local copy: refresh the cloud copy silently (no UI if the grant was withdrawn)
let cloudBusy=0;
function cloudDaily(){const c=cloud();if(!c||cloudBusy||(c.at&&localDay(new Date(c.at))===localDay()))return;cloudBusy=1;cloudBackup(false).catch(()=>{}).finally(()=>cloudBusy=0)}
/* ---------- sync between the user's own devices (Plus/Family): one shared file in the same Drive app folder ----------
   Transactions are merged by id (deletions remembered, so nothing comes back); each other section (goals, debts, circle…)
   takes the newer edit, using a per-section "last changed" stamp. Device-only settings (language, skin, the eye, the
   activation code) never travel. `var` on purpose: save() can run before this part of the file has executed. */
var syncSnap,syncTimer=0,syncBusy=0,syncLastUp='';
function syncKeys(){return ['goals','debts','wish','circle','ledger','profile','meta','extra','cuts','skipped','cancelled','bill','onboarded','fam']}
function syncMoney(){return ['cur','usd','country']}   // amounts are in this currency: the three travel together
function canSync(){return ['life','fam'].includes(S.plan)&&!!cloud()&&!!fsys()&&!!gd()}
// called from save(): stamp each section whose content changed since the last save (first call only takes a snapshot)
function stampChanges(st,quiet){
  syncSnap=syncSnap||{};st.mt=st.mt||{};const now=Date.now();
  const snap=(k,j)=>{if(!quiet&&syncSnap[k]!==undefined&&syncSnap[k]!==j)st.mt[k]=now;syncSnap[k]=j};
  syncKeys().forEach(k=>snap(k,JSON.stringify(st[k]===undefined?null:st[k])));
  snap('money',JSON.stringify(syncMoney().map(m=>st[m])));
}
// L = this device, R = the other device's copy (already validated by restore()). Pure: returns a new state.
// pull = this device has never synced: its sections are fresh defaults, so the other device's stamped sections win.
function mergeState(L,R,pull){
  // different currencies (one device switched): bring the older side's amounts into the newer currency first,
  // otherwise this device's transactions (same ids) would keep their old-currency numbers under the new symbol
  if(L.cur&&R.cur&&L.cur!==R.cur){const lt=(L.mt||{}).money||0,rt=(R.mt||{}).money||0,clone=o=>JSON.parse(JSON.stringify(o));
    if(rt>lt||(pull&&rt))L=convertState(clone(L),R.cur,R.usd);else R=convertState(clone(R),L.cur,L.usd)}
  const out={...L},del=new Set([...(L.del||[]),...(R.del||[])]),byId=new Map();
  // same id: the later edit (x.e, set by editTx) wins, so both phones end up with it; a tie keeps this device's copy
  [...(R.added||[]),...(L.added||[])].forEach(x=>{const o=byId.get(x.id);if(!o||(x.e||0)>=(o.e||0))byId.set(x.id,x)});
  out.added=[...byId.values()].filter(x=>!del.has(x.id)).sort((a,b)=>a.t-b.t);
  out.del=[...del].slice(-2000);out.mt={...(L.mt||{})};
  for(const k of [...syncKeys(),'money']){const lt=(L.mt||{})[k]||0,rt=(R.mt||{})[k]||0;
    if(rt>lt||(pull&&rt)){if(k==='money')syncMoney().forEach(m=>out[m]=R[m]);else out[k]=R[k];out.mt[k]=rt}}
  return out;
}
function scheduleSync(){if(syncBusy||!canSync())return;clearTimeout(syncTimer);syncTimer=setTimeout(()=>syncNow(false),4000)}
async function syncNow(interactive){
  if(interactive)while(syncBusy)await new Promise(r=>setTimeout(r,300));   // the button waits for a background sync instead of doing nothing
  if(syncBusy||!canSync()||(REAL||S).mode!=='real')return false;syncBusy=1;
  try{
    const {accessToken:tok}=await driveToken(!!interactive),f=(await driveList(tok)).find(x=>x.name==='sanad-sync.json');
    const local=REAL||S;let merged=local;
    if(f){const j=JSON.parse(await (await driveFetch(tok,'drive/v3/files/'+f.id+'?alt=media')).text());
      if(j&&j.app==='sanad'&&j.data){let R;try{R=restore(j.data)}catch(e){R=null}if(R)merged=mergeState(local,R,!lsGet('sanad-sync-at'))}}
    if(local!==(REAL||S))return false;   // replaced while we were downloading (a restore, the demo switch): don't overwrite it
    const changed=JSON.stringify(merged)!==JSON.stringify(local);
    if(changed){if(REAL)REAL=merged;else S=merged;stampChanges(merged,true);save();refresh()}
    const body=JSON.stringify({app:'sanad',v:2,at:Date.now(),sync:1,data:merged});
    if(body.slice(body.indexOf('"data"'))!==syncLastUp){
      if(f)await driveFetch(tok,'upload/drive/v3/files/'+f.id+'?uploadType=media',{method:'PATCH',headers:{'Content-Type':'application/json'},body});
      else{const fd=new FormData();fd.append('m',new Blob([JSON.stringify({name:'sanad-sync.json',parents:['appDataFolder']})],{type:'application/json'}));fd.append('f',new Blob([body],{type:'application/json'}));
        await driveFetch(tok,'upload/drive/v3/files?uploadType=multipart',{method:'POST',body:fd})}
      syncLastUp=body.slice(body.indexOf('"data"'));
    }
    lsSet('sanad-sync-at',String(Date.now()));if(interactive)toast(t('sync.done'));
    if($('#set').open)openSettings();
    return true;
  }catch(e){if(interactive)toast(t('cloud.fail'));return false}finally{syncBusy=0}
}
function cloudCard(){
  const c=cloud(),sa=+lsGet('sanad-sync-at')||0;
  const sync=c?(['life','fam'].includes(S.plan)?`<p style="margin-top:6px">🔄 ${sa?t('sync.on',fDate(sa,{day:'numeric',month:'long'})+' '+fTime(sa)):t('sync.never')}</p>`:`<p class="mut" style="margin-top:6px">🔄 ${t('sync.plus')}</p>`):'';
  return `<div class="ins" style="--c:var(--vio)"><span class="e">☁️</span><div><h4>${t('cloud.h')}</h4>
    <p>${c?t('cloud.on',esc(c.email||'Google'))+' '+(c.at?t('cloud.last',fDate(c.at,{day:'numeric',month:'long'})+' '+fTime(c.at)):''):t('cloud.off')}</p>
    ${sync}<div class="row-btns" style="justify-content:flex-start;margin-top:8px">${c?`<button class="btn sm" data-act="cloud-now">${t('cloud.now')}</button>${['life','fam'].includes(S.plan)?`<button class="btn ghost sm" data-act="sync-now">${t('sync.now')}</button>`:''}<button class="btn ghost sm" data-act="cloud-restore">${t('cloud.restore')}</button><button class="btn ghost sm" data-act="cloud-unlink">${t('cloud.unlink')}</button>`:`<button class="btn sm" data-act="cloud-link">${t('cloud.link')}</button><button class="btn ghost sm" data-act="cloud-restore">${t('cloud.restore')}</button>`}</div></div></div>`;
}

/* ---------- paid plans: activation codes bought outside the app (consumption-only on Google Play) ----------
   scripts/license.mjs signs "1|plan|expiry|device|serial" with a private key that stays on the seller's computer.
   The app holds only the public key, verifies offline, and binds each code to this phone's device code. */
const LIC_KEY={"kty":"EC","crv":"P-256","x":"_jw3oY8W9-fHJAH-ZVQq8TCooYXDhec1S8SiufIyK4s","y":"XZhQqppn-maWU1AFA2MFpRH_ISv576-6KM-BwCHVV-E"};
// seller's WhatsApp: plain text in the activation dialog (a tappable "buy" link there breaks Play/App Store payment rules);
// the only tappable link is the general support button in Settings, which never mentions plans or prices
const SUPPORT_WA='+964 770 733 1211';
// Play / App Store builds may not steer users to buy outside the store: no seller number, no refund promise, no "pay" wording.
// The web build keeps them. ?store in the URL previews the store build in a browser.
const STORE=(()=>{try{return !!(window.Capacitor&&Capacitor.isNativePlatform&&Capacitor.isNativePlatform())}catch(e){return false}})()||/[?&]store\b/.test(location.search);
const B32='ABCDEFGHJKLMNPQRSTUVWXYZ23456789';   // no 0/O/1/I: codes get read out over the phone
let devCodeCache='';
async function deviceCode(){
  if(devCodeCache)return devCodeCache;
  let raw='';try{const D=window.Capacitor&&Capacitor.Plugins&&Capacitor.Plugins.SanadDevice;if(D)raw=(await D.id()).id||''}catch(e){}
  if(!raw){raw=lsGet('sanad-dev')||'';if(!raw){raw=Math.random().toString(36).slice(2)+Date.now().toString(36);lsSet('sanad-dev',raw)}}   // web: per-browser id
  const h=new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode('sanad|'+raw)));
  let v=0,bits=0,out='';for(const b of h){v=((v<<8)|b)&0xffff;bits+=8;while(bits>=5&&out.length<8){out+=B32[(v>>(bits-5))&31];bits-=5}if(out.length>=8)break}
  return devCodeCache=out.slice(0,4)+'-'+out.slice(4);
}
const b64d=s=>Uint8Array.from(atob(s.replace(/-/g,'+').replace(/_/g,'/').padEnd(Math.ceil(s.length/4)*4,'=')),ch=>ch.charCodeAt(0));
// untrusted input: anything malformed, unsigned, for another phone or expired is rejected with a reason
async function readLicense(code,anyDevice){   // anyDevice: a family member checks the founder's code, bound to the founder's phone
  const m=/^S1\.([A-Za-z0-9_-]+)\.([A-Za-z0-9_-]+)$/.exec(String(code||'').replace(/\s+/g,''));if(!m)throw 'bad';
  let payload,sig;try{payload=b64d(m[1]);sig=b64d(m[2])}catch(e){throw 'bad'}
  const key=await crypto.subtle.importKey('jwk',LIC_KEY,{name:'ECDSA',namedCurve:'P-256'},false,['verify']);
  if(!await crypto.subtle.verify({name:'ECDSA',hash:'SHA-256'},key,sig,payload))throw 'bad';
  const [v,plan,exp,dev]=new TextDecoder().decode(payload).split('|');
  if(v!=='1'||!['life','plus','fam'].includes(plan))throw 'bad';
  if(!anyDevice&&dev!==(await deviceCode()).replace('-',''))throw 'device';
  if(+exp&&+exp<+localDay().replace(/-/g,''))throw 'expired';
  return {plan:PRO(plan),exp:+exp};
}
const expText=e=>e?t('act.until',fDate(new Date(+String(e).slice(0,4),+String(e).slice(4,6)-1,+String(e).slice(6)),{day:'numeric',month:'long',year:'numeric'})):t('act.forever');
// the plan always follows a valid code; a hand-edited save or an expired code falls back to free
async function checkLicense(){
  const st=REAL||S;let plan='free';if(st.lic){try{plan=(await readLicense(st.lic)).plan}catch(e){}}
  // a member the founder has listed (max 5) gets the family plan through the founder's valid Family code
  if(plan!=='fam'&&st.fam&&st.fam.ok&&st.fam.own!==st.fam.me&&st.fam.lic){try{if((await readLicense(st.fam.lic,true)).plan==='fam')plan='fam'}catch(e){}}
  if(st.plan!==plan||S.plan!==plan){st.plan=plan;S.plan=plan;save();render()}
}
const TERM_ICON={life:'♾️',fam:'👥'};   // a single-glyph icon: the ZWJ family emoji overlapped the text on some fonts
const TERM=k=>t(k==='fam'?'fam.yearly':'plans.once');
async function openActivate(want){   // want: the plan card the user tapped ('life'|'fam'); otherwise both plans are offered
  const d=$('#pw'),dev=await deviceCode(),st=REAL||S;let cur='';
  if($('#set').open){$('#set').close();d.close=function(){delete d.close;HTMLDialogElement.prototype.close.call(d);openSettings()}}   // opened from Settings: no stale "current plan" sheet behind the dialog, and closing returns to a fresh Settings
  if(st.lic){try{const L=await readLicense(st.lic);cur=t('act.current',t('plan.'+L.plan),expText(L.exp))}catch(e){}}
  d.innerHTML=`<div class="pw-top"><button class="x" data-act="close" aria-label="${esc(t('close'))}">✕</button><span class="pill">${t('act.pill')}</span><h3>${t(STORE?'act.hStore':'act.h')}</h3><p class="op" style="position:relative">${t(STORE?'act.infoStore':'act.info')}</p>
    ${SUPPORT_WA&&!STORE?`<div class="wa-plans"><b>${t('act.waBtn')}</b>${(['life','fam'].includes(want)?[want]:['life','fam']).map(k=>`<a class="btn lime sm wa-btn" target="_blank" rel="noopener" href="https://wa.me/${SUPPORT_WA.replace(/\D/g,'')}?text=${encodeURIComponent(t('act.waMsg',t('plan.'+k),priceTxt(k)+DOT()+TERM(k),dev))}"><b>💬 ${t('plan.'+k)}${DOT()}${esc(priceTxt(k))}</b><small><i aria-hidden="true">${TERM_ICON[k]}</i>${TERM(k)}</small></a>`).join('')}</div>`:''}</div>
  <div class="pw-body">${cur?`<div class="kv"><b>${cur}</b></div>`:''}
    <div class="kv"><span>${t('act.dev')}</span><span style="display:flex;gap:8px;align-items:center"><b class="devc" dir="ltr">${dev}</b><button class="btn ghost sm" data-act="copy-dev">${t('act.copy')}</button></span></div>
    <form id="actf" class="form" style="display:grid;gap:8px"><label class="lbl" for="act-code">${t('act.code')}</label><textarea id="act-code" name="code" rows="3" dir="ltr" placeholder="S1.…" required autocomplete="off" spellcheck="false"></textarea><p id="act-err" class="act-err" role="alert"></p><button class="btn">${t('act.go')}</button></form>
    ${STORE?'':`<small class="mut" style="text-align:center">${t('pw.foot')}</small>`}</div>`;
  if(!d.open)d.showModal();
}

/* ---------- i18n helpers ---------- */
const D=()=>I18N[S.lang]||I18N.en;
// digits typed into the translations ("من 100", "7 أيام", "مثلاً 5000") follow the interface's digits, like every number the app formats
function tDigits(s){try{const g=[...NF({useGrouping:false}).format(1234567890)];return g[9]==='0'?s:s.replace(/\{\d\}|\d/g,m=>m.length>1?m:g[(+m+9)%10])}catch(e){return s}}
function t(k,...a){let s=D()[k];if(s==null&&I18N.en)s=I18N.en[k];if(s==null)return k;if(typeof s!=='string')return s;s=tDigits(s);return a.length?s.replace(/\{(\d)\}(\.?)/g,(_,i,p)=>{const v=a[i]!=null?String(a[i]):'';return v+(p&&/\.(?:[\u200e\u200f]|<\/[a-z]+>)*$/.test(v)?'':p)}):s}   // no "د.ع.." when the symbol already ends in a period
// numbers as each country writes them (Iraq: ٧١٬٧٥٠), unless the user picked Arabic-Indic or Western digits
const loc=()=>`${S.lang}-${S.country}`+(S.digits==='arab'||S.digits==='latn'?`-u-nu-${S.digits}`:'');
const isRtl=()=>D().dir==='rtl';
const NFC={};
function NF(o){const k=loc()+JSON.stringify(o||{});if(!NFC[k]){const o2=o&&o.currencyDisplay?Object.assign({},o,{currencyDisplay:'symbol'}):o;   // narrowSymbol needs Chrome 77
  for(const [l,x] of [[loc(),o],[loc(),o2],['en',o2]]){try{NFC[k]=new Intl.NumberFormat(l,x);break}catch(e){}}}return NFC[k]}
const N=(n,o)=>NF(o).format(n);
// "·" next to Arabic-Indic digits reads as the zero "٠" ("· ٠ الراتب", nadia, run 48545204055): use a bullet there
const DOT=()=>N(0)==='0'?' · ':' • ';
const PCT=x=>N(x,{style:'percent',maximumFractionDigits:0});
function P(k,n){const f=t(k);if(typeof f==='string')return f.replace('{n}',N(n));let c='other';try{c=new Intl.PluralRules(loc()).select(n)}catch(e){}return (f[c]!=null?f[c]:f.other).replace('{n}',N(n))}
const days=n=>P('u.day',n), months=n=>P('u.month',n);
const nm=x=>typeof x==='string'&&x[0]==='@'?t('nm.'+x.slice(1)):x;   // default demo names are translation keys
const isMe=x=>x==='@me'||x==='أنت';
// dates in numbers (8/12/2026), not month names, as the user asked; the weekday stays a word. A month shown on its own
// gets a short year, since "1" alone would mean nothing.
// Sorani is missing from the WebView's date data (English day names): fall back to Arabic script
// CLDR has no English for many countries (en-IQ, en-SA, en-EG…) and falls back to US month/day: use British order there
const EN_MDY=['US','PR','GU','AS','VI','UM','MP','MH','FM','PW','PH'],ENO={};
const enUS=k=>k in ENO?ENO[k]:ENO[k]=!EN_MDY.includes(k)&&/^0?1\D+0?2\b/.test(new Date(2020,0,2).toLocaleDateString('en-'+k,{month:'numeric',day:'numeric'}));
const dloc=()=>S.lang==='ckb'?[loc(),loc().replace(/^ckb/,'ar')]:S.lang==='en'&&enUS(S.country)?loc().replace(/^en-[A-Z]+/,'en-GB'):loc();
// the Arabic fallback above prints Arabic day names and AM/PM: put the Sorani words back
const CKB_DAY={'الأحد':'یەکشەممە','الاثنين':'دووشەممە','الثلاثاء':'سێشەممە','الأربعاء':'چوارشەممە','الخميس':'پێنجشەممە','الجمعة':'هەینی','السبت':'شەممە'};
const ckbW=s=>S.lang==='ckb'?s.replace(/الأحد|الاثنين|الثلاثاء|الأربعاء|الخميس|الجمعة|السبت/g,x=>CKB_DAY[x]).replace(/ص$/,'پ.ن').replace(/م$/,'د.ن'):s;
const fDate=(d,o={})=>{o={...o};if(o.month==='long'||o.month==='short'){o.month='numeric';if(!o.day&&!o.year)o.year='2-digit'}return ckbW(new Date(d).toLocaleDateString(dloc(),o))};
const fTime=d=>ckbW(new Date(d).toLocaleTimeString(dloc(),{hour:'numeric',minute:'2-digit'}));
// the full Sorani names are too wide for the week chart's seven columns: short forms there
const CKB_SHORT=['یەک','دوو','سێ','چوار','پێنج','هەینی','شەممە'];
const dow=(i,w='long')=>S.lang==='ckb'&&w!=='long'?(w==='short'?CKB_SHORT[i]:CKB_SHORT[i][0]):ckbW(new Intl.DateTimeFormat(dloc(),{weekday:w}).format(new Date(2024,0,7+i)));   // 7 Jan 2024 was a Sunday
// Firefox takes minor units from ISO 4217 (dinar 3, rial 2…), Chrome and Safari from CLDR (0): use CLDR everywhere,
// or the dinar keypad shows a decimal point instead of 000 and conversions keep fils (Firefox 137, 11 Dec 2026)
const CUR0='AFN ALL COP HUF IDR IQD IRR KPW LAK LBP MGA MMK PKR RSD SOS SYP YER'.split(' ');
const curFd=c=>CUR0.includes(c)?0:NF({style:'currency',currency:c}).resolvedOptions().maximumFractionDigits;
const fd=()=>curFd(S.cur);
// IQD's smallest note is 250; other currencies round to their minor unit and drop it on large amounts
const rnd=n=>{n=Math.abs(n);if(S.cur==='IQD')return n>=1000?Math.round(n/250)*250:Math.round(n);const d=n>=1000?0:fd();return Math.round(n*10**d)/10**d};
// some locales spell foreign symbols in Latin letters (e.g. ar → "US$"); prefer the plain narrow symbol ("$") when one exists
const symFix=(sym,cur)=>{if(!/[A-Z]{2}/.test(sym))return sym;let e;try{e=(new Intl.NumberFormat('en',{style:'currency',currency:cur,currencyDisplay:'narrowSymbol'}).formatToParts(1).find(p=>p.type==='currency')||{}).value||sym}catch(_){return sym}return /[A-Z]{2}/.test(e)?sym:e};
// privacy eye: while S.hide is on, every amount becomes a frosted placeholder (a fixed fake number, so length leaks nothing); the add sheet lifts it so you see what you type
let showAmounts=0;
const hidden=()=>S.hide&&!showAmounts;
const VEIL=()=>`<span class="veil" role="img" aria-label="${esc(t('eye.hidden'))}"><span aria-hidden="true">${esc(N(88888))}</span></span>`;
function money(n,cur=S.cur,v=rnd(n)){
  if(hidden())return `<bdi class="money">${VEIL()}&nbsp;<span class="cur">${esc(cur===S.cur?symFix(curSym(),S.cur):'$')}</span></bdi>`;
  const f=cur===S.cur?fd():2,o={style:'currency',currency:cur,currencyDisplay:'narrowSymbol',minimumFractionDigits:v%1?f:0,maximumFractionDigits:f};
  // a real negative balance in RTL: the browser's mark lands on the digits' right ("after" them, as users read it):
  // format it unsigned and put "-" against the digits on their left, isolated LTR like a calculator, the currency staying put
  const neg=n<0&&v>0&&isRtl(),P=NF(o).formatToParts(n<0&&!neg?-v:v),
    isNum=p=>/^(integer|group|decimal|fraction)$/.test(p.type),a=P.findIndex(isNum),b=P.map(isNum).lastIndexOf(true);
  return `<bdi class="money">${P.map((p,i)=>(neg&&i===a?'<bdi dir="ltr" class="neg">-':'')+(p.type==='currency'?`<span class="cur">${esc(symFix(p.value,cur))}</span>`:esc(p.value).replace(/ /g,'&nbsp;'))+(neg&&i===b?'</bdi>':'')).join('')}</bdi>`;
}
const M=n=>money(n);
const MU=n=>money(n,'USD',Math.abs(n)>=100?Math.round(Math.abs(n)):Math.round(Math.abs(n)*100)/100);
const curSym=()=>(NF({style:'currency',currency:S.cur,currencyDisplay:'narrowSymbol'}).formatToParts(1).find(p=>p.type==='currency')||{value:S.cur}).value;
const curSymFixed=()=>symFix(curSym(),S.cur);
const C=n=>hidden()?VEIL():esc(N(n,{notation:'compact',maximumSignificantDigits:3}));
// compact amount for narrow cells: the number on one line, its scale word ("مليون", "K", "lakh") smaller beneath
// Chrome < 77 (Android 10 WebView) ignores notation:'compact' and printed "182,000" in a 40px day cell, broken mid-number (ali, run 48545204055)
const CHx=n=>{const a=Math.abs(n),[d,u]=a>=1e6?[1e6,'M']:a>=1e3?[1e3,'K']:[1,''];return N(n/d,{maximumSignificantDigits:3})+(u&&`<small class="cw">${u}</small>`)};
const CH=n=>hidden()?VEIL():NF({notation:'compact'}).resolvedOptions().notation!=='compact'?CHx(n):NF({notation:'compact',maximumSignificantDigits:3}).formatToParts(n).map(p=>p.type==='compact'?`<small class="cw">${esc(p.value)}</small>`:p.type==='literal'?'':`<span>${esc(p.value)}</span>`).join('');
const K=()=>S.usd/1520;
const kz=x=>S.cur==='IQD'?x:x*K();
// plain-text price for the WhatsApp message (M() returns HTML and hides amounts when the eye toggle is on)
const priceTxt=k=>NF({style:'currency',currency:S.cur,currencyDisplay:'narrowSymbol',maximumFractionDigits:fd()}).formatToParts(PR(k)).map(p=>p.type==='currency'?symFix(p.value,S.cur):p.value).join('');
const PR=k=>{if(S.cur==='IQD')return PRICES_IQD[k];const x=PRICES_USD[k]*(S.cur==='USD'?1:S.usd);return fd()>0&&x<100?Math.max(.99,Math.ceil(x)-.01):nice(x)};
const DEP=()=>S.cur==='IQD'?50000:nice(kz(50000));

/* ---------- constants ---------- */
let INCOME=4000000, SAVE_TARGET=300000, OPEN=1250000;
const CATS={
  income:{e:'💰',c:'#1E9E66'}, coffee:{e:'☕',c:'#A9713B'}, food:{e:'🍜',c:'#FF6A3D'}, grocery:{e:'🛒',c:'#E89B23'}, transport:{e:'🚕',c:'#3F8FE0'},
  shopping:{e:'🛍️',c:'#E0559B'}, fun:{e:'🎬',c:'#8A6CF0'}, health:{e:'💊',c:'#2EA897'}, bills:{e:'📄',c:'#7D7889'}, subs:{e:'🔁',c:'#5B4BDB'},
  debt:{e:'🏦',c:'#B5523B'}, gen:{e:'⚡',c:'#D9A400'}, save:{e:'🏺',c:'#1E9E66'}, other:{e:'✳️',c:'#9A95A8'}};
const cn=k=>t('cat.'+k);
const SPEND_CATS=['food','coffee','grocery','transport','shopping','gen','bills','fun','health','subs','other'];
const SUBS=[{k:'netflix',m:'@sub.tv',day:7,a:21000,old:18000},{k:'spotify',m:'@sub.music',day:15,a:14000},{k:'gym',m:'@sub.gym',day:20,a:50000},{k:'icloud',m:'@sub.cloud',day:22,a:4000},{k:'med',m:'@sub.med',day:25,a:17000}];
// shortcut: "days since last use" is simulated; a real version reads it from linked accounts / screen time
const UNUSED={gym:52,med:74};
const WX=[{e:'☀️',k:'sun',min:1.6},{e:'⛅',k:'part',min:1.15},{e:'🌧️',k:'rain',min:.9},{e:'⛈️',k:'storm',min:-Infinity}];
function rng(seed){return()=>{seed=seed+0x6D2B79F5|0;let t=Math.imul(seed^seed>>>15,1|seed);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
const IC={home:'<path d="M3 11l9-7 9 7v9a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z"/>',list:'<path d="M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01"/>',spark:'<path d="M12 3l2.2 5.8L20 11l-5.8 2.2L12 19l-2.2-5.8L4 11l5.8-2.2z"/>',target:'<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1"/>',sliders:'<path d="M4 21v-7M4 10V3M12 21v-9M12 8V3M20 21v-5M20 12V3M1 14h6M9 8h6M17 16h6"/>',crown:'<path d="M3 7l4 4 5-7 5 7 4-4-2 12H5z"/>',eye:'<path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',eyeoff:'<path d="M3 3l18 18M10.6 5.1A10.8 10.8 0 0 1 12 5c6.4 0 10 7 10 7a17.6 17.6 0 0 1-3.2 4.2M6.6 6.6C3.9 8.4 2 12 2 12s3.6 7 10 7a9.7 9.7 0 0 0 5.4-1.6M9.9 9.9a3 3 0 0 0 4.2 4.2"/>',grid:'<rect x="3" y="3" width="7" height="7" rx="2"/><rect x="14" y="3" width="7" height="7" rx="2"/><rect x="3" y="14" width="7" height="7" rx="2"/><rect x="14" y="14" width="7" height="7" rx="2"/>',users:'<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20a6.5 6.5 0 0 1 13 0"/><circle cx="17" cy="9" r="2.5"/><path d="M16 14.2a5 5 0 0 1 5.5 5.8"/>'};
const icon=(k,s=20)=>`<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${IC[k]}</svg>`;
const VIEWS=[['home','home'],['tx','list'],['circle','users'],['ai','spark'],['plan','target'],['sim','sliders'],['plus','crown']];
const arrow=()=>isRtl()?'←':'→';

/* ---------- demo data: 92 days, seeded per calendar day so it is stable ---------- */
const payDay=()=>isReal()&&S.profile?Math.min(28,Math.max(1,(S.profile.payday|0)||1)):1;
// money the user told us about at onboarding (and debts they added): it repeats on its day every month
function fixedPlan(){
  const p=S.profile||{},pd=payDay(),L=[];
  if(p.salary>0)L.push({day:pd,a:p.salary,cat:'income',m:t('tx.salary')});
  if(p.rent>0)L.push({day:pd,a:-p.rent,cat:'bills',m:t('tx.rent')});
  if(p.amps>0&&p.ampPrice>0)L.push({day:pd,a:-p.amps*p.ampPrice,cat:'gen',m:t('tx.gen')});
  // from: when the debt was added or last changed; instalments before it are already written into S.added (freezeDebt)
  S.debts.forEach((x,i)=>{if(x.min>0)L.push({day:Math.min(28,Math.max(1,(x.day|0)||pd)),a:-x.min,cat:'debt',m:nm(x.n),di:i,from:x.from||0})});
  return L;
}
// real mode: no invented spending — only the scheduled items above, from the day after onboarding
function generateReal(){
  const tx=[],p=S.profile;if(!p)return tx;
  const now=Date.now(),start=new Date(p.t0);start.setHours(0,0,0,0);start.setDate(start.getDate()+1);
  const plan=fixedPlan();
  for(const d=new Date(start);d.getTime()<=now;d.setDate(d.getDate()+1))
    for(const f of plan)if(d.getDate()===f.day){const tt=new Date(d);tt.setHours(9,0,0,0);if(tt.getTime()<=now&&tt.getTime()>(f.from||0))tx.push({id:'s'+tt.getTime()+f.cat+Math.round(Math.abs(f.a)*100),t:tt.getTime(),a:f.a,cat:f.cat,m:f.m,auto:1,...(f.di!=null?{di:f.di}:{})})}
  return tx;
}
function generate(){
  if(isReal())return generateReal();
  const tx=[], now=Date.now(), start=new Date(); start.setHours(0,0,0,0); start.setDate(start.getDate()-92);
  // day-to-day spending scales with the user's salary; rent and generator come from onboarding when given
  const p=S.profile, sc=INCOME/kz(4e6), rent=p?p.rent:kz(1e6), gen=p?p.amps*p.ampPrice:(GEN_COUNTRIES.includes(S.country)?kz(70000):0);
  const f=fd(), q=x=>S.cur==='IQD'?Math.max(250,Math.round(x/250)*250):Math.max(10**-f,Math.round(x*10**f)/10**f);
  const mer=k=>{const L=t('mer.'+k);return Array.isArray(L)?L:[String(L)]};
  for(const d=new Date(start);d.getTime()<=now;d.setDate(d.getDate()+1)){
    const r=rng(d.getFullYear()*1000+d.getMonth()*40+d.getDate()), pick=a=>a[Math.floor(r()*a.length)];
    const amt=(a,b)=>q(kz(a+r()*(b-a))*sc), dom=d.getDate(), wk=d.getDay()===4||d.getDay()===5;
    // id depends on time+category+amount (not on the language) so notes in S.meta survive switching languages
    const add=(h,a,cat,m,sk)=>{const t=new Date(d);t.setHours(h,Math.floor(r()*60));if(t.getTime()<=now)tx.push({id:'g'+t.getTime()+cat+Math.round(Math.abs(a)*100),t:t.getTime(),a,cat,m,sk})};
    if(dom===1)add(9,INCOME,'income',t('tx.salary'));
    if(dom===2&&gen>0)add(10,-gen,'gen',t('tx.gen'));
    if(dom===3&&rent>0)add(10,-rent,'bills',t('tx.rent'));
    if(dom===5)S.debts.forEach(x=>add(11,-x.min,'debt',nm(x.n)));
    if(dom===10)add(12,-amt(68000,91000),'bills',t('tx.elec'));
    if(dom===12)add(12,-q(kz(45000)),'bills',t('tx.net'));
    SUBS.forEach(s=>{if(dom===s.day&&!S.cancelled.includes(s.k))add(8,-q(kz(s.old&&now-d>45*DAY?s.old:s.a)),'subs',nm(s.m),s.k)});
    if(r()<.7)add(7+Math.floor(r()*3),-amt(4000,8500),'coffee',pick(mer('coffee')));
    if(r()<(wk?.75:.45))add(12+Math.floor(r()*9),-amt(wk?15000:10000,wk?72000:36000),'food',pick(mer('food')));
    if(r()<.22)add(17+Math.floor(r()*4),-amt(29000,124000),'grocery',pick(mer('grocery')));
    if(r()<.4)add(8+Math.floor(r()*11),-amt(5000,21000),'transport',pick(mer('transport')));
    if(r()<(wk?.2:.07))add(15+Math.floor(r()*6),-amt(23000,143000),'shopping',pick(mer('shopping')));
    if(r()<.07){const sh=r()<.6;add(pick([22,23,0,1]),-amt(sh?45000:23000,sh?208000:58000),sh?'shopping':'food',pick(mer(sh?'online':'delivery')))}
    if(r()<.1)add(18+Math.floor(r()*4),-amt(13000,58000),'fun',pick(mer('fun')));
    if(r()<.05)add(16,-amt(10000,78000),'health',pick(mer('health')));
  }
  return tx;
}

/* ---------- smart engine ---------- */
function recurring(tx){
  // in demo mode hand-entered rows are excluded so a test entry can't pose as a bill; in real mode they are the history
  const g={};tx.filter(t=>t.a<0&&(!t.u||isReal())).forEach(t=>(g[t.m]=g[t.m]||[]).push(t));
  const out=[];
  for(const m in g){
    const L=g[m].slice().sort((a,b)=>a.t-b.t);if(L.length<2)continue;
    const gaps=L.slice(1).map((t,i)=>(t.t-L[i].t)/DAY), am=L.map(t=>-t.a), mean=avg(am);
    if(gaps.every(x=>x>=26&&x<=35)&&sd(am)/mean<.2){
      const last=L.at(-1),prev=L.at(-2);
      out.push({m,sk:last.sk,cat:last.cat,amt:-last.a,avg:mean,day:new Date(last.t).getDate(),rise:prev.a-last.a,unused:UNUSED[last.sk]||0});
    }
  }
  return out.sort((a,b)=>b.amt-a.amt);
}
function payoff(debts,extra,order,roll=true){
  const ds=debts.map(d=>({...d,done:0}));let m=0,int=0;
  while(ds.some(d=>d.b>.005)&&m<600){
    m++;let pool=extra;
    for(const d of ds){
      if(d.b<=.005){if(roll)pool+=d.min;continue}
      const i=d.b*d.r/1200;int+=i;d.b+=i;
      const p=Math.min(d.min,d.b);d.b-=p;if(roll)pool+=d.min-p;
      if(d.b<=.005&&!d.done)d.done=m;
    }
    if(order)for(const d of ds.filter(d=>d.b>.005).sort(order)){const p=Math.min(pool,d.b);d.b-=p;pool-=p;if(d.b<=.005&&!d.done)d.done=m}
  }
  return {m,int,seq:ds.slice().sort((a,b)=>a.done-b.done)};
}
const SNOW=(a,b)=>a.b-b.b, AVAL=(a,b)=>b.r-a.r;

let TX=[],A={};
function analyze(){
  const now=new Date(),Y=now.getFullYear(),Mo=now.getMonth(),today=now.getDate(),dim=new Date(Y,Mo+1,0).getDate();
  const t0=new Date(Y,Mo,1).getTime(), dayStart=new Date(Y,Mo,today).getTime();
  const bal=OPEN+sum(TX.map(t=>t.a));
  const rec=recurring(TX);
  // real mode: bills the user declared count as fixed from day one, before two months of history can reveal them
  if(isReal()){const have=new Set(rec.map(x=>x.m));fixedPlan().filter(f=>f.a<0&&!have.has(f.m)).forEach(f=>rec.push({m:f.m,cat:f.cat,amt:-f.a,avg:-f.a,day:f.day,rise:0,unused:0}))}
  const recSet=new Set(rec.map(x=>x.m));
  // savings transfers and circle shares are money kept, not spent
  const vars=TX.filter(t=>t.a<0&&!recSet.has(t.m)&&t.cat!=='save');
  const spentIn=(a,b,L=vars)=>L.filter(t=>t.t>=a&&t.t<b).reduce((s,t)=>s-t.a,0);
  // daily variable spend over the last 28 full days; EWMA so recent behaviour weighs more
  const daily=Array.from({length:28},(_,i)=>{const s=dayStart-(28-i)*DAY;return spentIn(s,s+DAY)});
  let rate=avg(daily.slice(0,7));daily.forEach(v=>rate=.12*v+.88*rate);
  const spentToday=spentIn(dayStart,Infinity);
  const billsOn=d=>rec.filter(x=>x.day===d.getDate());
  // payday may be any day of the month: everything below counts to the NEXT payday, not to month end
  const PD=payDay(), dOnly=d=>new Date(d.getFullYear(),d.getMonth(),d.getDate());
  const nextPay=d=>{const x=new Date(d.getFullYear(),d.getMonth(),PD);return x>dOnly(d)?x:new Date(d.getFullYear(),d.getMonth()+1,PD)};
  const occ=(day,d)=>{const x=new Date(d.getFullYear(),d.getMonth(),day);return x>dOnly(d)?x:new Date(d.getFullYear(),d.getMonth()+1,day)};
  const fixedTo=d=>{const np=nextPay(d);return sum(rec.filter(x=>occ(x.day,d)<np).map(x=>x.avg))};
  const toPay=Math.max(1,Math.round((nextPay(now)-dOnly(now))/DAY));
  const fixedLeft=fixedTo(now);
  // under a week of real history: assume the user spends their safe amount rather than nothing
  if(isReal()&&S.profile&&Date.now()-S.profile.t0<7*DAY)rate=Math.max(rate,(bal+spentToday-fixedLeft-SAVE_TARGET)/toPay,0);
  function project(n){
    let b=bal-Math.max(0,rate-spentToday);const out=[];
    for(let k=1;k<=n;k++){const d=new Date(Y,Mo,today+k),bl=billsOn(d);b+=(d.getDate()===PD?INCOME:0)-sum(bl.map(x=>x.avg))-rate;out.push({d,b,bl})}
    return out;
  }
  const safe=(bal+spentToday-fixedLeft-SAVE_TARGET)/toPay, left=safe-spentToday, tomorrow=(bal-fixedLeft-SAVE_TARGET)/Math.max(1,toPay-1);
  const proj=project(dim-today), toPayProj=project(toPay-1), endBal=toPayProj.length?toPayProj.at(-1).b:bal, runOut=toPayProj.find(p=>p.b<0);
  const wx=[{d:now,b:bal,bl:billsOn(now).filter(x=>!TX.some(t=>t.m===x.m&&t.t>=dayStart))},...project(6)].map(p=>{
    const days=Math.max(1,Math.round((nextPay(p.d)-dOnly(p.d))/DAY));
    const need=rate*days+fixedTo(p.d),ratio=p.b/Math.max(1,need);
    return {...p,ratio,w:WX.find(w=>ratio>=w.min)};
  });
  const monthTx=TX.filter(t=>t.t>=t0),startBal=bal-sum(monthTx.map(t=>t.a));
  const actual=Array.from({length:today},(_,i)=>({day:i+1,b:startBal+sum(monthTx.filter(t=>t.t<new Date(Y,Mo,i+2).getTime()).map(t=>t.a))}));
  // refunds (t.r) reduce their category's spend; income and savings are excluded
  const catSum=(a,b,L=TX)=>{const o={};L.forEach(t=>{if((t.a<0||t.r)&&t.cat!=='income'&&t.cat!=='save'&&t.t>=a&&t.t<b)o[t.cat]=(o[t.cat]||0)-t.a});for(const k in o)if(o[k]<=0)delete o[k];return o};
  const cm=catSum(t0,Infinity), cl=catSum(new Date(Y,Mo-1,1).getTime(),new Date(Y,Mo-1,Math.min(today,new Date(Y,Mo,0).getDate())+1).getTime());   // "same point last month", capped at its last day (31 Mar → 28 Feb, not 3 Mar)
  const now90=now-90*DAY, var90=catSum(now90,Infinity,vars);Object.keys(var90).forEach(k=>var90[k]/=3);
  // impulse detection: z-score inside category, or late-night discretionary
  const by={};vars.forEach(t=>(by[t.cat]=by[t.cat]||[]).push(-t.a));
  const ms={};for(const c in by)ms[c]={m:avg(by[c]),s:sd(by[c])||1};
  const imp=new Set(),impList=[];
  vars.forEach(t=>{const h=new Date(t.t).getHours(),late=h>=22||h<3,z=(-t.a-ms[t.cat].m)/ms[t.cat].s;
    if((late&&['shopping','food','fun'].includes(t.cat))||(z>2&&t.cat!=='grocery')){imp.add(t.id);if(t.t>now-30*DAY)impList.push({...t,late})}});
  const impSum=sum(impList.map(t=>-t.a)), var30=spentIn(now-30*DAY,Infinity), lateShare=impSum?sum(impList.filter(t=>t.late).map(t=>-t.a))/impSum:0;
  const wkd=Array(7).fill(0);vars.filter(t=>t.t>now-56*DAY).forEach(t=>wkd[new Date(t.t).getDay()]-=t.a/8);
  const wkAvg=avg(wkd)||1,wkTop=wkd.indexOf(Math.max(...wkd)),wkPct=Math.round((wkd[wkTop]/wkAvg-1)*100);
  const out90=sum(TX.filter(t=>t.a<0&&t.cat!=='save'&&t.t>now90).map(t=>-t.a))/3||1, in90=sum(TX.filter(t=>t.cat==='income'&&t.t>now90).map(t=>t.a))/3||INCOME;
  const saveRate=(in90-out90)/in90, efM=S.goals[0]?S.goals[0].saved/out90:0, dti=sum(S.debts.map(d=>d.min))/in90, cv=sd(daily)/(avg(daily)||1), impShare=var30?impSum/var30:0;
  const parts=[
    {k:'save',v:clamp(saveRate/.2)*30,max:30,t:PCT(saveRate)},
    {k:'ef',v:clamp(efM/3)*25,max:25,t:months(+efM.toFixed(1))},
    {k:'debt',v:clamp(1-(dti-.1)/.3)*20,max:20,t:t('pulse.ofIncome',PCT(dti))},
    {k:'stab',v:clamp(1-(cv-.5))*15,max:15,t:t(cv<.8?'pulse.steady':'pulse.volatile')},
    {k:'imp',v:clamp(1-impShare/.25)*10,max:10,t:PCT(impShare)}];
  const score=Math.round(sum(parts.map(p=>p.v)));
  const base=payoff(S.debts,0,null,false),snow=payoff(S.debts,S.extra,SNOW),aval=payoff(S.debts,S.extra,AVAL);
  // home (palmDays): one brick for every logged day (last 60) that stayed within the safe amount; it never shrinks as punishment
  const d60=Array.from({length:60},(_,i)=>{const s=dayStart-(60-i)*DAY;return {n:TX.some(t=>t.t>=s&&t.t<s+DAY&&t.a<0),v:spentIn(s,s+DAY)}});
  const lim=Math.max(safe,rate*.9), palmDays=d60.filter(x=>x.n&&x.v<=lim).length, loggedYesterday=d60[59].n;
  // streak: consecutive logged days within the safe amount, ending yesterday (plus today once logged) — a day with nothing logged breaks it
  let streak=spentToday>0&&spentToday<=lim?1:0;for(let i=59;i>=0&&d60[i].n&&d60[i].v<=lim;i--)streak++;
  const unusedSubs=rec.filter(x=>x.unused>30), rises=rec.filter(x=>x.cat==='subs'&&x.rise>kz(650));
  const value={unused:sum(unusedSubs.map(x=>x.amt)),imp:impSum*.25,debt:(base.int-aval.int)/Math.max(1,base.m),rise:sum(rises.map(x=>x.rise))};
  value.total=value.unused+value.imp+value.debt+value.rise;
  const coffeeM=var90.coffee||0;
  A={now,Y,Mo,today,dim,bal,rec,recSet,rate,spentToday,toPay,fixedLeft,safe,left,tomorrow,proj,endBal,runOut,wx,actual,cm,cl,var90,imp,impList,impSum,lateShare,wkd,wkTop,wkPct,parts,score,base,snow,aval,streak,palmDays,loggedYesterday,unusedSubs,rises,value,coffeeM,in90,out90,saveRate};
  A.coach=coach();
}

function coach(){
  const a=A,L=[],day=d=>fDate(d,{day:'numeric',month:'long'});
  if(a.runOut)L.push({c:'var(--coral)',e:'⛈️',h:t('co.runout.h',day(a.runOut.d)),p:t('co.runout.p',M(-a.endBal/Math.max(1,a.toPay))),go:'sim',b:t('co.runout.b')});
  else L.push({c:'var(--ok)',e:'🌤️',h:t('co.surplus.h',M(a.endBal)),p:t('co.surplus.p',M(a.rate)),go:'plan',b:t('co.surplus.b')});
  if(a.unusedSubs.length)L.push({c:'var(--coral)',e:'🧟',h:t('co.zombie.h',M(a.value.unused*12)),p:t('co.zombie.p',a.unusedSubs.map(x=>t('co.zombie.item',esc(x.m),days(x.unused))).join(t('sep')),hrs(a.value.unused*12)),go:'ai',b:t('co.zombie.b')});
  if(a.impSum>0)L.push({c:'var(--warn)',e:'🌙',h:t('co.imp.h',M(a.impSum)),p:t('co.imp.p',PCT(a.lateShare)),go:'ai',b:t('co.imp.b')});
  if(a.wkPct>25)L.push({c:'var(--vio)',e:'📅',h:t('co.wk.h',dow(a.wkTop)),p:t('co.wk.p',PCT(a.wkPct/100)),go:'ai',b:t('co.wk.b')});
  const sp=Object.keys(a.cm).filter(k=>!['bills','debt','subs','income','gen'].includes(k)).map(k=>({k,d:a.cm[k]-(a.cl[k]||0),p:(a.cm[k]/(a.cl[k]||1)-1)})).sort((x,y)=>y.d-x.d)[0];
  if(sp&&sp.d>kz(32000)&&sp.p>.25)L.push({c:'var(--warn)',e:'📈',h:t('co.spike.h',cn(sp.k),PCT(sp.p)),p:t('co.spike.p',days(a.today),M(sp.d)),go:'tx',b:t('co.spike.b')});
  if(a.base.int-a.aval.int>kz(65000))L.push({c:'var(--vio)',e:'🏔️',h:t('co.aval.h',M(a.base.int-a.aval.int)),p:t('co.aval.p',months(a.base.m-a.aval.m)),go:'plan',b:t('co.aval.b')});
  if(a.coffeeM>kz(50000)){const fv=a.coffeeM*((1.005**120-1)/.005);L.push({c:'#A9713B',e:'☕',h:t('co.coffee.h',M(fv)),p:t('co.coffee.p',M(a.coffeeM),M(fv/2)),go:'sim',b:t('co.coffee.b')});}
  return L;
}

/* ---------- charts ---------- */
function lineChart(){
  const a=A,W=640,H=230,P=30,proj=a.proj.map(p=>({day:p.d.getDate(),b:p.b})),rtl=isRtl();
  const vals=[...a.actual,...proj].map(p=>p.b);let lo=Math.min(0,...vals),hi=Math.max(...vals);const pad=(hi-lo)*.12||1;lo-=pad;hi+=pad;
  const fx=(d)=>(d-1)/(a.dim-1)*(W-2*P), x=d=>rtl?W-P-fx(d):P+fx(d), y=b=>H-P-(b-lo)/(hi-lo)*(H-2*P);   // time flows with the reading direction
  const path=pts=>pts.map((p,i)=>(i?'L':'M')+x(p.day).toFixed(1)+' '+y(p.b).toFixed(1)).join('');
  const last=a.actual.at(-1), area=path(a.actual)+`L${x(last.day)} ${H-P}L${x(1)} ${H-P}Z`;
  LCP={W,pts:[...a.actual.map(p=>({...p,f:0})),...proj.map(p=>({...p,f:1}))].map(p=>({x:x(p.day),y:y(p.b),day:p.day,b:p.b,f:p.f})),H,P};
  const ticks=[1,8,15,22,a.dim].map(d=>`<text x="${x(d)}" y="${H-8}" text-anchor="middle" font-size="11" fill="var(--mut)">${N(d)}</text>`).join('');
  return `<div class="lc"><svg viewBox="0 0 ${W} ${H}" width="100%" role="img" aria-label="${esc(t('ch.aria'))}">
   <defs><linearGradient id="ga" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="var(--vio)" stop-opacity=".28"/><stop offset="1" stop-color="var(--vio)" stop-opacity="0"/></linearGradient></defs>
   ${lo<0?`<line x1="${P}" x2="${W-P}" y1="${y(0)}" y2="${y(0)}" stroke="var(--coral)" stroke-dasharray="3 4"/><text x="${rtl?P:W-P}" y="${y(0)-6}" text-anchor="${rtl?'start':'end'}" font-size="11" fill="var(--coral)">${esc(t('ch.zero'))}</text>`:''}
   <path d="${area}" fill="url(#ga)"/><path d="${path(a.actual)}" fill="none" stroke="var(--vio)" stroke-width="2.6" stroke-linejoin="round"/>
   ${proj.length?`<path d="${path([last,...proj])}" fill="none" stroke="var(--coral)" stroke-width="2.4" stroke-dasharray="6 6"/>`:''}
   <line x1="${x(last.day)}" x2="${x(last.day)}" y1="${P-10}" y2="${H-P}" stroke="var(--line)"/>
   <circle cx="${x(last.day)}" cy="${y(last.b)}" r="6" fill="var(--vio)" stroke="var(--card)" stroke-width="3"/>
   <text x="${x(last.day)}" y="${P-14}" text-anchor="middle" font-size="11.5" font-weight="600" fill="var(--ink)">${esc(t('ch.today'))}</text>${ticks}
   <g class="lc-h"><line y1="${P-10}" y2="${H-P}" stroke="var(--ink)" stroke-opacity=".35" stroke-dasharray="2 3"/><circle r="6" stroke="var(--card)" stroke-width="3"/></g></svg><div class="lc-tip"></div></div>`;
}
// chart scrubber: follows a finger or the pointer and shows that day's balance (actual or forecast)
let LCP=null;
function lcMove(e){
  const w=e.target.closest&&e.target.closest('.lc');if(!w||!LCP)return;
  const r=w.getBoundingClientRect(),vx=(e.clientX-r.left)/r.width*LCP.W;
  const p=LCP.pts.reduce((m,q)=>Math.abs(q.x-vx)<Math.abs(m.x-vx)?q:m);
  const g=w.querySelector('.lc-h'),tip=w.querySelector('.lc-tip');
  g.querySelector('line').setAttribute('x1',p.x);g.querySelector('line').setAttribute('x2',p.x);
  const cc=g.querySelector('circle');cc.setAttribute('cx',p.x);cc.setAttribute('cy',p.y);cc.setAttribute('fill',p.f?'var(--coral)':'var(--vio)');
  tip.innerHTML=`<small>${esc(fDate(new Date(A.Y,A.Mo,p.day),{weekday:'short',day:'numeric',month:'short'}))}${p.f?DOT()+esc(t('bal.proj')):''}</small><b>${M(p.b)}</b>`;
  tip.style.left=clamp(p.x/LCP.W,.12,.88)*100+'%';w.classList.add('on');
}
document.addEventListener('pointermove',lcMove);document.addEventListener('pointerdown',lcMove);
document.addEventListener('pointerout',e=>{const w=e.target.closest&&e.target.closest('.lc');if(w&&!w.contains(e.relatedTarget))w.classList.remove('on')});
// tap-to-filter ring: a slice (or its legend row) filters the list below; tapping the chosen one, or the centre, shows all again
let lgAll=0;
function donut(items,sel){
  const tot0=sum(items.map(i=>i.v)),tot=tot0||1,R=60,Cc=2*Math.PI*R,cur=items.find(i=>i.k===sel);let acc=0;
  const arcs=items.map((it,j)=>{const l=it.v/tot*Cc,on=it.k===sel,s=`<circle class="arc${cur&&!on?' dim':''}" data-f="${on?'all':it.k}" r="${R}" cx="80" cy="80" fill="none" stroke="${it.c}" stroke-width="${on?28:20}" stroke-dasharray="${Math.max(.5,l-2)} ${Cc}" stroke-dashoffset="${-acc}" transform="rotate(-90 80 80)" style="--d:${j*60}ms"><title>${esc(cn(it.k))}${DOT()}${esc(PCT(it.v/tot))}</title></circle>`;acc+=l;return s}).join('');
  const mid=cur?`<span class="e">${(CATS[cur.k]||CATS.other).e}</span><small>${esc(cn(cur.k))}</small><b>${C(cur.v)}</b><small>${esc(PCT(cur.v/tot))}</small>`
               :`<small>${esc(t('dn.month'))}</small><b>${C(tot0)}</b><small>${esc(curSymFixed())}</small>`;
  return `<div class="dn anim"><svg viewBox="0 0 160 160" role="img" aria-label="${esc(t('dn.aria'))}">${arcs}</svg><button class="dn-c" data-f="all" aria-label="${esc(t('tx.all'))}">${mid}</button></div>`;
}

/* ---------- views ---------- */
const gate=(html,label)=>S.plan==='free'?`<div class="lock"><div class="lock-in" aria-hidden="true">${html}</div><div class="lock-cta"><div><span class="lk">${icon('crown',20)}</span><b>${label}</b><button class="btn" data-pay>${t(STORE?'gate.ctaStore':'gate.cta')}</button></div></div></div>`:html;
const insCard=i=>`<div class="ins" style="--c:${i.c}"><span class="e">${i.e}</span><div><h4>${i.h}</h4><p>${i.p}</p>${i.go?`<button class="btn ghost sm" data-go="${i.go}">${i.b}</button>`:''}</div></div>`;
const hrs=a=>{if(hidden())return VEIL();   // hours of work reveal the amount relative to income: hide them with the eye
  const h=a/(INCOME/WORK_HOURS);return h<1?P('u.min',Math.max(1,Math.round(h*60))):P('u.hr',+h.toFixed(h<10?1:0))};
function row(t_){
  const x=t_,c=CATS[x.cat]||CATS.other, mt=S.meta[x.id]||{};
  return `<button class="tx" data-tx="${esc(x.id)}"><span class="ic" style="--c:${c.c}">${c.e}</span><span class="tx-m"><b>${esc(x.m)}</b><small>${cn(x.cat)}${DOT()}${fTime(x.t)}${x.usd?`${DOT()}${MU(x.usd)}`:''}${A.imp.has(x.id)?` <span class="bd coral">${t('bd.imp')}</span>`:''}${A.recSet.has(x.m)?` <span class="bd vio">${t('bd.rec')}</span>`:''}${x.r?` <span class="bd ok">${t('bd.refund')}</span>`:''}${mt.priv?` <span class="bd warn">🔒 ${t('bd.private')}</span>`:''}${mt.note?` <span title="${esc(t('bd.note'))}">💬</span>`:''}</small></span>
  <span class="tx-a"><b class="${x.a>0?'pos':''}">${x.a>0?'+':''}${M(Math.abs(x.a))}</b>${x.a<0&&x.cat!=='save'?`<small>${t('u.work',hrs(-x.a))}</small>`:''}</span></button>`;
}

function vHome(){
  const a=A,w=a.wx,used=clamp(a.spentToday/Math.max(1,a.safe))*100,next=w.slice(1).find(x=>x.bl.length),shown=a.left<0?Math.max(0,a.tomorrow):a.left;
  const ago=lastBk()?Math.floor((Date.now()-lastBk())/DAY):null;
  const nextTxt=next?(n=>`${DOT()}${t('wx.next',esc(next.bl[0].m),n===1?t('u.tomorrow'):t('u.in',days(n)))}`)(Math.round((next.d-new Date(a.Y,a.Mo,a.today))/DAY)):'';
  return `<div class="grid fade">
  ${isReal()?'':`<section class="s12 notice"><span>👀 ${t('demo.badge')}</span><button class="btn sm" data-act="onboard">${t('ob.start')}</button></section>`}
  ${isReal()&&!S.added.length?`<section class="s12 notice"><span>✍️ ${t('home.empty')}</span><button class="btn sm" data-act="add" aria-label="${esc(t('add.title'))}">+</button></section>`:''}
  ${S.added.length&&(ago===null||ago>=7)?`<section class="s12 notice"><span>💾 ${ago===null?t('bk.never'):t('bk.ago',days(ago))}</span><button class="btn sm" data-act="backup">${t('bk.now')}</button></section>`:''}
  <section class="c hero s8">
    <div class="hero-top"><span class="pill">${t(a.left<0?'safe.tomorrow':'safe.today')}</span><span class="op">${t('safe.meta',M(a.bal),days(a.toPay))}</span></div>
    <div class="big" data-n="${shown}">${M(shown)}</div>
    ${S.cur!=='USD'?`<div class="usd op">≈ ${MU(rnd(shown)/S.usd)}${DOT()}${t('fx.at',N(S.usd)+' '+esc(curSymFixed()))}</div>`:''}
    <p class="hero-sub">${a.left<0?t('safe.over',M(a.safe),M(-a.left)):t(a.fixedLeft>0?'safe.sub':'safe.sub0',M(a.spentToday),M(a.safe),M(a.fixedLeft),M(SAVE_TARGET))}</p>
    <div class="meter" role="progressbar" aria-valuenow="${Math.round(used)}" aria-valuemin="0" aria-valuemax="100" aria-label="${esc(t('safe.meter'))}"><i style="width:${used}%"></i></div>
    <div class="wx-h"><span>${t('wx.title')}</span><span>${t('wx.today',w[0].w.e+' '+t('wx.'+w[0].w.k))}${nextTxt}</span></div>
    <div class="wx" style="position:relative">${w.map((d,i)=>`<button class="wd ${i===wdSel?'today':''} ${S.plan==='free'&&i>2?'lk':''}" ${S.plan==='free'&&i>2?'tabindex="-1" aria-hidden="true"':`data-wd="${i}" aria-pressed="${i===wdSel}"`}><span>${i===0?t('ch.today'):dow(d.d.getDay(),'short')}</span><span class="e" title="${esc(t('wx.'+d.w.k))}">${d.w.e}</span><b>${CH(d.b)}</b><span class="bl">${d.bl.length?esc(d.bl.map(x=>x.m).join(t('sep'))):'&nbsp;'}</span></button>`).join('')}
      ${S.plan==='free'?`<button class="wx-lock" data-pay>🔒 ${t('wx.lock')}</button>`:''}</div>
    ${(d=>`<p class="wd-d" aria-live="polite">${esc(fDate(d.d,{weekday:'long',day:'numeric',month:'long'}))}${DOT()}${d.w.e} ${t('wx.'+d.w.k)}${DOT()}${M(d.b)}${d.bl.length?DOT()+esc(d.bl.map(x=>x.m).join(t('sep'))):''}</p>`)(w[Math.min(wdSel,w.length-1)])}
  </section>
  <section class="c s4 pulse">
    <div class="ch" style="width:100%"><h3>${t('pulse.title')}</h3><span class="bd ${a.score>=70?'ok':a.score>=50?'warn':'coral'}">${t(a.score>=70?'pulse.strong':a.score>=50?'pulse.mid':'pulse.weak')}</span></div>
    <div class="ring"><svg width="170" height="170" viewBox="0 0 170 170"><circle cx="85" cy="85" r="72" fill="none" stroke="var(--card2)" stroke-width="14"/><circle cx="85" cy="85" r="72" fill="none" class="rg" stroke="url(#gp)" stroke-width="14" stroke-linecap="round" stroke-dasharray="${452.4*a.score/100} 453"/><defs><linearGradient id="gp"><stop offset="0" stop-color="var(--coral)"/><stop offset="1" stop-color="var(--vio)"/></linearGradient></defs></svg>
      <div class="v"><b data-n="${a.score}" data-k="n">${N(a.score)}</b><small class="mut">${t('pulse.of100')}</small></div></div>
    <div class="parts">${a.parts.map(p=>`<div class="part"><span>${t('pulse.'+p.k)}</span><span class="mut">${p.t}</span><div class="bar"><i style="width:${p.v/p.max*100}%"></i></div></div>`).join('')}</div>
  </section>
  <section class="c s8">
    <div class="ch"><h3>${t('bal.title')}</h3><div style="display:flex;gap:10px;font-size:12.5px"><span><b style="color:var(--vio)">━</b> ${t('bal.actual')}</span><span><b style="color:var(--coral)">┅</b> ${t('bal.proj')}</span></div></div>
    ${lineChart()}
    <p class="mut" style="font-size:13.5px">${a.runOut?t('bal.runout',fDate(a.runOut.d,{day:'numeric',month:'long'})):t('bal.end',M(a.endBal))}</p>
  </section>
  <section class="c s4"><div class="ch"><h3>${t('coach.title')}</h3><button class="link" data-go="ai">${t('all')} ${arrow()}</button></div>${a.coach.slice(0,2).map(insCard).join('')}<p class="mut fin-note">${t('fin.note')}</p></section>
  <section class="c s8"><div class="ch"><h3>${t('recent.title')}</h3><button class="link" data-go="tx">${t('recent.all')} ${arrow()}</button></div>${TX.slice(0,6).map(row).join('')}</section>
  ${palmCard()}
  </div>`;
}

const HOME=[{min:0,k:'s0'},{min:5,k:'s1'},{min:15,k:'s2'},{min:30,k:'s3'}];
// Sanad Home: the walls rise brick by brick until day 15, the roof tiles in by day 30, then the windows light up.
// A dashed outline shows the house still to come; every goal reached plants a tree beside it. Nothing is ever taken away.
function homeSvg(g,size){
  const X0=26,BW=13.6,BH=6,rows=8,base=120,top=base-rows*BH,cx=60,peak=40,done=Math.min(2,S.goals.filter(x=>x.saved>=x.target).length);
  const bricks=[];for(let r=0;r<rows;r++){const xs=r%2?[0,.5,1.5,2.5,3.5,4.5]:[0,1,2,3,4],ends=[...xs.slice(1),5];
    xs.forEach((x,j)=>bricks.push({x:X0+x*BW,w:(ends[j]-x)*BW,y:base-(r+1)*BH,t:(r+j)%3}))}
  const laid=g>=15?bricks.length:Math.max(5,Math.round(g/15*bricks.length));
  const BC=['#C9773F','#B5652F','#D58A52'];
  let svg=`<ellipse cx="60" cy="125" rx="54" ry="6" fill="var(--card2)" stroke="var(--line)"/>`;
  // the plan: dashed outline of the finished house
  svg+=`<path d="M${X0} ${base}V${top}H${X0+5*BW}V${base}M${X0-6} ${top}L${cx} ${peak}L${X0+5*BW+6} ${top}Z" fill="none" stroke="var(--mut)" stroke-opacity=".45" stroke-width="1" stroke-dasharray="3 3"/>`;
  for(let i=0;i<laid;i++){const b=bricks[i];svg+=`<rect${i===laid-1&&g<15?' class="nbk"':''} x="${(b.x+.5).toFixed(1)}" y="${b.y+.5}" width="${(b.w-1).toFixed(1)}" height="${BH-1}" rx=".8" fill="${BC[b.t]}"/>`}
  if(g>=15){
    const rp=clamp((g-15)/15),tiles=Math.ceil(rp*5),RH=(top-peak)/5,hw=y=>(X0+5*BW+6-cx)*(y-peak)/(top-peak);
    for(let i=0;i<tiles;i++){const y0=top-i*RH,y1=y0-RH;svg+=`<path d="M${(cx-hw(y0)).toFixed(1)} ${y0.toFixed(1)}L${(cx+hw(y0)).toFixed(1)} ${y0.toFixed(1)}L${(cx+hw(y1)).toFixed(1)} ${y1.toFixed(1)}L${(cx-hw(y1)).toFixed(1)} ${y1.toFixed(1)}Z" fill="${i%2?'#B0473A':'#9C3D2E'}" stroke="#7E2F24" stroke-width=".6"/>`}
    const lit=g>=30,win=lit?'#FFD66B':'#2A2433';
    svg+=`<path d="M53 ${base}V103a7 7 0 0 1 14 0V${base}Z" fill="#6B4226"/><circle cx="64" cy="112" r="1" fill="#E8C27A"/>`;
    for(const x of [33,75])svg+=`<rect x="${x}" y="84" width="12" height="11" rx="1.5" fill="${win}" stroke="#F3E9DC" stroke-width="1.2"/><path d="M${x+6} 84V95M${x} 89.5H${x+12}" stroke="#F3E9DC" stroke-width=".9"/>`;
    if(lit)svg+=`<rect x="78" y="44" width="7" height="14" fill="#8C3A2E"/><path class="smk" d="M81 41q3-4 0-8q-3-4 1-8" fill="none" stroke="var(--mut)" stroke-opacity=".5" stroke-width="1.6" stroke-linecap="round"/>`;
  }
  for(let j=0;j<done;j++){const x=j?110:10;svg+=`<rect x="${x-1.2}" y="110" width="2.4" height="12" fill="#7A5230"/><circle cx="${x}" cy="106" r="7" fill="#3E9B5F"/><circle cx="${x-2}" cy="104" r="3" fill="#86CF83" opacity=".7"/>`}
  return `<svg width="${size}" height="${size*1.1}" viewBox="0 0 120 132" role="img" aria-label="${esc(t('palm.aria',days(g)))}">${svg}</svg>`;
}
function palmCard(){
  const g=A.palmDays,st=HOME.findLast(s=>g>=s.min),nx=HOME.find(s=>s.min>g);
  return `<section class="c s4 palm"><div class="ch"><h3>${t('palm.title')}</h3><span class="bd ok">${t('palm.'+st.k)}</span></div>
    <div class="palm-art">${homeSvg(g,140)}</div>
    <p>${t('palm.grown',days(g))}</p>
    ${nx?`<div class="prog"><i style="width:${(g-st.min)/(nx.min-st.min)*100}%"></i></div><small class="mut">${t('palm.next',days(nx.min-g),t('palm.'+nx.k))}</small>`:`<small class="mut">${t('palm.fruit')}</small>`}
    <p class="mut" style="font-size:12.5px;margin-top:8px">${t(A.loggedYesterday?'palm.how':'palm.wait')} ${t('palm.reward',days(A.streak))}</p></section>`;
}

let txFilter='all';
function vTx(){
  const a=A,items=Object.entries(a.cm).map(([k,v])=>({k,v,c:(CATS[k]||CATS.other).c})).sort((x,y)=>y.v-x.v),tot=sum(items.map(i=>i.v))||1;
  const L=TX.filter(x=>txFilter==='all'||(txFilter==='imp'?a.imp.has(x.id):x.cat===txFilter)).slice(0,90);
  // each day in its own framed card: "Today" / "Yesterday" / the weekday, the date in numbers, and that day's spending
  const days=[];L.forEach(x=>{const k=new Date(x.t).toDateString();if(!days.length||days.at(-1).k!==k)days.push({k,t:x.t,L:[]});days.at(-1).L.push(x)});
  const rel=new Intl.RelativeTimeFormat(loc(),{numeric:'auto'}),d0=new Date();d0.setHours(0,0,0,0);
  const html=days.map(d=>{const ago=Math.round((d0-new Date(new Date(d.t).setHours(0,0,0,0)))/DAY),spent=sum(d.L.filter(y=>y.a<0).map(y=>-y.a));
    const name=ago<=1?rel.format(-ago,'day'):fDate(d.t,{weekday:'long'});
    return `<div class="day ${ago===0?'today':''}"><div class="day-h"><b>${esc(name)}</b><small>${fDate(d.t,{day:'numeric',month:'numeric'})}</small>${spent?`<span class="day-t">${M(spent)}</span>`:''}</div>${d.L.map(row).join('')}</div>`}).join('');
  return `<div class="grid fade">
  <section class="c s4 where"><div class="ch"><h3>${t('tx.where')}</h3></div>${donut(items,txFilter)}
    <div class="lgs">${items.filter((i,j)=>lgAll||j<4||i.k===txFilter).map(i=>{const on=i.k===txFilter;return `<button class="lg${on?' on':''}" data-f="${on?'all':i.k}" style="--c:${i.c}" aria-pressed="${on}"><span class="e">${(CATS[i.k]||CATS.other).e}</span><span class="nm">${cn(i.k)}<i style="width:${i.v/tot*100}%"></i></span><span class="v">${M(i.v)}<small>${PCT(i.v/tot)}</small></span></button>`}).join('')}${!lgAll&&items.length>4?`<button class="link lg-more" data-act="lg-all">${t('all')} (${N(items.length-4)})</button>`:''}</div>
    <p class="mut" style="font-size:12.5px;margin:10px 0 0;text-align:center">${t('dn.tap')}</p></section>
  <section class="c s8"><div class="ch"><h3>${t('nav.tx')}</h3><span class="mut" style="font-size:13px">${t('tx.sub')}</span></div>
    <div class="filters"><button class="chip ${txFilter==='all'?'on':''}" data-f="all">${t('tx.all')}</button><button class="chip ${txFilter==='imp'?'on':''}" data-f="imp">🌙 ${t('bd.imp')}</button>${Object.keys(CATS).filter(k=>TX.some(x=>x.cat===k)).map(k=>`<button class="chip ${txFilter===k?'on':''}" data-f="${k}">${CATS[k].e} ${cn(k)}</button>`).join('')}</div>
    ${html||`<p class="mut">${t('tx.none')}</p>`}
    <div class="ins" style="margin-top:16px;--c:var(--lime)"><span class="e">⌨️</span><div><h4>${t('tx.tip.h')}</h4><p>${t('tx.tip.p')}</p></div></div></section>
  </div>`;
}

function vAi(){
  const a=A,subs=a.rec.filter(x=>x.cat==='subs'),mx=Math.max(...a.wkd)||1;
  const free=S.plan==='free',shown=free?a.coach.slice(0,2):a.coach;
  return `<div class="grid fade">
  ${askCard()}
  <section class="c s7"><div class="ch"><h3>${t('ai.coach')}</h3><span class="bd vio">${t('ai.count',N(a.coach.length))}</span></div>
    ${shown.map(insCard).join('')}
    ${free&&a.coach.length>2?gate(a.coach.slice(2,4).map(insCard).join(''),t('ai.hidden',N(a.coach.length-2))):''}</section>
  <section class="c s5"><div class="ch"><h3>${t('ai.subs')}</h3><span class="mut">${t('u.perYear',M(sum(subs.map(s=>s.amt))*12))}</span></div>
    ${subs.map(s=>`<div class="tx"><div class="ic" style="--c:${s.unused?'var(--coral)':'var(--vio)'}">${s.unused?'🧟':'🔁'}</div><div class="tx-m"><b>${esc(s.m)}</b><small>${t('ai.subDay',N(s.day))}${s.unused?` <span class="bd coral">${t('ai.unused',days(s.unused))}</span>`:''}${s.rise>kz(650)?` <span class="bd warn">${t('ai.rose',M(s.rise))}</span>`:''}</small></div><div class="tx-a"><b>${M(s.amt)}</b>${s.unused&&s.sk?`<button class="btn sm" data-cancel="${esc(s.sk)}">${t('ai.cancel')}</button>`:''}</div></div>`).join('')||`<p class="mut">${t('ai.noSubs')}</p>`}
    ${S.cancelled.length?`<p class="mut" style="font-size:13px;margin-top:10px">${t('ai.cancelled',S.cancelled.map(k=>{const s=SUBS.find(x=>x.k===k);return esc(s?nm(s.m):k)}).join(t('sep')))}</p>`:''}</section>
  <section class="c s6">${gate(`<div class="ch"><h3>${t('ai.week')}</h3><span class="mut" style="font-size:13px">${t('ai.weekSub')}</span></div>
    <div class="wk">${a.wkd.map((v,i)=>`<div class="${i===a.wkTop?'hi':''}"><span>${C(v)}</span><i style="height:${v/mx*100}%"></i>${dow(i,'short')}</div>`).join('')}</div>`,t('ai.weekLock'))}</section>
  <section class="c s6">${gate(`<div class="ch"><h3>${t('ai.imp')}</h3><span class="bd coral">${t('ai.impCount',N(a.impList.length))}</span></div>
    <div class="stat">${M(a.impSum)}</div><p class="mut" style="font-size:13.5px;margin-bottom:8px">${t('ai.impSub',hrs(a.impSum))}</p>
    ${a.impList.slice(0,3).map(row).join('')}`,t('ai.impLock'))}</section>
  <p class="s12 mut fin-note">${t('fin.note')}</p>
  </div>`;
}

// add-forms for the user's own goals, debts and circle (real mode starts with none of them)
const aria=k=>`placeholder="${esc(t(k))}" aria-label="${esc(t(k))}"`;
const goalForm=()=>`<form class="form" id="gf"><input name="n" ${aria('goal.name')} required maxlength="30"><input name="target" inputmode="decimal" ${aria('goal.target')} required style="max-width:150px"><input name="m" inputmode="decimal" ${aria('goal.monthly')} required style="max-width:150px"><button class="btn sm">${t('goal.add')}</button></form>`;
// the user's own debts, always listed (the payoff simulator above them can be locked on Free)
const debtList=()=>S.debts.map((d,i)=>`<div class="kv"><span>${esc(nm(d.n))}</span><span class="ed-row"><b>${M(d.b)}</b><button class="ed-btn" data-debt-ed="${i}" aria-label="${esc(t('ed.edit')+' '+nm(d.n))}">✏️</button></span></div>`).join('');
const edBtn=(attr,label)=>`<button class="ed-btn" ${attr} aria-label="${esc(t('ed.edit')+' '+label)}">✏️</button>`;
const debtForm=()=>`<form class="form" id="df"><input name="n" ${aria('debt.name')} required maxlength="30"><input name="b" inputmode="decimal" ${aria('debt.bal')} required style="max-width:150px"><input name="r" type="number" step="0.1" min="0" max="200" ${aria('debt.rate')} style="max-width:130px"><input name="min" inputmode="decimal" ${aria('debt.min')} required style="max-width:150px"><input name="day" type="number" min="1" max="28" ${aria('debt.day')} style="max-width:110px"><button class="btn sm">${t('debt.add')}</button></form>`;
const circleForm=()=>`<form class="form" id="ccf" style="display:grid;gap:8px"><input name="n" ${aria('cir.name')} required maxlength="30"><input name="amt" inputmode="decimal" ${aria('cir.amt')} required><input name="members" placeholder="${esc(t('cir.members'))}: ${esc(t('cir.membersPh'))}" aria-label="${esc(t('cir.members'))}" required maxlength="300"><input name="turn" type="number" min="1" max="20" ${aria('cir.myTurn')} required><button class="btn">${t('cir.create')}</button></form>`;
function vPlan(){
  const a=A;
  return `<div class="grid fade">
  <section class="c s5"><div class="ch"><h3>${t('plan.goals')}</h3></div>
    ${S.goals.length?'':`<p class="mut">${t('goal.none')}</p>`}${S.goals.map((g,i)=>{const rem=g.target-g.saved,mo=Math.ceil(rem/Math.max(1e-9,g.m)),eta=new Date(a.Y,a.Mo+Math.min(mo,1200),1);return `<div class="goal"><div style="display:flex;justify-content:space-between;align-items:center"><b>${g.e} ${esc(nm(g.n))}</b><span class="ed-row">${edBtn(`data-goal-ed="${i}"`,nm(g.n))}<button class="btn ghost sm" data-dep="${i}">+ ${M(DEP())}</button></span></div>
      <div class="prog"><i style="width:${g.saved/g.target*100}%"></i></div><div style="display:flex;justify-content:space-between;font-size:13px"><span>${t('plan.of',M(g.saved),M(g.target))}</span><span class="mut">${rem<=0?t('plan.done'):t('plan.eta',fDate(eta,{month:'long',year:'numeric'}))}</span></div></div>`}).join('')}${goalForm()}
    <div class="ch" style="margin-top:22px"><h3>${t('cool.title')} ❄️</h3><span class="mut" style="font-size:12.5px">${t('cool.sub')}</span></div>
    ${S.wish.map((w,i)=>{const left=24-(Date.now()-w.t)/36e5;return `<div class="wish"><span style="font-size:22px">${left>0?'❄️':'✅'}</span><div style="flex:1"><b>${esc(nm(w.n))}</b><div class="mut" style="font-size:12.5px">${M(w.a)}${DOT()}${t('u.work',hrs(w.a))}</div></div>${edBtn(`data-wish-ed="${i}"`,nm(w.n))}
      ${left>0?`<span class="bd vio">${t('cool.left',P('u.hr0',Math.ceil(left)))}</span>`:`<button class="btn ghost sm" data-wish="buy:${i}">${t('cool.buy')}</button><button class="btn sm lime" data-wish="skip:${i}">${t('cool.skip')}</button>`}</div>`}).join('')||`<p class="mut">${t('cool.none')}</p>`}
    <form class="form" id="wf"><input name="n" placeholder="${esc(t('cool.what'))}" required maxlength="40"><input name="a" inputmode="decimal" placeholder="${esc(t('cool.price'))}" required style="max-width:150px"><button class="btn sm">${t('cool.freeze')}</button></form>
    ${S.skipped?`<p class="mut" style="font-size:13px;margin-top:10px">${t('cool.saved',M(S.skipped))}</p>`:''}</section>
  <section class="c s7">${S.debts.length?gate(`<div class="ch"><h3>${t('debt.title')}</h3><span class="mut">${M(sum(S.debts.map(d=>d.b)))}</span></div>
    <div class="rng"><label for="ex"><span>${t('debt.extra')}</span><b id="exv">${M(S.extra)}</b></label><input id="ex" type="range" min="0" max="${nice(kz(800000))}" step="${nice(kz(25000))}" value="${S.extra}"></div>
    <div id="debtres" style="margin-top:14px">${debtRes()}</div>`,t('debt.lock')):`<div class="ch"><h3>${t('debt.title')}</h3></div><p class="mut">${t('debt.none')}</p>`}${debtList()}${debtForm()}</section>
  <p class="s12 mut fin-note">${t('fin.note')}</p>
  </div>`;
}
function debtRes(){
  const base=payoff(S.debts,0,null,false),snow=payoff(S.debts,S.extra,SNOW),aval=payoff(S.debts,S.extra,AVAL),best=aval.int<=snow.int?'aval':'snow',b=best==='aval'?aval:snow;
  // a payment below the monthly interest never clears the debt: payoff() stops at its 600-month cap and leaves done=0
  const when=m=>m>0&&m<600?fDate(new Date(A.Y,A.Mo+m,1),{month:'short',year:'numeric'}):t('debt.never');
  const col=(k,r,note)=>`<div class="${best===k?'best':''}"><small style="opacity:.75">${t('debt.'+k)}</small><b>${r.m<600?months(r.m):t('debt.never')}</b><small>${t('debt.int',M(r.int))}${r.m<600?'<br>'+t('debt.free',when(r.m)):''}</small>${note?`<div style="font-size:12px;margin-top:6px;opacity:.8">${note}</div>`:''}</div>`;
  return `<div class="cmp">${col('base',base,'')}${col('snow',snow,t('debt.snowNote'))}${col('aval',aval,t('debt.avalNote'))}</div>
  <p style="margin-top:14px;font-size:14px">${t('debt.sum',t('debt.'+best),M(base.int-b.int),months(base.m-b.m),b.seq.map(d=>`${esc(nm(d.n))} (${when(d.done)})`).join(' '+arrow()+' '))}</p>`;
}

const SIMCATS=['coffee','food','shopping','fun','transport','grocery'];
function vSim(){
  return `<div class="grid fade">
  <section class="c s7"><div class="ch"><h3>${t('sim.title')}</h3><span class="mut" style="font-size:13px">${t('sim.sub')}</span></div>
    ${SIMCATS.map(k=>`<div class="rng"><label for="r-${k}"><span>${CATS[k].e} ${cn(k)} <small class="mut">${t('u.perMonth',M(A.var90[k]||0))}</small></span><b id="v-${k}">${PCT(-(S.cuts[k]||0)/100)}</b></label><input id="r-${k}" data-cut="${k}" type="range" min="0" max="60" step="5" value="${S.cuts[k]||0}"></div>`).join('')}</section>
  <section class="c s5 res" style="align-self:start">${gate(`<div id="simres">${simRes()}</div>`,t('sim.lock'))}</section>
  <p class="s12 mut fin-note">${t('fin.note')}</p>
  </div>`;
}
function simRes(){
  const s=sum(SIMCATS.map(k=>(A.var90[k]||0)*(S.cuts[k]||0)/100)),g=S.goals[0],rem=g?g.target-g.saved:0;
  const fv=s*((1.005**60-1)/.005),m0=g?Math.ceil(rem/g.m):0,m1=g?Math.ceil(rem/(g.m+s)):0;
  return `<span class="pill">${t('sim.result')}</span><div class="big" style="font-size:48px">${M(s)}<small style="font-size:16px;opacity:.7"> ${t('u.slashMonth')}</small></div>
  <div class="kv"><span>${t('sim.year')}</span><b>${M(s*12)}</b></div>
  <div class="kv"><span>${t('sim.invest')}</span><b>${M(fv)}</b></div>
  ${g?`<div class="kv"><span>${g.e} ${esc(nm(g.n))}</span><b>${s>0?t('sim.sooner',months(m0-m1)):'—'}</b></div>`:''}
  <div class="kv"><span>${t('sim.time')}</span><b>${t('u.perMonth',hrs(s))}</b></div>
  <button class="btn lime" style="width:100%;margin-top:16px" data-act="challenge" ${s?'':'disabled'}>${t('sim.challenge')}</button>`;
}

function vPlus(){
  const L=k=>{const x=t(k);return Array.isArray(x)?x:[]};
  const plan=(k,p,sub,cta,hot)=>`<div class="c plan ${hot?'hot':''} ${S.plan===k?'mine':''}" data-plan-card="${k}">${S.plan===k?`<span class="rib mine">✓ ${t('plans.current')}</span>`:hot?`<span class="rib">${hot}</span>`:''}<h3>${t('plan.'+k)}</h3><div class="price">${STORE&&k!=='free'?'':p}${k!=='free'&&sub?`<span class="term"><i aria-hidden="true">${TERM_ICON[k]}</i>${sub}</span>`:`<small>${sub}</small>`}</div><ul>${L('plans.'+k).map(l=>`<li>${l}</li>`).join('')}</ul>
    ${S.plan===k||k==='free'?'':`<button class="btn ${hot?'':'ghost'}" data-act="activate" data-want="${k}">${t('act.btn')}</button>`}</div>`;
  return `<div class="grid fade">
  <section class="s12 plans">
    ${plan('free',t('plans.freePrice'),t('plans.forever'),t('plans.stay'))}
    ${plan('life',M(PR('life')),STORE?'':t('plans.once'),t('plans.buy'),STORE?'':t('plans.popular'))}
    ${plan('fam',M(PR('fam')),STORE?'':t('fam.yearly'),t('plans.family'))}
  </section>
  <section class="c s12 pledge" aria-label="${esc(t('pledge.aria'))}">
    ${['ads','free','backup','calm'].map((k,i)=>`<div><span class="e">${['🚫','🔓','💾','🌿'][i]}</span><span><b>${t('pledge.'+k+'.h')}</b>${t('pledge.'+k+'.p')}</span></div>`).join('')}</section>
  ${STORE?'':`<section class="s12"><h3 style="margin:8px 0 14px;font-size:19px">${t('ideas.title')}</h3><div class="ideas">
    ${[['🛡️','guarantee'],['⏱️','hours']].map(([e,k])=>`<div class="c idea"><span class="e">${e}</span><h4>${t('ideas.'+k+'.h')}</h4><p>${t('ideas.'+k+'.p',days(A.streak),hrs(PR('life')))}</p></div>`).join('')}
  </div></section>`}
  </div>`;
}

/* ---------- two-tap add sheet ---------- */
let AD=null;
function suggestCat(){ // most frequent spend category around this hour over the last 60 days
  const h=new Date().getHours(),c={};
  TX.forEach(x=>{if(x.a<0&&SPEND_CATS.includes(x.cat)&&Date.now()-x.t<60*DAY&&Math.abs(new Date(x.t).getHours()-h)<=1)c[x.cat]=(c[x.cat]||0)+1});
  return Object.keys(c).sort((a,b)=>c[b]-c[a])[0]||'food';
}
function suggestions(cat){ // top merchants in the category with their typical (median) amount
  const g={};TX.forEach(x=>{if(x.cat===cat&&!x.r&&x.cat!=='save')(g[x.m]=g[x.m]||[]).push(Math.abs(x.a))});
  return Object.entries(g).sort((a,b)=>b[1].length-a[1].length).slice(0,4).map(([m,L])=>{L.sort((a,b)=>a-b);return {m,a:rnd(L[L.length>>1])}});
}
const adValue=()=>{const n=parseFloat(AD.amt)||0;return AD.cur==='USD'&&S.cur!=='USD'?Math.round(n*S.usd*100)/100:n};
function openAdd(o={}){
  const kind=o.kind||'exp';
  AD={kind,amt:o.amt?String(o.amt):'',cat:o.cat||(kind==='inc'?'income':suggestCat()),m:o.m||'',cur:S.cur,goal:0};
  renderAdd();openSheet($('#add'));
}
function renderAdd(){
  const a=AD,cats=a.kind==='inc'?['income']:SPEND_CATS,dec=a.cur==='USD'||fd()>0;
  $('#add').innerHTML=`<div class="sheet-h"><b>${t('add.title')}</b><button class="x2" data-act="close-dlg" aria-label="${esc(t('close'))}">✕</button></div>
  <div class="sheet-b">
   <div class="seg full" role="group" aria-label="${esc(t('add.kind'))}">${['exp','inc','ref','save'].map(k=>`<button class="${a.kind===k?'on':''}" data-kind="${k}">${t('add.'+k)}</button>`).join('')}</div>
   <div class="amt-row"><div class="amt-big" id="ad-amt" aria-live="polite"></div>
     ${S.cur!=='USD'?`<div class="seg sm" role="group" aria-label="${esc(t('add.cur'))}"><button class="${a.cur===S.cur?'on':''}" data-cur="${S.cur}">${esc(curSymFixed())}</button><button class="${a.cur==='USD'?'on':''}" data-cur="USD">$</button></div>`:''}</div>
   ${a.cur==='USD'&&S.cur!=='USD'?`<div class="fx">${t('add.rate')} <input id="fx" type="number" inputmode="decimal" value="${S.usd}" min="0" step="any" aria-label="${esc(t('add.rateAria'))}"> ${esc(curSymFixed())} — ${t('add.rateSaved')}</div>`:''}
   <div class="hint" id="ad-live"></div>
   ${a.kind==='save'?`<div class="cats">${S.goals.map((g,i)=>`<button class="cat ${a.goal===i?'on':''}" data-goal="${i}"><span>${g.e}</span>${esc(nm(g.n))}</button>`).join('')}</div>`
    :`<div class="cats">${cats.map(k=>`<button class="cat ${a.cat===k?'on':''}" data-cat="${k}"><span>${CATS[k].e}</span>${cn(k)}</button>`).join('')}</div>
   <div class="sugs">${suggestions(a.cat).map(s=>`<button class="chip" data-sug="${esc(s.m)}" data-sa="${s.a}">${esc(s.m)}${DOT()}${hidden()?VEIL():esc(N(s.a))}</button>`).join('')}</div>
   <input id="adm" class="note" maxlength="40" placeholder="${esc(t(a.kind==='ref'?'add.refFrom':'add.note'))}" aria-label="${esc(t(a.kind==='ref'?'add.refFrom':'add.note'))}" value="${esc(a.m)}">`}
   <div class="pad">${['1','2','3','4','5','6','7','8','9',dec?'.':'000','0','⌫'].map(k=>`<button data-key="${k}" aria-label="${k==='⌫'?esc(t('add.del')):k}">${k==='000'?'000':/^\d+$/.test(k)?esc(k.split('').map(c=>N(+c)).join('')):k==='.'?esc(seps().d):k}</button>`).join('')}</div>
   <button class="btn lime save" id="ad-save" data-act="save-add"></button>
  </div>`;
  updateAmt();
}
function updateAmt(){
  const a=AD,v=adValue(),over=a.kind==='exp'&&v>Math.max(0,A.left),usdIn=a.cur==='USD'&&S.cur!=='USD';
  showAmounts++;   // the amount being typed is always visible, even with the eye closed
  try{$('#ad-amt').innerHTML=a.amt?money(+a.amt,a.cur,+a.amt):money(0,a.cur,0)}finally{showAmounts--}
  $('#ad-amt').style.fontSize=a.amt.length>7?Math.max(24,42-(a.amt.length-7)*3.5)+'px':'';   // 12 digits of dinars still fit a 360dp phone
  $('#ad-live').innerHTML=(usdIn&&v?`<span>= ${M(v)}</span>`:'')+(v&&a.kind==='exp'?`<span>⏱️ ${t('u.work',hrs(v))}</span><span style="color:${over?'var(--coral)':'var(--ok)'}">${t(over?'add.over':'add.within')}</span>`:'');
  const b=$('#ad-save');b.disabled=!v;b.innerHTML=v?t('add.saveBtn',M(v)):t('add.type');
}
function adKey(k){
  let s=AD.amt;
  if(k==='⌫')s=s.slice(0,-1);
  else if(k==='.'){if(!s.includes('.'))s=(s||'0')+'.'}
  else if(!s&&(k==='0'||k==='000'))return;
  else if(s.includes('.')&&s.split('.')[1].length+k.length>2)return;
  else if(s.length+k.length<=12)s+=k;
  AD.amt=s;updateAmt();
}
function saveAdd(){
  const a=AD,v=adValue();if(!(v>0))return;
  const base={id:'u'+Date.now(),t:Date.now(),u:1},name=a.m.trim();let msg=null;
  if(a.cur==='USD'&&S.cur!=='USD')Object.assign(base,{usd:+parseFloat(a.amt).toFixed(2),fx:S.usd});
  if(a.kind==='save'){const g=S.goals[a.goal];if(!g)return toast(t('goal.none'));
    // record only what the goal can still take, so deleting the deposit later gives back exactly what was added
    const put=Math.min(v,Math.max(0,g.target-g.saved));if(!(put>0))return toast(t('plan.done'));
    g.saved+=put;S.added.push({...base,a:-put,cat:'save',gi:a.goal,m:t('add.saveTo',nm(g.n))});msg=t('add.savedMsg',M(put),esc(nm(g.n)))}
  else if(a.kind==='inc'){S.added.push({...base,a:v,cat:'income',m:name||cn('income')});msg=t('add.incMsg',M(v))}
  else if(a.kind==='ref'){S.added.push({...base,a:v,cat:a.cat,r:1,m:name||t('add.refName',cn(a.cat))});msg=t('add.refMsg',M(v))}
  else S.added.push({...base,a:-v,cat:a.cat,m:name||cn(a.cat)});
  save();$('#add').close();refresh();
  toast(msg||t('add.expMsg',M(v),cn(a.cat),A.left<0?t('add.overToday'):t('add.leftToday',M(A.left))));
}

/* ---------- transaction details ---------- */
function openTx(id){
  const x=TX.find(y=>y.id===id);if(!x)return;const c=CATS[x.cat]||CATS.other,mt=S.meta[id]||{},d=$('#txd');
  d.innerHTML=`<div class="sheet-h"><b>${t('txd.title')}</b><button class="x2" data-act="close-dlg" aria-label="${esc(t('close'))}">✕</button></div>
  <div class="sheet-b">
   <div class="txd-top"><span class="ic" style="--c:${c.c};width:56px;height:56px;font-size:26px">${c.e}</span><div><h3 style="font-size:17px">${esc(x.m)}</h3><div class="amt-big" style="font-size:28px">${x.a>0?'+':''}${M(Math.abs(x.a))}</div></div></div>
   <div><div class="kv"><span>${t('txd.cat')}</span><b>${cn(x.cat)}${x.r?DOT()+t('bd.refund'):''}</b></div>
   <div class="kv"><span>${t('txd.time')}</span><b>${fDate(x.t,{weekday:'long',day:'numeric',month:'long'})}${DOT()}${fTime(x.t)}</b></div>
   ${x.usd?`<div class="kv"><span>${t('txd.usd')}</span><b>${MU(x.usd)} × ${esc(N(x.fx))}</b></div>`:''}
   ${x.a<0&&x.cat!=='save'?`<div class="kv"><span>${t('txd.work')}</span><b>${hrs(-x.a)}</b></div>`:''}</div>
   <label class="lbl" for="tn">${t('txd.note')}</label>
   <textarea id="tn" rows="2" maxlength="140" placeholder="${esc(t('txd.noteph'))}">${esc(mt.note||'')}</textarea>
   ${(REAL||S).fam?`<label class="ck"><input type="checkbox" id="tp" ${mt.priv?'checked':''}> ${t('txd.priv')}</label>`:''}
   <div class="row-btns">${x.a<0&&x.cat!=='save'?`<button class="btn ghost sm" data-act="refund" data-id="${esc(id)}">↩️ ${t('txd.refund')}</button>`:''}${x.u&&x.gi==null?`<button class="btn ghost sm" data-act="edit-tx" data-id="${esc(id)}">✏️ ${t('ed.edit')}</button>`:''}${x.u?`<button class="btn ghost sm danger" data-act="del-tx" data-id="${esc(id)}">${t('txd.del')}</button>`:''}<button class="btn sm" data-act="save-tx" data-id="${esc(id)}">${t('save')}</button></div>
  </div>`;
  openSheet(d);
}

/* ---------- language, country, currency pickers ---------- */
// Intl.DisplayNames needs Chrome 81: old WebViews get currency names from NumberFormat, country names from RFB
// country names for those old WebViews (Arabic for ar/ckb, else English): codes alone left 'Iraq' unfindable (ali, run 48545204055)
const RFB={"en":"AD:Andorra|AE:United Arab Emirates|AF:Afghanistan|AG:Antigua & Barbuda|AI:Anguilla|AL:Albania|AM:Armenia|AO:Angola|AR:Argentina|AS:American Samoa|AT:Austria|AU:Australia|AW:Aruba|AX:Åland Islands|AZ:Azerbaijan|BA:Bosnia & Herzegovina|BB:Barbados|BD:Bangladesh|BE:Belgium|BF:Burkina Faso|BG:Bulgaria|BH:Bahrain|BI:Burundi|BJ:Benin|BL:St. Barthélemy|BM:Bermuda|BN:Brunei|BO:Bolivia|BQ:Caribbean Netherlands|BR:Brazil|BS:Bahamas|BT:Bhutan|BW:Botswana|BY:Belarus|BZ:Belize|CA:Canada|CC:Cocos (Keeling) Islands|CD:Congo - Kinshasa|CF:Central African Republic|CG:Congo - Brazzaville|CH:Switzerland|CI:Côte d’Ivoire|CK:Cook Islands|CL:Chile|CM:Cameroon|CN:China|CO:Colombia|CR:Costa Rica|CU:Cuba|CV:Cape Verde|CW:Curaçao|CX:Christmas Island|CY:Cyprus|CZ:Czechia|DE:Germany|DJ:Djibouti|DK:Denmark|DM:Dominica|DO:Dominican Republic|DZ:Algeria|EC:Ecuador|EE:Estonia|EG:Egypt|EH:Western Sahara|ER:Eritrea|ES:Spain|ET:Ethiopia|FI:Finland|FJ:Fiji|FK:Falkland Islands|FM:Micronesia|FO:Faroe Islands|FR:France|GA:Gabon|GB:United Kingdom|GD:Grenada|GE:Georgia|GF:French Guiana|GG:Guernsey|GH:Ghana|GI:Gibraltar|GL:Greenland|GM:Gambia|GN:Guinea|GP:Guadeloupe|GQ:Equatorial Guinea|GR:Greece|GT:Guatemala|GU:Guam|GW:Guinea-Bissau|GY:Guyana|HK:Hong Kong SAR China|HN:Honduras|HR:Croatia|HT:Haiti|HU:Hungary|ID:Indonesia|IE:Ireland|IL:Israel|IM:Isle of Man|IN:India|IO:British Indian Ocean Territory|IQ:Iraq|IR:Iran|IS:Iceland|IT:Italy|JE:Jersey|JM:Jamaica|JO:Jordan|JP:Japan|KE:Kenya|KG:Kyrgyzstan|KH:Cambodia|KI:Kiribati|KM:Comoros|KN:St. Kitts & Nevis|KP:North Korea|KR:South Korea|KW:Kuwait|KY:Cayman Islands|KZ:Kazakhstan|LA:Laos|LB:Lebanon|LC:St. Lucia|LI:Liechtenstein|LK:Sri Lanka|LR:Liberia|LS:Lesotho|LT:Lithuania|LU:Luxembourg|LV:Latvia|LY:Libya|MA:Morocco|MC:Monaco|MD:Moldova|ME:Montenegro|MF:St. Martin|MG:Madagascar|MH:Marshall Islands|MK:North Macedonia|ML:Mali|MM:Myanmar (Burma)|MN:Mongolia|MO:Macao SAR China|MP:Northern Mariana Islands|MQ:Martinique|MR:Mauritania|MS:Montserrat|MT:Malta|MU:Mauritius|MV:Maldives|MW:Malawi|MX:Mexico|MY:Malaysia|MZ:Mozambique|NA:Namibia|NC:New Caledonia|NE:Niger|NF:Norfolk Island|NG:Nigeria|NI:Nicaragua|NL:Netherlands|NO:Norway|NP:Nepal|NR:Nauru|NU:Niue|NZ:New Zealand|OM:Oman|PA:Panama|PE:Peru|PF:French Polynesia|PG:Papua New Guinea|PH:Philippines|PK:Pakistan|PL:Poland|PM:St. Pierre & Miquelon|PN:Pitcairn Islands|PR:Puerto Rico|PS:Palestinian Territories|PT:Portugal|PW:Palau|PY:Paraguay|QA:Qatar|RE:Réunion|RO:Romania|RS:Serbia|RU:Russia|RW:Rwanda|SA:Saudi Arabia|SB:Solomon Islands|SC:Seychelles|SD:Sudan|SE:Sweden|SG:Singapore|SH:St. Helena|SI:Slovenia|SJ:Svalbard & Jan Mayen|SK:Slovakia|SL:Sierra Leone|SM:San Marino|SN:Senegal|SO:Somalia|SR:Suriname|SS:South Sudan|ST:São Tomé & Príncipe|SV:El Salvador|SX:Sint Maarten|SY:Syria|SZ:Eswatini|TC:Turks & Caicos Islands|TD:Chad|TF:French Southern Territories|TG:Togo|TH:Thailand|TJ:Tajikistan|TK:Tokelau|TL:Timor-Leste|TM:Turkmenistan|TN:Tunisia|TO:Tonga|TR:Türkiye|TT:Trinidad & Tobago|TV:Tuvalu|TW:Taiwan|TZ:Tanzania|UA:Ukraine|UG:Uganda|UM:U.S. Outlying Islands|US:United States|UY:Uruguay|UZ:Uzbekistan|VA:Vatican City|VC:St. Vincent & Grenadines|VE:Venezuela|VG:British Virgin Islands|VI:U.S. Virgin Islands|VN:Vietnam|VU:Vanuatu|WF:Wallis & Futuna|WS:Samoa|XK:Kosovo|YE:Yemen|YT:Mayotte|ZA:South Africa|ZM:Zambia|ZW:Zimbabwe","ar":"AD:أندورا|AE:الإمارات العربية المتحدة|AF:أفغانستان|AG:أنتيغوا وبربودا|AI:أنغويلا|AL:ألبانيا|AM:أرمينيا|AO:أنغولا|AR:الأرجنتين|AS:ساموا الأمريكية|AT:النمسا|AU:أستراليا|AW:أروبا|AX:جزر آلاند|AZ:أذربيجان|BA:البوسنة والهرسك|BB:بربادوس|BD:بنغلاديش|BE:بلجيكا|BF:بوركينا فاسو|BG:بلغاريا|BH:البحرين|BI:بوروندي|BJ:بنين|BL:سان بارتليمي|BM:برمودا|BN:بروناي|BO:بوليفيا|BQ:هولندا الكاريبية|BR:البرازيل|BS:جزر البهاما|BT:بوتان|BW:بوتسوانا|BY:بيلاروس|BZ:بليز|CA:كندا|CC:جزر كوكوس (كيلينغ)|CD:الكونغو - كينشاسا|CF:جمهورية أفريقيا الوسطى|CG:الكونغو - برازافيل|CH:سويسرا|CI:ساحل العاج|CK:جزر كوك|CL:تشيلي|CM:الكاميرون|CN:الصين|CO:كولومبيا|CR:كوستاريكا|CU:كوبا|CV:الرأس الأخضر|CW:كوراساو|CX:جزيرة كريسماس|CY:قبرص|CZ:التشيك|DE:ألمانيا|DJ:جيبوتي|DK:الدانمرك|DM:دومينيكا|DO:جمهورية الدومينيكان|DZ:الجزائر|EC:الإكوادور|EE:إستونيا|EG:مصر|EH:الصحراء الغربية|ER:إريتريا|ES:إسبانيا|ET:إثيوبيا|FI:فنلندا|FJ:فيجي|FK:جزر فوكلاند|FM:ميكرونيزيا|FO:جزر فارو|FR:فرنسا|GA:الغابون|GB:المملكة المتحدة|GD:غرينادا|GE:جورجيا|GF:غويانا الفرنسية|GG:غيرنزي|GH:غانا|GI:جبل طارق|GL:غرينلاند|GM:غامبيا|GN:غينيا|GP:غوادلوب|GQ:غينيا الاستوائية|GR:اليونان|GT:غواتيمالا|GU:غوام|GW:غينيا بيساو|GY:غيانا|HK:هونغ كونغ الصينية (منطقة إدارية خاصة)|HN:هندوراس|HR:كرواتيا|HT:هايتي|HU:هنغاريا|ID:إندونيسيا|IE:أيرلندا|IL:إسرائيل|IM:جزيرة مان|IN:الهند|IO:الإقليم البريطاني في المحيط الهندي|IQ:العراق|IR:إيران|IS:آيسلندا|IT:إيطاليا|JE:جيرسي|JM:جامايكا|JO:الأردن|JP:اليابان|KE:كينيا|KG:قيرغيزستان|KH:كمبوديا|KI:كيريباتي|KM:جزر القمر|KN:سانت كيتس ونيفيس|KP:كوريا الشمالية|KR:كوريا الجنوبية|KW:الكويت|KY:جزر كايمان|KZ:كازاخستان|LA:لاوس|LB:لبنان|LC:سانت لوسيا|LI:ليختنشتاين|LK:سريلانكا|LR:ليبيريا|LS:ليسوتو|LT:ليتوانيا|LU:لوكسمبورغ|LV:لاتفيا|LY:ليبيا|MA:المغرب|MC:موناكو|MD:مولدوفا|ME:الجبل الأسود|MF:سان مارتن|MG:مدغشقر|MH:جزر مارشال|MK:مقدونيا الشمالية|ML:مالي|MM:ميانمار (بورما)|MN:منغوليا|MO:منطقة ماكاو الإدارية الخاصة|MP:جزر ماريانا الشمالية|MQ:جزر المارتينيك|MR:موريتانيا|MS:مونتسرات|MT:مالطا|MU:موريشيوس|MV:جزر المالديف|MW:ملاوي|MX:المكسيك|MY:ماليزيا|MZ:موزمبيق|NA:ناميبيا|NC:كاليدونيا الجديدة|NE:النيجر|NF:جزيرة نورفولك|NG:نيجيريا|NI:نيكاراغوا|NL:هولندا|NO:النرويج|NP:نيبال|NR:ناورو|NU:نيوي|NZ:نيوزيلندا|OM:عُمان|PA:بنما|PE:بيرو|PF:بولينيزيا الفرنسية|PG:بابوا غينيا الجديدة|PH:الفلبين|PK:باكستان|PL:بولندا|PM:سان بيير ومكويلون|PN:جزر بيتكيرن|PR:بورتوريكو|PS:الأراضي الفلسطينية|PT:البرتغال|PW:بالاو|PY:باراغواي|QA:قطر|RE:روينيون|RO:رومانيا|RS:صربيا|RU:روسيا|RW:رواندا|SA:المملكة العربية السعودية|SB:جزر سليمان|SC:سيشل|SD:السودان|SE:السويد|SG:سنغافورة|SH:سانت هيلينا|SI:سلوفينيا|SJ:سفالبارد وجان ماين|SK:سلوفاكيا|SL:سيراليون|SM:سان مارينو|SN:السنغال|SO:الصومال|SR:سورينام|SS:جنوب السودان|ST:ساو تومي وبرينسيبي|SV:السلفادور|SX:سانت مارتن|SY:سوريا|SZ:إسواتيني|TC:جزر توركس وكايكوس|TD:تشاد|TF:الأقاليم الجنوبية الفرنسية|TG:توغو|TH:تايلاند|TJ:طاجيكستان|TK:توكيلاو|TL:تيمور - ليشتي|TM:تركمانستان|TN:تونس|TO:تونغا|TR:تركيا|TT:ترينيداد وتوباغو|TV:توفالو|TW:تايوان|TZ:تنزانيا|UA:أوكرانيا|UG:أوغندا|UM:جزر الولايات المتحدة النائية|US:الولايات المتحدة|UY:أورغواي|UZ:أوزبكستان|VA:الفاتيكان|VC:سانت فنسنت وجزر غرينادين|VE:فنزويلا|VG:جزر فيرجن البريطانية|VI:جزر فيرجن الأمريكية|VN:فيتنام|VU:فانواتو|WF:جزر والس وفوتونا|WS:ساموا|XK:كوسوفو|YE:اليمن|YT:مايوت|ZA:جنوب أفريقيا|ZM:زامبيا|ZW:زيمبابوي"};
const rfb=(l,c)=>{const k=[].concat(l).find(x=>RFB[x])||'en';if(typeof RFB[k]==='string')RFB[k]=RFB[k].split('|').reduce((m,x)=>{const [a,b]=x.split(':');m[a]=b;return m},{});return RFB[k][c]||c};
// Android 11's WebView has Intl.DisplayNames but no names for some locales: it gave back "IR" (reza, run 48551782333)
const DN=(l,o)=>Intl.DisplayNames?(x=>o.type!=='region'?x:{of:c=>{const v=x.of(c);return !v||v===c?rfb(l,c):v}})(new Intl.DisplayNames(l,o)):{of:c=>{if(o.type==='region')return rfb(l,c);if(o.type!=='currency')return c;try{return new Intl.NumberFormat(l,{style:'currency',currency:c,currencyDisplay:'name'}).formatToParts(2).filter(p=>p.type==='currency').map(p=>p.value).join('')||c}catch(e){return c}}};
// Sorani names for the countries and currencies Kurdish users meet most; the rest fall back to Arabic script below
const CKB_DN={region:'IQ:عێراق|IR:ئێران|TR:تورکیا|SY:سووریا|SA:سعوودیە|KW:کوەیت|JO:ئوردن|AE:ئیمارات|QA:قەتەر|BH:بەحرەین|OM:عومان|YE:یەمەن|LB:لوبنان|EG:میسر|PS:فەلەستین|US:ئەمریکا|GB:بەریتانیا|DE:ئەڵمانیا|FR:فەڕەنسا|SE:سوید|NL:هۆڵەندا|BE:بەلژیکا|AT:نەمسا|CH:سویسرا|NO:نەرویج|DK:دانیمارک|FI:فینلەندا|IT:ئیتاڵیا|ES:ئیسپانیا|GR:یۆنان|RU:ڕووسیا|CA:کەنەدا|AU:ئوسترالیا|AM:ئەرمەنستان|AZ:ئازەربایجان|GE:جۆرجیا|AF:ئەفغانستان|PK:پاکستان|IN:هیندستان|CN:چین|JP:ژاپۆن|AD:ئاندۆرا|AG:ئانتیگوا و باربودا|AI:ئانگویلا|AL:ئەڵبانیا|AO:ئەنگۆلا|AR:ئەرژەنتین|AS:ساموای ئەمەریکایی|AW:ئارووبا|AX:دوورگەکانی ئالاند|BA:بۆسنیا و ھەرزەگۆڤینا|BB:باربادۆس|BD:بەنگلادیش|BF:بورکینافاسۆ|BG:بولگاریا|BI:بوروندی|BJ:بێنین|BL:سەن بارتێلێمی|BM:بێرموودا|BN:بروونای|BO:بۆلیڤیا|BQ:دوورگە کاریبیەکانی هۆڵەندا|BR:برازیل|BS:بەھاما|BT:بووتان|BW:بۆتسوانا|BY:بیلاڕووس|BZ:بەلیز|CC:دوورگەکانی کیلینگ|CD:کۆنگۆ کینشاسا|CF:کۆماری ئەفریقای ناوەڕاست|CG:کۆنگۆ برازاڤیل|CI:کۆتدیڤوار|CK:دوورگەکانی کوک|CL:چیلی|CM:کامیرۆن|CO:کۆلۆمبیا|CR:کۆستاریکا|CU:کووبا|CV:کەیپڤەرد|CW:کوراچاو|CX:دوورگەی کریسمس|CY:قیبرس|CZ:کۆماری چیک|DJ:جیبووتی|DM:دۆمینیکا|DO:کۆماری دۆمینیکا|DZ:جەزایر|EC:ئیکوادۆر|EE:ئیستۆنیا|EH:سەحرای ڕۆژاوا|ER:ئەریتریا|ET:ئەتیۆپیا|FJ:فیجی|FK:دوورگەکانی مالڤیناس (دوورگەکانی فاڵکلاند)|FM:مایکرۆنیزیا|FO:دوورگەکانی فارەو|GA:گابۆن|GD:گرینادا|GF:گیانای فەرەنسا|GG:گێرنزی|GH:غەنا|GI:گیبرالتار|GL:گرینلاند|GM:گامبیا|GN:گینێ|GP:گوادێلۆپ|GQ:گینێی ئیستوایی|GT:گواتیمالا|GU:گوام|GW:گینێ بیساو|GY:گویانا|HK:هۆنگ کۆنگ|HN:ھۆندووراس|HR:کرۆواتیا|HT:ھایتی|HU:هەنگاریا|ID:ئیندۆنیزیا|IE:ئیرلەند|IL:ئیسرائیل|IM:دوورگەی مان|IS:ئایسلەند|JE:جێرسی|JM:جامایکا|KE:کینیا|KG:کرگیزستان|KH:کەمبۆدیا|KI:کیریباس|KM:دوورگەکانی کۆمۆر|KN:سەن کیتس و نیڤیس|KP:کۆریای باکوور|KR:کۆریای باشوور|KY:دوورگەکانی کایمان|KZ:کازاخستان|LA:لاوس|LC:سەن لووسیا|LI:لیختنشتاین|LK:سریلانکا|LR:لیبەریا|LS:لەسۆتۆ|LT:لیتوانایا|LU:لوکسەمبورگ|LV:لاتڤیا|LY:لیبیا|MA:مەغریب|MC:مۆناکۆ|MD:مۆلدۆڤا|ME:مۆنتینیگرۆ|MF:سەن مارتین|MG:ماداگاسکار|MH:دوورگەکانی مارشاڵ|MK:مەکدۆنیای باکوور|ML:مالی|MM:میانمار|MN:مەنگۆلیا|MO:ماکائۆ|MP:دوورگەکانی ماریانای باکوور|MQ:مارتینیک|MR:مۆریتانیا|MS:مۆنتسێرات|MT:ماڵتا|MU:مووریتیووس|MV:مالدیڤ|MW:مالاوی|MX:مەکسیک|MY:مالیزیا|MZ:مۆزامبیک|NA:نامیبیا|NC:نیووکالێدۆنیا|NE:نیجەر|NF:دوورگەی نۆرفۆڵک|NG:نیجریا|NI:نیکاراگوا|NP:نیپال|NR:نائوروو|NU:نیووئی|NZ:نیوزیلاند|PA:پاناما|PE:پێروو|PF:پۆلینیسیای فەرەنسا|PG:پاپوا گینێی نوێ|PH:فلیپین|PL:پۆڵەندا|PM:سەن پیێر و میکێلۆن|PN:دوورگەکانی پیتکەرن|PR:پۆرتۆڕیکۆ|PT:پورتوگال|PW:پالاو|PY:پاراگوای|RE:ڕییوونیەن|RO:ڕۆمانیا|RS:سربیا|RW:ڕواندا|SB:دوورگەکانی سلێمان|SC:سیشێل|SD:سوودان|SG:سینگاپور|SH:سەن هێلێنا|SI:سلۆڤێنیا|SJ:سڤالبارد و یان مایەن|SK:سلۆڤاکیا|SL:سیەرالیۆن|SM:سان مارینۆ|SN:سێنێگاڵ|SO:سۆمالیا|SR:سورینام|SS:سوودانی باشوور|ST:ساوتۆمێ و پرینسیپی|SV:ئێلسالڤادۆر|SX:سینت مارتن|SZ:سوازیلاند|TC:دوورگەکانی تورکس و کایکۆس|TD:چاد|TF:هەرێمە باشووریەکانی فەرەنسا|TG:تۆگۆ|TH:تایلەند|TJ:تاجیکستان|TK:تۆکێلاو|TL:تیمۆری ڕۆژھەڵات|TM:تورکمانستان|TN:توونس|TO:تۆنگا|TT:ترینیداد و تۆباگو|TV:تووڤالوو|TW:تایوان|TZ:تانزانیا|UA:ئۆکرانیا|UG:ئوگاندا|UM:دوورگەکانی دەرەوەی ئەمریکا|UY:ئوروگوای|UZ:ئوزبەکستان|VA:ڤاتیکان|VC:سەینت ڤینسەنت و گرینادینز|VE:ڤەنزوێلا|VG:دوورگەکانی ڤیرجنی بەریتانیا|VI:دوورگەکانی ڤیرجنی ئەمەریکا|VN:ڤیەتنام|VU:ڤانوواتوو|WF:والیس و فوتونا|WS:ساموا|XK:کۆسۆڤۆ|YT:مایۆت|ZA:ئەفریقای باشوور|ZM:زامبیا|ZW:زیمبابوی',
  currency:'IQD:دیناری عێراقی|USD:دۆلاری ئەمریکی|EUR:یۆرۆ|IRR:ڕیاڵی ئێرانی|TRY:لیرەی تورکی|SYP:لیرەی سووری|SAR:ڕیاڵی سعوودی|AED:درهەمی ئیماراتی|KWD:دیناری کوەیتی|JOD:دیناری ئوردنی|GBP:پاوەندی بەریتانی|SEK:کرۆنی سویدی|AFN:دراوی ئەفغانستان|ALL:دراوی ئەڵبانیا|AMD:دراوی ئەرمەنستان|AOA:دراوی ئەنگۆلا|ARS:دراوی ئەرژەنتین|AUD:دراوی ئوسترالیا|AWG:دراوی ئارووبا|AZN:دراوی ئازەربایجان|BAM:دراوی بۆسنیا و ھەرزەگۆڤینا|BBD:دراوی باربادۆس|BDT:دراوی بەنگلادیش|BGN:دراوی بولگاریا|BHD:دراوی بەحرەین|BIF:دراوی بوروندی|BMD:دراوی بێرموودا|BND:دراوی بروونای|BOB:دراوی بۆلیڤیا|BRL:دراوی برازیل|BSD:دراوی بەھاما|BTN:دراوی بووتان|BWP:دراوی بۆتسوانا|BYN:دراوی بیلاڕووس|BZD:دراوی بەلیز|CAD:دراوی کەنەدا|CDF:دراوی کۆنگۆ کینشاسا|CHF:دراوی سویسرا|NZD:دراوی نیوزیلاند|CLP:دراوی چیلی|CNY:دراوی چین|COP:دراوی کۆلۆمبیا|CRC:دراوی کۆستاریکا|CUP:دراوی کووبا|CVE:دراوی کەیپڤەرد|CZK:دراوی کۆماری چیک|DJF:دراوی جیبووتی|DKK:دراوی دانیمارک|DOP:دراوی کۆماری دۆمینیکا|DZD:دراوی جەزایر|EGP:دراوی میسر|MAD:دراوی مەغریب|ERN:دراوی ئەریتریا|ETB:دراوی ئەتیۆپیا|FJD:دراوی فیجی|FKP:دراوی دوورگەکانی مالڤیناس (دوورگەکانی فاڵکلاند)|GEL:دراوی جۆرجیا|GHS:دراوی غەنا|GIP:دراوی گیبرالتار|GMD:دراوی گامبیا|GNF:دراوی گینێ|GTQ:دراوی گواتیمالا|GYD:دراوی گویانا|HKD:دراوی هۆنگ کۆنگ|HNL:دراوی ھۆندووراس|HTG:دراوی ھایتی|HUF:دراوی هەنگاریا|IDR:دراوی ئیندۆنیزیا|ILS:دراوی ئیسرائیل|INR:دراوی هیندستان|ISK:دراوی ئایسلەند|JMD:دراوی جامایکا|JPY:دراوی ژاپۆن|KES:دراوی کینیا|KGS:دراوی کرگیزستان|KHR:دراوی کەمبۆدیا|KMF:دراوی دوورگەکانی کۆمۆر|KPW:دراوی کۆریای باکوور|KRW:دراوی کۆریای باشوور|KYD:دراوی دوورگەکانی کایمان|KZT:دراوی کازاخستان|LAK:دراوی لاوس|LBP:دراوی لوبنان|LKR:دراوی سریلانکا|LRD:دراوی لیبەریا|LSL:دراوی لەسۆتۆ|LYD:دراوی لیبیا|MDL:دراوی مۆلدۆڤا|MGA:دراوی ماداگاسکار|MKD:دراوی مەکدۆنیای باکوور|MMK:دراوی میانمار|MNT:دراوی مەنگۆلیا|MOP:دراوی ماکائۆ|MRU:دراوی مۆریتانیا|MUR:دراوی مووریتیووس|MVR:دراوی مالدیڤ|MWK:دراوی مالاوی|MXN:دراوی مەکسیک|MYR:دراوی مالیزیا|MZN:دراوی مۆزامبیک|NAD:دراوی نامیبیا|NGN:دراوی نیجریا|NIO:دراوی نیکاراگوا|NOK:دراوی نەرویج|NPR:دراوی نیپال|OMR:دراوی عومان|PAB:دراوی پاناما|PEN:دراوی پێروو|PGK:دراوی پاپوا گینێی نوێ|PHP:دراوی فلیپین|PKR:دراوی پاکستان|PLN:دراوی پۆڵەندا|PYG:دراوی پاراگوای|QAR:دراوی قەتەر|RON:دراوی ڕۆمانیا|RSD:دراوی سربیا|RUB:دراوی ڕووسیا|RWF:دراوی ڕواندا|SBD:دراوی دوورگەکانی سلێمان|SCR:دراوی سیشێل|SDG:دراوی سوودان|SGD:دراوی سینگاپور|SHP:دراوی سەن هێلێنا|SLE:دراوی سیەرالیۆن|SOS:دراوی سۆمالیا|SRD:دراوی سورینام|SSP:دراوی سوودانی باشوور|STN:دراوی ساوتۆمێ و پرینسیپی|SZL:دراوی سوازیلاند|THB:دراوی تایلەند|TJS:دراوی تاجیکستان|TMT:دراوی تورکمانستان|TND:دراوی توونس|TOP:دراوی تۆنگا|TTD:دراوی ترینیداد و تۆباگو|TWD:دراوی تایوان|TZS:دراوی تانزانیا|UAH:دراوی ئۆکرانیا|UGX:دراوی ئوگاندا|UYU:دراوی ئوروگوای|UZS:دراوی ئوزبەکستان|VES:دراوی ڤەنزوێلا|VND:دراوی ڤیەتنام|VUV:دراوی ڤانوواتوو|WST:دراوی ساموا|YER:دراوی یەمەن|ZAR:دراوی ئەفریقای باشوور|ZMW:دراوی زامبیا|ZWG:دراوی زیمبابوی'};
const ckbName=(type,c)=>{const m=CKB_DN[type];if(!m)return null;if(typeof m==='string')CKB_DN[type]=m.split('|').reduce((o,x)=>{const [a,b]=x.split(':');o[a]=b;return o},{});return CKB_DN[type][c]||null};
function dn(type){const b=dnBase(type);return S.lang==='ckb'?{of:c=>ckbName(type,c)||b.of(c)}:b}
function dnBase(type){try{return DN([S.lang,S.lang==='ckb'?'ar':'en'],{type})}   // no Sorani names in the WebView's ICU: Arabic script reads better than English
catch(e){return DN(['en'],{type})}}
const langOpts=()=>Object.keys(I18N).map(k=>`<option value="${k}" ${k===S.lang?'selected':''}>${esc(I18N[k].name)}</option>`).join('');
function countryOpts(){const d=dn('region');return Object.keys(CC).map(c=>({c,n:d.of(c)||c})).sort((a,b)=>a.n.localeCompare(b.n,S.lang)).map(x=>`<option value="${x.c}" ${x.c===S.country?'selected':''}>${esc(x.n)}</option>`).join('')}
function curOpts(){const d=dn('currency');return [...new Set([...Object.values(CC),'USD','EUR'])].map(c=>({c,n:d.of(c)||c})).sort((a,b)=>a.n.localeCompare(b.n,S.lang)).map(x=>`<option value="${x.c}" ${x.c===S.cur?'selected':''}>${esc(x.n)} (${x.c})</option>`).join('')}
const pickers=pre=>`<div class="f"><label class="lbl" for="${pre}-lang">${t('set.lang')}</label><select id="${pre}-lang" data-pick="lang">${langOpts()}</select></div>
  <div class="f"><label class="lbl" for="${pre}-country">${t('set.country')}</label><select id="${pre}-country" data-pick="country">${countryOpts()}</select></div>
  <div class="f"><label class="lbl" for="${pre}-cur">${t('set.cur')}</label><select id="${pre}-cur" data-pick="cur">${curOpts()}</select></div>
  ${S.cur!=='USD'?`<div class="f"><label class="lbl" for="${pre}-usd">${t('set.usd',esc(curSymFixed()))}</label><input id="${pre}-usd" data-pick="usd" inputmode="decimal" autocomplete="off" value="${N(S.usd)}">${FXU[S.cur]?'':`<small class="mut">${t('set.usdHint')}</small>`}</div>`:''}`;
/* ---------- the Sanad mark (same drawing as assets/icon.svg): the "safe to spend" gauge that draws itself ----------
   Used on the welcome screen (tap it to replay) and in the side bar; index.html has the same one as the launch splash. */
const markSvg=(cls='')=>`<svg class="mark ${cls}" viewBox="0 0 1024 1024" role="img" aria-label="${esc(t('app.name'))}"><rect width="1024" height="1024" rx="230" fill="#1E1840"/>
  <circle class="mk-track" cx="512" cy="540" r="250" fill="none" stroke="#fff" stroke-opacity=".14" stroke-width="84" stroke-linecap="round" transform="rotate(135 512 540)"/>
  <circle class="mk-arc" cx="512" cy="540" r="250" fill="none" stroke="#D4F25A" stroke-width="84" stroke-linecap="round" transform="rotate(135 512 540)"/>
  <circle class="mk-dot" cx="738" cy="433" r="56" fill="#FF6A3D"/><circle class="mk-core" cx="512" cy="540" r="62" fill="#D4F25A"/></svg>`;
document.addEventListener('click',e=>{const m=e.target.closest('svg.mark.play');if(m)m.replaceWith(Object.assign(document.createElement('template'),{innerHTML:markSvg('play big')}).content)});
/* ---------- picker: a searchable sheet in place of the system list (language, country, currency, number style) ----------
   The <select> stays the source of truth and keyboard-accessible; a tap opens this sheet instead, which sets the value
   and fires "change", so every existing handler keeps working unchanged. */
const flagOf=c=>/^[A-Z]{2}$/.test(c)?String.fromCodePoint(...[...c].map(x=>0x1F1E6+x.charCodeAt(0)-65)):'';
function pickIcon(kind,v){
  if(kind==='country')return flagOf(v);
  if(kind==='cur'){if(v==='EUR')return '🇪🇺';if(v==='USD')return '🇺🇸';const c=Object.keys(CC).find(k=>CC[k]===v);return c?flagOf(c):'💱'}
  return '';
}
function openPicker(sel){
  const kind=sel.dataset.pick,label=((sel.closest('.f')||document).querySelector('.lbl')||{}).textContent||''.trim();
  let d=$('#pick');if(!d){d=document.createElement('dialog');d.id='pick';d.className='picker';document.body.append(d)}
  // search also by English name and code, so "Iraq", "IQD" or "العراق" all work whatever the interface language
  const en=kind==='country'?DN(['en'],{type:'region'}):kind==='cur'?DN(['en'],{type:'currency'}):null;
  const items=[...sel.options].map(o=>({v:o.value,n:o.textContent,ic:pickIcon(kind,o.value),
    k:catNorm(o.textContent+' '+o.value+' '+(en?(en.of(o.value)||''):''))}));
  const search=items.length>8;
  d.innerHTML=`<div class="pk-h"><b>${esc(label)}</b><button type="button" class="x2" data-act="close-pick" aria-label="${esc(t('close'))}">✕</button></div>
   ${search?`<label class="pk-s"><span aria-hidden="true">🔍</span><input type="search" id="pk-q" placeholder="${esc(t('pick.search'))}" autocomplete="off" spellcheck="false" enterkeyhint="search" aria-label="${esc(t('pick.search'))}"></label>`:''}
   <div class="pk-list" role="listbox" aria-label="${esc(label)}">${items.map(i=>`<button type="button" role="option" class="pk-o ${i.v===sel.value?'on':''}" aria-selected="${i.v===sel.value}" data-pv="${esc(i.v)}" data-k="${esc(i.k)}">${i.ic?`<span class="pk-e" aria-hidden="true">${i.ic}</span>`:''}<span class="pk-n">${esc(i.n)}</span>${i.v===sel.value?'<span class="pk-c" aria-hidden="true">✓</span>':''}</button>`).join('')}</div>
   <p class="pk-none mut" hidden>${t('pick.none')}</p>`;
  d.pickFor=sel;d.style.animation='';d.showModal();settle(d);
  const on=d.querySelector('.pk-o.on');if(on)on.scrollIntoView({block:'center'});
}
document.addEventListener('click',e=>{
  const f=e.target.closest('.picks .f');const sel=f&&f.querySelector('select[data-pick]');
  if(sel&&!e.target.closest('dialog#pick')){e.preventDefault();return openPicker(sel)}
  const o=e.target.closest('#pick .pk-o'),d=$('#pick');
  if(o&&d&&d.pickFor){const s=d.pickFor;d.close();if(s.value!==o.dataset.pv){s.value=o.dataset.pv;s.dispatchEvent(new Event('change',{bubbles:true}))}return}
  if(e.target.closest('#pick [data-act=close-pick]'))d.close();
});
document.addEventListener('keydown',e=>{const s=e.target;if(s.matches&&s.matches('.picks select[data-pick]')&&['Enter',' ','ArrowDown','ArrowUp'].includes(e.key)){e.preventDefault();openPicker(s)}});
document.addEventListener('input',e=>{if(e.target.id!=='pk-q')return;const q=catNorm(e.target.value).trim(),d=$('#pick');let n=0;
  d.querySelectorAll('.pk-o').forEach(o=>{const hit=!q||o.dataset.k.includes(q);o.hidden=!hit;if(hit)n++});d.querySelector('.pk-none').hidden=n>0});
// In-app confirm: the WebView's native confirm() is an old-style box with English OK/CANCEL. Resolves true only on the confirm button.
/* Bottom sheets (settings, add, details, more) open ABOVE the phone's navigation bar, which stays visible and usable:
   a modal dialog would put the bar behind its backdrop and make it inert. Wide screens have no bottom bar: modal there. */
function barTop(){const b=[...document.querySelectorAll('.tabbar,.dock')].find(e=>getComputedStyle(e).display!=='none');return b?b.getBoundingClientRect().top:null}
// the slide-up animation can stall on its first frame (slow emulators, a WebView not drawing yet), leaving a sheet
// 32px low under the bottom bar: once its time is up, drop it so the sheet always ends where it belongs
const settle=d=>setTimeout(()=>{if(d.open)d.style.animation='none'},400);
// keep sheets below the phone's status bar (body::before is exactly that height, see index.html)
const topGap=()=>Math.max(16,(parseFloat(getComputedStyle(document.body,'::before').height)||0)+8);
function openSheet(d){
  if(d.open)return;const top=barTop();
  if(top===null||top<200){d.style.animation='';d.showModal();settle(d);return}
  d.classList.add('over-bar');d.style.bottom=Math.max(0,innerHeight-top)+'px';d.style.maxHeight=Math.round(top-topGap())+'px';
  d.style.animation='';d.show();document.body.classList.add('sheet-open');settle(d);
}
// phone keyboard: a focused text field hides the bottom bar and the + button (CSS body.kb), which Android would lift over the fields
const typing=x=>x&&x.matches&&x.matches("textarea,input:not([type=checkbox]):not([type=radio]):not([type=button]):not([type=submit]):not([readonly]):not([inputmode=none])");
document.addEventListener("focusin",e=>{if(typing(e.target))document.body.classList.add("kb")});
document.addEventListener("focusout",()=>setTimeout(()=>{if(!typing(document.activeElement))document.body.classList.remove("kb")},0));
// keyboard opening or closing resizes the page: re-fit open sheets so a sheet opened while it was up is not left short
let fullH=innerHeight,wasSmall=false;
addEventListener("resize",()=>{fullH=Math.max(fullH,innerHeight);const small=innerHeight<fullH-120;
  if(!small)document.body.classList.remove("kb");else if(typing(document.activeElement))document.body.classList.add("kb");
  // Android's Back closes the keyboard without telling the page: the field kept focus, the keyboard came back on the next
  // tap and that tap landed on its keys (zahraa, run 48540309212). Keyboard gone: let go of the field.
  if(wasSmall&&!small&&typing(document.activeElement))document.activeElement.blur();
  wasSmall=small;
  // a focused field: keep it in view above the keyboard, with its form's submit button when that fits
  // (the ledger's add button sat under the keyboard, karwan run 48545204055)
  // Only a short form on the page itself: scrolling to the setup dialog's far-off button moved the fields under the
  // user's next tap (karwan, nadia, reza, run 48551782333)
  const a=document.activeElement;if(small&&typing(a))setTimeout(()=>{const b=!a.closest("dialog")&&a.form&&a.form.querySelector("button:not([type=button])");
    if(b&&b.getBoundingClientRect().bottom-a.getBoundingClientRect().top<innerHeight*.6)b.scrollIntoView({block:"nearest"});
    if(b||a.closest("dialog"))a.scrollIntoView({block:"nearest"})},50)});
addEventListener("resize",()=>document.querySelectorAll("dialog.sheet.over-bar[open]").forEach(d=>{const top=barTop(),b=top===null?innerHeight:top;
  d.style.bottom=Math.max(0,innerHeight-b)+"px";d.style.maxHeight=Math.round(b-topGap())+"px"}));
// the browser's own "Please fill out this field" bubble is in the system language: say it in the app's
document.addEventListener("invalid",e=>{const x=e.target;const v=x.validity;if(v&&(v.valueMissing||v.rangeOverflow||v.rangeUnderflow)){x.setCustomValidity(v.valueMissing?t("form.req"):`${x.labels&&x.labels[0]?x.labels[0].textContent:""}: ${N(+x.min||0)}–${N(+x.max)}`);x.addEventListener("input",()=>x.setCustomValidity(""),{once:true})}},true);
document.addEventListener('click',e=>{if(e.target.closest('a[href^="privacy.html"]'))history.replaceState(null,'',location.pathname+'#settings')});
const closeSheets=()=>document.querySelectorAll('dialog.sheet.over-bar[open]').forEach(d=>d.close());
document.addEventListener('click',e=>{if(e.target.id==='sheetbg')closeSheets()});
// a very light tick under the finger on the bottom bar (Android; iOS's WebView ignores it)
document.addEventListener('click',e=>{if(e.target.closest('.tabbar button,.dock button'))try{navigator.vibrate&&navigator.vibrate(8)}catch(_){}});   // tap outside closes, like a modal backdrop
// a non-modal dialog fires "close" without bubbling: listen in the capture phase for all of them
document.addEventListener('close',e=>{if(e.target.matches&&e.target.matches('dialog.sheet')){e.target.classList.remove('over-bar');e.target.style.bottom=e.target.style.maxHeight='';
  if(!document.querySelector('dialog.sheet.over-bar[open]'))document.body.classList.remove('sheet-open')}},true);
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&document.body.classList.contains('sheet-open')&&!document.querySelector('dialog:modal')){const o=[...document.querySelectorAll('dialog.sheet.over-bar[open]')].pop();if(o){e.preventDefault();o.close()}}});
// danger: a destructive action — red button that stays disabled until the user types the confirm word (ask.word)
const typedWord=s=>String(s).toLowerCase().normalize('NFC').replace(/[ً-ْـ̇]/g,'').trim();   // ignore harakat, tatweel, Turkish dotted-İ, case
function ask(msg,okText=t('ask.ok'),danger){return new Promise(res=>{let d=$('#ask');if(!d){d=document.createElement('dialog');d.id='ask';d.className='ask';document.body.append(d)}
  const word=t('ask.word');
  d.innerHTML=`<form method="dialog">${danger?'<span tabindex="-1" autofocus></span>':''}${danger?'<span class="ask-ic" aria-hidden="true">⚠️</span>':''}<p>${esc(msg)}</p>
    ${danger?`<label class="lbl" for="ask-w">${t('ask.type',`<b class="ask-word">${esc(word)}</b>`)}</label><input id="ask-w" class="ask-w" autocomplete="off" autocapitalize="off" spellcheck="false">`:''}
    <div class="row-btns"><button class="btn ghost" value="0">${t('ask.no')}</button><button class="btn${danger?' del-ok':''}" value="1" ${danger?'disabled':'autofocus'}>${esc(okText)}</button></div></form>`;
  if(danger){const inp=d.querySelector('#ask-w'),ok=d.querySelector('button[value="1"]');
    inp.oninput=()=>{ok.disabled=typedWord(inp.value)!==typedWord(word)};
    inp.onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();if(!ok.disabled)ok.click()}}}
  d.returnValue='0';d.onclose=()=>res(d.returnValue==='1');d.showModal()})}

/* Edit sheet shared by every item the user makes (goal, debt, wish, ledger entry, circle, hand-entered transaction).
   fields: [{k, l: label key, v, type: 'text'|'money'|'int'|'sel', opts: [[value,label]], max}]
   list (circle members): [{label, locked}] — reorder with ▲▼, remove with ✕; the new order is passed to onSave
   onSave(vals, list) may return false (invalid: keep the sheet open) or a promise; onDel is confirmed with the typed word. */
function openEdit(title,fields,onSave,onDel,list){
  let d=$('#ed');if(!d){d=document.createElement('dialog');d.id='ed';d.className='ask ed';document.body.append(d)}
  const L=list?list.map((x,i)=>({...x,i})):null;
  const keep=()=>fields.forEach(f=>{const el=d.querySelector('#ed-'+f.k);if(el)f.v=el.value});
  const draw=()=>{d.innerHTML=`<form class="form" id="edf"><h3 tabindex="-1" autofocus style="outline:none">${esc(title)}</h3>
    ${fields.map(f=>`<label class="lbl" for="ed-${f.k}">${t(f.l)}</label>${f.type==='sel'
      ?`<select id="ed-${f.k}">${f.opts.map(([v,l])=>`<option value="${esc(v)}" ${String(v)===String(f.v)?'selected':''}>${esc(l)}</option>`).join('')}</select>`
      :`<input id="ed-${f.k}" value="${esc(f.type==='money'&&typeof f.v==='number'?N(f.v):f.v!=null?f.v:'')}" ${f.type==='money'?'data-money inputmode="decimal"':f.type==='int'?'type="number" inputmode="numeric"':''} ${f.max?`maxlength="${f.max}"`:''} autocomplete="off">`}`).join('')}
    ${L?`<span class="lbl">${t('ed.order')}</span><ol class="ed-list">${L.map((x,j)=>`<li><b>${N(j+1)}</b><span>${esc(x.label)}</span>
      <button type="button" class="btn ghost sm" data-mv="${j}:-1" ${j?'':'disabled'} aria-label="${esc(t('ed.up'))}">▲</button><button type="button" class="btn ghost sm" data-mv="${j}:1" ${j<L.length-1?'':'disabled'} aria-label="${esc(t('ed.down'))}">▼</button>
      ${x.locked||L.length<3?'':`<button type="button" class="btn ghost sm danger" data-rmi="${j}" aria-label="${esc(t('ed.del'))}">✕</button>`}</li>`).join('')}</ol>`:''}
    <div class="row-btns">${onDel?`<button type="button" class="btn ghost sm danger" data-ed-del>🗑️ ${t('ed.del')}</button>`:''}<button type="button" class="btn ghost" data-ed-close>${t('ask.no')}</button><button class="btn">${t('save')}</button></div></form>`;
    d.querySelector('form').onsubmit=e=>{e.preventDefault();keep();const vals=Object.fromEntries(fields.map(f=>[f.k,f.v]));
      Promise.resolve(onSave(vals,L)).then(ok=>{if(ok!==false){d.close();save();refresh();toast(t('ed.savedMsg'))}})}};
  d.onclick=e=>{const b=e.target.closest('button');if(!b||b.type==='submit')return;
    if(b.dataset.mv){keep();const [j,s]=b.dataset.mv.split(':').map(Number);[L[j],L[j+s]]=[L[j+s],L[j]];draw()}
    else if(b.dataset.rmi!=null){keep();L.splice(+b.dataset.rmi,1);draw()}
    else if('edClose' in b.dataset)d.close();
    else if('edDel' in b.dataset)ask(t('ed.delQ',fields[0].v),t('ed.del'),true).then(ok=>{if(!ok)return;onDel();d.close();save();refresh();toast(t('ed.delMsg'))})};
  draw();d.showModal();
}
const moneyIn=v=>{const r=amountOf(String(v||''));return r?r.a:0};
// circle members by index after a reorder/removal: payments recorded per month follow the person, not the slot
function setCircleMembers(L){const c=S.circle,old=L.map(x=>x.i);
  for(const m of Object.keys(c.paid))c.paid[m]=c.paid[m].map(j=>old.indexOf(j)).filter(j=>j>=0);
  c.members=old.map(i=>c.members[i])}
function editCircle(){const c=S.circle;
  openEdit(t('ed.circle'),[{k:'n',l:'cir.name',v:nm(c.n),max:30},{k:'amt',l:'cir.amt',v:rnd(c.amt),type:'money'}],
    (v,L)=>{const a=moneyIn(v.amt);if(!v.n.trim()||!(a>0)){toast(t('led.need'));return false}
      const gone=c.members.filter((_,i)=>!L.some(x=>x.i===i));
      const apply=()=>{c.n=v.n.trim();c.amt=a;setCircleMembers(L)};
      if(!gone.length)return apply();
      return ask(t('ed.rmMembers',gone.map(nm).join(t('sep'))),t('ed.del'),true).then(ok=>ok?apply():false)},
    null,c.members.map(m=>({label:nm(m),locked:isMe(m)})))}
function editGoal(i){const g=S.goals[i];
  openEdit(t('ed.goal'),[{k:'n',l:'goal.name',v:nm(g.n),max:30},{k:'target',l:'goal.target',v:rnd(g.target),type:'money'},{k:'saved',l:'ed.savedSoFar',v:rnd(g.saved),type:'money'},{k:'m',l:'goal.monthly',v:rnd(g.m),type:'money'}],
    v=>{const target=moneyIn(v.target),m=moneyIn(v.m),saved=Math.max(0,moneyIn(v.saved));if(!v.n.trim()||!(target>0)||!(m>0)){toast(t('led.need'));return false}
      Object.assign(g,{n:v.n.trim(),target,m,saved:Math.min(saved,target)})},
    ()=>goalRemove(i))}
// deposits point at their goal by index: re-point them when a goal goes, or deleting one later takes money off another goal
function goalRemove(i){S.goals.splice(i,1);S.added.forEach(x=>{if(x.gi===i)delete x.gi;else if(x.gi>i)x.gi--})}
// instalments already paid are history: write them into the record before a debt changes or is deleted, so past balances never move
function freezeDebt(i){const d=S.debts[i];if(!d||!isReal())return;
  generateReal().filter(x=>x.di===i).forEach(({di,...x})=>S.added.push({...x,id:x.id+'d'+i}));d.from=Date.now()}
function editDebt(i){const d=S.debts[i];
  openEdit(t('ed.debt'),[{k:'n',l:'debt.name',v:nm(d.n),max:30},{k:'b',l:'debt.bal',v:rnd(d.b),type:'money'},{k:'r',l:'debt.rate',v:d.r,type:'int'},{k:'min',l:'debt.min',v:rnd(d.min),type:'money'},{k:'day',l:'debt.day',v:d.day,type:'int'}],
    v=>{const b=moneyIn(v.b),min=moneyIn(v.min);if(!v.n.trim()||!(b>0)||!(min>0)){toast(t('led.need'));return false}
      freezeDebt(i);Object.assign(d,{n:v.n.trim(),b,min,r:Math.min(200,Math.max(0,+v.r||0)),day:Math.min(28,Math.max(1,parseInt(v.day,10)||d.day))})},
    ()=>{freezeDebt(i);S.debts.splice(i,1)})}
function editWish(i){const w=S.wish[i];
  openEdit(t('ed.wish'),[{k:'n',l:'cool.what',v:nm(w.n),max:40},{k:'a',l:'cool.price',v:rnd(w.a),type:'money'}],
    v=>{const a=moneyIn(v.a);if(!v.n.trim()||!(a>0)){toast(t('led.need'));return false}Object.assign(w,{n:v.n.trim(),a})},
    ()=>S.wish.splice(i,1))}
function editEntry(id){const x=S.ledger.find(y=>String(y.id)===String(id));if(!x)return;
  openEdit(t('ed.entry'),[{k:'p',l:'led.name',v:nm(x.p),max:30},{k:'a',l:'led.amount',v:rnd(Math.abs(x.a)),type:'money'},{k:'d',l:'led.dir',v:x.a<0?-1:1,type:'sel',opts:[[1,t('led.dirMine')],[-1,t('led.dirTheirs')]]},{k:'note',l:'led.why',v:nm(x.note||''),max:40}],
    v=>{const a=moneyIn(v.a);if(!v.p.trim()||!(a>0)){toast(t('led.need'));return false}Object.assign(x,{p:v.p.trim(),a:a*(+v.d||1),note:v.note.trim()})},
    ()=>{S.ledger=S.ledger.filter(y=>y!==x)})}
function editTx(id){const x=S.added.find(y=>y.id===id);if(!x)return;const out=x.a<0;
  openEdit(t('ed.tx'),[{k:'m',l:'ed.txName',v:x.m,max:40},{k:'a',l:'led.amount',v:rnd(Math.abs(x.a)),type:'money'},
    ...(out?[{k:'cat',l:'txd.cat',v:x.cat,type:'sel',opts:[...SPEND_CATS,'save','other'].filter((k,j,a)=>CATS[k]&&a.indexOf(k)===j).map(k=>[k,CATS[k].e+' '+cn(k)])}]:[])],
    v=>{const a=moneyIn(v.a);if(!v.m.trim()||!(a>0)){toast(t('led.need'));return false}Object.assign(x,{m:v.m.trim(),a:out?-a:a,e:Date.now()},out?{cat:v.cat}:{});$('#txd').close()},
    null)}
// Every stored amount, as one plain object: used to undo a round trip (IQD→USD→IQD would otherwise drift by the cents rounding)
function moneyOf(st){return {tx:st.added.map(x=>[x.id,x.a,x.fx||0]),goals:st.goals.map(g=>[g.target,g.saved,g.m]),debts:st.debts.map(d=>[d.b,d.min]),
  wish:st.wish.map(w=>w.a),circle:st.circle?st.circle.amt:null,ledger:st.ledger.map(l=>l.a),extra:st.extra,skipped:st.skipped,
  profile:st.profile?['salary','bal','rent','ampPrice'].map(k=>st.profile[k]||0):null}}
// Converts every stored amount of `st` (in place) from its currency to `cur` at the USD cross-rate. Also used by sync,
// when the other device switched currency, so both copies are in one currency before they are merged.
function convertState(st,cur,usd){
  const dp=10**curFd(cur),f=usd/st.usd,cv=x=>Math.round(x*f*dp)/dp;   // dinar has no fils in practice, dollar keeps cents
  st.added.forEach(x=>{x.a=cv(x.a);if(x.fx)x.fx=cv(x.fx)});
  st.goals.forEach(g=>{g.target=cv(g.target);g.saved=cv(g.saved);g.m=cv(g.m)});
  st.debts.forEach(d=>{d.b=cv(d.b);d.min=cv(d.min)});st.wish.forEach(w=>w.a=cv(w.a));if(st.circle)st.circle.amt=cv(st.circle.amt);st.ledger.forEach(l=>l.a=cv(l.a));
  st.extra=cv(st.extra);st.skipped=cv(st.skipped);
  if(st.profile)['salary','bal','rent','ampPrice'].forEach(k=>st.profile[k]=cv(st.profile[k]||0));
  st.cur=cur;st.usd=usd;return st;
}
function restoreMoney(st,m){
  const byId=new Map(m.tx.map(r=>[r[0],r]));st.added.forEach(x=>{const r=byId.get(x.id);if(r){x.a=r[1];if(r[2])x.fx=r[2]}});
  st.goals.forEach((g,i)=>{[g.target,g.saved,g.m]=m.goals[i]});st.debts.forEach((d,i)=>{[d.b,d.min]=m.debts[i]});st.wish.forEach((w,i)=>w.a=m.wish[i]);
  if(st.circle)st.circle.amt=m.circle;st.ledger.forEach((l,i)=>l.a=m.ledger[i]);st.extra=m.extra;st.skipped=m.skipped;
  if(st.profile)['salary','bal','rent','ampPrice'].forEach((k,i)=>st.profile[k]=m.profile[i]);
}
// Switching currency converts every stored amount at the USD cross-rate so the user's records stay coherent
var fxUndo=null;   // {cur,usd,before,after}: switching straight back, with nothing changed since, restores the exact amounts
async function setCurrency(cur){
  if(cur===S.cur)return;
  const nu=FXU[cur]||1;
  if(!S.added.length&&!S.profile){const d=DEF(nu,cur);['goals','debts','wish','circle','ledger','extra'].forEach(k=>S[k]=d[k])}
  else{
    const r=nu/S.usd;   // show "1 USD = 1,520 IQD" rather than "1 IQD = 0.000658 USD"
    if(!await ask(r>=1?t('set.convert',S.cur,cur,N(r,{maximumSignificantDigits:4})):t('set.convertInv',S.cur,cur,N(1/r,{maximumSignificantDigits:4}))))return false;
    const back=fxUndo&&fxUndo.cur===cur&&JSON.stringify(moneyOf(S))===fxUndo.after&&fxUndo,from={cur:S.cur,usd:S.usd},before=JSON.stringify(moneyOf(S));
    if(back){restoreMoney(S,JSON.parse(back.before));S.cur=cur;S.usd=back.usd;fxUndo=null;return true}
    convertState(S,cur,nu);
    fxUndo={...from,before,after:JSON.stringify(moneyOf(S))};
  }
  S.cur=cur;S.usd=nu;return true;
}
let regionPicked=false;   // the user chose a country or currency: a late SIM/network guess must not overwrite it
async function onPick(el){
  const k=el.dataset.pick,v=el.value;if(k==='country'||k==='cur')regionPicked=true;console.info('[sanad] picked',k,v,'was',S.country,S.cur);   // a currency that 'changed by itself' (karwan, run 48545204055) shows here
  if(k==='lang'&&I18N[v])S.lang=v;
  else if(k==='country'&&CC[v]){S.country=v;if(CC[v]!==S.cur)await setCurrency(CC[v])}
  else if(k==='cur'&&/^[A-Z]{3}$/.test(v)){if(await setCurrency(v)===false){el.value=S.cur;return}}
  else if(k==='digits'){S.digits=['arab','latn'].includes(v)?v:'auto';for(const x in NFC)delete NFC[x]}
  else if(k==='usd'){const r=amountOf(String(v)),n=r?r.a:0;if(!(n>0))return;S.usd=n;save();refresh();return}   // typing a rate: no full re-render of the sheet so focus stays
  save();applyLang();refresh();
  if($('#set').open)openSettings();
  if($('#ob').open&&!S.onboarded)openOnboard(1);
}

/* ---------- settings: backup is free forever ---------- */
function openSettings(){
  const ago=lastBk()?Math.floor((Date.now()-lastBk())/DAY):null,d=$('#set'),native=!!fsys(),au=autoAt();
  d.innerHTML=`<div class="sheet-h"><b>${t('set.title')}</b><button class="x2" data-act="close-dlg" aria-label="${esc(t('close'))}">✕</button></div>
  <div class="sheet-b">
   <div class="picks">${pickers('set')}<div class="f"><label class="lbl" for="set-digits">${t('set.digits')}</label><select id="set-digits" data-pick="digits">${['auto','arab','latn'].map(k=>`<option value="${k}" ${(S.digits||'auto')===k?'selected':''}>${esc(t('digits.'+k))}</option>`).join('')}</select></div></div>
   <div class="ins" style="--c:var(--ok)"><span class="e">💾</span><div><h4>${t('set.bk.h')}</h4><p>${native&&lsGet(BK_OFF)?t('bk.offNote'):native?(au?t(isIos()?'bk.autoOnIos':'bk.autoOn',fDate(au,{day:'numeric',month:'long'})+' '+fTime(au)):t('bk.autoNone')):`${ago===null?t('set.bk.never'):ago===0?t('set.bk.today'):t('set.bk.ago',days(ago))} ${t('set.bk.p')}`}</p>
    <div class="row-btns" style="justify-content:flex-start;margin-top:8px">${native?`<button class="btn sm" data-act="share-bk">${t('bk.share')}</button>`:`<button class="btn sm" data-act="backup">${t('set.bk.down')}</button>`}<button class="btn ghost sm" data-act="restore">${t('set.bk.up')}</button>${native?`<button class="btn ghost sm" data-act="bk-auto">${t(lsGet(BK_OFF)?'bk.on':'bk.off')}</button>`:''}</div></div></div>
   ${fsys()&&gd()?cloudCard():''}
   <div class="f"><span class="lbl">${t('set.skin')}</span><div class="skins" role="group" aria-label="${esc(t('set.skin'))}">${[1,2,3].map(k=>`<button class="skin-opt ${S.skin===k?'on':''}" data-skin="${k}" aria-pressed="${S.skin===k}"><i style="${k===1?'background:linear-gradient(135deg,#1E1840 55%,#D4F25A 55%)':k===2?'background:linear-gradient(135deg,#FFD23F 55%,#FF5D8F 55%);border:2px solid #121014;box-shadow:3px 3px 0 #121014':'background:radial-gradient(circle at 50% 120%,#00C2A8,transparent 60%),linear-gradient(140deg,#6C5CE7,#3B2FB0);border-radius:19px'}"></i>${t('skin.'+k)}</button>`).join('')}</div></div>
   <div class="kv"><span>${t('set.theme')}</span><button class="btn ghost sm" data-act="theme">◐ ${t('set.themeBtn')}</button></div>
   <div class="kv"><span>${t('set.data')}: <b>${t(isReal()?'set.modeReal':'set.modeDemo')}</b></span>${REAL?`<button class="btn sm" data-act="to-real">${t('set.toReal')}</button>`:isReal()?`<button class="btn ghost sm" data-act="to-demo">${t('set.toDemo')}</button>`:`<button class="btn sm" data-act="onboard">${t('ob.start')}</button>`}</div>
   ${isReal()&&!REAL?`<small class="mut" style="margin-top:-8px">${t('set.demoNote')}</small>`:''}
   <div class="kv"><span>${t('set.income')}</span><button class="btn ghost sm" data-act="onboard">${t('set.redo')}</button></div>
   <div class="kv"><span>${t('plans.current')}: <b>${t('plan.'+S.plan)}</b></span><button class="btn ghost sm" data-act="activate">🔑 ${t('set.activate')}</button></div>
   <div class="kv"><span>${t('set.privacy')}</span><a class="btn ghost sm" href="privacy.html?app&t=${getComputedStyle(document.documentElement).colorScheme==='dark'?'dark':'light'}${S.lang==='ar'?'':['fa','ckb'].includes(S.lang)?'#'+S.lang:'#en'}">🔒 ${t('set.privacyBtn')}</a></div>
   <div class="kv"><span>${t('set.wipe')}</span><button class="btn ghost sm" data-act="wipe" style="color:var(--coral)">🗑️ ${t('set.wipeBtn')}</button></div>
   ${SUPPORT_WA&&!STORE?`<div class="kv"><span>${t('set.help')}</span><a class="btn ghost sm" href="https://wa.me/${SUPPORT_WA.replace(/\D/g,'')}" target="_blank" rel="noopener">💬 ${t('set.wa')}</a></div>`:''}
   <p class="mut" style="font-size:12.5px">${t('set.pledge')}</p>
  </div>`;
  openSheet(d);
}
function backup(){
  const blob=new Blob([backupJson()],{type:'application/json'});
  const u=URL.createObjectURL(blob),a=document.createElement('a');a.href=u;a.download=`sanad-backup-${new Date().toISOString().slice(0,10)}.json`;
  document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),1000);
  markBackup();
}

/* ---------- onboarding: first picture of your money in the first session ---------- */
const fld=(n,l,ph,v,req)=>`<div class="f"><label class="lbl" for="ob-${n}">${l}</label><input id="ob-${n}" name="${n}" inputmode="decimal" autocomplete="off" placeholder="${esc(ph)}" value="${v?N(v):''}" ${req?'required':''}></div>`;
// the examples are written in the money of the language's home country: rescale them when the chosen currency is far off
const EX_CUR={ar:'IQD',ckb:'IQD',fa:'IRR',ur:'PKR',hi:'INR',tr:'TRY',id:'IDR',en:'USD',fr:'EUR',de:'EUR',es:'MXN',pt:'BRL'};
const exPh=k=>{const s=t(k),r=FXU[S.cur]/FXU[EX_CUR[S.lang]||'USD'],a=amountOf(s);
  return a&&(r>5||r<.2)?s.match(/^[^\d\u0660-\u0669\u06F0-\u06F9\u0966-\u096F]*/)[0]+N(nice(a.a*r)):s};
function openOnboard(step){
  const d=$('#ob'),p=S.profile||{},gen=GEN_COUNTRIES.includes(S.country)||p.amps>0;
  // the heading takes the dialog's initial focus: otherwise it lands on the language list, which iOS pops open at launch
  if(step===1)d.innerHTML=`<div class="ob">${markSvg('play big')}<h2 tabindex="-1" autofocus style="outline:none">${t('ob.h')}</h2><p class="mut">${t('ob.p')}</p>
    <div class="picks">${pickers('ob')}</div>
    <button class="btn lime" data-ob="2">${t('ob.start')}</button><button class="link" data-ob="demo">${t('ob.demo')}</button><small class="mut">${t('ob.trust')}</small></div>`;
  else if(step===2)d.innerHTML=`<form class="ob" id="obf"><h2>${t('ob2.h')}</h2><p class="mut" style="font-size:13px">${t('ob2.p')}</p>
    ${fld('salary',t('ob2.salary'),exPh('ob2.salaryPh'),p.salary,true)}
    ${fld('bal',t('ob2.bal'),exPh('ob2.balPh'),p.bal,true)}
    ${fld('rent',t('ob2.rent'),t('ob2.rentPh'),p.rent)}
    ${gen?`<div class="two">${fld('amps',t('ob2.amps'),t('ob2.ampsPh'),p.amps)}${fld('ampPrice',t('ob2.ampPrice'),exPh('ob2.ampPricePh'),p.ampPrice)}</div>`:''}
    <div class="f"><label class="lbl" for="ob-payday">${t('ob2.payday')}</label><input id="ob-payday" name="payday" type="number" inputmode="numeric" min="1" max="28" value="${(p.payday|0)||1}"></div>
    <button class="btn lime">${t('ob2.go')}</button>${S.onboarded?`<button type="button" class="link" data-ob="close">${t('ask.no')}</button>`:`<button type="button" class="link" data-ob="demo">${t('ob.demo')}</button>`}</form>`;
  else d.innerHTML=`<div class="ob"><span class="pill" style="justify-self:center">${t('safe.today')}</span><div class="big ob-amt" style="margin:0${M(Math.max(0,A.safe)).replace(/<[^>]*>/g,"").length>11?";font-size:clamp(26px,9vw,48px)":""}">${M(Math.max(0,A.safe))}</div>
    <p class="mut">${t(A.fixedLeft>0?'ob3.p':'ob3.p0',days(A.toPay),M(A.fixedLeft),M(SAVE_TARGET))}</p>
    <p class="mut" style="font-size:12.5px">${t('ob3.real')}</p>
    <button class="btn lime" data-ob="done">${t('ob3.go')}</button></div>`;
  if(!d.open)d.showModal();
}
function submitOnboard(form){
  const f=new FormData(form),g=k=>{const r=amountOf(f.get(k)||'');return r?Math.abs(r.a):0};
  const salary=g('salary');if(!salary||/[-−]/.test(f.get('salary')||'')){toast(t('ob2.need'));return}   // a negative salary is a typo, not an income
  if(REAL){S=REAL;REAL=null}   // onboarding from inside the demo sandbox edits the real record
  // setting up again moves the start (t0) to now: the salary, rent and instalments already shown would vanish from past months,
  // so write them into the record first (di keeps two debts with the same amount and day apart)
  if(isReal()&&S.profile)generateReal().forEach(({di,...x})=>S.added.push({...x,id:x.id+(di!=null?'d'+di:'')+'p'}));
  const payday=Math.min(28,Math.max(1,parseInt(f.get('payday'),10)||1));
  S.profile={salary,bal:/[-−]/.test(f.get('bal')||'')?-g('bal'):g('bal'),rent:g('rent'),amps:Math.min(100,g('amps')),ampPrice:g('ampPrice'),payday,t0:Date.now()};
  if(!isReal()){
    // entering real mode: drop the demo examples (their names are translation keys starting with "@"), keep the goals/debts the user made;
    // expenses typed while exploring were tries on demo money: they would count against the real day's limit (sam, run 48530180977)
    S.added=[];
    const mine=x=>!(typeof x.n==='string'&&x.n[0]==='@');
    S.goals=S.goals.filter(mine);S.debts=S.debts.filter(mine);S.wish=S.wish.filter(mine);
    S.ledger=S.ledger.filter(x=>!(typeof x.p==='string'&&x.p[0]==='@'));
    if(S.circle&&typeof S.circle.n==='string'&&S.circle.n[0]==='@')S.circle=null;
    S.cancelled=[];S.cuts={};S.mode='real';
  }
  S.onboarded=1;save();refresh();openOnboard(3);
}

/* ---------- circle (rotating savings club) and the family debt book: records only, no money moves ---------- */
function circleState(){
  const c=S.circle,n=c.members.length,cur=monthIdx(new Date()),i=cur-c.start;
  return {c,n,cur,i,k:Math.max(0,Math.min(n-1,i)),pot:c.amt*n,me:c.members.findIndex(isMe),paid:c.paid[cur]||[]};
}
const initial=x=>esc((nm(x).trim()[0]||'?').toUpperCase());
function ledgerSection(){   // id="led": the Circle tab opens with a button that jumps here
  const open=S.ledger.filter(x=>!x.settled),mine=sum(open.filter(x=>x.a>0).map(x=>x.a)),owe=-sum(open.filter(x=>x.a<0).map(x=>x.a));
  const people={};open.forEach(x=>(people[x.p]=people[x.p]||[]).push(x));
  return `<section class="c s12" id="led"><div class="ch"><h3>${t('led.title')}</h3><span class="mut" style="font-size:13px">${t('led.sub')}</span></div>
    <div class="ledger-sum"><div><small class="mut">${t('led.owedToYou')}</small><b class="pos">${M(mine)}</b></div><div><small class="mut">${t('led.youOwe')}</small><b style="color:var(--coral)">${M(owe)}</b></div></div>
    ${Object.entries(people).map(([p,L])=>{const net=sum(L.map(x=>x.a));return `<div class="person"><span class="av">${initial(p)}</span><div class="tx-m"><b>${esc(nm(p))}</b><span class="led-es">${L.map(x=>`<button class="led-e" data-entry="${esc(x.id)}" aria-label="${esc(t('ed.edit'))}">${esc(nm(x.note)||'—')}${DOT()}${M(Math.abs(x.a))} ✏️</button>`).join('')}</span></div>
      <div class="tx-a"><b class="${net>0?'pos':''}" style="${net<0?'color:var(--coral)':''}">${net===0?t('led.even'):t(net>0?'led.theyOwe':'led.iOwe',M(Math.abs(net)))}</b><div class="row-btns">${net>0?`<button class="btn ghost sm" data-act="remind" data-p="${esc(p)}">💬 ${t('led.remind')}</button>`:''}<button class="btn sm" data-act="settle" data-p="${esc(p)}">${t('led.settle')}</button></div></div></div>`}).join('')||`<p class="mut">${t('led.none')}</p>`}
    <form class="form" id="lf"><input name="p" placeholder="${esc(t('led.name'))}" required maxlength="30"><input name="a" data-money inputmode="decimal" placeholder="${esc(t('led.amount'))}" required style="max-width:170px"><select name="d" aria-label="${esc(t('led.dir'))}"><option value="1">${t('led.dirMine')}</option><option value="-1">${t('led.dirTheirs')}</option></select><input name="note" placeholder="${esc(t('led.why'))}" maxlength="40"><button class="btn sm">${t('add')}</button></form></section>`;
}
const noCircle=()=>`<div class="grid fade"><section class="c s12"><div class="ch"><h3>${t('nav.circle')}</h3></div><p class="mut" style="margin-bottom:10px">${t('cir.none')}</p>${circleForm()}</section>${ledgerSection()}</div>`;
function vCircle(){
  if(!S.circle)return noCircle();
  const {c,n,cur,i,k,pot,me,paid}=circleState(),mName=m=>fDate(new Date(Math.floor(m/12),m%12,1),{month:'long',year:'numeric'});
  const myTurn=c.start+me,left=myTurn-cur,running=i>=0&&i<n;
  return `<div class="grid fade">
  <section class="c hero s7"><div class="hero-top"><span class="pill">${t('cir.pill')}</span><span class="op">${t('cir.meta',P('u.member',n),M(c.amt))}</span></div>
    <h2 style="font-size:26px;margin:14px 0 4px">${esc(nm(c.n))}</h2>
    ${running?`<p class="hero-sub">${t('cir.turn',esc(nm(c.members[k])),M(pot))}</p>`:`<p class="hero-sub">${t(i<0?'cir.notStarted':'cir.finished')}</p>`}
    ${me>=0?`<p class="hero-sub">${t('cir.yours',mName(myTurn))} ${left>0?t('cir.inMonths',months(left)):left===0?t('cir.thisMonth'):t('cir.received')}</p>`:''}
    <div class="meter" role="progressbar" aria-valuenow="${paid.length}" aria-valuemin="0" aria-valuemax="${n}" aria-label="${esc(t('cir.paidAria'))}"><i style="width:${paid.length/n*100}%"></i></div>
    <div class="row-btns" style="justify-content:flex-start">
      ${running&&me>=0?(paid.includes(me)?`<span class="bd ok">${t('cir.youPaid')}</span>`:`<button class="btn lime" data-act="pay-circle">${t('cir.pay',M(c.amt))}</button>`):''}
      ${running&&k===me&&!c.got[cur]?`<button class="btn lime" data-act="got-circle">${t('cir.got',M(pot))}</button>`:''}
      <button class="btn ghost" data-act="invite">📨 ${t('cir.invite')}</button><button class="btn ghost sm" data-act="end-circle">${t('cir.end')}</button></div>
    <p class="op" style="font-size:12.5px;margin-top:12px">${t('cir.note',N(paid.length),N(n))}</p></section>
  <section class="c s5"><div class="ch"><h3>${t('cir.order')}</h3><button class="btn ghost sm" data-act="edit-circle">✏️ ${t('ed.edit')}</button></div><p class="mut" style="font-size:13px;margin:-6px 0 8px">${t('cir.orderSub')}</p>
    ${c.members.map((m,j)=>{const mo=c.start+j,st=mo<cur?t('cir.took'):mo===cur?t('cir.takesNow'):mName(mo);return `<div class="mem ${mo===cur?'now':''}"><span class="av">${initial(m)}</span><div class="tx-m"><b>${esc(nm(m))}</b><small>${st}</small></div>
      ${running?(j===me?(paid.includes(j)?`<span class="bd ok">${t('cir.paid')}</span>`:`<span class="bd warn">${t('cir.youNotYet')}</span>`):`<button class="chip ${paid.includes(j)?'on':''}" data-paid="${j}" aria-pressed="${paid.includes(j)}">${t(paid.includes(j)?'cir.paid':'cir.notPaid')}</button>`):''}</div>`}).join('')}
    <form class="form" id="cf"><input name="n" placeholder="${esc(t('cir.newMember'))}" required maxlength="20"><button class="btn sm">${t('add')}</button></form></section>
  ${ledgerSection()}
  </div>`;
}
function shareText(text,done){
  // the native share sheet works even after an await (the WebView's share/clipboard need a fresh tap)
  const SH=window.Capacitor&&Capacitor.Plugins&&Capacitor.Plugins.Share;
  if(SH&&fsys()){SH.share({text}).catch(()=>{});return}
  if(navigator.share){navigator.share({text}).catch(()=>{});return}
  const ok=()=>toast(done),fail=()=>toast(t('share.fail')+' '+esc(text));
  try{navigator.clipboard.writeText(text).then(ok,fail)}catch(_){fail()}
}

/* ---------- natural-language quick add ---------- */
function seps(){const p=NF().formatToParts(12345.6);return {d:(p.find(x=>x.type==='decimal')||{value:'.'}).value,g:(p.find(x=>x.type==='group')||{value:','}).value}}
// amounts as people type them: local digits, thousands separators, local decimal mark, and words like "thousand" / "ألف"
function amountOf(s){
  s=String(s).normalize('NFC').replace(/[٠-٩]/g,c=>c.charCodeAt(0)-1632).replace(/[۰-۹]/g,c=>c.charCodeAt(0)-1776).replace(/[०-९]/g,c=>c.charCodeAt(0)-2406).replace(/٫/g,'.');
  // thousands separators: the locale's own (e.g. "." in pt-BR / de) plus the common ones, never the locale's decimal mark
  const {d,g}=seps(),grp=[',','٬',"'",'’',' ',' ',' ',g].filter(x=>x!==d);
  // a separator counts as grouping when 3 digits follow it, or Indian-style 2-digit groups lead to a final 3 (15,00,000)
  const G='['+grp.map(reEsc).join('')+']';
  s=s.replace(new RegExp('(\\d)'+G+'(?=(?:\\d{2}'+G+')*\\d{3}(?!\\d))','g'),'$1');
  // the decimal mark used twice in one number (1,500,000 typed in French, 1.500.000 in English) can only be grouping
  s=s.replace(new RegExp('\\d{1,3}(?:'+reEsc(d)+'\\d{3}){2,}(?!\\d)','g'),x=>x.split(d).join(''));
  if(d!=='.')s=s.replace(new RegExp('(\\d)'+reEsc(d)+'(\\d)','g'),'$1.$2');
  const m=s.match(/\d+(?:\.\d+)?/);if(!m)return null;
  // NFC on both sides: some scripts (e.g. Devanagari nukta letters) have two encodings of the same letter
  // no lookbehind: Safari before iOS 16.4 rejects it, and the app supports iOS 16.0 — the word itself is group 2
  const word=w=>w?s.match(new RegExp('(^|[^\\p{L}\\p{M}])('+w.normalize('NFC')+')(?![\\p{L}\\p{M}])','iu')):null;
  const suf=s.slice(m.index+m[0].length).match(/^\s*([kKmM])(?![\p{L}])/u);
  // lakh (1e5) and crore (1e7) are shared across South Asia, so they are understood in every language
  const cw=word('crores?|करोड़|کروڑ|কোটি'),lw=cw?null:word('lakhs?|lacs?|लाख|لاکھ|লাখ');
  const mw=cw||lw?null:word(t('amt.m')),kw=cw||lw||mw?null:word(t('amt.k'));
  const mul=cw?1e7:lw?1e5:mw||(suf&&/m/i.test(suf[1]))?1e6:kw||suf?1e3:1;
  const a=Math.round(parseFloat(m[0])*mul*100)/100;if(!(a>0)||a>1e12)return null;
  let rest=s.replace(m[0]+(suf?suf[0]:''),' ');for(const w of [cw,lw,mw,kw])if(w)rest=rest.replace(w[2],' ');
  return {a,rest:rest.replace(/\s+/g,' ').trim()};
}
function parse(s){
  const r=amountOf(s);if(!r)return null;const a=r.a,text=r.rest,kw=t('kw')||{},lo=text.toLowerCase();
  const inc=new RegExp(t('kw.inc'),'iu').test(text)||isIncomeText(text);
  const cat=inc?'income':guessCat(text,kw,S.added.filter(x=>x.u&&x.m!==cn(x.cat)))||'other';   // app-cats.js: wide vocabulary + the user's own history
  return {a:inc?a:-a,cat,m:text||cn(cat)};
}

/* ---------- shell ---------- */
let view='home';
function applyLang(){
  const h=document.documentElement;h.lang=S.lang;h.dir=isRtl()?'rtl':'ltr';if(window.legacyCss)legacyCss();
  document.title=t('app.title');
  $('#qa').placeholder=t('qa.ph');$('#qa').setAttribute('aria-label',t('qa.aria'));
  document.querySelectorAll('[data-act=settings]').forEach(b=>b.setAttribute('aria-label',t('set.title')));
  $('.fab').setAttribute('aria-label',t('add.title'));
  [['add','add.title'],['txd','txd.title'],['set','set.title'],['ob','ob.h'],['more','nav.more']].forEach(([id,k])=>$('#'+id).setAttribute('aria-label',t(k)));
}
function shell(){
  const nav=VIEWS.map(([k,i])=>`<button class="nb ${view===k?'on':''}" data-go="${k}" ${view===k?'aria-current="page"':''}>${icon(i)}<span>${t('nav.'+k)}</span>${k==='circle'?`<span class="tag">${t('new')}</span>`:''}</button>`).join('');
  $('#side').innerHTML=`<div class="brand"><span class="logo">${markSvg()}</span><div>${t('app.name')}<small>${t('app.tag')}</small></div></div>${nav}
   <div class="side-foot"><div class="streak" style="display:flex;gap:10px;align-items:center">${homeSvg(A.palmDays,52)}<div><small class="mut">${t('palm.title')}</small><div>${t('palm.grownShort',days(A.palmDays))}</div><small class="mut">🔥 ${t('palm.streak',days(A.streak))}</small></div></div>
   <div style="display:flex;justify-content:space-between;align-items:center;gap:8px"><span class="bd ${S.plan==='free'?'vio':'ok'}">${t('plan.'+S.plan)}</span><button class="btn ghost sm" data-act="settings">⚙️ ${t('set.short')}</button></div></div>`;
  navPop=view!==lastView;   // the active tab only bounces when the page really changed, not on every redraw
  $("#tabbar").innerHTML=VIEWS.map(([k,i])=>`<button class="${view===k?"on":""} ${view===k&&navPop?"pop":""}" data-go="${k}">${icon(i,22)}<span>${t('nav.'+k)}</span></button>`).join('');
  const h=new Date().getHours();
  const eye=$('#eye');eye.innerHTML=icon(S.hide?'eyeoff':'eye',22);eye.setAttribute('aria-label',t(S.hide?'eye.show':'eye.hide'));eye.setAttribute('aria-pressed',String(!!S.hide));eye.title=t(S.hide?'eye.show':'eye.hide');
  $('#hello').textContent=t(h<12?'hi.morning':h<18?'hi.day':'hi.evening');
  $('#today').textContent=fDate(Date.now(),{weekday:'long',day:'numeric',month:'long',year:'numeric'});
}
// entrance motion and count-ups play when a page opens; in-page re-renders (filters, eye, taps) stay still
let lastView=null,wdSel=0,navPop=false;
function render(){shell();const vw=$('#view'),still=view===lastView;lastView=view;vw.classList.toggle('still',still);vw.innerHTML=(S.skin===3&&typeof V3!=='undefined'?V3:{home:vHome,tx:vTx,circle:vCircle,ai:vAi,plan:vPlan,sim:vSim,plus:vPlus})[view]();
  // family card on top of the circle page, in every skin
  if(view==='circle'){const g=vw.querySelector('.grid');if(g){g.insertAdjacentHTML('afterbegin',famSection());g.insertAdjacentHTML('afterbegin',`<div class="s12 led-jump"><button class="btn ghost sm" data-act="to-led">📒 ${t('led.title')} ↓</button></div>`)}}
  // swipeable plans on phones: open on the user's paid plan, else on the most chosen one
  if(view==='plus'){const p=vw.querySelector('.plans'),h=p&&(p.querySelector('.plan.mine:not([data-plan-card=free])')||p.querySelector('.plan.hot'));
    if(h&&p.scrollWidth>p.clientWidth){const a=h.getBoundingClientRect(),b=p.getBoundingClientRect();p.scrollBy({left:a.left+a.width/2-(b.left+b.width/2)})}}
  if(typeof renderDock==='function')renderDock();if(!still)countUp(vw)}
function countUp(root){
  if(hidden()||matchMedia('(prefers-reduced-motion: reduce)').matches)return;
  root.querySelectorAll('[data-n]').forEach(el=>{const to=+el.dataset.n,plain=el.dataset.k==='n',t0=performance.now(),dur=900;
    const step=now=>{if(!el.isConnected)return;const k=Math.min(1,(now-t0)/dur),e=1-Math.pow(1-k,3),v=to*e;
      el.innerHTML=plain?N(Math.round(v)):M(k<1?v:to);if(k<1)requestAnimationFrame(step)};requestAnimationFrame(step)});
}
function applyProfile(){const p=S.profile;INCOME=p&&p.salary>0?p.salary:kz(4e6);SAVE_TARGET=nice(INCOME*.075)}
function refresh(){
  applyProfile();TX=[...S.added,...generate()].sort((a,b)=>b.t-a.t);
  // anchor the balance to what the user said they had at onboarding time; later transactions move it from there
  const p=S.profile;OPEN=p?p.bal-sum(TX.filter(x=>x.t<=p.t0).map(x=>x.a)):kz(1250000);
  analyze();render();
}
// each page gets a #hash so the browser's and Android's back button return to the previous page
function go(v,fromHistory){if(!VIEWS.some(x=>x[0]===v))v='home';closeSheets();if(!fromHistory&&location.hash.slice(1)!==v)history.pushState(null,'','#'+v);view=v;render();window.scrollTo({top:0,behavior:'smooth'})}
window.addEventListener('popstate',()=>go(location.hash.slice(1)||'home',true));
function applySkin(){if(S.skin===2||S.skin===3)document.documentElement.dataset.skin=String(S.skin);else delete document.documentElement.dataset.skin}
// old Android WebViews do not pass the phone's dark mode to prefers-color-scheme: ask the app (on start and on return)
let NIGHT=false;
const askNight=()=>{try{const P=window.Capacitor&&Capacitor.Plugins&&Capacitor.Plugins.SanadDevice;if(P&&P.night)P.night().then(r=>{if(NIGHT!==!!r.on){NIGHT=!!r.on;applyTheme()}}).catch(()=>{})}catch(e){}};
document.addEventListener('visibilitychange',()=>{if(!document.hidden)askNight()});addEventListener('sanadnight',askNight);
// the floating + steps aside while the page scrolls down (it covered the last lines for every tester) and returns on scroll up or after a pause
{let lastY=0,fabT=0;addEventListener('scroll',()=>{const f=document.querySelector('.fab'),y=scrollY;if(!f)return;
  if(y>lastY+6&&y>80)f.classList.add('away');else if(y<lastY-6||y<80)f.classList.remove('away');lastY=y;
  clearTimeout(fabT);fabT=setTimeout(()=>f.classList.remove('away'),1200)},{passive:true})}
function applyTheme(){const th=S.theme||(NIGHT&&!matchMedia('(prefers-color-scheme:dark)').matches?'dark':'');if(th)document.documentElement.dataset.theme=th;else delete document.documentElement.dataset.theme}
let tt;function toast(html){if(Date.now()-saveErr<1500)html=t('save.fail');const el=$('#toast');el.innerHTML=html;
  // an open <dialog> sits in the top layer and hid the toast behind it; re-showing the popover puts the toast above it
  if(el.showPopover)try{if(el.matches(':popover-open'))el.hidePopover();el.showPopover()}catch(e){}
  // no popover API (older WebViews, sam run 48545204055: "type your salary" stayed hidden behind the setup dialog): move it into the open dialog
  else{const d=[...document.querySelectorAll('dialog[open]')].pop()||document.body;if(el.parentNode!==d)d.appendChild(el)}
  el.classList.add('show');clearTimeout(tt);tt=setTimeout(()=>el.classList.remove('show'),3200)}
function paywall(){return openActivate()}

/* ---------- natural-language input ---------- */
const qa=$('#qa'),qp=$('#qp');
qa.addEventListener('input',()=>{
  const p=parse(qa.value);qp.classList.toggle('show',!!p);if(!p)return;
  const over=p.a<0&&-p.a>Math.max(0,A.left);
  qp.innerHTML=`<span class="chip">${(CATS[p.cat]||CATS.other).e} ${cn(p.cat)}</span><span class="chip">${M(Math.abs(p.a))}</span>${p.a<0?`<span class="chip">⏱️ ${t('u.work',hrs(-p.a))}</span><span class="chip" style="color:${over?'var(--coral)':'var(--ok)'}">${t(over?'add.over':'add.within')}</span>`:''}<span class="mut" style="margin-inline-start:auto">${t('qa.enter')}</span>`;
});
qa.addEventListener('keydown',e=>{
  if(e.key!=='Enter')return;const p=parse(qa.value);
  if(!p){toast(t('qa.help'));return}
  S.added.push({id:'u'+Date.now(),t:Date.now(),u:1,...p});save();qa.value='';qp.classList.remove('show');qa.blur();
  refresh();toast(p.a<0?t('add.expMsg',M(-p.a),cn(p.cat),A.left<0?t('add.overToday'):t('add.leftToday',M(A.left))):t('add.incMsg',M(p.a)));
});
qa.addEventListener('blur',()=>setTimeout(()=>qp.classList.remove('show'),150));

/* ---------- events ---------- */
// outside text fields: no long-press menu, no copy/cut of on-screen text (the backup button copies through the clipboard API, unaffected)
const inField=e=>e.target.closest&&e.target.closest('input,textarea,[contenteditable="true"]');
['contextmenu','copy','cut','dragstart'].forEach(k=>document.addEventListener(k,e=>{if(!inField(e))e.preventDefault()}));
document.addEventListener('click',e=>{
  const b=e.target.closest('button,[data-f]');if(!b)return;const d=b.dataset;
  if(b.matches('.fab,.dk-add,[data-act="add"],.btn:not(.ghost),.chip,.wd,.lg,.arc'))try{navigator.vibrate&&navigator.vibrate(8)}catch(_){}
  if(d.go){document.querySelectorAll('dialog[open]').forEach(x=>{if(x.id!=='ob')x.close()});go(d.go)}
  else if('pay' in d)paywall();
  else if(d.tx!=null)openTx(d.tx);
  else if(d.key){adKey(d.key)}
  else if(d.kind){AD.kind=d.kind;if(d.kind==='inc')AD.cat='income';else if(AD.cat==='income')AD.cat=suggestCat();renderAdd()}
  else if(d.cur){AD.cur=d.cur;AD.amt='';renderAdd()}
  else if(d.cat){AD.cat=d.cat;renderAdd()}
  else if(d.goal){AD.goal=+d.goal;renderAdd()}
  else if(d.sug!=null){AD.m=d.sug;if(!AD.amt&&AD.cur===S.cur)AD.amt=String(d.sa);renderAdd()}
  else if(d.ob){const o=d.ob;console.info('[sanad] welcome button',o,S.country,S.cur);if(o==='2')openOnboard(2);else{if(o==='demo'){S.onboarded=1;save()}$('#ob').close()}}
  else if(d.paid!=null){const st=circleState(),j=+d.paid,L=st.paid.includes(j)?st.paid.filter(x=>x!==j):[...st.paid,j];S.circle.paid[st.cur]=L;save();render()}
  else if(d.wd!=null){wdSel=+d.wd;render()}
  else if(d.f){txFilter=d.f;render()}
  else if(d.askq)askSend(b.textContent,{intent:d.askq,amount:+d.aska||0});
  else if(d.plan||d.act==='activate')openActivate(d.want);
  else if(d.act==='copy-dev')deviceCode().then(c=>{try{navigator.clipboard.writeText(c).then(()=>toast(t('act.copied')),()=>{})}catch(_){}})
  else if(d.cancel){const s=SUBS.find(x=>x.k===d.cancel);if(!s)return;
    ask(t('ai.cancelQ',nm(s.m)),t('ai.cancel'),true).then(ok=>{if(!ok)return;S.cancelled.push(s.k);save();refresh();toast(t('ai.cancelMsg',esc(nm(s.m)),M(kz(s.a)*12)))})}
  else if(d.dep){const g=S.goals[+d.dep];g.saved=Math.min(g.target,g.saved+DEP());save();render();toast(t('plan.depMsg',M(DEP()),esc(nm(g.n))))}
  else if(d.act==='edit-circle')editCircle();
  else if(d.act==='edit-tx')editTx(d.id);
  else if(d.goalEd!=null)editGoal(+d.goalEd);
  else if(d.debtEd!=null)editDebt(+d.debtEd);
  else if(d.wishEd!=null)editWish(+d.wishEd);
  else if(d.entry!=null)editEntry(d.entry);
  else if(d.wish){const [k,i]=d.wish.split(':'),w=S.wish[+i];S.wish.splice(+i,1);
    if(k==='skip'){S.skipped+=w.a;save();render();toast(t('cool.skipMsg',M(w.a)))}
    else{S.added.push({id:'u'+Date.now(),t:Date.now(),u:1,a:-w.a,cat:'shopping',m:nm(w.n)});save();refresh();toast(t('cool.buyMsg'))}}
  else if(d.act==='add')openAdd();
  else if(d.act==='save-add')saveAdd();
  else if(d.act==='close-dlg')b.closest('dialog').close();
  else if(d.act==='settings')openSettings();
  else if(d.act==='backup')fsys()?shareBackup():backup();
  else if(d.act==='share-bk')shareBackup();
  else if(d.act==='cloud-link'||d.act==='cloud-now')cloudLink();
  else if(d.act==='cloud-restore')cloudRestore();
  else if(d.act==='cloud-unlink')ask(t('cloud.unlinkQ'),t('cloud.unlink'),true).then(ok=>ok&&cloudUnlink());
  else if(d.act==='sync-now')syncNow(true);
  else if(d.act==='fam-sync')famSync(true).then(ok=>ok&&toast(t('sync.done')));
  else if(d.act==='fam-invite'){const F=(REAL||S).fam;shareText(t('fam.inviteText',F.n,t('nav.circle'))+'\n\n'+famInviteCode(F),t('fam.copied'))}
  else if(d.act==='fam-reply')shareText(t('fam.replyText')+'\n\n'+famReplyCode((REAL||S).fam),t('fam.copied'));
  else if(d.act==='fam-leave'){const F=(REAL||S).fam;ask(t(F.own===F.me?'fam.endQ':'fam.leaveQ'),b.textContent.trim(),true).then(ok=>ok&&famLeave())}
  else if(d.act==='fam-rm')ask(t('fam.rmQ',d.n),b.textContent.trim(),true).then(ok=>ok&&famRemove(d.f));
  else if(d.act==='restore')$('#rf').click();
  else if(d.act==='bk-auto'){if(lsGet(BK_OFF)){try{localStorage.removeItem(BK_OFF)}catch(e){}autoBackup();openSettings()}else ask(t('bk.offConfirm'),t('bk.off')).then(ok=>{if(ok){lsSet(BK_OFF,'1');openSettings()}})}
  else if(d.act==='to-led'){const l=$('#led');if(l)l.scrollIntoView({behavior:'smooth',block:'start'})}
  else if(d.act==='onboard'){$('#set').close();openOnboard(2)}
  else if(d.act==='save-tx'){const note=$('#tn').value.trim().slice(0,140),priv=$('#tp')?$('#tp').checked:!!(S.meta[d.id]||{}).priv;if(note||priv)S.meta[d.id]={note,priv};else delete S.meta[d.id];save();$('#txd').close();render();toast(t('txd.saved'))}
  else if(d.act==='refund'){const x=TX.find(y=>y.id===d.id);$('#txd').close();if(x)openAdd({kind:'ref',cat:SPEND_CATS.includes(x.cat)?x.cat:'other',m:t('add.refName',x.m)})}
  else if(d.act==='del-tx'){const x=S.added.find(y=>y.id===d.id);if(x)ask(t('txd.delConfirm'),t('txd.del'),true).then(ok=>{if(!ok)return;
    if(x.gi!=null&&S.goals[x.gi])S.goals[x.gi].saved=Math.max(0,S.goals[x.gi].saved+x.a);
    S.added=S.added.filter(y=>y.id!==d.id);delete S.meta[d.id];(S.del=S.del||[]).push(d.id);save();$('#txd').close();refresh();toast(t('txd.deleted'))})}
  else if(d.act==='pay-circle'){const st=circleState();S.circle.paid[st.cur]=[...st.paid,st.me];S.added.push({id:'u'+Date.now(),t:Date.now(),u:1,a:-st.c.amt,cat:'save',m:t('cir.shareName',nm(st.c.n))});save();refresh();toast(t('cir.payMsg',M(st.c.amt)))}
  else if(d.act==='got-circle'){const st=circleState();S.circle.got[st.cur]=1;S.added.push({id:'u'+Date.now(),t:Date.now(),u:1,a:st.pot,cat:'income',m:t('cir.gotName',nm(st.c.n))});save();refresh();toast(t('cir.gotMsg',M(st.pot)))}
  else if(d.act==='invite'){const st=circleState();
    // the payout schedule as plain text (no fake join code: members don't get the circle in their app)
    const order=st.c.members.map((m,j)=>`${N(j+1)}. ${nm(m)} — ${fDate(new Date(Math.floor((st.c.start+j)/12),(st.c.start+j)%12,1),{month:'long',year:'numeric'})}`).join('\n');
    shareText(t('cir.inviteText',nm(st.c.n),N(rnd(st.c.amt))+' '+curSymFixed(),P('u.member',st.n),order),t('cir.inviteMsg'))}
  else if(d.act==='remind'){const L=S.ledger.filter(x=>!x.settled&&x.p===d.p),net=sum(L.map(x=>x.a)),why=L.map(x=>nm(x.note)).filter(Boolean).join(t('sep'));
    shareText(t('led.remindText',nm(d.p),N(rnd(net))+' '+curSymFixed(),why?` (${why})`:''),t('led.remindMsg'))}
  else if(d.act==='settle'){S.ledger.forEach(x=>{if(x.p===d.p)x.settled=1});save();render();toast(t('led.settled',esc(nm(d.p))))}
  else if(d.skin){S.skin=[2,3].includes(+d.skin)?+d.skin:1;save();applySkin();render();openSettings()}
  else if(d.act==='theme'){const dark=getComputedStyle(document.documentElement).colorScheme==='dark';S.theme=dark?'light':'dark';save();applyTheme()}
  else if(d.act==='wipe')ask(t('set.wipeConfirm'),t('set.wipeBtn'),true).then(ok=>{if(!ok)return;
    // keeps 'sanad-dev': on the web it is the device code, and a bought activation code is bound to it
    (async()=>{if(cloud())await cloudUnlink();
      try{Object.keys(localStorage).filter(k=>k.startsWith('sanad')&&k!=='sanad-dev').forEach(k=>localStorage.removeItem(k))}catch(e){}
      const P=prefs();if(P)try{await P.remove({key:KEY})}catch(e){}
      location.reload()})()});
  else if(d.act==='to-demo'){REAL=S;S=Object.assign(DEF(REAL.usd,REAL.cur),{lang:REAL.lang,country:REAL.country,skin:REAL.skin,theme:REAL.theme,plan:REAL.plan,onboarded:1,mode:'demo'});$('#set').close();refresh();toast(t('set.demoNote'))}
  else if(d.act==='to-real'){const back=REAL;back.lang=S.lang;back.skin=S.skin;back.theme=S.theme;S=back;REAL=null;save();applyLang();applySkin();applyTheme();$('#set').close();refresh()}
  else if(d.act==='end-circle')ask(t('cir.endConfirm'),t('cir.end'),true).then(ok=>{if(ok){S.circle=null;save();render()}});
  else if(d.act==='lg-all'){lgAll=1;render()}
  else if(d.act==='eye'){S.hide=!S.hide;save();analyze();render();toast(t(S.hide?'eye.hide':'eye.show'))}
  else if(d.act==='close')$('#pw').close();
  else if(d.act==='challenge')toast(t('sim.challengeMsg'));
});
document.addEventListener('input',e=>{
  const el=e.target;
  if(el.dataset.cut){S.cuts[el.dataset.cut]=+el.value;$('#v-'+el.dataset.cut).textContent=PCT(-el.value/100);const r=$('#simres');if(r)r.innerHTML=simRes();save()}
  else if(el.id==='ex'){S.extra=+el.value;$('#exv').innerHTML=M(+el.value);$('#debtres').innerHTML=debtRes();save()}
  else if(el.id==='adm')AD.m=el.value;
  else if(el.id==='fx'){const v=+el.value;if(v>0){S.usd=v;save();updateAmt()}}
  else if(el.dataset.pick==='usd')onPick(el);
});
document.addEventListener('submit',e=>{
  const id=e.target.id,f=new FormData(e.target);
  if(id==='askf'){e.preventDefault();const inp=e.target.querySelector('[name=q]');askSend(f.get('q'));inp.value='';return}
  if(['famcf','famjf','famaf'].includes(id)){e.preventDefault();const btn=e.target.querySelector('button');btn.disabled=true;
    const why=r=>t(r==='dup'?'fam.dup':r==='full'?'fam.full':r==='gone'?'fam.gone':r==='bad'?'fam.bad':'cloud.fail',N(FAM_MAX));
    const done=p=>p.catch(r=>{if(!/cancel/i.test(String(r&&r.message)))toast(why(r))}).finally(()=>{btn.disabled=false});
    const name=k=>String(f.get(k)||'').trim();
    if(id==='famcf')done(famCreate(name('n'),name('my')).then(()=>toast(t('fam.created',esc(name('n'))))));
    else if(id==='famjf')done(famJoin(f.get('code'),name('my')).then(code=>{render();shareText(t('fam.replyText')+'\n\n'+code,t('fam.copied'));toast(t('fam.joined'))}));
    else done(famAdd(f.get('code')).then(n=>toast(t('fam.added',esc(n)))));
    return}
  if(id==='actf'){e.preventDefault();
    // the seller often pastes the whole WhatsApp message: pick the code out of it
    const raw=String(f.get('code')||''),RX=/S1\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+/,code=(raw.match(RX)||raw.replace(/\s+/g,'').match(RX)||[raw.replace(/\s+/g,'')])[0];
    const err=$('#act-err');err.textContent='';
    readLicense(code).then(L=>{const st=REAL||S;st.lic=code;st.plan=L.plan;S.plan=L.plan;save();$('#pw').close();render();toast(t('act.ok',t('plan.'+L.plan)))})
      .catch(async r=>{let msg=t((r==='device'?'act.errDev':r==='expired'?'act.errExp':'act.errBad')+(STORE&&(r==='device'||r==='expired')?'Store':''));
        if(r==='device'){try{const cd=new TextDecoder().decode(b64d(code.split('.')[1])).split('|')[3];msg+=`\n${cd.slice(0,4)}-${cd.slice(4)} ≠ ${await deviceCode()}`}catch(_){}}
        err.textContent=msg;err.style.whiteSpace='pre-line'});return}
  if(!['wf','lf','cf','obf','gf','df','ccf'].includes(id))return;e.preventDefault();
  if(id==='obf')return submitOnboard(e.target);
  const amt=k=>{const r=amountOf(f.get(k)||'');return r?r.a:0}, txt=k=>String(f.get(k)||'').trim();
  if(id==='gf'){const n=txt('n'),target=amt('target'),m=amt('m');if(!n||!(target>0)||!(m>0))return toast(t('led.need'));
    S.goals.push({n,e:'🎯',target,saved:0,m});save();render();return toast(t('goal.added',esc(n)))}
  if(id==='df'){const n=txt('n'),b=amt('b'),min=amt('min'),r=Math.min(200,Math.max(0,+f.get('r')||0)),day=Math.min(28,Math.max(1,parseInt(f.get('day'),10)||payDay()));
    if(!n||!(b>0)||!(min>0))return toast(t('led.need'));
    S.debts.push({n,b,r,min,day,from:Date.now()});save();refresh();return toast(t('debt.added',esc(n)))}
  if(id==='ccf'){const n=txt('n'),a=amt('amt'),others=txt('members').split(/[,،、;؛\n]+/).map(x=>x.trim()).filter(Boolean).slice(0,19);
    if(!n||!(a>0)||!others.length)return toast(t('led.need'));
    const turn=Math.min(others.length+1,Math.max(1,parseInt(f.get('turn'),10)||1)),members=[...others];members.splice(turn-1,0,'@me');
    S.circle={n,amt:a,start:monthIdx(new Date()),members,paid:{},got:{}};save();render();return toast(t('cir.created'))}
  if(id==='cf'){const n=String(f.get('n')).trim();if(!n||S.circle.members.length>=20)return;S.circle.members.push(n);save();render();return toast(t('cir.added',esc(n)))}
  if(id==='lf'){const r=amountOf(f.get('a')||''),p=String(f.get('p')).trim();if(!r||!p)return toast(t('led.need'));
    S.ledger.push({id:Date.now(),p,a:r.a*(+f.get('d')||1),note:String(f.get('note')||'').trim(),t:Date.now()});save();render();return toast(t('led.addedMsg'))}
  const r=amountOf(f.get('a')||'');if(!r)return;const n=String(f.get('n')).trim();
  S.wish.push({n,a:r.a,t:Date.now()});save();render();toast(t('cool.frozen',esc(n),hrs(r.a)));
});
document.addEventListener('keydown',e=>{
  if(!$('#add').open||e.target.matches('input,textarea,select'))return;
  if(/^[0-9]$/.test(e.key)){adKey(e.key);e.preventDefault()}
  else if(e.key==='Backspace'){adKey('⌫');e.preventDefault()}
  else if(e.key==='.'||e.key===','){adKey('.');e.preventDefault()}
  else if(e.key==='Enter'&&adValue()>0){e.preventDefault();saveAdd()}
});

// Money fields group thousands as you type, in the country's own style (Iraq ١٬٥٠٠٬٠٠٠, Germany 1.500.000, India 15,00,000).
// Only pure numbers are touched: text such as "1.5 مليون" or "15 ألف" is left exactly as typed. The caret keeps its place.
function groupLive(el){
  const v=el.value,{d,g}=seps(),D='0123456789',A='٠١٢٣٤٥٦٧٨٩',F='۰۱۲۳۴۵۶۷۸۹';
  const decs=[d,'٫',...(g!=='.'?['.']:[])],grps=[g,'٬',',',' ',' ',' ','’',"'",...(g==='.'?['.']:[])].filter(x=>!decs.includes(x));
  let int='',frac=null,before=0;const caret=el.selectionStart!=null?el.selectionStart:v.length;
  for(let i=0;i<v.length;i++){const ch=v[i],k=Math.max(D.indexOf(ch),A.indexOf(ch),F.indexOf(ch));
    if(k>=0){if(frac===null)int+=k;else frac+=k;if(i<caret)before++}
    else if(decs.includes(ch)&&frac===null){frac='';if(i<caret)before++}
    else if(!grps.includes(ch))return;   // words or symbols: leave the user's text alone
  }
  if(!int&&frac===null)return;
  if(int.length>13)int=int.slice(0,13);   // beyond this the number is no longer exact (and no budget is that big)
  const dig=[...NF({useGrouping:false}).format(1234567890)],loc=s=>[...s].map(x=>dig[(+x+9)%10]).join('');
  const out=(int?NF({maximumFractionDigits:0}).format(+int):'')+(frac!==null?d+loc(frac):'');
  if(out===v)return;
  el.value=out;let p=0,n=0;while(p<out.length&&n<before){if(dig.includes(out[p])||out[p]===d)n++;p++}
  try{el.setSelectionRange(p,p)}catch(_){}
}
const isMoneyField=el=>el.matches&&el.matches('input[inputmode="decimal"]:not([type=number]),input[data-money]');
document.addEventListener('input',e=>{if(isMoneyField(e.target))groupLive(e.target)});
document.addEventListener('change',e=>{
  const el=e.target;
  if(el.dataset.pick&&el.dataset.pick!=='usd')return onPick(el);
  if(el.id!=='rf')return;const file=el.files[0];el.value='';if(!file)return;
  if(file.size>5e6)return toast(t('set.bk.big'));
  file.text().then(txt=>applyBackupText(txt));
});
document.querySelectorAll('dialog').forEach(dl=>dl.addEventListener('click',e=>{if(e.target===dl&&dl.id!=='ob')dl.close()}));
$('#ob').addEventListener('cancel',()=>{S.onboarded=1;save()});

applyTheme();askNight();
applySkin();
applyLang();
if(VIEWS.some(x=>x[0]===location.hash.slice(1)))view=location.hash.slice(1);
refresh();
if(!S.onboarded)openOnboard(1);
else if(location.hash==='#settings'){history.replaceState(null,'',location.pathname);openSettings()}   // back from the privacy page
checkLicense();
stampChanges(REAL||S,true);setTimeout(()=>syncNow(false).finally(()=>famSync(false)),2500);setInterval(()=>syncNow(false).finally(()=>famSync(false)),180000);
// first launch on a phone: open on the country (and so the currency) of the SIM, else the network, the time zone, the phone region.
// Phone language alone is not enough: Arabic without a region would pick Egypt for an Iraqi user.
const pickCountry=r=>[r.sim,r.network,r.tz,r.locale].map(x=>String(x||'').toUpperCase()).find(x=>CC[x])||null;
if(FRESH){const RG=window.Capacitor&&Capacitor.Plugins&&Capacitor.Plugins.Region;
  if(RG)RG.get().then(async r=>{const k=pickCountry(r||{});console.info('[sanad] region guess',k,'now',S.country,S.cur,'onboarded',S.onboarded,'picked',regionPicked);if(!k||k===S.country||S.onboarded||regionPicked||localeCountry()===S.country)return;
    S.country=k;if(CC[k]!==S.cur)await setCurrency(CC[k]);save();applyLang();refresh();if($('#ob').open)openOnboard(1)}).catch(()=>{})}

/* ---------- native shell (Capacitor): storage safety net and Android back button ---------- */
(async()=>{
  const P=prefs();
  if(P)try{
    // if the WebView lost its storage but the OS copy survived, put it back and reload; otherwise seed the OS copy
    const v=(await P.get({key:KEY})).value;let local=null;try{local=localStorage.getItem(KEY)}catch(e){}
    if(v&&!local){console.info('[sanad] storage restored from the OS copy, reloading');localStorage.setItem(KEY,v);location.reload();return}
    if(local&&!v)await P.set({key:KEY,value:local});
  }catch(e){}
  const App=window.Capacitor&&Capacitor.Plugins&&Capacitor.Plugins.App;
  let backWarn=0;
  if(App)App.addListener('backButton',()=>{
    // Back with the keyboard up only closes the keyboard: closing the dialog would throw away what was typed
    if(document.body.classList.contains('kb')&&document.activeElement){document.activeElement.blur();return}
    // first-run setup form: Back steps back to the welcome screen instead of leaving the app (nadia, run 48530180977)
    if(!S.onboarded&&$('#ob').open&&$('#obf')){openOnboard(1);return}
    const open=[...document.querySelectorAll('dialog[open]')].filter(d=>d.id!=='ob'||S.onboarded);
    if(open.length)open.at(-1).close();
    // a half-filled form on the page (the ledger, karwan run 48545204055): the first Back warns, a second within 4 s leaves
    else if(view!=='home'&&Date.now()-backWarn>4000&&[...document.querySelectorAll('input,textarea')].some(x=>!x.closest('dialog')&&typing(x)&&x.type!=='search'&&x.value!==x.defaultValue)){backWarn=Date.now();toast(t('back.draft'))}
    else if(view!=='home')go('home');   // like Android's bottom-nav apps: Back goes Home, not through every tab visited before
    else App.minimizeApp();   // leave the app running like other Android apps instead of killing it
  });
  if(App)App.addListener('resume',()=>syncNow(false).finally(()=>famSync(false)));
})();

/* self-check (runs once). Ends with one summary line on every platform, so a test run can read a positive
   "0 failed" instead of trusting the absence of errors (async checks get 3 s to finish first). */
setTimeout(()=>console.log('[sanad] self-checks failed: '+selfFails),3000);
console.assert(rfb(['ar','ar'],'IQ')==='العراق'&&rfb(['fa','en'],'IR')==='Iran'&&rfb(['en'],'ZZ')==='ZZ','country names for old WebViews');
console.assert(/^\D*182\D*<small class="cw">K</.test(CHx(182000).replace(/[\u0660-\u0669\u06F0-\u06F9]/g,c=>c.charCodeAt(0)%16))&&!/K|M/.test(CHx(950)),'compact amounts for old WebViews');
console.assert(typedWord(' احْذِف ')===typedWord('احذف')&&typedWord('DELETE')==='delete'&&typedWord('SİL')===typedWord('sil')&&typedWord('حذ')!==typedWord('احذف'),'confirm word normalizes');
(()=>{const r=payoff([{n:'a',b:1000,r:12,min:100}],0,null,false);console.assert(r.m===11&&Math.abs(r.int-58.5)<2,'payoff math',r);
  let bad=false;try{restore({foo:1})}catch(_){bad=true}console.assert(bad,'restore rejects junk');
  const ok=restore({added:[{t:1,a:-5,m:'x',cat:'food'},{t:'x',a:1,m:'y',cat:'food'},{t:2,a:-1,m:'<z>',cat:'nope'}],plan:7,lang:'zz'});
  console.assert(ok.added.length===1&&ok.plan==='free'&&I18N[ok.lang],'restore filters bad rows and types',ok);
  {const sv=[S.lang,S.country];   // live grouping must round-trip through the amount parser in every number style
   for(const [l,k] of [['ar','IQ'],['ar','SA'],['de','DE'],['en','IN'],['fr','FR'],['pt','BR'],['en','US'],['fa','IR']]){S.lang=l;S.country=k;for(const x in NFC)delete NFC[x];
     for(const [typed,want] of [['1500000',1500000],['12'+seps().d+'5',12.5],['750',750]]){const el={value:typed,selectionStart:typed.length,setSelectionRange(){}};groupLive(el);const r=amountOf(el.value);console.assert(r&&r.a===want,'groupLive round-trip',l,k,typed,el.value,r&&r.a)}}
   [S.lang,S.country]=sv;for(const x in NFC)delete NFC[x];
   const w={value:'1.5 مليون',selectionStart:9,setSelectionRange(){}};groupLive(w);console.assert(w.value==='1.5 مليون','groupLive leaves words alone')}
  {const sl=S.lang;   // Ask Sanad must read the core questions in Arabic and English
   const chk=(l,q,intent,extra)=>{S.lang=l;const r=askRead(q);console.assert(r.intent===intent&&Object.entries(extra||{}).every(([k,v])=>r[k]===v),'askRead',l,q,JSON.stringify(r))};
   chk('ar','كم صرفت على المطاعم هذا الشهر؟','spend',{cat:'food',period:'month'});chk('ar','هل أستطيع شراء هاتف بـ 400 ألف؟','afford',{amount:400000});
   chk('ar','كيف أوفّر 100 ألف؟','save',{amount:100000});chk('ar','لماذا قلّ مبلغي الآمن؟','why');chk('ar','أي دين أسدّد أولاً؟','debt');chk('ar','كم صرفت الأسبوع الماضي؟','spend',{period:'week'});chk('ar','ما اشتراكاتي؟','subs');
   chk('ar','كم صرفت على الدكتور؟','spend',{cat:'health'});chk('ar','كم دفعت للمولدة هذا الشهر؟','spend',{cat:'gen'});chk('ar','بأي دين أبدأ؟','debt');
   chk('en','How much did I spend on coffee last month?','spend',{cat:'coffee',period:'last'});chk('en','Can I afford 300?','afford',{amount:300});chk('en','Where did my money go?','top');
   S.lang=sl}
  console.assert(restore({added:[],fam:{k:'x'}}).fam===null,'restore drops a malformed family');
  {const cases=[['دكتور 15 ألف','health'],['للدكتورة','health'],['الصيدلية','health'],['بنزين 20 الف','transport'],['تكسي','transport'],['Uber 5000','transport'],
     ['امبيرات المولدة','gen'],['اشتراك المولدة','gen'],['صمون وتمن','grocery'],['نتفليكس','subs'],['باچة','food'],['رصيد اسياسيل','bills'],['shoes','shopping'],['شي إن','shopping']];
   const bad=cases.filter(([s,c])=>guessCat(s,I18N.ar.kw,[])!==c).map(([s,c])=>s+' → '+guessCat(s,I18N.ar.kw,[])+' بدل '+c);
   console.assert(!bad.length,'quick-add category guessing',bad);
   console.assert(guessCat('بيت أبو علي',{},[{m:'بيت أبو علي',cat:'bills'}])==='bills'&&isIncomeText('راتب الشهر')&&!isIncomeText('دكتور'),'quick-add learns from history and spots income')}
  {const r=restore({added:[],circle:null,goals:[{n:'x',e:'<img src=x onerror=alert(1)>',target:5,saved:0,m:1}],cuts:{food:'"><b>',zzz:5}});
   console.assert(r.circle===null&&!/[<>"]/.test(r.goals[0].e)&&r.cuts.food===0&&!('zzz' in r.cuts),'restore keeps "no circle" and cleans icons / slider values',r)}
  console.assert(Object.values(CC).every(c=>FXU[c]>0),'every country currency has a rate',Object.values(CC).filter(c=>!FXU[c]));
  {const st={cur:'IQD',usd:1520,added:[{id:'a',a:-12750},{id:'b',a:-333}],goals:[{target:1e7,saved:0,m:5e5}],debts:[{b:5e6,min:25e4}],wish:[],circle:{amt:25e4},ledger:[{a:5e4}],extra:2e5,skipped:0,profile:{salary:15e5,bal:4e5,rent:3e5,ampPrice:14e3}};
   const before=JSON.stringify(moneyOf(st));convertState(st,'USD',1);console.assert(st.added[0].a===-8.39,'convert to dollars keeps cents',st.added[0].a);
   restoreMoney(st,JSON.parse(before));console.assert(JSON.stringify(moneyOf(st))===before,'a round trip back restores the exact amounts');
   const L={cur:'IQD',usd:1520,added:[{id:'x',t:1,a:-15200}],goals:[],debts:[],wish:[],circle:null,ledger:[],extra:0,skipped:0,profile:null,mt:{money:1}},
         R={...L,cur:'USD',usd:1,added:[{id:'y',t:2,a:-10}],mt:{money:5}},M2=mergeState(L,R);
   console.assert(M2.cur==='USD'&&M2.added.find(x=>x.id==='x').a===-10,'merge converts the older currency side first',M2)}
  {let bad=0;try{famReadCode('SJ1.!!','SJ1')}catch(e){bad=e==='bad'}console.assert(bad&&famReadCode(famReplyCode({me:'abc',my:'Ali'}),'SJ1').n==='Ali','family codes round-trip, junk rejected')}
  (async()=>{const k=b64e(crypto.getRandomValues(new Uint8Array(32))),k2=b64e(crypto.getRandomValues(new Uint8Array(32))),env=await famSeal(k,{x:1});
    let wrong=0;try{await famOpen(k2,env)}catch(e){wrong=1}console.assert((await famOpen(k,env)).x===1&&wrong,'family files decrypt only with the family key');
    // rotation: a wrapped key opens only with that member's personal key
    const w=await famWrap(k2,k);let stolen=0;try{await famUnwrap(famRand(),w)}catch(e){stolen=1}
    console.assert(await famUnwrap(k2,w)===k&&stolen,'wrapped family key opens only with the member key')})();
  {const L={added:[{id:'a',t:1},{id:'b',t:3}],del:['x'],goals:['L'],mt:{goals:5}},
         R={added:[{id:'x',t:2},{id:'c',t:4},{id:'a',t:1,m:'R'}],del:['b'],goals:['R'],debts:['R'],mt:{goals:3,debts:9}},M=mergeState(L,R);
   console.assert(M.added.map(x=>x.id).join()==='a,c'&&!M.added[0].m&&M.goals[0]==='L'&&M.debts[0]==='R'&&M.mt.debts===9&&M.del.length===2,'mergeState: union by id minus deletions, newer section wins',M);
   console.assert(mergeState(L,R,true).goals[0]==='R','mergeState: first sync pulls the other device');}
  console.assert(isMyBackup('sanad-2026-12-08-ab12.json','ab12')&&!isMyBackup('sanad-2026-12-08-zz99.json','ab12')&&!isMyBackup('sanad-backup-2026-12-08.json','ab12')&&!isMyBackup('my-notes.json','ab12'),'isMyBackup matches only this install daily files');
  console.assert(pickCountry({sim:'iq',tz:'EG'})==='IQ'&&pickCountry({sim:'',network:'',tz:'IQ',locale:'US'})==='IQ'&&pickCountry({sim:'XX'})===null,'pickCountry: SIM first, then network, zone, region');
  console.assert(nice(2631.6)===2600&&nice(16.4)===16,'nice rounding');
  console.assert(curFd('IQD')===0&&curFd('IRR')===0&&curFd('USD')===2&&curFd('KWD')===3,'minor units match CLDR in every browser',curFd('IQD'),curFd('KWD'));
  {const sv=[S.lang,S.country,S.digits],dm=k=>{S.country=k;return fDate(new Date(2026,11,25),{day:'numeric',month:'numeric'}).replace(/\D+/g,'/')};S.lang='en';S.digits='latn';
   const iq=dm('IQ'),us=dm('US');[S.lang,S.country,S.digits]=sv;console.assert(/^25\D/.test(iq)&&/^12\D/.test(us),'English dates: day first outside the US',iq,us)}
  {const sv=[S.lang,S.cur];S.lang='en';S.cur='USD';const us=exPh('ob2.salaryPh');S.cur='IQD';const a=amountOf(exPh('ob2.salaryPh'));[S.lang,S.cur]=sv;
   console.assert(us===I18N.en['ob2.salaryPh']&&a&&a.a>1e6,'set-up examples follow the chosen currency',us,a)}
  {const sl=S.lang;S.lang='ar';const r1=amountOf('غداء 5ألف'),r2=amountOf('مليونير 300');S.lang='ckb';const iq=dn('region').of('IQ'),de=dn('currency').of('IQD'),jp=dn('region').of('JP'),jpy=dn('currency').of('JPY');S.lang='ar';const ng=hidden()?null:money(-1500);S.lang=sl;
   console.assert(r1&&r1.a===5000&&r1.rest==='غداء'&&r2&&r2.a===300,'amountOf word multipliers without lookbehind',r1,r2);
   console.assert(iq==='عێراق'&&de==='دیناری عێراقی'&&jp==='ژاپۆن'&&jpy==='دراوی ژاپۆن','Sorani country and currency names',iq,de,jp,jpy);
   // m6: a negative balance keeps its "-" on the digits' left, without the browser's Arabic letter mark
   console.assert(ng===null||ng.includes('<bdi dir="ltr" class="neg">-')&&!ng.includes('\u061c'),'negative money in RTL',ng)}
  {const sl=S.lang;S.lang='ckb';const ds=[0,1,2,3,4,5,6].map(i=>dow(i)),tm=fTime(new Date(2024,0,7,9,5));S.lang=sl;
   console.assert(ds.every(x=>!/^ال/.test(x))&&!/[صم]$/.test(tm),'Sorani day names and AM/PM',ds,tm)}
  {const sv=[S.goals,S.added];S.goals=[{n:'a'},{n:'b'},{n:'c'}];S.added=[{gi:0},{gi:1},{gi:2},{}];goalRemove(1);
   console.assert(S.goals.length===2&&!('gi' in S.added[1])&&S.added[0].gi===0&&S.added[2].gi===1&&!('gi' in S.added[3]),'goal removal re-points deposits',S.added);[S.goals,S.added]=sv}
  {const sl=[S.lang,S.country];S.lang='en';S.country='US';for(const x in NFC)delete NFC[x];   // these two read "," as grouping: English only
  console.assert(amountOf('1.5k').a===1500&&amountOf('12,500').a===12500,'amountOf suffix and separators');
  if(I18N.hi){const sl=S.lang;S.lang='hi';console.assert(amountOf('लंच 5 हज़ार').a===5000&&amountOf('लंच 5 हज़ार').a===5000,'amountOf Devanagari thousand (both encodings)');S.lang=sl}
  {const sl=[S.lang,S.country];S.lang='pt';S.country='BR';console.assert(amountOf('mercado 2.500').a===2500&&amountOf('café 4,5').a===4.5,'amountOf pt-BR separators');[S.lang,S.country]=sl}
  console.assert(amountOf('15,00,000').a===1500000&&amountOf('1,500,000').a===1500000&&amountOf('12,500').a===12500,'amountOf Indian and Western grouping');
  console.assert(amountOf('1.500.000').a===1500000,'amountOf repeated dot is grouping in English');
  S.lang='fr';S.country='FR';for(const x in NFC)delete NFC[x];
  console.assert(amountOf('1,500,000').a===1500000&&amountOf('12,5').a===12.5&&amountOf('12,500').a===12.5,'amountOf repeated comma is grouping in French');
  [S.lang,S.country]=sl;for(const x in NFC)delete NFC[x]}
  console.assert(amountOf('rent 2 lakh').a===2e5&&amountOf('car 1.2 crore').a===1.2e7,'amountOf lakh/crore');
  const keys=Object.keys(I18N.en||{}),miss=Object.keys(I18N).flatMap(l=>keys.filter(k=>!(k in I18N[l])).map(k=>l+':'+k));
  console.assert(!miss.length,'missing translations',miss.slice(0,20));})();
