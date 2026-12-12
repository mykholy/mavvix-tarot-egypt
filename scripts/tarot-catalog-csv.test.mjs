import test from 'node:test';
import assert from 'node:assert/strict';
import {parseCatalogCsv,encodeCatalogCsv} from '../src/lib/tarot-egypt/catalog-csv.mjs';
test('Arabic and English CSV round trip, quoted commas, multiline and JSON',()=>{const row={row_type:'product',product_sku:'P-001',product_slug:'sample',name_ar:'منتج، تجريبي',name_en:'Example, "quoted"',description_en:'line one\nline two',attributes_json:JSON.stringify([{id:'size',name:{ar:'مقاس',en:'Size'}}])};const [result]=parseCatalogCsv(encodeCatalogCsv([row]));for(const key of Object.keys(row))assert.equal(result.values[key],row[key]);});
test('reject malformed, ambiguous or excessive CSV',()=>{for(const value of ['','row_type,product_sku,product_slug\nproduct,P-1,"broken','row_type,product_sku,product_sku,product_slug\nproduct,P-1,P-1,x','row_type,product_sku,product_slug\nproduct,P-1','row_type,product_sku,product_slug\nproduct,P-1,"x"bad'])assert.throws(()=>parseCatalogCsv(value));assert.throws(()=>parseCatalogCsv('x'.repeat(5*1024*1024+1)));});
test('reject spreadsheet formula injection in exports',()=>assert.throws(()=>encodeCatalogCsv([{row_type:'product',name_en:'=HYPERLINK("https://example.invalid")'}])));
