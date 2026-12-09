import {z} from 'zod';
// Bounded campaign identifiers only. Never persist full URLs, referrers, click IDs or search terms.
const tag=z.string().trim().toLowerCase().min(1).max(64).regex(/^[a-z0-9][a-z0-9_-]*$/);
export const attributionSchema=z.object({source:tag,medium:tag.optional(),campaign:tag.optional()}).strict();
export type Attribution=z.infer<typeof attributionSchema>;
export type AttributionBucket={orders:number;bookings:number;value:number};
export type AttributionRow=AttributionBucket & {source:string;medium:string|null;campaign:string|null};
export const channelKeys=['meta','tiktok','snapchat','google','other'] as const;
export type ChannelKey=typeof channelKeys[number];
export type ChannelBucket=AttributionBucket & {channel:ChannelKey};
export type AttributionReport={channels:ChannelBucket[];tagged:AttributionBucket;untagged:AttributionBucket;other:AttributionBucket;rows:AttributionRow[]};
export function parseCampaign(params:URLSearchParams):Attribution|undefined{
 const source=params.get('utm_source');if(!source)return;
 const medium=params.get('utm_medium'),campaign=params.get('utm_campaign');
 const result=attributionSchema.safeParse({source,...(medium?{medium}:{}),...(campaign?{campaign}:{})});return result.success?result.data:undefined;
}
