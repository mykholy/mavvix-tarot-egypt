// Isolated document only. No imports from checkout, customer accounts or bookings.
export const providers = [
  {key:'meta',name:'Meta',idKey:'TAROT_META_PIXEL_ID',approval:'TAROT_META_PIXEL_APPROVED',pattern:/^\d{5,25}$/},
  {key:'tiktok',name:'TikTok',idKey:'TAROT_TIKTOK_PIXEL_ID',approval:'TAROT_TIKTOK_PIXEL_APPROVED',pattern:/^[A-Z0-9]{10,40}$/},
  {key:'snap',name:'Snapchat',idKey:'TAROT_SNAP_PIXEL_ID',approval:'TAROT_SNAP_PIXEL_APPROVED',pattern:/^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/i},
];

/** @param {Record<string,any>|undefined} settings @param {boolean} [kill] */
export function approvedPixels(settings,kill=false) {
 if(kill||settings?.enabled!==true)return {};
 return Object.fromEntries(providers.flatMap(p=>{const v=settings[p.key];return v?.enabled===true&&v.approved===true&&typeof v.id==='string'&&p.pattern.test(v.id)?[[p.key,v.id]]:[]}));
}
/** Server-side runtime approval is independent of owner-managed campaign settings. */
export function runtimePixels(settings,{runtimeApproved=false,kill=false,signedIn=false,preview=false}={}){
 if(!runtimeApproved||signedIn||preview)return {};
 return approvedPixels(settings,kill);
}
const escapeHtml=value=>String(value).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
// These loaders execute only in the dedicated campaign document after explicit
// consent. No user data or event parameters are supplied to vendor SDKs.
export function startPixel(key,id,w,d) {
  const script = src => {
    const el=d.createElement('script');
    el.async=true; el.src=src; el.referrerPolicy='no-referrer';
    d.head.appendChild(el);
  };
  if(key==='meta'){
    if(w.fbq)return false;
    const q=function(...args){q.callMethod?q.callMethod.apply(q,args):q.queue.push(args)};
    q.push=q;q.loaded=true;q.version='2.0';q.queue=[];
    w.fbq=q;w._fbq=q;
    q('set','autoConfig',false,id);q('init',id);q('track','PageView');
    script('https://connect.facebook.net/en_US/fbevents.js');
  }else if(key==='tiktok'){
    if(w.ttq)return false;
    const q=[];w.TiktokAnalyticsObject='ttq';w.ttq=q;
    const methods=['page','track','identify','instances','debug','on','off','once','ready','alias','group','enableCookie','disableCookie'];
    q.setAndDefer=(target,name)=>{target[name]=(...args)=>target.push([name,...args])};
    methods.forEach(name=>q.setAndDefer(q,name));
    q.instance=code=>{const instance=q._i[code]||[];methods.forEach(name=>q.setAndDefer(instance,name));return instance};
    const src='https://analytics.tiktok.com/i18n/pixel/events.js';
    q._i={[id]:[]};q._i[id]._u=src;q._t={[id]:Date.now()};q._o={[id]:{}};
    q.disableCookie();q.page();
    script(src+'?sdkid='+encodeURIComponent(id)+'&lib=ttq');
  }else if(key==='snap'){
    if(w.snaptr)return false;
    const q=function(...args){q.handleRequest?q.handleRequest.apply(q,args):q.queue.push(args)};
    q.queue=[];w.snaptr=q;
    q('init',id);q('track','PAGE_VIEW');
    script('https://sc-static.net/scevent.min.js');
  }else return false;
  return true;
}

export function landingHeaders(nonce,active){
  const remote=active?' https://connect.facebook.net https://analytics.tiktok.com https://sc-static.net':'';
  const endpoint=active?' https://www.facebook.com https://connect.facebook.net https://analytics.tiktok.com https://tr.snapchat.com https://sc-static.net https://*.snapchat.com':'';
  return {
    'Content-Type':'text/html; charset=utf-8',
    'Cache-Control':'private, no-store',
    'Referrer-Policy':'no-referrer',
    'X-Robots-Tag':'noindex, nofollow',
    'X-Content-Type-Options':'nosniff',
    'Content-Security-Policy':"default-src 'none'; script-src 'nonce-"+nonce+"'"+remote+"; style-src 'nonce-"+nonce+"'; img-src 'self' data:"+endpoint+"; connect-src 'self'"+endpoint+"; base-uri 'none'; form-action 'none'; frame-ancestors 'none'; object-src 'none'",
  };
}

