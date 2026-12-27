import {z} from 'zod';
const target=z.enum(['confirmed','processing']);
const refs=z.array(z.string().regex(/^TE-O-[A-F0-9]{16}$/)).min(1).max(50).refine(v=>new Set(v).size===v.length);
const selection={references:refs,target};
export const bulkOrderActions=[z.object({action:z.literal('ownerBulkPreview'),...selection}).strict(),z.object({action:z.literal('ownerBulkApply'),...selection,token:z.string().regex(/^[a-f0-9]{64}$/)}).strict(),z.object({action:z.literal('staffBulkPreview'),...selection}).strict(),z.object({action:z.literal('staffBulkApply'),...selection,token:z.string().regex(/^[a-f0-9]{64}$/)}).strict()] as const;
export type BulkTarget=z.infer<typeof target>;
export type BulkSelection=z.infer<typeof bulkOrderActions[0]>;
export type BulkPreview={rows:{reference:string;status:string;eligible:boolean}[];eligible:number;token:string};
