import {z} from 'zod';
export const staffRoleSchema=z.enum(['orders','finance','support']);
export type StaffRole=z.infer<typeof staffRoleSchema>;
export type AdminActor={id:string;email:string;name:string;role:StaffRole|'owner'};
export type StaffAccount={id:string;email:string;name:string;role:StaffRole;active:boolean;createdAt:string;updatedAt:string};
const name=z.string().trim().min(2).max(100),email=z.email().max(160).transform(v=>v.toLowerCase()),password=z.string().min(16).max(128);
export const staffActionSchema=z.discriminatedUnion('action',[
 z.object({action:z.literal('staffRead'),page:z.number().int().min(1).max(100000).optional(),query:z.string().trim().max(120).optional()}).strict(),
 z.object({action:z.literal('staffList')}).strict(),
 z.object({action:z.literal('staffCreate'),name,email,password,role:staffRoleSchema}).strict(),
 z.object({action:z.literal('staffUpdate'),id:z.uuid(),name:name.optional(),role:staffRoleSchema.optional(),active:z.boolean().optional(),password:password.optional()}).strict(),
 z.object({action:z.literal('staffAudit')}).strict()
]);
export type StaffAction=z.infer<typeof staffActionSchema>;
export function staffCan(role:StaffRole,action:string,reference?:string){
 if(!reference?.startsWith('TE-O-'))return false;
 if(role==='orders')return ['status','orderDetails','orderNote','customerTag'].includes(action);
 if(role==='finance')return action==='paymentStatus';
 return false;
}
