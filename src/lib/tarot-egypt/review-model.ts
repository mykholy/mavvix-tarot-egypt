import {z} from 'zod';
import {normalizePhone} from './live-model';
const productId=z.string().regex(/^[a-z0-9][a-z0-9-]{0,59}$/);
export const reviewActionSchema=z.discriminatedUnion('action',[
 z.object({action:z.literal('reviewsRead'),productId,page:z.number().int().min(1).max(10000).optional()}).strict(),
 z.object({action:z.literal('reviewSubmit'),productId,reference:z.string().regex(/^TE-O-[A-F0-9]{16}$/),phone:z.string().max(32).transform(normalizePhone).pipe(z.string().regex(/^\d{8,15}$/)),rating:z.number().int().min(1).max(5),body:z.string().trim().min(5).max(1200),consent:z.literal(true)}).strict(),
 z.object({action:z.literal('reviewsModerateList'),status:z.enum(['pending','approved','hidden']),page:z.number().int().min(1).max(10000).optional()}).strict(),
 z.object({action:z.literal('reviewModerate'),id:z.uuid(),status:z.enum(['approved','hidden'])}).strict()
]);
export type ReviewAction=z.infer<typeof reviewActionSchema>;
export type Review={id:string;rating:number;body:string;createdAt:string;verifiedOrder:true};
export type ReviewPage={items:Review[];count:number;average:number|null;page:number;pages:number};
export type ModerationReview=Review&{productId:string;status:'pending'|'approved'|'hidden';updatedAt:string};
