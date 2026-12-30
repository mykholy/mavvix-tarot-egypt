// Compare JSON-shaped configuration values without relying on object key order.
export function sameEditorValue(a:unknown,b:unknown):boolean {
 if(Object.is(a,b))return true;
 if(Array.isArray(a)||Array.isArray(b))return Array.isArray(a)&&Array.isArray(b)&&a.length===b.length&&a.every((v,i)=>sameEditorValue(v,b[i]));
 if(!a||!b||typeof a!=='object'||typeof b!=='object')return false;
 const x=a as Record<string,unknown>,y=b as Record<string,unknown>;
 return Object.keys(x).length===Object.keys(y).length&&Object.keys(x).every(k=>Object.prototype.hasOwnProperty.call(y,k)&&sameEditorValue(x[k],y[k]));
}
type EditorialRow={id:string};
function rows(value:unknown):EditorialRow[]|null {
 if(!Array.isArray(value)||value.some(r=>!r||typeof r.id!=='string'))return null;
 const result=value as EditorialRow[];
 return new Set(result.map(r=>r.id)).size===result.length?result:null;
}
// Only existing editorial rows can be rebased across concurrent edits within a list.
// Treat membership, ordering, and changes to the same row as conflicts.
function mergeRows(base:unknown,draft:unknown,current:unknown):unknown {
 if(sameEditorValue(base,current)||sameEditorValue(draft,current))return draft;
 const b=rows(base),d=rows(draft),c=rows(current);
 if(!b||!d||!c||!sameEditorValue(b.map(r=>r.id),d.map(r=>r.id))||!sameEditorValue(b.map(r=>r.id),c.map(r=>r.id)))return null;
 const out:EditorialRow[]=[];
 for(let i=0;i<b.length;i++){
  if(sameEditorValue(b[i],d[i]))out.push(c[i]);
  else if(sameEditorValue(b[i],c[i])||sameEditorValue(d[i],c[i]))out.push(d[i]);
  else return null;
 }
 return out;
}
// Build a fresh full owner config, replacing only editorial data from the draft.
// Never reapply stale stock, orders, permissions, or any unrelated draft changes.
export function rebaseEditorialConfig<T extends object>(base:T,draft:T,current:T):T|null {
 const b=base as Record<string,unknown>,d=draft as Record<string,unknown>,c=current as Record<string,unknown>;
 const changed=[...new Set([...Object.keys(b),...Object.keys(d)])].filter(k=>!sameEditorValue(b[k],d[k]));
 if(!changed.length||changed.some(k=>k!=='categories'&&k!=='articles'))return null;
 const next={...c};
 for(const key of changed){
  const merged=mergeRows(b[key],d[key],c[key]);
  if(!Array.isArray(merged))return null;
  next[key]=merged;
 }
 return next as T;
}

export const rowCollections=['categories','products','articles','services','slides','blocks','faq','zodiac','campaigns','productSets','giftCards'] as const;
const rowKeys=new Set<string>(rowCollections);
type Row=Record<string,unknown>&{id:string};
type Box={value?:unknown};
export type AdminChange=
 |{kind:'value';key:string;before:Box;after:Box}
 |{kind:'row';key:string;id:string;before:unknown;after:unknown}
 |{kind:'order';key:string;before:string[];after:string[]};
