/* ---------- quick-add category guessing: "دكتور 15 ألف" → health ----------
   Loaded before app.js. A wide vocabulary (Arabic incl. Iraqi / Gulf / Egyptian words, and English) that applies in
   every interface language, on top of each locale's own `kw` list; Arabic spelling is normalised (أإآ→ا, ة→ه, ى→ي,
   no diacritics) and prefixes like ال / لل / بال / و are stripped, so "للدكتورة" still finds "دكتور".
   The user's own history wins first: a description recorded before under some category gets that category again. */
const CAT_WORDS={
  food:'غداء غدا عشاء عشا فطور ريوك ريوق مطعم مطاعم بيتزا برغر برجر همبرغر شاورما كص فلافل كباب تكه مشويات مشوي سمك مسكوف قوزي باجه باچه پاچه دولمه برياني مندي كبسه مقلوبه سندويش سندويشه لفه حلويات كيك كنافه بقلاوه بوظه ايسكريم طلبات توصيل دليفري ماكدونالدز كنتاكي هرفي البيك طعام اكل وجبه عزيمه عزومه سفري فول طعميه كشري معجنات فطائر عصير عصائر مشاوي ' +
    'lunch dinner breakfast restaurant pizza burger shawarma kebab meal takeaway delivery talabat mcdonalds kfc snack dessert juice',
  coffee:'قهوه كافيه كافي كوفي لاتيه لاتي كابتشينو اسبريسو موكا شاي چاي نسكافيه ستاربكس دانكن كرك ' +
    'coffee cafe latte cappuccino espresso mocha tea starbucks dunkin',
  grocery:'بقاله سوبرماركت ماركت هايبر خضار خضره فواكه فاكهه لحم لحوم قصاب قصابه جزار دجاج بيض حليب لبن جبن جبنه رز تمن طحين سكر زيت معلبات مواد كارفور لولو بنده العثيم الدانوب مخبز فرن خبز صمون تموين علوه ' +
    'grocery groceries supermarket market vegetables fruit meat chicken bread milk eggs rice carrefour lulu bakery',
  transport:'تاكسي تكسي كيا كيه باص مترو قطار طياره طيران اوبر كريم بولت بنزين وقود كاز ديزل تصليح كراج ميكانيكي تواير اطارات غسيل باركنك موقف سايق سائق تذكره خط ' +
    'taxi cab uber careem bolt bus metro train fuel petrol diesel parking mechanic tire tyre flight ticket',
  shopping:'ملابس هدوم قميص بنطرون بنطلون فستان حذاء احذيه جزمه نعال قندره شنطه حقيبه عطر عطور مكياج ساعه نظاره موبايل لابتوب كمبيوتر الكترونيات اجهزه اثاث مفروشات امازون نون شيان شين تيمو مول هديه هدايا تسوق ' +
    'clothes shoes shirt dress bag perfume makeup watch amazon noon shein temu aliexpress mall gift electronics laptop furniture shopping',
  bills:'فاتوره فواتير كهرباء كهربا وطنيه ماء مي مياه انترنت نت وايفاي واي راوتر رصيد كارت اسياسيل زين كورك اتصالات ايجار اجار كراء سكن غاز قنينه نفط صيانه سباك ضريبه رسوم بلديه ' +
    'bill bills electricity water internet wifi rent topup recharge',
  gen:'مولده مولد امبير امبيرات ' +
    'generator amps amperes',
  subs:'اشتراك نتفليكس شاهد يوتيوب سبوتيفاي انغامي ديزني ايكلاود جيمباس كانفا ' +
    'subscription netflix spotify youtube disney icloud anghami shahid prime chatgpt canva',
  fun:'سينما فلم فيلم مسرح حفله حفلات ترفيه بولينغ ملاهي العاب لعبه سفره رحله سفر فندق منتجع شاليه نادي جيم صاله ملعب ببجي شدات جواهر اركيله نركيله شيشه ' +
    'cinema movie concert party bowling game games trip travel hotel resort gym club',
  health:'دواء ادويه علاج صيدليه طبيب طبيبه دكتور دكتوره عياده مستشفى مستوصف مختبر تحليل تحاليل اشعه سونار سونر اسنان تقويم عدسات فحص كشفيه معاينه مراجعه طوارئ ممرضه عمليه جراحه فيتامين فيتامينات ابره لقاح ' +
    'doctor clinic hospital pharmacy medicine medication dentist lab xray vitamin vitamins',
  debt:'قسط اقساط دين ديون سلفه قرض مصرف بنك سداد ' +
    'loan installment instalment debt',
  save:'ادخار توفير حصاله ' +
    'savings'
};
const INC_WORDS='راتب معاش مكافاه بونص ارباح ربح دخل قبضت ايراد salary bonus income paycheck wage';

