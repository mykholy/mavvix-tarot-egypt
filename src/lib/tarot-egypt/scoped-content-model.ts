import {z} from 'zod';
import {faqSchema,articleSchema} from './live-model';
const revision=z.number().int().nonnegative(),id=faqSchema.shape.id,copy=faqSchema.omit({id:true}).strict();
export const contentActionSchema=z.discriminatedUnion('action',[
 z.object({action:z.literal('contentFaqRead')}).strict(),
 z.object({action:z.literal('contentFaqCreate'),revision,id,copy}).strict(),
 z.object({action:z.literal('contentFaqEdit'),revision,id,copy}).strict(),
 z.object({action:z.literal('contentFaqDelete'),revision,id}).strict(),
 z.object({action:z.literal('contentArticleRead')}).strict(),
 z.object({action:z.literal('contentArticleEdit'),revision,id:articleSchema.shape.id,copy:articleSchema.pick({title:true,excerpt:true}).strict()}).strict(),
 z.object({action:z.literal('contentArticlePublish'),revision,id:articleSchema.shape.id,visible:z.boolean()}).strict()
]);
export type ContentAction=z.infer<typeof contentActionSchema>;
export type FaqRow=z.infer<typeof faqSchema>;

export type ArticleRow=Pick<z.infer<typeof articleSchema>,'id'|'title'|'excerpt'|'category'|'visible'>;