const isObject=(v:unknown):v is Record<string,unknown>=>!!v&&typeof v==='object'&&!Array.isArray(v);
const asRows=(v:unknown):Row[]|null=>Array.isArray(v)&&v.every(r=>isObject(r)&&typeof r.id==='string')&&new Set(v.map(r=>r.id)).size===v.length?v as Row[]:null;
const ids=(v:Row[])=>v.map(r=>r.id);
const record=(v:object)=>v as Record<string,unknown>;
export function buildAdminChanges(base:object,draft:object):AdminChange[]{
 const b=record(base),d=record(draft),out:AdminChange[]=[];
 for(const key of new Set([...Object.keys(b),...Object.keys(d)])){
  if(sameEditorValue(b[key],d[key]))continue;
  const old=rowKeys.has(key)?asRows(b[key]):null,next=rowKeys.has(key)?asRows(d[key]):null;
  if(!old||!next){out.push({kind:'value',key,before:{value:b[key]},after:{value:d[key]}});continue;}
  const bm=new Map(old.map(r=>[r.id,r])),dm=new Map(next.map(r=>[r.id,r]));
  for(const id of new Set([...bm.keys(),...dm.keys()])){
   const before=bm.get(id)??null,after=dm.get(id)??null;
   if(!sameEditorValue(before,after))out.push({kind:'row',key,id,before,after});
  }
  const expected=[...old.filter(r=>dm.has(r.id)).map(r=>r.id),...next.filter(r=>!bm.has(r.id)).map(r=>r.id)];
  if(!sameEditorValue(expected,ids(next)))out.push({kind:'order',key,before:ids(old),after:ids(next)});
 }
 return out;
}
// Product metadata may change while checkout changes stock. Merge only independent
// top-level product fields; variation definitions and inventory are atomic.
export function mergeProduct(before:unknown,after:unknown,current:unknown):Row|null{
 if(!isObject(before)||!isObject(after)||!isObject(current)||typeof current.id!=='string'||before.id!==current.id||after.id!==current.id)return null;
 const result={...current};
 const local=[...new Set([...Object.keys(before),...Object.keys(after)])].filter(k=>!sameEditorValue(before[k],after[k]));
 // A stock mode / variant definition change must not race stock or price changes.
 const remote=[...new Set([...Object.keys(before),...Object.keys(current)])].filter(k=>!sameEditorValue(before[k],current[k]));
 const inventory=new Set(['stock','variations','requestOnly','fulfillment','sku','price']);
 if(local.some(k=>inventory.has(k))&&remote.some(k=>inventory.has(k)))return null;
 for(const k of local){
  if(!Object.hasOwn(before,k)&&!Object.hasOwn(after,k))continue;
  if(!sameEditorValue(before[k],current[k])&&!sameEditorValue(after[k],current[k]))return null;
  if(Object.hasOwn(after,k))Object.defineProperty(result,k,{value:after[k],enumerable:true,writable:true,configurable:true});else delete result[k];
 }
 return result as Row;
}
export function applyAdminChanges<T extends object>(current:T,changes:AdminChange[],allowed:ReadonlySet<string>):{config:T}|{error:'conflict'|'invalid'}{
 const source=record(current),next={...source},used=new Set<string>(),kinds=new Map<string,Set<string>>();
 for(const c of changes){
  if(!allowed.has(c.key)||c.key==='__proto__'||c.key==='constructor'||c.key==='prototype')return {error:'invalid'};
  const identity=JSON.stringify([c.key,c.kind,c.kind==='row'?c.id:'']);
  if(used.has(identity))return {error:'invalid'};used.add(identity);
  const set=kinds.get(c.key)??new Set<string>();set.add(c.kind);kinds.set(c.key,set);
  if(set.has('value')&&set.size>1)return {error:'invalid'};
  if(c.kind!=='value'&&!rowKeys.has(c.key))return {error:'invalid'};
  if(c.kind==='order'){const original=asRows(source[c.key]);if(!original||!sameEditorValue(ids(original),c.before))return {error:'conflict'};}
 }
 for(const c of changes){
  if(c.kind==='order')continue;
  if(c.kind==='value'){
   if(!sameEditorValue(source[c.key],c.before.value)&&!sameEditorValue(source[c.key],c.after.value))return {error:'conflict'};
   if(c.after.value===undefined)delete next[c.key];else next[c.key]=c.after.value;
  }else{
   const list=asRows(next[c.key]);if(!list)return {error:'invalid'};
   if([c.before,c.after].some(r=>r!==null&&(!isObject(r)||r.id!==c.id)))return {error:'invalid'};
   const index=list.findIndex(r=>r.id===c.id),actual=index<0?null:list[index];
   let after=c.after;
   if(!sameEditorValue(actual,c.before)&&!sameEditorValue(actual,after)){
    if(c.key!=='products'||!actual||!after||!c.before)return {error:'conflict'};
    const merged=mergeProduct(c.before,after,actual);if(!merged)return {error:'conflict'};after=merged;
   }
   const updated=[...list];
   if(after===null){if(index>=0)updated.splice(index,1);}
   else if(index>=0)updated[index]=after as Row;
   else updated.push(after as Row);
   next[c.key]=updated;
  }
 }
 for(const c of changes)if(c.kind==='order'){
  const list=asRows(next[c.key]);if(!list||c.after.length!==list.length||new Set(c.after).size!==list.length||c.after.some(id=>!list.some(r=>r.id===id)))return {error:'invalid'};
  next[c.key]=c.after.map(id=>list.find(r=>r.id===id)!);
 }
 return {config:next as T};
}