/** @param {string} locale @param {Record<string,string>} config @param {string} nonce @param {{brand?:string,heading?:string,description?:string,cta?:string,image?:string|null,preview?:boolean}} [copy] */
export function renderAdLanding(locale,config,nonce,copy={}){
  const ar=locale==='ar',t=(a,b)=>ar?a:b;
  const safe=Object.fromEntries(providers.filter(p=>p.pattern.test(config[p.key]??'')).map(p=>[p.key,config[p.key]]));
  const enabled=copy.preview?[]:providers.filter(p=>safe[p.key]);
  const image=typeof copy.image==='string'&&/^[a-f0-9]{64}$/.test(copy.image)?'/api/tarot-egypt/media/'+copy.image:'/assets/tarot-egypt/generated/hero-01.webp';
  const brand=escapeHtml(copy.brand??'Tarot Egypt'),heading=escapeHtml(copy.heading??t('اكتشفي اختيارات المتجر','Discover the boutique')),description=escapeHtml(copy.description??t('تصفحي المجموعة واختاري ما يناسب ذوقك.','Explore the collection and find something that suits your style.')),cta=escapeHtml(copy.cta??t('تصفح المتجر','Browse the shop'));
  const base='/'+(ar?'ar':'en')+'/tarot-egypt';
  const label=enabled.map(p=>'<label><input type="checkbox" value="'+p.key+'"> '+p.name+'</label>').join('');
  const script=enabled.length?'<script nonce="'+nonce+'">const config='+JSON.stringify(safe)+';const startPixel='+startPixel.toString()+';'+
    'const panel=document.getElementById("choices"),status=document.getElementById("status"),allow=document.getElementById("allow"),stop=document.getElementById("stop");'+
    'let used=false;allow.addEventListener("click",()=>{if(used)return;const selected=[...panel.querySelectorAll("input:checked")].map(x=>x.value).filter(k=>Object.hasOwn(config,k));if(!selected.length)return;'+
    // No raw URL queries or fragments passed to third-party JavaScript.
    'history.replaceState(null,"",location.pathname);used=true;for(const k of selected)startPixel(k,config[k],window,document);panel.disabled=true;allow.disabled=true;stop.hidden=false;status.hidden=false;});'+
    'stop.addEventListener("click",()=>location.replace(location.pathname));window.addEventListener("pageshow",e=>{if(e.persisted&&used)location.reload()});'+
    '</script>':'';
  return '<!doctype html><html lang="'+(ar?'ar':'en')+'" dir="'+(ar?'rtl':'ltr')+'"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="referrer" content="no-referrer"><title>'+brand+' | '+t('المتجر','Boutique')+'</title><style nonce="'+nonce+'">'+
    '*{box-sizing:border-box}body{margin:0;background:#f7f2e9;color:#160f24;font:16px/1.7 system-ui,sans-serif}main{max-width:780px;margin:auto;padding:clamp(18px,5vw,60px)}header{background:#160f24;color:#fff;padding:clamp(24px,6vw,60px);border-radius:28px;overflow:hidden;position:relative}header img{width:100%;height:clamp(160px,35vw,280px);object-fit:cover;border-radius:18px;margin:0 0 20px;display:block}small{color:#e4ca92;letter-spacing:.13em}h1,p,small{overflow-wrap:anywhere}h1{font-size:clamp(32px,6vw,58px);line-height:1.2;margin:16px 0}section{background:white;border:1px solid #d8ccb9;border-radius:20px;padding:20px;margin-top:16px}a,button{display:inline-flex;align-items:center;justify-content:center;min-height:48px;padding:10px 18px;border-radius:12px;font:inherit;font-weight:600;cursor:pointer}a{color:#160f24}header a{background:#e4ca92;text-decoration:none}button{background:#160f24;color:#fff;border:0}button:disabled{opacity:.5;cursor:default}fieldset{border:0;padding:0;margin:0 0 16px;display:flex;gap:12px;flex-wrap:wrap}label{padding:10px;border:1px solid #d8ccb9;border-radius:10px;display:flex;align-items:center;gap:8px}input{width:20px;height:20px;accent-color:#806335}a:focus-visible,button:focus-visible,input:focus-visible{outline:3px solid #806335;outline-offset:3px}[hidden]{display:none!important}.muted{font-size:14px;color:#655b6b}'+
    '</style></head><body><main>'+(copy.preview?'<section role="status">'+t('معاينة الإدارة — التتبع متوقف','Owner preview — tracking disabled')+'</section>':'')+'<header><img src="'+image+'" alt="" width="1200" height="600"><small>'+brand+'</small><h1>'+heading+'</h1><p>'+description+'</p><a href="'+base+'/shop">'+cta+'</a></header>'+
    (enabled.length?'<section aria-label="'+t('اختيارات الخصوصية','Privacy choices')+'"><h2>'+t('قياس الحملات اختياري','Optional campaign measurement')+'</h2><p>'+t('بموافقتك قد تجمع المنصة المختارة بيانات تقنية مثل عنوان IP والمتصفح وزيارة هذه الصفحة وملفات تعريف الارتباط لقياس الإعلانات. يمكنك متابعة التسوق دون الموافقة.','With your consent, the selected platforms may collect technical information such as IP address, browser, this page visit and cookies for advertising measurement. Shopping does not require consent.')+'</p><fieldset id="choices"><legend>'+t('اختاري المنصات','Choose platforms')+'</legend>'+label+'</fieldset><button id="allow" type="button">'+t('السماح للمحدد','Allow selected')+'</button> <a href="'+base+'/shop">'+t('المتابعة دون قياس','Continue without measurement')+'</a><p id="status" role="status" hidden>'+t('تم السماح بإرسال زيارة الصفحة؛ وصول الحدث للمنصة غير مؤكد.','Page measurement enabled; receipt by the platform is not verified.')+'</p><button type="button" id="stop" hidden>'+t('إيقاف القياس وإعادة التحميل','Stop measurement and reload')+'</button><p class="muted">'+t('الإيقاف يمنع تشغيل التتبع في الصفحة الجديدة، ولا يحذف بيانات أُرسلت بالفعل.','Stopping prevents tracking on the new page; it does not erase previously sent data.')+'</p></section>':'')+
    '<p><a href="'+base+'/privacy">'+t('سياسة الخصوصية','Privacy policy')+'</a></p></main>'+script+'</body></html>';
}
