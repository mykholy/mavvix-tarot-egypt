import {z} from 'zod';
const reference=z.string().regex(/^TE-O-[A-F0-9]{16}$/);
export const refundActions=[
 z.object({action:z.literal('refundRead'),reference}).strict(),
 z.object({action:z.literal('refundRecord'),reference,amount:z.number().int().positive().max(Number.MAX_SAFE_INTEGER),evidence:z.string().trim().min(3).max(120)}).strict()
] as const;
export type RefundEntry={amount:number;evidence:string;at:string};
export type RefundView={total:number|null;eligible:boolean;reason:'payment'|'shipment'|'status'|null;refund:RefundEntry|null};
