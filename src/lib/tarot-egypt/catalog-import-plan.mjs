import {parseCatalogCsv} from './catalog-csv.mjs';
const skuPattern=/^[a-zA-Z0-9][a-zA-Z0-9._-]{0,79}$/;
const slugPattern=/^[a-z0-9][a-z0-9-]{0,59}$/;
const imagePattern=/^[a-f0-9]{64}$/;
const lower=v=>v.toLowerCase();
function check(v,pattern,name){if(!pattern.test(v??''))throw Error('Invalid '+name);return v;}
function bool(v){if(v==='true'||v==='1')return true;if(v==='false'||v==='0')return false;throw Error('Expected true or false');}
function money(v){if(!/^\d+(?:\.\d{1,2})?$/.test(v))throw Error('Invalid price EGP');const [whole,fraction='']=v.split('.');const n=Number(whole)*100+Number(fraction.padEnd(2,'0'));if(!Number.isSafeInteger(n)||n>100000000)throw Error('Price out of range');return n;}
function stock(v){if(!/^\d+$/.test(v)||Number(v)>100000)throw Error('Invalid stock');return Number(v);}
function image(v,media){if(v==='__CLEAR__')return null;if(v.startsWith('file:')){const name=v.slice(5);if(!Object.hasOwn(media,name))throw Error('Missing uploaded image: '+name);return check(media[name],imagePattern,'media ID');}return check(v,imagePattern,'media ID');}
function json(v){try{return JSON.parse(v);}catch{throw Error('Invalid JSON column');}}
function assign(obj,k,row,col,convert=v=>v){const value=row[col];if(value!==undefined&&value!=='')obj[k]=convert(value);}
function localized(obj,key,row,prefix){const value={...(obj[key]??{ar:'',en:''})};assign(value,'ar',row,prefix+'_ar');assign(value,'en',row,prefix+'_en');obj[key]=value;}
/** Pure dry-run only. Caller must apply configSchema, media checks, permissions and revision transaction before saving. */
export function planCatalogImport(csv,currentProducts,mode='upsert',media={}){
 if(!['create','update','upsert'].includes(mode))throw Error('Invalid import mode');
 const rows=parseCatalogCsv(csv),products=structuredClone(currentProducts),errors=[],changes=[],seen=new Set();
 const findProduct=(row)=>{const sku=check(row.product_sku,skuPattern,'product SKU'),slug=check(row.product_slug,slugPattern,'product slug');const bySku=products.find(p=>p.sku&&lower(p.sku)===lower(sku)),bySlug=products.find(p=>p.id===slug);if(bySku&&bySku.id!==slug||bySlug&&bySlug.sku&&lower(bySlug.sku)!==lower(sku))throw Error('SKU/slug identity conflict');return {sku,slug,existing:bySku??bySlug};};
 const ordered=[...rows.filter(r=>r.values.row_type==='product'),...rows.filter(r=>r.values.row_type!=='product')];
 for(const {record,values:row} of ordered){try{
  const {sku,slug,existing}=findProduct(row),kind=row.row_type;
  if(kind!=='product'&&kind!=='variant')throw Error('Unknown row type');
  const key=kind==='product'?'p:'+lower(sku):'v:'+lower(check(row.variant_sku,skuPattern,'variant SKU'));
  if(seen.has(key))throw Error('Duplicate CSV identity');seen.add(key);
  if(kind==='product'){
   if(mode==='create'&&existing||mode==='update'&&!existing)throw Error('Product does not match import mode');
   const p=existing??{id:slug,sku,category:'',name:{ar:'',en:''},description:{ar:'',en:''},price:null,stock:0,image:null,visible:false,featured:false};
   p.sku=sku;assign(p,'category',row,'category_slug',v=>check(v,slugPattern,'category slug'));localized(p,'name',row,'name');localized(p,'description',row,'description');
   assign(p,'price',row,'price_egp',v=>v==='__CLEAR__'?null:money(v));assign(p,'stock',row,'stock',stock);assign(p,'visible',row,'visible',bool);assign(p,'featured',row,'featured',bool);assign(p,'requestOnly',row,'request_only',bool);assign(p,'fulfillment',row,'fulfillment',v=>{if(!['physical','digital','service'].includes(v))throw Error('Invalid fulfillment: use physical, digital or service');return v;});assign(p,'image',row,'image_id',v=>image(v,media));
   assign(p,'details',row,'details_json',json);assign(p,'wysiwygDescription',row,'wysiwyg_json',json);
   if(row.gallery_ids_json){if(!p.details)p.details={gallery:[],video:null,highlights:[],specifications:[],care:{ar:'',en:''},faq:[],related:[],crossSell:[]};const ids=json(row.gallery_ids_json);if(!Array.isArray(ids))throw Error('Gallery must be an array');p.details.gallery=ids.map(v=>{if(typeof v!=='string'||v==='__CLEAR__')throw Error('Invalid gallery image');return image(v,media);});}
   if(row.attributes_json){p.variations={attributes:json(row.attributes_json),items:p.variations?.items??[]};}
   if(!p.category||!p.name.ar||!p.name.en)throw Error('Category and both product names required');
   if(!existing)products.push(p);changes.push({record,kind,sku,operation:existing?'update':'create'});
  }else{
   if(!existing?.variations)throw Error('Variant requires product attributes');
   const variantSku=check(row.variant_sku,skuPattern,'variant SKU'),variantSlug=check(row.variant_slug,slugPattern,'variant slug');
   const items=existing.variations.items,bySku=items.find(v=>lower(v.sku)===lower(variantSku)),bySlug=items.find(v=>v.id===variantSlug);
   if(bySku&&bySku.id!==variantSlug||bySlug&&lower(bySlug.sku)!==lower(variantSku))throw Error('Variant SKU/slug identity conflict');
   const old=bySku??bySlug;if(mode==='create'&&old||mode==='update'&&!old)throw Error('Variant does not match import mode');
   const v=old??{id:variantSlug,sku:variantSku,options:{},price:0,stock:0,image:null,visible:false};
   v.sku=variantSku;assign(v,'options',row,'variant_options_json',json);assign(v,'price',row,'price_egp',money);assign(v,'stock',row,'stock',stock);assign(v,'image',row,'image_id',v=>image(v,media));assign(v,'visible',row,'visible',bool);
   if(!old){if(!row.price_egp||!row.variant_options_json)throw Error('New variant needs price and options');items.push(v);}
   changes.push({record,kind,sku:variantSku,operation:old?'update':'create'});
  }
 }catch(e){errors.push({record,message:e instanceof Error?e.message:'Invalid row'});}}
 const skus=new Set();for(const p of products){for(const s of [p.sku,...(p.variations?.items??[]).map(v=>v.sku)].filter(Boolean)){const k=lower(s);if(skus.has(k))errors.push({record:0,message:'Duplicate catalog SKU: '+s});skus.add(k);}}
 return {ok:errors.length===0,errors,changes,products:errors.length?null:products};
}
