import {z} from 'zod';
export const aiRecommendationSchema=z.object({locale:z.enum(['ar','en']),category:z.string().regex(/^(?:[a-z0-9][a-z0-9-]{0,59})?$/),budget:z.number().int().min(0).max(100000000).nullable(),purpose:z.enum(['gift','value','collection']),consent:z.literal(true)}).strict();
export type AiRecommendation=z.infer<typeof aiRecommendationSchema>;
export const rankedIdsSchema=z.object({ids:z.array(z.string().regex(/^[a-z0-9][a-z0-9-]{0,59}$/)).min(1).max(3)}).strict().refine(v=>new Set(v.ids).size===v.ids.length);
