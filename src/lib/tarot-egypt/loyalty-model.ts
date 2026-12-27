import {z} from 'zod';
export const loyaltySchema=z.object({enabled:z.boolean(),spendPerPoint:z.number().int().min(100).max(1000000),redemption:z.object({enabled:z.boolean(),valuePerPoint:z.number().int().min(1).max(10000),maxPercent:z.number().int().min(1).max(50)}).strict().optional()}).strict();
export type LoyaltySettings=z.infer<typeof loyaltySchema>;
export type LoyaltySummary={enabled:boolean;spendPerPoint:number;points:number;pending:number;spent:number;redemptionEnabled:boolean;valuePerPoint:number;maxPercent:number;awards:{reference:string;points:number;active:boolean;at:string}[]};

export const loyaltyValueSchema=loyaltySchema.extend({redemption:loyaltySchema.shape.redemption.unwrap()}).strict();
export type LoyaltyValue=z.infer<typeof loyaltyValueSchema>;
export function loyaltyValue(v?:LoyaltySettings):LoyaltyValue{
 return {enabled:v?.enabled??false,spendPerPoint:v?.spendPerPoint??10000,redemption:v?.redemption??{enabled:false,valuePerPoint:100,maxPercent:10}};
}
