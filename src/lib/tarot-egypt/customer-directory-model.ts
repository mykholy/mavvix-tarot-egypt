import {z} from 'zod';
export const customerDirectorySchema=z.object({action:z.literal('ownerCustomerList'),query:z.string().trim().max(120).optional(),tag:z.enum(['standard','vip','followup']).optional(),segment:z.enum(['repeat','single','returned','delivered']).optional(),sort:z.enum(['recent','orders','value']).optional(),page:z.number().int().min(1).max(100000).optional(),size:z.union([z.literal(10),z.literal(25),z.literal(50)]).optional()}).strict();
export const staffCustomerDirectorySchema=customerDirectorySchema.extend({action:z.literal('staffCustomerList')});
export type CustomerDirectoryInput=z.infer<typeof customerDirectorySchema>|z.infer<typeof staffCustomerDirectorySchema>;
export type CustomerDirectoryRow={reference:string;name:string;phone:string;email:string;city:string;tag:'standard'|'vip'|'followup';lastOrder:string;orders:number;completed:number;cancelled:number;delivered:number;returned:number;dispatched:number;unrecorded:number;verifiedValue:number};
export type CustomerDirectoryResult={rows:CustomerDirectoryRow[];total:number;page:number;pages:number;metrics:{customers:number;repeat:number;delivered:number;returned:number;verifiedValue:number}};
