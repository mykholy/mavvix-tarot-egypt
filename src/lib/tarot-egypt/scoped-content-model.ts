import {z} from 'zod';
import {faqSchema,zodiacSchema} from './live-model';
const revision=z.number().int().nonnegative(),id=faqSchema.shape.id,copy=faqSchema.omit({id:true}).strict();
export const contentActionSchema=z.discriminatedUnion('action',[
 z.object({action:z.literal('contentFaqRead')}).strict(),
 z.object({action:z.literal('contentFaqCreate'),revision,id,copy}).strict(),
 z.object({action:z.literal('contentFaqEdit'),revision,id,copy}).strict(),
 z.object({action:z.literal('contentFaqDelete'),revision,id}).strict(),
 z.object({action:z.literal('contentZodiacRead')}).strict(),
 z.object({action:z.literal('contentZodiacEdit'),revision,id:zodiacSchema.shape.id,copy:zodiacSchema.pick({name:true,period:true,description:true,stone:true}).strict()}).strict()
]);
export type ContentAction=z.infer<typeof contentActionSchema>;
export type FaqRow=z.infer<typeof faqSchema>;

export type ZodiacRow=Pick<z.infer<typeof zodiacSchema>,'id'|'name'|'period'|'description'|'stone'>;
