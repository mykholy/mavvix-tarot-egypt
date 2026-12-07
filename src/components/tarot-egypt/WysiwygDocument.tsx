import type {ReactNode} from 'react';
import {Fragment} from 'react';
import {hasEditorContent,safeEditorLink,type EditorOp} from '@/lib/tarot-egypt/wysiwyg-model';
import type {RichBlock} from '@/lib/tarot-egypt/rich-content';
import {RichDocument} from './RichDocument';
import {Picture} from './LiveShared';
type Attr={bold?:true;italic?:true;underline?:true;strike?:true;link?:string;color?:string;background?:string;header?:2|3;list?:'ordered'|'bullet';blockquote?:true;align?:'right'|'center'|'justify';direction?:'rtl';alt?:string};
type Line={parts:EditorOp[];attrs:Attr};
function lines(ops:EditorOp[]){const result:Line[]=[];let parts:EditorOp[]=[];for(const op of ops){if(typeof op.insert==='object'){parts.push(op);continue;}const chunks=op.insert.split('\n');for(let i=0;i<chunks.length;i++){if(chunks[i])parts.push({...op,insert:chunks[i]});if(i<chunks.length-1){result.push({parts,attrs:(op.attributes??{}) as Attr});parts=[];}}}if(parts.length)result.push({parts,attrs:{}});return result;}
function part(op:EditorOp,i:number):ReactNode{const a=(op.attributes??{}) as Attr;if(typeof op.insert==='object')return <span key={i} className="block max-w-full my-3"><Picture id={op.insert.image} alt={a.alt??''} className="aspect-[16/10] rounded-xl border border-[#D8CCB9]"/></span>;let content:ReactNode=op.insert;if(a.bold)content=<strong>{content}</strong>;if(a.italic)content=<em>{content}</em>;if(a.underline)content=<u>{content}</u>;if(a.strike)content=<s>{content}</s>;if(a.link&&safeEditorLink(a.link))content=<a className="underline underline-offset-4" href={a.link} rel="noopener noreferrer" target="_blank">{content}</a>;return <span key={i} style={{color:a.color,backgroundColor:a.background}}>{content}</span>}
function renderLine(l:Line,i:number){const a=l.attrs,props={key:i,dir:a.direction==='rtl'?'rtl':undefined,style:{textAlign:a.align}},children=l.parts.length?l.parts.map(part):<br/>;if(a.header===2)return <h2 {...props} className="font-serif text-2xl sm:text-3xl mt-6 leading-tight">{children}</h2>;if(a.header===3)return <h3 {...props} className="font-serif text-xl mt-5 leading-tight">{children}</h3>;if(a.blockquote)return <blockquote {...props} className="border-s-2 border-[#806335] bg-[#F7F2E9] p-4 rounded-e-xl italic">{children}</blockquote>;return <div {...props} className="whitespace-pre-wrap leading-relaxed">{children}</div>}
export function WysiwygDocument({ops,blocks,fallback,className=''}:{ops?:EditorOp[];blocks?:RichBlock[];fallback:string;className?:string}){
 if(!hasEditorContent(ops))return <RichDocument blocks={blocks} fallback={fallback} className={className}/>;
 const ls=lines(ops!);const result:ReactNode[]=[];
 for(let i=0;i<ls.length;){const l=ls[i];if(l.attrs.list){const type=l.attrs.list,start=i;while(i<ls.length&&ls[i].attrs.list===type)i++;const Tag=type==='ordered'?'ol':'ul';result.push(<Tag key={start} className={(type==='ordered'?'list-decimal':'list-disc')+' ps-6 space-y-2'}>{ls.slice(start,i).map((x,j)=><li key={j} dir={x.attrs.direction==='rtl'?'rtl':undefined} style={{textAlign:x.attrs.align}}>{x.parts.map(part)}</li>)}</Tag>);}else{result.push(<Fragment key={i}>{renderLine(l,i)}</Fragment>);i++;}}
 return <div className={'space-y-4 break-words '+className}>{result}</div>;
}
