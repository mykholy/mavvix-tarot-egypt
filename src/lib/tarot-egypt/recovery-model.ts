import {z} from 'zod';
import {cartItems,normalizePhone} from './live-model';
const token=z.string().regex(/^[a-f0-9]{64}$/);
const contact=z.object({phone:z.string().max(32).transform(normalizePhone).pipe(z.string().regex(/^\d{8,15}$/)),consent:z.literal(true)}).strict();
export const recoverySchema=z.discriminatedUnion('action',[
 z.object({action:z.literal('cartSave'),items:cartItems,contact:contact.optional()}).strict(),
 z.object({action:z.literal('cartRestore'),token}).strict(),
 z.object({action:z.literal('cartForget'),token}).strict(),
 z.object({action:z.literal('cartRecoveryList'),page:z.number().int().min(1).max(1000).optional()}).strict(),
 z.object({action:z.literal('cartRecoveryContacted'),id:z.uuid()}).strict(),
 z.object({action:z.literal('cartRecoveryRemove'),id:z.uuid()}).strict(),
 z.object({action:z.literal('cartRecoveryPurge')}).strict()
]);
export type RecoveryAction=z.infer<typeof recoverySchema>;
export type RecoveryItems=z.infer<typeof cartItems>;
export type RecoveryRow={id:string;items:RecoveryItems;phone:string|null;createdAt:number;expiresAt:number;contactedAt:number|null;status:'saved'|'converted';reference:string|null};
export type RecoveryList={items:RecoveryRow[];total:number;page:number;pages:number;counts:{saved:number;converted:number;contactable:number}};
