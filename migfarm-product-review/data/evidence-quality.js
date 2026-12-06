/* MIG FARM evidence quality: documentation status, not a probability or live verification. */
(function(){
'use strict';
const root=document.getElementById('mf-evidence-quality'),audit=window.MIG_EVIDENCE_AUDIT;
if(!root||!audit)return;
const en=()=>document.documentElement.lang==='en',t=(a,b)=>en()?b:a;
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
function url(v){try{const u=new URL(v);return u.protocol==='https:'||u.protocol==='http:'?u.href:''}catch{return ''}}
function classify(o){if(!url(o.url)||['conflict','duplicate','different','unverified'].includes(o.match)||!Number.isFinite(o.kg)||o.kg<=0||!Number.isFinite(o.price)||o.price<0)return 2;if(o.match!=='exact'||o.stock!=='available'||o.channel!=='local')return 1;return 0}
const labels=[['مطابق محليًا في العينة','Exact local listing in sample'],['يحتاج مراجعة قبل المقارنة','Needs review before comparison'],['مستبعد من المقارنة المطابقة','Excluded from exact comparison']];
let filter='all';
function render(){const age=Math.floor((Date.now()-Date.parse(audit.checkedOn))/86400000),stale=!Number.isFinite(age)||age<0||age>14;const offers=audit.offers||[],rows=offers.filter(o=>filter==='all'||String(classify(o))===filter);
root.innerHTML='<h3>'+t('جودة الأدلة والمصادر','Evidence and source quality')+'</h3><p class="mp-note">'+t('التصنيف يصف اكتمال أدلة العروض المرصودة، وليس نسبة ثقة إحصائية أو تحققًا حيًا أو إثبات مبيعات.','Classification describes the documented listing evidence, not a statistical confidence score, live verification or proof of sales.')+'</p><p>'+t('تاريخ العينة: ','Sample date: ')+esc(audit.checkedOn)+' · '+(stale?t('تحتاج إعادة تحقق','Recheck required'):t('داخل نافذة المراجعة المقترحة (14 يومًا)','Within proposed 14-day review window'))+'</p><div class="mp-grid">'+labels.map((l,i)=>'<div class="mp-kpi"><b>'+offers.filter(o=>classify(o)===i).length+'</b>'+t(...l)+'</div>').join('')+'</div><label>'+t('تصفية حسب حالة الدليل','Filter by evidence status')+' <select id="mf-eq-filter"><option value="all">'+t('الكل','All')+'</option>'+labels.map((l,i)=>'<option value="'+i+'" '+(filter===String(i)?'selected':'')+'>'+t(...l)+'</option>').join('')+'</select></label>'+rows.map(o=>'<article class="mf-supplier-row"><strong>'+esc(o.title)+' · '+esc(o.store)+'</strong><p>'+t(...labels[classify(o)])+' · '+esc(o.match)+' · '+esc(o.stock)+' · '+esc(o.channel)+'</p><small>'+esc(o.note)+'</small><p>'+(url(o.url)?'<a class="mp-link" href="'+esc(url(o.url))+'" target="_blank" rel="noopener noreferrer">'+t('فتح المصدر الأصلي','Open original source')+'</a>':t('لا يوجد رابط صالح','No valid source link'))+'</p></article>').join('')+'<p>'+t('حتى العرض المطابق يحتاج تأكيد السعر والتوفر والتسجيل من المورد قبل الشراء. نطاق الأداة: عينة المنتجات الستة فقط.','Even exact listings require supplier confirmation of price, availability and registration before purchasing. Scope: six-product sample only.')+'</p>';
root.querySelector('#mf-eq-filter').onchange=e=>{filter=e.target.value;render()}}
render();window.addEventListener('migfarm:languagechange',render);
})();
