import type {RichBlock} from '@/lib/tarot-egypt/rich-content';
import {Picture} from './LiveShared';
export function RichDocument({blocks,fallback,className=''}:{blocks?:RichBlock[];fallback?:string;className?:string}){
 if(!blocks?.length)return <div className={'whitespace-pre-line break-words '+className}>{fallback}</div>;
 return <div className={'space-y-4 break-words '+className}>{blocks.map((b,i)=>{
 if(b.type==='heading')return b.level===2?<h2 key={i} className="font-serif text-2xl sm:text-3xl mt-6 leading-tight">{b.text}</h2>:<h3 key={i} className="font-serif text-xl mt-5 leading-tight">{b.text}</h3>;
 if(b.type==='paragraph')return <p key={i} className="whitespace-pre-wrap leading-relaxed">{b.spans.map((s,j)=><span key={j} className={(s.bold?'font-semibold ':'')+(s.italic?'italic':'')}>{s.text}</span>)}</p>;
 if(b.type==='quote')return <blockquote key={i} className="border-s-2 border-[#806335] bg-[#F7F2E9] rounded-e-xl p-4 italic whitespace-pre-line">{b.text}</blockquote>;
 if(b.type==='list'){const Tag=b.ordered?'ol':'ul';return <Tag key={i} className={(b.ordered?'list-decimal':'list-disc')+' ps-6 space-y-2'}>{b.items.map((item,j)=><li key={j}>{item}</li>)}</Tag>}
 return <figure key={i} className="overflow-hidden rounded-xl border border-[#D8CCB9] bg-white"><Picture id={b.image} alt={b.alt} className="aspect-[16/10]"/>{b.caption&&<figcaption className="p-3 text-sm text-[#655B6B]">{b.caption}</figcaption>}</figure>;
 })}</div>
}
