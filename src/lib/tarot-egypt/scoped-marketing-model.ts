import {z} from 'zod';
const revision=z.number().int().nonnegative();
export const scopedMarketingSchema=z.discriminatedUnion('action',[
 z.object({action:z.literal('marketingPromotionRead')}).strict(),
 z.object({action:z.literal('marketingPromotionPublish'),revision,id:z.uuid(),active:z.boolean()}).strict(),
 z.object({action:z.literal('marketingPromotionEngine'),revision,enabled:z.boolean()}).strict()
]);
export type ScopedMarketingAction=z.infer<typeof scopedMarketingSchema>;
