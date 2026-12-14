// Versioned catalog CSV transport. No filesystem or network access.
export const catalogCsvColumns=['row_type','product_sku','product_slug','category_slug','name_ar','name_en','description_ar','description_en','price_egp','stock','visible','featured','request_only','fulfillment','image_id','gallery_ids_json','attributes_json','variant_sku','variant_slug','variant_options_json','details_json','wysiwyg_json'];
const MAX_BYTES=5*1024*1024, MAX_ROWS=10001, MAX_CELL=100000;
export function parseCatalogCsv(input){
 if(typeof input!=='string'||new TextEncoder().encode(input).length>MAX_BYTES)throw Error('CSV file exceeds 5 MB');
 const source=input.replace(/^\uFEFF/,'');const rows=[];let row=[],cell='',quoted=false,closed=false;
 function pushCell(){if(cell.length>MAX_CELL)throw Error('CSV cell exceeds limit');row.push(cell);cell='';closed=false;}
 function pushRow(){pushCell();if(row.some(v=>v!==''))rows.push(row);row=[];if(rows.length>MAX_ROWS)throw Error('CSV row limit exceeded');}
 for(let i=0;i<source.length;i++){const ch=source[i];if(quoted){if(ch==='"'){if(source[i+1]==='"'){cell+='"';i++;}else{quoted=false;closed=true;}}else cell+=ch;continue;}
 if(ch===','){pushCell();continue;}if(ch==='\r'||ch==='\n'){if(ch==='\r'&&source[i+1]==='\n')i++;pushRow();continue;}if(closed)throw Error('Unexpected character after quoted CSV field');if(ch==='"'){if(cell!=='')throw Error('Unexpected quote in CSV field');quoted=true;continue;}cell+=ch;
 }
 if(quoted)throw Error('Unclosed quoted CSV field');if(row.length||cell||closed)pushRow();if(!rows.length)throw Error('Empty CSV file');
 const header=rows.shift().map(s=>s.trim());if(new Set(header).size!==header.length)throw Error('Duplicate CSV column');for(const h of header)if(!catalogCsvColumns.includes(h))throw Error('Unknown CSV column: '+h);
 for(const required of ['row_type','product_sku','product_slug'])if(!header.includes(required))throw Error('Missing CSV column: '+required);
 return rows.map((cells,i)=>{if(cells.length!==header.length)throw Error('CSV column count mismatch at record '+(i+2));return {record:i+2,values:Object.fromEntries(header.map((h,j)=>[h,cells[j]]))};});
}
export function encodeCatalogCsv(rows){
 const quote=value=>'"'+String(value??'').replace(/"/g,'""')+'"';
 // Reject formula-like free-text values rather than silently alter round-trip content.
 const cell=value=>{const s=String(value??'');if(/^[\s\u0000-\u001f]*[=+@-]/.test(s))throw Error('Spreadsheet formula-like value must be reviewed');return quote(s);};
 return '\uFEFF'+catalogCsvColumns.map(quote).join(',')+'\r\n'+rows.map(row=>catalogCsvColumns.map(k=>cell(row[k])).join(',')).join('\r\n')+'\r\n';
}

/** Export the saved catalog as explicit product and variation rows. Existing IDs never change. */
export function exportCatalogCsv(products){
 const rows=[];
 for(const p of products){
  if(!p.sku)throw Error('Assign missing product SKUs before export');
  const identity={product_sku:p.sku,product_slug:p.id};
  const money=n=>n===null?'__CLEAR__':(n/100).toFixed(2);
  rows.push({row_type:'product',...identity,category_slug:p.category,name_ar:p.name.ar,name_en:p.name.en,description_ar:p.description.ar,description_en:p.description.en,price_egp:money(p.price),stock:p.stock,visible:p.visible,featured:p.featured,request_only:!!p.requestOnly,fulfillment:p.fulfillment??'physical',image_id:p.image??'__CLEAR__',gallery_ids_json:p.details?JSON.stringify(p.details.gallery):'',details_json:p.details?JSON.stringify(p.details):'',wysiwyg_json:p.wysiwygDescription?JSON.stringify(p.wysiwygDescription):'',attributes_json:p.variations?JSON.stringify(p.variations.attributes):''});
  for(const v of p.variations?.items??[])rows.push({row_type:'variant',...identity,variant_sku:v.sku,variant_slug:v.id,variant_options_json:JSON.stringify(v.options),price_egp:money(v.price),stock:v.stock,visible:v.visible,image_id:v.image??'__CLEAR__'});
 }
 return encodeCatalogCsv(rows);
}
