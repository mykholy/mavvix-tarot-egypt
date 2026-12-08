import {z} from 'zod';
export const loyaltySchema=z.object({enabled:z.boolean(),spendPerPoint:z.number().int().min(100).max(1000000)}).strict();
export type LoyaltySettings=z.infer<typeof loyaltySchema>;
export type LoyaltySummary={enabled:boolean;spendPerPoint:number;points:number;pending:number;awards:{reference:string;points:number;active:boolean;at:string}[]};
