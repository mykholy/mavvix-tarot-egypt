import {z} from 'zod';
import type {LiveRecord,OrderStatus} from './live-model';
export const orderStatuses=['pending','confirmed','processing','shipped','completed','cancelled'] as const;
const localDate=z.iso.date().refine(day=>day>='2000-01-01'&&day<='2099-12-31');
const orderFilters={query:z.string().trim().max(120).optional(),status:z.enum(orderStatuses).optional(),payment:z.enum(['pending','verified','refunded']).optional(),delivery:z.enum(['unrecorded','dispatched','delivered','returned','notRequired']).optional(),sort:z.enum(['newest','oldest','valueHigh','valueLow']).optional(),from:localDate.optional(),to:localDate.optional()};
export const orderListSchema=z.object({action:z.literal('ownerOrderList'),...orderFilters,page:z.number().int().min(1).max(100000).optional(),size:z.union([z.literal(10),z.literal(25),z.literal(50)]).optional()}).strict();
export const orderExportSchema=z.object({action:z.literal('ownerOrderExport'),...orderFilters}).strict();
export const staffOrderListSchema=orderListSchema.extend({action:z.literal('staffOrderList')}).strict();
export const staffOrderExportSchema=orderExportSchema.extend({action:z.literal('staffOrderExport')}).strict();
export const ownerOrderActions=[orderListSchema,orderExportSchema,staffOrderListSchema,staffOrderExportSchema,z.object({action:z.literal('staffOrderRead'),reference:z.string().regex(/^TE-O-[A-F0-9]{16}$/)}).strict(),z.object({action:z.literal('ownerOrderRead'),reference:z.string().regex(/^TE-O-[A-F0-9]{16}$/)}).strict()] as const;
export type OrderListInput=z.infer<typeof orderListSchema>;
export type OrderExportInput=z.infer<typeof orderExportSchema>;
export type DeliveryState='unrecorded'|'dispatched'|'delivered'|'returned'|'notRequired';
export type PaymentState='pending'|'verified'|'refunded';
export type OrderRow={reference:string;createdAt:string;status:OrderStatus;name:string;phone:string;city:string;total:number|null;payment:PaymentState;delivery:DeliveryState;items:number};
export type OrderMetrics={total:number;pending:number;completed:number;cancelled:number;delivered:number;returned:number;value:number;unknown:number};
export type OwnerOrderList={rows:OrderRow[];page:number;pages:number;total:number;metrics:OrderMetrics};
export type OwnerOrderDetail={record:LiveRecord;delivery:DeliveryState;customer:{total:number;completed:number;cancelled:number;delivered:number;returned:number;dispatched:number;unrecorded:number;notRequired:number;verifiedValue:number;history:OrderRow[]};campaign:{source:string;medium:string|null;campaign:string|null}|null};

export type OwnerOrderExport={rows:Pick<OrderRow,'reference'|'createdAt'|'status'|'payment'|'delivery'|'items'|'total'>[];total:number;limit:number};

export type SharedOrderDetail={record:LiveRecord;delivery?:DeliveryState;customer?:Pick<OwnerOrderDetail['customer'],'total'|'completed'|'cancelled'>&Partial<Omit<OwnerOrderDetail['customer'],'total'|'completed'|'cancelled'|'history'>>&{history:(Pick<OrderRow,'reference'|'createdAt'|'status'>&Partial<Pick<OrderRow,'delivery'|'total'>>)[]};campaign?:OwnerOrderDetail['campaign']};
