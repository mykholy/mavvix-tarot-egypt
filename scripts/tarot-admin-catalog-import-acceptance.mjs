import {encodeCatalogCsv} from '../src/lib/tarot-egypt/catalog-csv.mjs';
export async function adminCatalogImportAcceptance({admin,operator,a,successful,assert,pass}){
 const before=await successful(operator,{action:'read'}),category=before.config.categories[0].id,original=before.config.products.find(p=>p.image),id='qa-csv-product',sku='QA-CSV-PRODUCT';
 const attrs=[{id:'size',name:{ar:'مقاس',en:'Size'},values:[{id:'small',name:{ar:'صغير',en:'Small'}}]}];
 const product={row_type:'product',product_sku:sku,product_slug:id,category_slug:category,name_ar:'منتج استيراد اختبار',name_en:'QA CSV product',description_ar:'وصف اختبار',description_en:'QA import description',price_egp:'12.50',stock:'3',visible:'false',image_id:original?.image??'',attributes_json:JSON.stringify(attrs)};
 const variant={row_type:'variant',product_sku:sku,product_slug:id,variant_sku:'QA-CSV-VARIANT',variant_slug:'small',variant_options_json:'{"size":"small"}',price_egp:'10.25',stock:'2',visible:'true',image_id:original?.image??''};
 async function load(rows){await admin.getByRole('button',{name:'Import / export CSV',exact:true}).click();await admin.getByLabel('CSV file',{exact:true}).setInputFiles({name:'catalog.csv',mimeType:'text/csv',buffer:Buffer.from(encodeCatalogCsv(rows))});await admin.getByRole('button',{name:'Preview changes',exact:true}).click();await admin.getByRole('button',{name:'Apply to draft',exact:true}).waitFor();}
 async function apply(){await admin.getByRole('button',{name:'Apply to draft',exact:true}).click();await admin.getByRole('button',{name:'Save changes',exact:true}).click();await admin.getByRole('button',{name:'Save changes',exact:true}).waitFor({state:'hidden'});}
 try{
  await admin.goto(a);await admin.getByRole('button',{name:'Products',exact:true}).click();
  await load([product,variant]);assert.equal((await successful(operator,{action:'read'})).revision,before.revision);await apply();
  let current=await successful(operator,{action:'read'});let saved=current.config.products.find(p=>p.id===id);assert.equal(saved.sku,sku);assert.equal(saved.variations.items[0].price,1025);assert.equal(saved.variations.items[0].image,original?.image??null);
  await load([{...product,name_ar:'',name_en:'',image_id:'',stock:'6'},{...variant,stock:'5',image_id:''}]);await apply();current=await successful(operator,{action:'read'});saved=current.config.products.find(p=>p.id===id);assert.equal(current.config.products.filter(p=>p.id===id).length,1);assert.equal(saved.name.en,'QA CSV product');assert.equal(saved.image,original?.image??null);assert.equal(saved.variations.items.length,1);assert.equal(saved.variations.items[0].stock,5);
  await load([{...product,product_slug:'conflicting-slug'}]);assert.equal(await admin.getByRole('button',{name:'Apply to draft',exact:true}).isDisabled(),true);assert.equal((await successful(operator,{action:'read'})).revision,current.revision);assert.equal(await admin.evaluate(()=>document.documentElement.scrollWidth>innerWidth+1),false);
  pass('Catalog CSV import: preview without mutation, owner save, repeated update, preserved images, duplicate identity rejection');
 }finally{const current=await successful(operator,{action:'read'});await successful(operator,{action:'save',revision:current.revision,config:{...current.config,products:before.config.products}});await admin.goto(a);}
}
