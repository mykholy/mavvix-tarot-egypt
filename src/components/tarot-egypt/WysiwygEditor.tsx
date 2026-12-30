'use client';
import {useEffect,useRef,useState,type FormEvent} from 'react';
import type Quill from 'quill';
import {Undo2,Redo2,Images,Eye} from 'lucide-react';
import type {Lang} from '@/lib/tarot-egypt/content';
import type {RichContent} from '@/lib/tarot-egypt/rich-content';
import {editorColors,editorBackgrounds,safeEditorLink,wysiwygDocumentSchema,legacyToEditor,type EditorOp,type WysiwygContent} from '@/lib/tarot-egypt/wysiwyg-model';
import {tx,btn,field} from './LiveShared';
import {MediaLibrary} from './MediaLibrary';
import type {AdminActor} from '@/lib/tarot-egypt/staff-model';
import {WysiwygDocument} from './WysiwygDocument';
import 'quill/dist/quill.snow.css';
import './quill-editor.css';
const mediaPath='/api/tarot-egypt/media/';
const empty={ar:[],en:[]} satisfies WysiwygContent;
type Attr=Record<string,unknown>;
function mediaId(src:unknown){if(typeof src!=='string')return null;try{const u=new URL(src,window.location.origin);return u.origin===window.location.origin&&u.pathname.startsWith(mediaPath)&&/^[a-f0-9]{64}$/.test(u.pathname.slice(mediaPath.length))&&!u.search&&!u.hash?u.pathname.slice(mediaPath.length):null;}catch{return null}}
function convert(ops:{insert?:unknown;attributes?:Attr}[]):EditorOp[]{
 const result:EditorOp[]=[];
 for(const op of ops){
  const a=op.attributes??{};
  if(typeof op.insert==='string'){
   const attrs:Attr={};
   for(const key of ['bold','italic','underline','strike','blockquote'])if(a[key]===true)attrs[key]=true;
   if(a.header===2||a.header===3)attrs.header=a.header;
   if(a.list==='ordered'||a.list==='bullet')attrs.list=a.list;
   if(a.align==='right'||a.align==='center'||a.align==='justify')attrs.align=a.align;
   if(a.direction==='rtl')attrs.direction='rtl';
   if(typeof a.link==='string'&&safeEditorLink(a.link))attrs.link=a.link;
   if(typeof a.color==='string'&&(editorColors as readonly string[]).includes(a.color.toLowerCase()))attrs.color=a.color.toLowerCase();
   if(typeof a.background==='string'&&(editorBackgrounds as readonly string[]).includes(a.background.toLowerCase()))attrs.background=a.background.toLowerCase();
   if(op.insert)result.push({insert:op.insert,...(Object.keys(attrs).length?{attributes:attrs}:{})} as EditorOp);
  }else if(op.insert&&typeof op.insert==='object'&&'image'in op.insert){const id=mediaId(op.insert.image);if(id)result.push({insert:{image:id},attributes:{alt:typeof a.alt==='string'?a.alt.slice(0,180):''}});}
 }
 const last=result.at(-1);if(!last||typeof last.insert!=='string'||!last.insert.endsWith('\n'))result.push({insert:'\n'});return result;
}
function QuillSurface({locale,lang,initial,onChange,actor,allowMedia}:{locale:Lang;lang:Lang;initial:EditorOp[];onChange:(ops:EditorOp[])=>void;actor?:AdminActor;allowMedia:boolean}){
 const t=(a:string,e:string)=>tx(locale,a,e),mount=useRef<HTMLDivElement>(null),editor=useRef<Quill|null>(null),cb=useRef(onChange),initialRef=useRef(initial),range=useRef(0),linkRange=useRef<{index:number;length:number}|null>(null),[linkOpen,setLinkOpen]=useState(false),[linkValue,setLinkValue]=useState(''),[ready,setReady]=useState(false),[error,setError]=useState(''),[picker,setPicker]=useState(false),[pending,setPending]=useState<string|null>(null),[alt,setAlt]=useState(''),[length,setLength]=useState(0);cb.current=onChange;
 useEffect(()=>{let active=true;const root=mount.current;if(!root)return;let q:Quill|undefined;let handler:(()=>void)|undefined;void import('quill').then(({default:Quill,Delta})=>{
  if(!active)return;const el=document.createElement('div');root.replaceChildren(el);
  q=new Quill(el,{theme:'snow',placeholder:lang==='ar'?'اكتبي المحتوى هنا…':'Write your content here…',formats:['header','bold','italic','underline','strike','color','background','list','align','direction','blockquote','link','image','alt'],modules:{toolbar:{container:[[{header:[2,3,false]}],['bold','italic','underline','strike'],[{color:[...editorColors,false]},{background:[...editorBackgrounds,false]}],[{list:'ordered'},{list:'bullet'},'blockquote'],[{align:[]},{direction:'rtl'}],['link',...(allowMedia?['image']:[]),'clean']],handlers:{image:()=>{if(!allowMedia)return;range.current=q?.getSelection(true)?.index??Math.max(0,(q?.getLength()??1)-1);setPicker(true);},link:(enabled:boolean)=>{if(!q)return;if(!enabled){q.format('link',false,'user');return;}const selection=q.getSelection(true);if(!selection?.length){setError(lang==='ar'?'حددي النص أولاً لإضافة رابط.':'Select text before adding a link.');return;}linkRange.current=selection;const previous=q.getFormat(selection).link;setLinkValue(typeof previous==='string'?previous:'');setError('');setLinkOpen(true);}}},history:{delay:500,maxStack:100,userOnly:true},uploader:{handler:()=>{setError(lang==='ar'?'استخدمي مكتبة الوسائط لإضافة الصور.':'Use the media library to insert images.');}}}});
  editor.current=q;q.root.setAttribute('aria-label',lang==='ar'?'محرر المحتوى المرئي':'Visual content editor');q.root.setAttribute('role','textbox');q.root.setAttribute('aria-multiline','true');q.root.setAttribute('dir',lang==='ar'?'rtl':'ltr');q.root.style.textAlign=lang==='ar'?'right':'left';q.clipboard.addMatcher('IMG',()=>new Delta());
  const ops=initialRef.current.map(o=>typeof o.insert==='object'?{...o,insert:{image:mediaPath+o.insert.image}}:o);
  q.setContents(new Delta(ops),'silent');q.history.clear();setLength(Math.max(0,q.getLength()-1));
  handler=()=>{if(!q)return;const data=convert(q.getContents().ops);const valid=wysiwygDocumentSchema.safeParse(data);setLength(Math.max(0,q.getLength()-1));setError(valid.success?'':lang==='ar'?'المحتوى تجاوز الحدود أو يحتوي تنسيقاً غير مدعوم؛ صححيه قبل الحفظ.':'Content exceeds limits or has unsupported formatting; correct it before saving.');cb.current(data);};
  q.on('text-change',handler);setReady(true);
  for(const button of root.querySelectorAll<HTMLButtonElement>('button[class^="ql-"]')){const key=button.className.split(' ')[0].replace('ql-','');const labels:Record<string,[string,string]>={bold:['عريض','Bold'],italic:['مائل','Italic'],underline:['تسطير','Underline'],strike:['شطب','Strikethrough'],list:[button.value==='ordered'?'قائمة مرقمة':'قائمة نقطية',button.value==='ordered'?'Ordered list':'Bullet list'],blockquote:['اقتباس','Blockquote'],link:['رابط','Link'],image:['صورة من المكتبة','Image from media library'],clean:['إزالة التنسيق','Clear formatting'],direction:['اتجاه النص','Text direction']};if(labels[key])button.setAttribute('aria-label',labels[key][lang==='ar'?0:1]);}
 }).catch(()=>{if(active)setError(lang==='ar'?'تعذر تحميل المحرر. أعيدي فتح القسم.':'Editor could not load. Reopen the section.');});
 return()=>{active=false;if(q&&handler)q.off('text-change',handler);editor.current=null;root.replaceChildren();};
 },[lang]);
 function saveLink(e:FormEvent){e.preventDefault();const q=editor.current,selection=linkRange.current;if(!q||!selection)return;const url=linkValue.trim();if(!safeEditorLink(url)){setError(t('الرابط غير صالح. استخدمي HTTPS.','Only valid HTTPS links are allowed.'));return;}q.formatText(selection.index,selection.length,'link',url,'user');q.setSelection(selection.index,selection.length,'silent');setLinkOpen(false);setError('');q.focus();}
 function insert(e:FormEvent){e.preventDefault();const q=editor.current;if(!q||!pending||!alt.trim())return;const index=Math.min(range.current,Math.max(0,q.getLength()-1));q.insertEmbed(index,'image',mediaPath+pending,'user');q.formatText(index,1,'alt',alt.trim(),'user');q.setSelection(index+1,0,'silent');setPending(null);setAlt('');q.focus();}
 return <div className="space-y-3"><div className="flex flex-wrap gap-2 items-center"><button type="button" disabled={!ready} className="te-editor-action" onClick={()=>editor.current?.history.undo()}><Undo2 size={16}/>{t('تراجع','Undo')}</button><button type="button" disabled={!ready} className="te-editor-action" onClick={()=>editor.current?.history.redo()}><Redo2 size={16}/>{t('إعادة','Redo')}</button>{allowMedia&&<button type="button" disabled={!ready} className="te-editor-action" onClick={()=>{range.current=editor.current?.getSelection(true)?.index??Math.max(0,(editor.current?.getLength()??1)-1);setPicker(true)}}><Images size={16}/>{t('مكتبة الوسائط','Media library')}</button>}<span className="ms-auto text-xs text-[#655B6B]">{length} {t('حرف','characters')}</span></div><div ref={mount} className="te-quill" dir={lang==='ar'?'rtl':'ltr'}/>{!ready&&!error&&<p role="status" className="text-sm">{t('جارٍ تحميل المحرر…','Loading editor…')}</p>}{error&&<p role="alert" className="text-sm text-red-800">{error}</p>}{linkOpen&&<form className="rounded-xl bg-white border p-4 space-y-3" onSubmit={saveLink}><label className="text-sm">{t('رابط HTTPS','HTTPS link')}<input autoFocus required type="url" dir="ltr" maxLength={1000} className={field} placeholder="https://example.com" value={linkValue} onChange={e=>setLinkValue(e.target.value)}/></label><div className="flex flex-wrap gap-2"><button type="submit" className={btn}>{t('إدراج الرابط','Insert link')}</button><button type="button" className="te-editor-action" onClick={()=>setLinkOpen(false)}>{t('إلغاء','Cancel')}</button></div></form>}{allowMedia&&picker&&<MediaLibrary locale={locale} actor={actor} onSelect={id=>{setPicker(false);setPending(id);setAlt('')}} onClose={()=>setPicker(false)}/>} {pending&&<form className="rounded-xl bg-white border p-4 space-y-3" onSubmit={insert}><label className="text-sm">{t('وصف الصورة البديل','Image alt text')}<input autoFocus required maxLength={180} className={field} value={alt} onChange={e=>setAlt(e.target.value)}/></label><div className="flex flex-wrap gap-2"><button type="submit" className={btn}>{t('إدراج الصورة','Insert image')}</button><button type="button" className="te-editor-action" onClick={()=>setPending(null)}>{t('إلغاء','Cancel')}</button></div></form>}</div>
}
export function WysiwygEditor({locale,value,legacy,fallback,onChange,actor,allowMedia=true,resetKey=0}:{locale:Lang;value?:WysiwygContent;legacy?:RichContent;fallback:{ar:string;en:string};onChange:(v:WysiwygContent)=>void;actor?:AdminActor;allowMedia?:boolean;resetKey?:number}){
 const t=(a:string,e:string)=>tx(locale,a,e),[lang,setLang]=useState<Lang>(locale),[open,setOpen]=useState(false),[preview,setPreview]=useState(false);const doc=value??empty;
 const initial=doc[lang].length?doc[lang]:legacyToEditor(legacy?.[lang],fallback[lang]);
 return <details className="rounded-2xl border border-[#D8CCB9] bg-[#F7F2E9] p-3 sm:p-5" onToggle={e=>setOpen(e.currentTarget.open)}><summary className="cursor-pointer font-semibold">{t('محرر المحتوى المرئي','Visual WYSIWYG editor')}</summary>{open&&<div className="mt-4 space-y-4"><p className="text-xs text-[#655B6B]">{t('نسّقي النص مباشرة، ثم احفظي من زر حفظ لوحة التحكم. النصوص السابقة تبقى محفوظة.','Format content directly, then use the admin Save button. Existing text is preserved.')}</p><div className="flex flex-wrap gap-2"><button type="button" aria-pressed={lang==='ar'} onClick={()=>setLang('ar')} className={'te-editor-action '+(lang==='ar'?'ring-2 ring-[#806335]':'')}>العربية</button><button type="button" aria-pressed={lang==='en'} onClick={()=>setLang('en')} className={'te-editor-action '+(lang==='en'?'ring-2 ring-[#806335]':'')}>English</button><button type="button" className="te-editor-action" onClick={()=>setPreview(v=>!v)}><Eye size={16}/>{preview?t('التحرير','Edit'):t('معاينة','Preview')}</button></div>{preview?<div dir={lang==='ar'?'rtl':'ltr'} className="rounded-xl bg-white border p-4"><WysiwygDocument ops={doc[lang]} blocks={legacy?.[lang]} fallback={fallback[lang]}/></div>:<QuillSurface key={lang+'-'+resetKey} locale={locale} lang={lang} actor={actor} allowMedia={allowMedia} initial={initial} onChange={ops=>onChange({...doc,[lang]:ops})}/>}</div>}</details>
}
