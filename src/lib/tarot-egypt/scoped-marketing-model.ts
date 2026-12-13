import {z} from 'zod';
import {promotionRuleSchema} from './promotion-model';
const draftRule=promotionRuleSchema.refine(rule=>!rule.active,'Draft must be inactive');
const revision=z.number().int().nonnegative();
export const scopedMarketingSchema=z.discriminatedUnion('action',[
 z.object({action:z.literal('marketingPromotionRead')}).strict(),
 z.object({action:z.literal('marketingPromotionCreate'),revision,rule:draftRule}).strict(),
 z.object({action:z.literal('marketingPromotionEdit'),revision,rule:draftRule}).strict(),
 z.object({action:z.literal('marketingPromotionPublish'),revision,id:z.uuid(),active:z.boolean()}).strict(),
 z.object({action:z.literal('marketingPromotionEngine'),revision,enabled:z.boolean()}).strict()
]);
export type ScopedMarketingAction=z.infer<typeof scopedMarketingSchema>;
