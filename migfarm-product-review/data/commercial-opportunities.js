/* MIG FARM commercial opportunity center: explainable workflow signals, not sales forecasts. */
(function(){
'use strict';
const root=document.getElementById('mf-commercial-opportunities'),audit=window.MIG_EVIDENCE_AUDIT;if(!root||!audit)return;
const ids=['bone','azomite','blood','epsom','fish','alfalfa'],names=Object.fromEntries(audit.products.map(p=>[p.id,p.name]));
const excluded=new Set(['conflict','duplicate','different','unverified']);
const checks=['identity','spec','reg','coa','sds','origin','label','sample','terms','continuity'];
const critical=checks.filter(k=>!['sample','continuity'].includes(k));
const cards=[...document.querySelectorAll('#specialty-organics .specialty-card')];
const suppliers=cards.flatMap((c,i)=>[...new Set([...c.querySelectorAll('.mf-supplier-row strong')].map(x=>x.textContent.trim()).filter(Boolean))].map(name=>({product:ids[i],name,key:ids[i]+'|'+name,index:i})));
const en=()=>document.documentElement.lang==='en',t=(a,b)=>en()?b:a,esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const read=(k,f)=>{try{const v=JSON.parse(localStorage.getItem(k)||'null');return v&&typeof v==='object'&&Array.isArray(v)===Array.isArray(f)?v:f}catch{return f}};
function quoteCalc(r){const d=r?.draft,ks=['pack','weight','qty','freight','duty','tax','other'];if(!d||ks.some(k=>d[k]==null||String(d[k]).trim()===''||!Number.isFinite(Number(d[k]))||Number(d[k])<0))return null;const n=Object.fromEntries(ks.map(k=>[k,Number(d[k])]));if(n.weight<=0||n.qty<=0||!Number.isInteger(n.qty))return null;const total=n.pack*n.qty+n.freight+n.duty+n.tax+n.other,unit=total/(n.weight*n.qty);return Number.isFinite(unit)?unit:null}
function feas(d){const ks=['cost','weight','price','variable','fixed','units'];if(!d||ks.some(k=>d[k]==null||String(d[k]).trim()===''||!Number.isFinite(Number(d[k]))||Number(d[k])<0))return null;const n=Object.fromEntries(ks.map(k=>[k,Number(d[k])]));if(n.weight<=0||n.price<=0||!Number.isInteger(n.units))return null;const contribution=n.price-n.cost*n.weight-n.variable,profit=contribution*n.units-n.fixed;return Number.isFinite(contribution)&&Number.isFinite(profit)?{contribution,profit}:null}
function risk(d){const complete=k=>['verified','na'].includes(d?.[k]?.state)&&String(d[k].evidence||'').trim();return {ready:checks.every(complete)&&!checks.some(k=>d?.[k]?.state==='failed')&&!critical.some(k=>!complete(k)),failed:checks.some(k=>d?.[k]?.state==='failed'),criticalMissing:critical.some(k=>!complete(k))}}
let includeLocal=false,product='all',lane='all';
const lanes={
 resolve:['معالجة قبل القرار','Resolve before decision',0],
 review:['جاهز للمراجعة الإدارية','Ready for management review',1],
 sourcing:['فجوة توريد تستحق البحث','Sourcing gap to investigate',2],
 compare:['مقارنة ومراقبة السوق','Compare and monitor market',3],
 evidence:['استكمال الأدلة أولًا','Build evidence first',4]
};
function model(){
 const quotes=read('migfarm-landed-v1',[]),risks=read('migfarm-risk-review-v1',{}),feasibility=read('migfarm-feasibility-v1',{});
 return ids.map((id,i)=>{
  const offers=(audit.offers||[]).filter(o=>o.product===id),validOffers=offers.filter(o=>!excluded.has(o.match)&&/^https?:\/\//i.test(o.url||'')),exactLocal=validOffers.filter(o=>o.match==='exact'&&o.channel==='local'&&o.stock==='available'),sups=suppliers.filter(s=>s.product===id);
  const q=quotes.filter(r=>r.product===i&&r.comparable===true&&quoteCalc(r)!==null),reviewed=sups.map(s=>({s,r:risk(risks[i+'|'+s.name])})).filter(x=>risks[i+'|'+x.s.name]),ready=reviewed.filter(x=>x.r.ready),failed=reviewed.filter(x=>x.r.failed),f=feas(feasibility[i]);
  const publicSignals=(validOffers.length>=2?1:0)+(sups.length>=2?1:0)+(exactLocal.length>=1?1:0);
  const localSignals=(q.length?1:0)+(ready.length?1:0)+(f&&f.profit>=0&&f.contribution>0?1:0);
  let key='compare',why=[];
  if(includeLocal&&(failed.length||(f&&(f.profit<0||f.contribution<=0)))){key='resolve';why.push(t('يوجد تعارض/مشكلة في مراجعة مورد أو سيناريو جدوى غير موجب.','A supplier review issue or non-positive feasibility scenario is recorded.'))}
  else if(includeLocal&&q.length&&ready.length&&f&&f.profit>=0&&f.contribution>0){key='review';why.push(t('يوجد عرض تكلفة قابل للمقارنة، ومورد مستكمل المراجعة، وسيناريو جدوى موجب؛ يحتاج مراجعة الإدارة النهائية.','A comparable landed quote, completed supplier review and positive feasibility scenario are present; final management review is still required.'))}
  else if(exactLocal.length===0&&validOffers.length>=2&&sups.length>=2){key='sourcing';why.push(t('لا يوجد عرض محلي مطابق ومتاح مرصود في العينة مع وجود عدة مصادر وموردين مسجلين؛ هذا مبرر للبحث وليس إثبات طلب.','No exact available local listing is observed in the sample while multiple sources and suppliers exist; this justifies research, not proof of demand.'))}
  else if(validOffers.length<2||sups.length<2){key='evidence';why.push(t('الأدلة أو بدائل التوريد غير كافية للمقارنة التجارية.','Evidence or sourcing alternatives are insufficient for commercial comparison.'))}
  else {key='compare';why.push(t('السوق يحتوي إشارات كافية للمقارنة، لكن لا توجد أدلة كافية لقرار شراء تلقائي.','The market has enough signals for comparison, but not enough evidence for an automatic purchase decision.'))}
  return {id,i,name:names[id],offers,validOffers,exactLocal,sups,q,reviewed,ready,failed,f,publicSignals,localSignals,key,why};
 })
}
function next(x){
 if(x.key==='resolve')return t('افتح المخاطر والجدوى، وعالج المشكلة قبل أي التزام شراء.','Open risk and feasibility tools and resolve the issue before any purchase commitment.');
 if(x.key==='review')return t('طابق العرض والمواصفات والمورد والجدوى، ثم اعرض الملف على الإدارة.','Reconcile quote, specification, supplier and feasibility, then present the case to management.');
 if(x.key==='sourcing')return t('احصل على عرض جملة محلي أو استيراد موثق، وتحقق من التسجيل والتكلفة الواصلة.','Obtain a documented local or import wholesale quote and verify registration and landed cost.');
 if(x.key==='evidence')return t('وسع البحث عن مصادر وموردين مستقلين قبل المقارنة.','Expand independent source and supplier research before comparison.');
 return t('قارن نفس المنتج والمواصفات، وراقب السعر والتوفر، ثم اطلب عرض جملة.','Compare like-for-like products, monitor price and stock, then request a wholesale quote.');
}
function render(){
 const all=model(),rows=all.filter(x=>(product==='all'||x.id===product)&&(lane==='all'||x.key===lane)).sort((a,b)=>lanes[a.key][2]-lanes[b.key][2]||b.publicSignals-a.publicSignals||b.localSignals-a.localSignals);
 root.innerHTML='<h3>'+t('مركز الفرص التجارية','Commercial opportunity center')+'</h3><p class="mp-note">'+t('ترتيب تشغيلي قابل للتفسير، وليس توقع مبيعات أو نسبة نجاح. يعتمد على العروض الموثقة، بدائل الموردين، وبيانات التشغيل المحلية الاختيارية.','An explainable workflow ranking, not a sales forecast or success probability. It uses documented listings, supplier alternatives and optional browser-local operating data.')+'</p><div class="mp-grid">'+Object.entries(lanes).map(([k,l])=>'<div class="mp-kpi"><b>'+all.filter(x=>x.key===k).length+'</b>'+t(l[0],l[1])+'</div>').join('')+'</div><div class="mp-grid"><label>'+t('المنتج','Product')+'<select id="co-product"><option value="all">'+t('كل المنتجات','All products')+'</option>'+ids.map(id=>'<option value="'+id+'" '+(product===id?'selected':'')+'>'+esc(names[id])+'</option>').join('')+'</select></label><label>'+t('مسار القرار','Decision lane')+'<select id="co-lane"><option value="all">'+t('الكل','All')+'</option>'+Object.entries(lanes).map(([k,l])=>'<option value="'+k+'" '+(lane===k?'selected':'')+'>'+t(l[0],l[1])+'</option>').join('')+'</select></label><label style="display:flex;align-items:center;gap:8px"><input id="co-local" type="checkbox" style="width:auto" '+(includeLocal?'checked':'')+'>'+t('استخدم بيانات التشغيل المحلية','Use local operational data')+'</label></div>'+rows.map(x=>'<article class="mf-supplier-row"><h4>'+esc(x.name)+'</h4><strong>'+t(lanes[x.key][0],lanes[x.key][1])+'</strong><div class="mp-grid">'+[[x.validOffers.length,'عروض صالحة للمقارنة','Comparable listings'],[x.exactLocal.length,'عروض محلية مطابقة ومتاحة','Exact local available'],[x.sups.length,'جهات توريد مسجلة','Recorded suppliers'],[x.publicSignals+'/3','إشارات أدلة عامة','Public evidence signals'],...(includeLocal?[[x.q.length,'عروض تكلفة قابلة للمقارنة','Comparable landed quotes'],[x.ready.length,'موردون مكتملو المراجعة','Suppliers with completed review'],[x.localSignals+'/3','إشارات جاهزية تشغيلية','Operational readiness signals']]:[])].map(([v,a,b])=>'<div class="mp-kpi"><b>'+esc(v)+'</b>'+t(a,b)+'</div>').join('')+'</div><p>'+x.why.join(' ')+'</p><p class="mp-note"><strong>'+t('الخطوة التالية: ','Next step: ')+'</strong>'+next(x)+'</p><div class="mp-actions"><button type="button" data-co-target="mf-procurement">'+t('الموردون','Suppliers')+'</button><button type="button" data-co-target="mf-market-history">'+t('السوق','Market')+'</button><button type="button" data-co-target="mf-risk-review">'+t('المخاطر','Risk')+'</button><button type="button" data-co-target="mf-feasibility">'+t('الجدوى','Feasibility')+'</button></div></article>').join('')+'<p><small>'+t('إشارات الأدلة والجاهزية مجرد عدادات لشروط محددة وليست درجات جودة أو احتمالات نجاح. عدم وجود عرض محلي في العينة لا يعني عدم وجود المنتج في الإمارات.','Evidence and readiness signals are counts of explicit conditions, not quality grades or probabilities. Absence of a local listing in the sample does not mean the product is absent from the UAE.')+'</small></p>';
 const q=k=>root.querySelector('#co-'+k);q('product').onchange=e=>{product=e.target.value;render()};q('lane').onchange=e=>{lane=e.target.value;render()};q('local').onchange=e=>{includeLocal=e.target.checked;render()};root.querySelectorAll('[data-co-target]').forEach(b=>b.onclick=()=>document.getElementById('mw-tab-'+b.dataset.coTarget)?.click());
}
render();window.addEventListener('migfarm:languagechange',render);window.addEventListener('mf:commercial-opportunities-refresh',render);
})();