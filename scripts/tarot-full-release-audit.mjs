const modules=[
 ['Overview','نظرة عامة'],['Analytics','الإحصائيات'],['Orders','الطلبات'],['Customers','العملاء'],['Bookings','الحجوزات'],['Products','المنتجات'],['Categories','التصنيفات'],['Services','الجلسات'],['Schedule','مواعيد العمل'],['Brand & content','الهوية والمحتوى'],['Media library','مكتبة الوسائط'],['Slider','السلايدر'],['Sections','أقسام الموقع'],['Zodiac','الأبراج'],['Arabic lunar zodiac','الأبراج القمرية العربية'],['Articles','المقالات'],['FAQ','الأسئلة الشائعة'],['Product sets','مجموعات المنتجات'],['Shipping zones','إدارة الشحن'],['Settings & contact','الإعدادات والتواصل'],['Staff & permissions','المشرفون والصلاحيات'],['Growth studio','مركز التسويق'],['Advertising pixels','ربط منصات الإعلانات'],['Landing pages','صفحات الحملات'],['Saved bags','السلات المحفوظة'],['Marketing display','أدوات التسويق'],['Loyalty points','برنامج الولاء'],['Promotions & coupons','العروض والكوبونات'],['Product reviews','تقييمات المنتجات']
];
export async function fullReleaseAudit({admin,browser,base,a,assert,pass}){
 const guest=await browser.newContext({baseURL:base,reducedMotion:'reduce'}),viewport=admin.viewportSize(),errors=[],onError=e=>errors.push(e.message);admin.on('pageerror',onError);
 try{
  const sitemap=await guest.request.get('/sitemap.xml');assert.equal(sitemap.status(),200);const xml=await sitemap.text(),urls=[...new Set(Array.from(xml.matchAll(/<loc>([^<]+)<\/loc>/g),m=>new URL(m[1]).pathname))];assert.ok(urls.length>=100);
  for(let i=0;i<urls.length;i+=6){await Promise.all(urls.slice(i,i+6).map(async path=>{const response=await guest.request.get(path,{maxRedirects:0});assert.equal(response.status(),200,path);const html=await response.text();assert.match(html,/<main\b/,'missing main: '+path);assert.ok(!html.includes('404: This page could not be found.'),'not-found marker: '+path);const lng=path.split('/')[1];assert.ok(html.includes('lang="'+lng+'"'),'language: '+path);}));}
  pass('Full public sitemap: '+urls.length+' unique routes, HTTP 200, main landmark and correct document language');
  for(const [lng,width] of [['en',1440],['ar',390]]){
   await admin.setViewportSize({width,height:900});await admin.goto('/'+lng+'/admin');
   for(const [en,ar] of modules){const label=lng==='ar'?ar:en;let nav;
    if(width===390){await admin.getByRole('button',{name:'فتح القائمة',exact:true}).click();nav=admin.getByRole('dialog',{name:"قائمة الإدارة"}).getByRole('navigation');}else nav=admin.getByRole('navigation',{name:'Admin navigation',exact:true});
    await nav.getByRole('button',{name:label,exact:true}).click();await admin.locator('main').getByRole('heading',{level:1,name:label,exact:true}).waitFor();await admin.evaluate(()=>document.fonts.ready);
    assert.equal(await admin.evaluate(()=>document.documentElement.scrollWidth>innerWidth+1),false,lng+' '+label+' horizontal document overflow');
    assert.equal(await admin.getByRole('button',{name:lng==='ar'?'حفظ التعديلات':'Save changes',exact:true}).count(),0,lng+' '+label+' unexpectedly dirty');
    console.log('AUDIT_ADMIN '+lng+' '+label);
   }
  }
  assert.deepEqual(errors,[]);pass('All 29 admin modules mounted in English desktop and Arabic mobile, no page errors, unsaved edits or horizontal document overflow');
 }finally{admin.off('pageerror',onError);await guest.close();if(viewport)await admin.setViewportSize(viewport);await admin.goto(a);}
}
