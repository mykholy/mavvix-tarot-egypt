import {z} from 'zod';
import type {RichBlock} from './rich-content';
export const editorColors=['#160f24','#53152d','#806335','#655b6b','#166534','#1d4ed8','#b91c1c'] as const;
export const editorBackgrounds=['#f7f2e9','#e4ca92','#f3e8ff','#dbeafe','#dcfce7'] as const;
export function safeEditorLink(v:string){try{const u=new URL(v);return u.protocol==='https:'&&!u.username&&!u.password&&v.length<=1000;}catch{return false}}
const inline=z.object({bold:z.literal(true).optional(),italic:z.literal(true).optional(),underline:z.literal(true).optional(),strike:z.literal(true).optional(),link:z.string().refine(safeEditorLink).optional(),color:z.enum(editorColors).optional(),background:z.enum(editorBackgrounds).optional()}).strict();
const line=z.object({header:z.union([z.literal(2),z.literal(3)]).optional(),list:z.enum(['ordered','bullet']).optional(),blockquote:z.literal(true).optional(),align:z.enum(['right','center','justify']).optional(),direction:z.literal('rtl').optional()}).strict().refine(a=>Number(!!a.header)+Number(!!a.list)+Number(!!a.blockquote)<=1);
const textOp=z.object({insert:z.string().min(1).max(24000),attributes:z.union([inline,line]).optional()}).strict().superRefine((op,ctx)=>{if(op.attributes&&Object.keys(op.attributes).some(k=>['header','list','blockquote','align','direction'].includes(k))&&!/^\n+$/.test(op.insert))ctx.addIssue({code:'custom',message:'Line formats belong on newline operations'});});
const imageOp=z.object({insert:z.object({image:z.string().regex(/^[a-f0-9]{64}$/)}).strict(),attributes:z.object({alt:z.string().max(180)}).strict().optional()}).strict();
export const wysiwygDocumentSchema=z.array(z.union([textOp,imageOp])).max(400).refine(ops=>JSON.stringify(ops).length<=30000,'Editor content too large').refine(ops=>ops.length===0||typeof ops.at(-1)?.insert==='string'&&(ops.at(-1)!.insert as string).endsWith('\n'),'Document must end with a newline');
export const wysiwygSchema=z.object({ar:wysiwygDocumentSchema,en:wysiwygDocumentSchema}).strict();
export type WysiwygContent=z.infer<typeof wysiwygSchema>;
export type EditorOp=WysiwygContent['en'][number];
export type EditorAttributes=NonNullable<EditorOp['attributes']>;
export const wysiwygImages=(c:WysiwygContent|undefined)=>c?[...c.ar,...c.en].flatMap(o=>typeof o.insert==='object'?[o.insert.image]:[]):[];
export const hasEditorContent=(ops:EditorOp[]|undefined)=>!!ops?.some(o=>typeof o.insert==='object'||o.insert.trim());
export function legacyToEditor(blocks:RichBlock[]|undefined,fallback:string):EditorOp[]{
 if(!blocks?.length)return fallback?[{insert:fallback+'\n'}]:[{insert:'\n'}];
 const ops:EditorOp[]=[];
 for(const b of blocks){
  if(b.type==='heading')ops.push({insert:b.text},{insert:'\n',attributes:{header:b.level}});
  else if(b.type==='paragraph'){for(const s of b.spans)ops.push({insert:s.text,attributes:{...(s.bold?{bold:true as const}:{}),...(s.italic?{italic:true as const}:{})}});ops.push({insert:'\n'});}
  else if(b.type==='list')for(const item of b.items)ops.push({insert:item},{insert:'\n',attributes:{list:b.ordered?'ordered':'bullet'}});
  else if(b.type==='quote')for(const text of b.text.split('\n'))ops.push(...(text?[{insert:text}]:[]),{insert:'\n',attributes:{blockquote:true}});
  else if(b.type==='image'){ops.push({insert:{image:b.image},attributes:{alt:b.alt}},{insert:'\n'});if(b.caption)ops.push({insert:b.caption,attributes:{italic:true}},{insert:'\n'});}
 }
 return ops;
}
