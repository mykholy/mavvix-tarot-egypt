import {z} from 'zod';
const username=z.string().trim().toLowerCase().regex(/^[a-z0-9][a-z0-9_.-]{3,39}$/);
const password=z.string().min(12).max(128);
export const customerAccountSchema=z.discriminatedUnion('action',[
 z.object({action:z.literal('customerRegister'),username,password}).strict(),
 z.object({action:z.literal('customerLogin'),username,password}).strict(),
 z.object({action:z.literal('customerLogout')}).strict(),
 z.object({action:z.literal('customerNotifications'),page:z.number().int().min(1).max(100000).optional()}).strict(),
 z.object({action:z.literal('customerNotificationsRead'),through:z.number().int().positive().max(Number.MAX_SAFE_INTEGER)}).strict(),
 z.object({action:z.literal('customerHistory'),page:z.number().int().min(1).max(100000).optional()}).strict(),
 z.object({action:z.literal('customerReset'),username,recoveryCode:z.string().trim().toLowerCase().regex(/^[a-f0-9]{64}$/),password}).strict(),
 z.object({action:z.literal('customerDelete'),password}).strict()
]);
export type CustomerAccountAction=z.infer<typeof customerAccountSchema>;
