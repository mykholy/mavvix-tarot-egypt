'use client';

import {useState} from 'react';
import {Archive,RotateCcw} from 'lucide-react';
import type {Lang} from '@/lib/tarot-egypt/content';
import type {MediaItem} from '@/lib/tarot-egypt/media-model';
import {tx} from './LiveShared';

type ArchiveAction='mediaArchive'|'mediaRestore';
const control='flex min-h-11 w-full items-center justify-center gap-1 rounded-lg border px-2 text-xs disabled:opacity-40';

export function MediaArchiveAction({locale,item,disabled,onAction}:{locale:Lang;item:MediaItem;disabled:boolean;onAction:(action:ArchiveAction)=>Promise<boolean>}){
 const [confirm,setConfirm]=useState(false);
 const t=(a:string,e:string)=>tx(locale,a,e);
 if(item.archived)return <button type="button" className={control} disabled={disabled} onClick={()=>void onAction('mediaRestore')}><RotateCcw size={15} className="shrink-0"/>{t('استرجاع','Restore')}</button>;
 if(confirm)return <div className="rounded-lg border border-[#D8CCB9] bg-[#F7F2E9] p-2 space-y-2">
  <p className="text-xs leading-relaxed">{t('أرشفة الصورة؟ يمكنك استرجاعها لاحقاً.','Archive this image? You can restore it later.')}</p>
  <button type="button" disabled={disabled||item.used} className={control+' bg-[#160F24] text-white'} onClick={async()=>{if(await onAction('mediaArchive'))setConfirm(false)}}>{t('تأكيد الأرشفة','Confirm archive')}</button>
  <button type="button" className={control+' bg-white'} disabled={disabled} onClick={()=>setConfirm(false)}>{t('إلغاء','Cancel')}</button>
 </div>;
 return <button type="button" disabled={disabled||item.used} title={item.used?t('الصورة مرتبطة بمحتوى محفوظ','Image is referenced by saved content'):undefined} className={control+' text-[#806335]'} onClick={()=>setConfirm(true)}><Archive size={15} className="shrink-0"/>{t('أرشفة','Archive image')}</button>;
}
