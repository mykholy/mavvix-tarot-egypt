// Exact legacy UI copy only; never rewrite catalog, customer or order records.
export const replacements = new Map([
 ['اكتشفي المتجر','استكشاف المتجر'],
 ['تصفحي مجموعاتنا حسب ذوقك.','مجموعات متنوعة تناسب ذوقك.'],
 ['اسحبي لاكتشاف المزيد','السحب لاستكشاف المزيد'],
 ['اكتشفي المجموعة وتفاصيل المنتجات.','استكشاف المجموعة وتفاصيل المنتجات.'],
 ['استلهمي اختياراتك من المناسبة واللون والميزانية.','اختيارات مستوحاة من المناسبة واللون والميزانية.'],
 ['اكتشفي عالم الأبراج والأحجار','استكشاف عالم الأبراج والأحجار'],
 ['اكتشفي برجك','استكشاف الأبراج'],
 ['اختاري هديتك','اختيار الهدية'],
 ['تواصلي معنا','التواصل معنا'],
 ['تابعي طلبك','متابعة الطلب'],
 ['تابعي طلبك أو حجزك','متابعة الطلب أو الحجز'],
 ['تابعي عالمنا','متابعة عالمنا'],
 ['اكتشفي مختارات من الأحجار والإكسسوارات، وتعرفي على تجارب Love and Karma Spell الشخصية.','مختارات من الأحجار والإكسسوارات وتجارب Love and Karma Spell الشخصية.']
]);
const roots=['headline','intro','announcement','slides','blocks','sitePresentation','giftCards','storefrontAssistance','servicePromises'];
export function neutralizeSavedCopy(config){
 const result=structuredClone(config), changes=[];
 function visit(value,path){
  if(!value||typeof value!=='object')return;
  for(const [key,child] of Object.entries(value)){
   if(key==='ar'&&typeof child==='string'&&replacements.has(child)){
    value[key]=replacements.get(child);changes.push(path+'.ar');
   }else if(child&&typeof child==='object')visit(child,path+'.'+key);
  }
 }
 for(const root of roots)visit(result[root],root);
 return {config:result,changes};
}
