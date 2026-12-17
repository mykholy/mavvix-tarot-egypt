import {z} from 'zod';
export const bookingStatuses=['pending','confirmed','completed','cancelled'] as const;
const date=z.iso.date().refine(day=>day>='2000-01-01'&&day<='2099-12-31');
export const bookingFilters={status:z.enum(bookingStatuses).optional(),from:date.optional(),to:date.optional(),sort:z.enum(['newest','oldest','appointment']).optional()};
const bookingFilterSchema=z.object(bookingFilters);
export type BookingFilters=z.infer<typeof bookingFilterSchema>;
// Only fixed SQL fragments are generated here; all values remain bound parameters.
export function bookingFilterSql(filters:BookingFilters){
 const clauses:string[]=[],args:string[]=[];
 if(filters.status){clauses.push('status=?');args.push(filters.status)}
 if(filters.from){clauses.push("json_extract(payload,'$.date')>=?");args.push(filters.from)}
 if(filters.to){clauses.push("json_extract(payload,'$.date')<=?");args.push(filters.to)}
 const order=filters.sort==='appointment'?"json_extract(payload,'$.date') ASC,json_extract(payload,'$.slot') ASC,reference ASC":filters.sort==='oldest'?'created_at ASC,reference ASC':'created_at DESC,reference DESC';
 return {where:clauses.map(clause=>' AND '+clause).join(''),args,order};
}
