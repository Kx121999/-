/* MIG FARM AI research quality gate. Validation is documentary, not proof that a claim is true. */
(function(){
'use strict';
const PRODUCTS=new Set(['bone','azomite','blood','epsom','fish','alfalfa']);
const TYPES=new Set(['price','stock','supplier','competitor']);
const TRACKING=new Set(['fbclid','gclid','dclid','msclkid','mc_cid','mc_eid','ref','ref_','affiliate','aff']);
const SHORTENERS=new Set(['bit.ly','tinyurl.com','t.co','goo.gl','ow.ly','buff.ly','is.gd','cutt.ly']);
const SOCIAL=new Set(['facebook.com','www.facebook.com','instagram.com','www.instagram.com','tiktok.com','www.tiktok.com','x.com','www.x.com','twitter.com','www.twitter.com']);
const MARKETPLACES=['amazon.','noon.com','desertcart.','ubuy.','ebay.','aliexpress.'];
const AUTHORITY_SUFFIXES=['.gov.ae','.gov','moccae.gov.ae','ede.gov.ae'];
function safeUrl(v){try{const u=new URL(String(v||''));if(!['https:','http:'].includes(u.protocol)||!u.hostname)return '';return u.href}catch{return ''}}
function canonicalUrl(v){const href=safeUrl(v);if(!href)return '';const u=new URL(href);u.hash='';for(const k of [...u.searchParams.keys()])if(k.toLowerCase().startsWith('utm_')||TRACKING.has(k.toLowerCase()))u.searchParams.delete(k);u.hostname=u.hostname.toLowerCase();if(u.pathname.length>1)u.pathname=u.pathname.replace(/\/+$/,'');return u.href}
function isoDate(v){return typeof v==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(v)&&Number.isFinite(Date.parse(v+'T00:00:00Z'))}
function today(){return new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Dubai',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date())}
function daysAgo(v){return Math.floor((Date.parse(today()+'T00:00:00Z')-Date.parse(v+'T00:00:00Z'))/86400000)}
function sourceClass(url){const h=new URL(url).hostname.toLowerCase();if(AUTHORITY_SUFFIXES.some(x=>h===x.replace(/^\./,'')||h.endsWith(x)))return 'authority';if(SHORTENERS.has(h))return 'shortener';if(SOCIAL.has(h))return 'social';if(MARKETPLACES.some(x=>h.includes(x)))return 'marketplace';return 'website'}
function nonempty(v,n=1){return typeof v==='string'&&v.trim().length>=n}
function validateItem(x,index){
 const reasons=[],warnings=[];if(!x||typeof x!=='object'||Array.isArray(x))return {ok:false,index,reasons:['not_object']};
 if(!PRODUCTS.has(x.product))reasons.push('invalid_product');if(!TYPES.has(x.type))reasons.push('invalid_type');
 const url=canonicalUrl(x.sourceUrl);if(!url)reasons.push('invalid_source_url');
 let cls='invalid';if(url){cls=sourceClass(url);if(cls==='shortener')reasons.push('shortened_source_url');if(cls==='social')warnings.push('social_source')}
 if(!isoDate(x.observedOn))reasons.push('invalid_observed_date');else{const age=daysAgo(x.observedOn);if(age<0)reasons.push('future_observed_date');else if(age>30)warnings.push('stale_over_30_days')}
 if(!nonempty(x.summaryAr,20)&&!nonempty(x.summaryEn,20))reasons.push('missing_meaningful_summary');
 if(!nonempty(x.verification,3))reasons.push('missing_verification_note');
 if(x.type==='price'&&(!Number.isFinite(Number(x.priceAED))||Number(x.priceAED)<0))reasons.push('invalid_price');
 if(x.type==='stock'&&!nonempty(String(x.stock||''),2))reasons.push('missing_stock');
 if(x.type==='supplier'&&!nonempty(x.supplier,2))reasons.push('missing_supplier');
 if(x.type==='competitor'&&!nonempty(x.supplier||x.brand,2))reasons.push('missing_competitor_identity');
 if(x.phone!=null&&!/^[+0-9 ()-]{6,30}$/.test(String(x.phone)))warnings.push('phone_format_unverified');
 const normalized={...x,sourceUrl:url,sourceClass:cls,qualityWarnings:warnings};
 normalized.decisionEligible=reasons.length===0&&!warnings.includes('stale_over_30_days')&&cls!=='social';
 return {ok:reasons.length===0,index,reasons,warnings,item:normalized};
}
function dedupKey(x){return [x.product,x.type,x.sourceUrl,String(x.supplier||'').trim().toLowerCase(),String(x.brand||'').trim().toLowerCase(),String(x.package||'').trim().toLowerCase()].join('|')}
function inspect(raw){
 const schemaOK=raw&&raw.schemaVersion===1&&Array.isArray(raw.updates),rejected=[],valid=[];
 if(!schemaOK)return {schemaOK:false,accepted:[],eligible:[],rejected:[{index:-1,reasons:['invalid_feed_schema']}],duplicates:[],stats:{raw:0,accepted:0,eligible:0,rejected:1,duplicates:0}};
 raw.updates.forEach((x,i)=>{const r=validateItem(x,i);if(r.ok)valid.push(r.item);else rejected.push({index:i,reasons:r.reasons,item:x})});
 const groups=new Map();for(const item of valid){const k=dedupKey(item);const prev=groups.get(k);if(!prev||String(item.observedOn)>String(prev.observedOn))groups.set(k,item)}
 const accepted=[...groups.values()],kept=new Set(accepted.map(dedupKey)),duplicates=[];
 const seen=new Set();for(const item of valid){const k=dedupKey(item);if(seen.has(k)||groups.get(k)!==item)duplicates.push(item);seen.add(k)}
 const eligible=accepted.filter(x=>x.decisionEligible);
 return {schemaOK:true,accepted,eligible,rejected,duplicates,stats:{raw:raw.updates.length,accepted:accepted.length,eligible:eligible.length,rejected:rejected.length,duplicates:duplicates.length}};
}
window.MIG_AI_RESEARCH_QA={inspect,canonicalUrl,sourceClass};
const root=document.getElementById('mf-ai-quality');if(!root)return;
const names={bone:'Bone Meal',azomite:'AZOMITE',blood:'Blood Meal 12-0-0',epsom:'Epsom Salt',fish:'Fish, Blood & Bone',alfalfa:'Alfalfa Meal'};
const en=()=>document.documentElement.lang==='en',t=(a,b)=>en()?b:a,esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const reasonLabels={invalid_feed_schema:['بنية الملف غير صحيحة','Invalid feed schema'],invalid_product:['منتج غير معروف','Unknown product'],invalid_type:['نوع نتيجة غير معروف','Unknown finding type'],invalid_source_url:['رابط مصدر غير صالح','Invalid source URL'],shortened_source_url:['رابط مختصر غير مقبول','Shortened URL not accepted'],invalid_observed_date:['تاريخ الرصد غير صالح','Invalid observation date'],future_observed_date:['تاريخ رصد مستقبلي','Future observation date'],missing_meaningful_summary:['الملخص غير كافٍ','Insufficient summary'],missing_verification_note:['ملاحظة التحقق مفقودة','Missing verification note'],invalid_price:['سعر غير صالح','Invalid price'],missing_stock:['حالة التوفر مفقودة','Missing stock state'],missing_supplier:['اسم المورد مفقود','Missing supplier'],missing_competitor_identity:['هوية المنافس مفقودة','Missing competitor identity']};
let result=null,loading=false,error=false;
function render(){const s=result?.stats||{raw:'—',accepted:'—',eligible:'—',rejected:'—',duplicates:'—'};root.innerHTML='<h3>'+t('جودة بحث الوكيل الذكي','AI research quality control')+'</h3><p class="mp-note">'+t('بوابة تحقق قبل استخدام نتائج البحث في التنبيهات والتوصيات. القبول يعني اكتمال الحقول وقابلية مراجعة المصدر، وليس إثبات صحة الادعاء.','A validation gate before research findings enter alerts and recommendations. Acceptance means required fields and a reviewable source are present, not that the claim is proven true.')+'</p><div class="mp-grid">'+[[s.raw,'نتائج خام','Raw findings'],[s.accepted,'مقبولة بعد التحقق','Accepted after validation'],[s.eligible,'صالحة لدعم التوصيات','Eligible for recommendations'],[s.duplicates,'مكررات مستبعدة','Duplicates removed'],[s.rejected,'نتائج مرفوضة','Rejected findings']].map(([v,a,b])=>'<div class="mp-kpi"><b>'+v+'</b>'+t(a,b)+'</div>').join('')+'</div><button id="aq-refresh" type="button">'+t('إعادة فحص ملف البحث','Recheck research feed')+'</button><p role="status">'+(loading?t('جاري الفحص','Checking'):error?t('تعذر تحميل ملف البحث','Unable to load research feed'):'')+'</p>'+(result&&result.rejected.length?'<h4>'+t('أسباب الرفض','Rejection reasons')+'</h4>'+result.rejected.map(r=>'<article class="mf-supplier-row"><strong>#'+(r.index+1)+' · '+esc(names[r.item?.product]||r.item?.product||'—')+'</strong><p>'+r.reasons.map(x=>esc(t(...(reasonLabels[x]||[x,x])))).join(' · ')+'</p></article>').join(''):'')+(result&&result.duplicates.length?'<p class="mp-note">'+t('عند تكرار نفس المنتج والنوع والمصدر والمورد/البراند/العبوة، يحتفظ النظام بأحدث رصد فقط.','For duplicate product/type/source/supplier-brand-pack combinations, only the most recent observation is kept.')+'</p>':'')+'<p><small>'+t('النتائج الأقدم من 30 يومًا يمكن عرضها للمراجعة لكنها لا تدخل في التوصيات الجديدة. المصادر الاجتماعية لا تدخل في التوصيات تلقائيًا.','Findings older than 30 days may remain reviewable but do not enter new recommendations. Social sources are not automatically recommendation-eligible.')+'</small></p>';
 root.querySelector('#aq-refresh').onclick=load}
async function load(){if(loading)return;loading=true;error=false;render();try{const r=await fetch('./data/ai-market-updates.json',{cache:'no-store'});if(!r.ok)throw Error('HTTP');result=inspect(await r.json())}catch{error=true;result=null}finally{loading=false;render()}}
load();window.addEventListener('migfarm:languagechange',render);
})();