export const sectionScope=(key:string)=>JSON.stringify([key]);
export const rowScope=(key:string,id:string)=>JSON.stringify([key,'row',id]);
export const orderScope=(key:string)=>JSON.stringify([key,'order']);
export function changedConfigScopes(before:object,after:object):string[]{
 const b=record(before),a=record(after),out=new Set<string>();
 for(const key of new Set([...Object.keys(b),...Object.keys(a)])){
  if(sameEditorValue(b[key],a[key]))continue;
  out.add(sectionScope(key));
  if(!rowKeys.has(key))continue;
  const old=asRows(b[key])??[],next=asRows(a[key])??[];
  if(!sameEditorValue(ids(old),ids(next)))out.add(orderScope(key));
  const bm=new Map(old.map(r=>[r.id,r])),am=new Map(next.map(r=>[r.id,r]));
  for(const id of new Set([...bm.keys(),...am.keys()]))if(!sameEditorValue(bm.get(id),am.get(id)))out.add(rowScope(key,id));
 }
 return [...out];
}
export function scopedActionScopes(a:object):string[]{
 const action=record(a),name=String(action.action),id=typeof action.id==='string'?action.id:undefined;
 const domain:Record<string,string[]>={settingsBrandEdit:['brand','headline','intro','announcement','announcementEnabled'],settingsContactEdit:['phone','email','address'],settingsNavigationEdit:['sitePresentation'],settingsShippingEdit:['shipping','shippingEnabled','shippingZones'],serviceSave:['services'],loyaltySave:['loyalty'],adPixelSave:['adPixels','brand'],productSetSave:['productSets'],marketingDisplaySave:['marketing'],campaignSave:['campaigns'],contentSlideSave:['slides','autoplay'],scheduleSave:['week','exceptions','step','bookingHorizon'],contentLunarSave:['lunarZodiac']};
 if(Object.hasOwn(domain,name))return domain[name].map(sectionScope);
 if(['marketingPromotionCreate','marketingPromotionEdit','marketingPromotionPublish','marketingPromotionEngine'].includes(name))return [sectionScope('promotions')];
 // Bulk CSV must keep its full revision/token contract.
 if(name.startsWith('catalogProduct')&&id&&['EditorCreate','EditorSave','Create','Edit','MediaEdit','RichEdit','DetailsEdit','GalleryEdit','RecommendationsEdit','Price','Stock','VariationsSave','VariantPrice','VariantStock','VariantPublish','Publish','Delete'].includes(name.slice('catalogProduct'.length)))return [rowScope('products',id)];
 if(name==='catalogCategoryReorder'&&id)return [orderScope('categories')];
 if(name.startsWith('catalogCategory')&&id&&['EditorCreate','EditorSave','Create','Edit','MediaEdit','Publish','Delete'].includes(name.slice('catalogCategory'.length)))return [rowScope('categories',id)];
 if(name.startsWith('contentHome')&&(action.kind==='slide'||action.kind==='section')){
  const key=action.kind==='slide'?'slides':'blocks';
  if(name==='contentHomeReorder')return [orderScope(key)];
  const draftId=isObject(action.draft)&&typeof action.draft.id==='string'?action.draft.id:undefined;
  if(name==='contentHomeCreate'&&draftId)return [rowScope(key,draftId)];
  if(id&&['contentHomeDelete','contentHomeMediaEdit','contentHomeTextEdit','contentHomePublish'].includes(name))return [rowScope(key,id)];
 }
 if(name==='contentArticleCreate'&&isObject(action.draft)&&typeof action.draft.id==='string')return [rowScope('articles',action.draft.id)];
 if(id&&['contentArticleBodyEdit','contentArticleMediaEdit','contentArticleDelete','contentArticleEdit','contentArticlePublish'].includes(name))return [rowScope('articles',id)];
 if(id&&['contentFaqCreate','contentFaqEdit','contentFaqDelete'].includes(name))return [rowScope('faq',id)];
 if(id&&name==='contentZodiacEdit')return [rowScope('zodiac',id)];
 return [];
}
export function scopeRevisionSafe(revision:number,current:number,floor:number,scopes:string[],lastChanged:(scope:string)=>number):boolean{
 return revision===current||revision>=floor&&revision<current&&scopes.length>0&&scopes.every(s=>lastChanged(s)<=revision);
}
