import {z} from 'zod';
export const shipmentStatusSchema=z.enum(['dispatched','delivered','returned']);
export type ShipmentStatus=z.infer<typeof shipmentStatusSchema>;
export const shipmentEventSchema=z.discriminatedUnion('status',[
 z.object({status:z.literal('dispatched'),carrier:z.string().trim().min(2).max(80),trackingCode:z.string().trim().min(2).max(100).regex(/^[A-Za-z0-9._ -]+$/)}).strict(),
 z.object({status:z.literal('delivered')}).strict(),
 z.object({status:z.literal('returned')}).strict()
]);
export type ShipmentInput=z.infer<typeof shipmentEventSchema>;
export type ShipmentEvent=ShipmentInput & {at:string};
const reference=z.string().regex(/^TE-O-[A-F0-9]{16}$/);
export const shipmentActions=[
 z.object({action:z.literal('shipmentRead'),reference}).strict(),
 z.object({action:z.literal('shipmentRecord'),reference,event:shipmentEventSchema}).strict()
] as const;
export function nextShipmentStatuses(last?:ShipmentStatus):ShipmentStatus[]{
 return last==='dispatched'?['delivered','returned']:last==='delivered'?['returned']:last==='returned'?[]:['dispatched'];
}