// Arabic letters that people write interchangeably, plus diacritics and tatweel; Persian/Kurdish yeh and kaf too
function catNorm(s){
  return String(s).normalize('NFC').toLowerCase().replace(/[ً-ْٰـ]/g,'')
    .replace(/[أإآٱ]/g,'ا').replace(/ة/g,'ه').replace(/[ىی]/g,'ي').replace(/ؤ/g,'و').replace(/ئ/g,'ي').replace(/ک/g,'ك');
}
// broad words lose to specific ones: "اشتراك المولدة" is the generator, "مواد بناء" is not groceries by default
const CAT_WEAK=new Set(['اشتراك','مواد','رسوم','صيانه','اجهزه','مول','خط','نت','مي','كارت','subscription','market']);
// words of a text, each with its common Arabic prefixes peeled off (kept only when what remains is still a word)
function catWords(text){
  const out=[];
  for(const w of catNorm(text).split(/[^\p{L}\p{N}]+/u).filter(Boolean)){
    out.push(w);
    const m=/^(وال|بال|كال|فال|لل|ال|و|ب|ل|ف)(.{3,})$/.exec(w);if(m)out.push(m[2]);
  }
  return out;
}
let catIndex=null;   // normalised keyword → category, built once (plus the current locale's own list, rebuilt per language)
function catLookup(word,extra){
  if(!catIndex){catIndex=new Map();for(const c in CAT_WORDS)for(const w of CAT_WORDS[c].split(/\s+/))if(w)catIndex.set(catNorm(w),c)}
  return extra.get(word)||catIndex.get(word);
}
/** Best category for a free-text description, or null. kw = the locale's {cat:[words]}; history = earlier transactions. */
function guessCat(text,kw,history){
  const norm=catNorm(text).trim();if(!norm)return null;
  // 1) the user's own habit: the same description recorded before (newest first), unless it was just a category name
  for(let i=history.length-1;i>=0;i--){const h=history[i];if(h&&h.cat&&h.cat!=='income'&&typeof h.m==='string'&&catNorm(h.m).trim()===norm)return h.cat}
  // 2) vocabulary: every word (and its prefix-less form) is looked up; a word may also start with a keyword (دكتوره ← دكتور)
  const extra=new Map();for(const c in kw||{})if(Array.isArray(kw[c]))for(const w of kw[c])extra.set(catNorm(w),c);
  let best=null,bestLen=0;
  for(const w of catWords(text)){
    let c=catLookup(w,extra),key=w;
    if(!c)for(let n=w.length-1;n>=4&&!c;n--){key=w.slice(0,n);c=catLookup(key,extra)}   // دكتورة, صيدليات, امبيرات
    const score=c?(CAT_WEAK.has(key)?1:key.length):0;
    if(score>bestLen){best=c;bestLen=score}   // the most specific (longest) match wins
  }
  // 3) multi-word keywords of the locale list ("شي إن") as plain substrings
  if(!best)for(const [w,c] of extra)if(w.includes(' ')&&norm.includes(w))return c;
  return best;
}
const isIncomeText=text=>catWords(text).some(w=>INC_WORDS.split(' ').some(k=>catNorm(k)===w));
