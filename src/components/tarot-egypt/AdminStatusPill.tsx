import type {Lang} from '@/lib/tarot-egypt/content';
import type {OrderStatus} from '@/lib/tarot-egypt/live-model';
import {statusText} from './LiveShared';
export function AdminStatusPill({text,tone='neutral'}:{text:string;tone?:'neutral'|'green'|'red'|'amber'|'purple'}){return <span data-status-tone={tone} className={'inline-flex max-w-full items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium leading-snug '+({neutral:'bg-[#F4F1F7] text-[#655B6B]',green:'bg-emerald-50 text-emerald-800',red:'bg-red-50 text-red-800',amber:'bg-amber-50 text-amber-900',purple:'bg-violet-50 text-violet-800'})[tone]}><span className="size-1.5 rounded-full bg-current shrink-0"/>{text}</span>}

export function AdminRecordStatus({locale,status}:{locale:Lang;status:OrderStatus}){
 return <AdminStatusPill text={statusText(locale,status)} tone={status==='completed'?'green':status==='cancelled'?'red':status==='pending'?'amber':'purple'}/>;
}
