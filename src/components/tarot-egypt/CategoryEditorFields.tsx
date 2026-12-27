'use client';
import type {ReactNode} from 'react';
import type {Lang} from '@/lib/tarot-egypt/content';
import type {LiveConfig} from '@/lib/tarot-egypt/live-model';
import {LocalField} from './LocalField';
import {tx} from './LiveShared';
type Category=LiveConfig['categories'][number];
export function CategoryEditorFields({locale,category:c,can=()=>true,onChange,renderImage,validationIndex}:{locale:Lang;category:Category;can?:(suffix:string)=>boolean;onChange:(part:Partial<Category>)=>void;renderImage:(value:string|null,onChange:(v:string|null)=>void)=>ReactNode;validationIndex?:number}){
 const t=(ar:string,en:string)=>tx(locale,ar,en),path=(key:string)=>validationIndex===undefined?undefined:['config','categories',validationIndex,key];
 return <div data-testid="shared-category-editor" className="space-y-4">{can('Edit')&&<LocalField locale={locale} label={t('الاسم','Name')} value={c.name} path={path('name')} onChange={name=>onChange({name})}/>}
 {can('Edit')&&<LocalField locale={locale} long label={t('وصف صفحة المجموعة','Collection description')} value={c.description??{ar:'',en:''}} path={path('description')} onChange={description=>onChange({description})}/>}
 {can('MediaEdit')&&renderImage(c.image,image=>onChange({image}))}
 {can('Publish')&&<label className="admin-toggle inline-flex gap-3 items-center text-sm font-medium"><input data-admin-switch type="checkbox" checked={c.visible} onChange={e=>onChange({visible:e.target.checked})}/>{t('ظاهر','Visible')}</label>}</div>
}
