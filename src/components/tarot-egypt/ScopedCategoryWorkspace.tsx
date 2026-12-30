'use client';
import {useEffect,useRef,useState} from 'react';
import type {Lang} from '@/lib/tarot-egypt/content';
import type {CatalogCategoryRow} from '@/lib/tarot-egypt/scoped-catalog-model';
import {actorCanCapability,actorCanCatalogAction,type AdminActor} from '@/lib/tarot-egypt/staff-model';
import {CatalogImageField} from './CatalogImageField';
import {CategoryRegister,CategoryForm,type CategoryProductMetrics} from './CategoryRegister';
import {btn,call,tx,errorText,RequestError} from './LiveShared';
import {sameEditorValue} from '@/lib/tarot-egypt/editor-rebase';

type Listing={revision:number;rows:CatalogCategoryRow[];pages:number;productMetrics?:CategoryProductMetrics};
type Edit={row:CatalogCategoryRow;original:CatalogCategoryRow;creating:boolean};
export function ScopedCategoryWorkspace({locale,actor,mediaEnabled,onDirtyChange}:{locale:Lang;actor:AdminActor;mediaEnabled:boolean;onDirtyChange?:(dirty:boolean)=>void}){
 const t=(a:string,e:string)=>tx(locale,a,e),allowed=(suffix:string)=>actorCanCapability(actor,'catalogCategory'+suffix),[data,setData]=useState<Listing|null>(null),[editing,setEditing]=useState<Edit|null>(null),[busy,setBusy]=useState(true),[error,setError]=useState(''),[notice,setNotice]=useState(''),generation=useRef(0),mutation=useRef(false);
 const dirty=!!editing&&JSON.stringify(editing.row)!==JSON.stringify(editing.original);
 useEffect(()=>{onDirtyChange?.(dirty);return()=>onDirtyChange?.(false)},[dirty,onDirtyChange]);
 useEffect(()=>{if(!dirty)return;const guard=(e:BeforeUnloadEvent)=>{e.preventDefault();e.returnValue=''};window.addEventListener('beforeunload',guard);return()=>window.removeEventListener('beforeunload',guard)},[dirty]);
 async function load(){
  const request=++generation.current;setBusy(true);setData(null);setError('');
  try{const first=await call<Listing>({action:'catalogCategoryRead'});const more=await Promise.all(Array.from({length:first.pages-1},(_,i)=>call<Listing>({action:'catalogCategoryRead',page:i+2})));if(request!==generation.current)return;
   if(more.some(p=>p.revision!==first.revision))throw Error(t('تغيرت البيانات أثناء التحميل. يُرجى التحديث.','Data changed during loading. Please reload.'));
   setData({...first,rows:[...first.rows,...more.flatMap(p=>p.rows)]});
  }catch(e){if(request===generation.current)setError(errorText(locale,e))}finally{if(request===generation.current)setBusy(false)}
 }
 useEffect(()=>{void load();return()=>{generation.current++}},[locale]);
 function close(){if(!dirty||window.confirm(t('تجاهل التعديلات غير المحفوظة؟','Discard unsaved changes?')))setEditing(null)}
 async function change(suffix:string,id:string,body:object={}){
  if(!data||mutation.current||busy||!actorCanCatalogAction(actor,'catalogCategory'+suffix))return false;
  mutation.current=true;setBusy(true);setError('');setNotice('');
  try{const action='catalogCategory'+suffix;try{await call({action,revision:data.revision,id,...body})}catch(e){if(!(e instanceof RequestError)||e.message!=='conflict'||suffix!=='EditorSave'||!editing||editing.creating||editing.row.id!==id)throw e;const latest=await call<Listing>({action:'catalogCategoryRead',query:id});const row=latest.rows.find(r=>r.id===id);if(!row||!sameEditorValue(row,editing.original))throw e;await call({action,revision:latest.revision,id,...body});}setEditing(null);await load();setNotice(t('تم الحفظ.','Saved successfully.'));return true}
  catch(e){setError(errorText(locale,e));return false}finally{mutation.current=false;setBusy(false)}
 }
 const remove=(id:string)=>{if(window.confirm(t('حذف المسودة نهائياً؟','Permanently delete this draft?')))void change('Delete',id)};
 const canSave=editing?.creating?allowed('Create'):actorCanCatalogAction(actor,'catalogCategoryEditorSave'),canField=(suffix:string)=>(!!editing?.creating&&suffix==='Edit'||allowed(suffix))&&(suffix!=='MediaEdit'||mediaEnabled);
 return <div className="space-y-4 min-w-0">{error&&<div role="alert" className="rounded-xl bg-red-50 border p-3 text-red-800">{error}{<button type="button" className="underline ms-3" disabled={busy} onClick={()=>{if(dirty&&!window.confirm(t('تجاهل التعديلات وتحميل أحدث البيانات؟','Discard changes and load current data?')))return;setEditing(null);setNotice('');void load()}}>{t('تحديث البيانات','Reload data')}</button>}</div>}{notice&&<p role="status" className="rounded-xl bg-green-50 p-3 text-green-800">{notice}</p>}
 {editing&&data?<CategoryForm locale={locale} category={editing.row} can={canField} busy={busy} onClose={close} onChange={part=>setEditing(v=>v?{...v,row:{...v.row,...part}}:v)} renderImage={(value,onChange)=><CatalogImageField locale={locale} actor={actor} value={value} onChange={onChange}/>} onDelete={!editing.creating&&allowed('Delete')&&!editing.original.visible?()=>remove(editing.row.id):undefined} footer={canSave&&<div className="flex gap-2"><button type="button" className={btn} disabled={busy||!dirty||!editing.row.name.ar.trim()||!editing.row.name.en.trim()} onClick={()=>void change(editing.creating?'EditorCreate':'EditorSave',editing.row.id,{category:editing.row})}>{t('حفظ التصنيف','Save category')}</button><button type="button" className="border rounded-xl min-h-11 px-3" disabled={busy} onClick={close}>{t('إلغاء','Cancel')}</button></div>}/>:data?<CategoryRegister locale={locale} rows={data.rows} productMetrics={data.productMetrics} disabled={busy} readOnly={!actorCanCatalogAction(actor,'catalogCategoryEditorSave')&&!allowed('Delete')} onAdd={allowed('Create')?()=>{const row={id:crypto.randomUUID(),name:{ar:'',en:''},image:null,visible:false};setEditing({row,original:row,creating:true})}:undefined} onEdit={id=>{const row=data.rows.find(x=>x.id===id);if(row){setEditing({row,original:row,creating:false});window.scrollTo({top:0,behavior:'instant'})}}} onMove={allowed('Reorder')?(id,direction)=>void change('Reorder',id,{direction}):undefined} onPublish={allowed('Publish')?(id,visible)=>void change('Publish',id,{visible}):undefined} onDelete={allowed('Delete')?remove:undefined}/>:busy?<p role="status">{t('جارٍ التحميل','Loading')}</p>:null}</div>;
}
