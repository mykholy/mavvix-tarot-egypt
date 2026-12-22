import type {Lang} from '@/lib/tarot-egypt/content';
import type {LiveConfig} from '@/lib/tarot-egypt/live-model';

export type PrintBrand=Pick<LiveConfig,'brand'|'logo'|'phone'|'email'|'whatsapp'|'address'|'primary'>;
export type PrintRow=[string,string];
export type PrintRecord={title:string;reference:string;rows:PrintRow[];items?:{headings:string[];rows:string[][]};totals?:PrintRow[]};

/** Build a printable, self-contained preview using text nodes, not interpolated HTML. */
export function openRecordPrint(locale:Lang,brand:PrintBrand,record:PrintRecord):boolean {
 const win=window.open('','_blank','popup,width=960,height=820');
 if(!win)return false;
 win.opener=null;
 const d=win.document;
 d.title=record.title+' — '+record.reference;
 d.documentElement.lang=locale;
 d.documentElement.dir=locale==='ar'?'rtl':'ltr';
 const add=(parent:HTMLElement,tag:string,value?:string,cls?:string)=>{
  const node=d.createElement(tag);if(value!==undefined)node.textContent=value;if(cls)node.className=cls;parent.append(node);return node;
 };
 const style=d.createElement('style');
 style.textContent=`@page{size:A4;margin:16mm}*{box-sizing:border-box}body{margin:0;background:#f1f0f2;color:#241d2c;font:15px/1.65 system-ui,Arial,sans-serif;overflow-wrap:anywhere}.sheet{max-width:850px;margin:24px auto;padding:36px;background:#fff;border:1px solid #ddd;border-radius:16px}.header{display:flex;justify-content:space-between;align-items:center;gap:24px;padding-bottom:20px;border-bottom:2px solid #9b8258}.brand{font-size:22px;font-weight:700}.logo{max-width:140px;max-height:80px;object-fit:contain}.contact{color:#555;font-size:12px}.title{margin:24px 0 4px;font-size:26px}.ref{font-weight:600;color:#645334;direction:ltr;text-align:start}.details{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px;margin:24px 0}.cell{border:1px solid #ddd;border-radius:8px;padding:10px 12px;break-inside:avoid}.label{display:block;color:#555;font-size:12px}.value{display:block;white-space:pre-wrap;unicode-bidi:plaintext}table{border-collapse:collapse;width:100%;margin:20px 0;table-layout:fixed}th,td{padding:10px;border-bottom:1px solid #ddd;text-align:start;vertical-align:top;overflow-wrap:anywhere}th{background:#f0edf3}th:first-child{width:48%}thead{display:table-header-group}tr{break-inside:avoid}.totals{margin-inline-start:auto;max-width:360px}.total{display:flex;justify-content:space-between;gap:12px;padding:8px 0;border-bottom:1px solid #ddd}.total:last-child{font-weight:700;font-size:18px}.toolbar{max-width:850px;margin:24px auto;display:flex;justify-content:flex-end;gap:8px}.toolbar button{font:inherit;padding:10px 24px;border:1px solid #625039;background:#fff;border-radius:8px;cursor:pointer}@media(max-width:600px){.sheet{padding:18px;margin:8px}.details{grid-template-columns:1fr}.toolbar{padding:0 12px}.logo{max-width:100px}}@media print{body{background:white}.toolbar{display:none}.sheet{max-width:none;margin:0;padding:0;border:0;border-radius:0}.details{grid-template-columns:repeat(2,minmax(0,1fr))}h1,h2{break-after:avoid}.header{break-inside:avoid}}`;
 d.head.append(style);
 const toolbar=add(d.body,'div',undefined,'toolbar');
 const button=add(toolbar,'button',locale==='ar'?'طباعة / حفظ PDF':'Print / Save PDF') as HTMLButtonElement;
 button.type='button';button.addEventListener('click',()=>win.print());
 const sheet=add(d.body,'main',undefined,'sheet');sheet.dataset.printRecord='true';
 const header=add(sheet,'header',undefined,'header');
 const identity=add(header,'div');
 const brandName=add(identity,'div',brand.brand[locale],'brand');
 if(/^#[a-f0-9]{6}$/i.test(brand.primary)){const rgb=[1,3,5].map(i=>parseInt(brand.primary.slice(i,i+2),16)/255).map(v=>v<=0.04045?v/12.92:((v+0.055)/1.055)**2.4);const luminance=0.2126*rgb[0]+0.7152*rgb[1]+0.0722*rgb[2];brandName.style.color=1.05/(luminance+0.05)>=4.5?brand.primary:'#241d2c';}
 for(const value of [brand.phone,brand.whatsapp?'WhatsApp: +'+brand.whatsapp:'',brand.email,brand.address[locale]].filter(Boolean))add(identity,'div',value,'contact').dir='auto';
 if(brand.logo&&/^[a-f0-9]{64}$/.test(brand.logo)){
  const img=d.createElement('img');img.className='logo';img.alt=brand.brand[locale];img.src=new URL('/api/tarot-egypt/media/'+brand.logo,window.location.origin).href;
  button.disabled=true;const ready=()=>{button.disabled=false};img.addEventListener('load',ready,{once:true});img.addEventListener('error',()=>{img.remove();ready()},{once:true});header.append(img);win.setTimeout(ready,4000);
 }
 add(sheet,'h1',record.title,'title');add(sheet,'div',record.reference,'ref');
 const details=add(sheet,'section',undefined,'details');
 for(const [label,value] of record.rows){if(!value)continue;const cell=add(details,'div',undefined,'cell');add(cell,'span',label,'label');add(cell,'strong',value,'value')}
 if(record.items?.rows.length){const table=add(sheet,'table');const tr=add(add(table,'thead'),'tr');for(const h of record.items.headings)add(tr,'th',h).setAttribute('scope','col');const body=add(table,'tbody');for(const row of record.items.rows){const line=add(body,'tr');for(const val of row)add(line,'td',val)}}
 if(record.totals?.length){const totals=add(sheet,'section',undefined,'totals');for(const [label,value] of record.totals){const row=add(totals,'div',undefined,'total');add(row,'span',label);add(row,'strong',value)}}
 win.focus();return true;
}
