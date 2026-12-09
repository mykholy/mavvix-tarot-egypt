export type PromotionTotals={uses:number;cancelled:number;refunded:number;retained:number;discount:number;retainedDiscount:number;retainedValue:number;verifiedValue:number};
export type PromotionPerformanceRow=PromotionTotals & {id:string;name:{ar:string;en:string};coupon:boolean};
export type PromotionPerformance={totals:PromotionTotals;couponUses:number;automaticUses:number;rows:PromotionPerformanceRow[];otherUses:number};
