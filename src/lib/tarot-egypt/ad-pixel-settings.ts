import {z} from 'zod';
export const pixelKeys=['meta','tiktok','snap'] as const;
export type PixelKey=typeof pixelKeys[number];
export const pixelPatterns={meta:/^\d{5,25}$/,tiktok:/^[A-Z0-9]{10,40}$/,snap:/^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/i};
const provider=(key:PixelKey)=>z.object({id:z.string().trim().max(40).refine(v=>!v||pixelPatterns[key].test(v)),enabled:z.boolean(),approved:z.boolean()}).strict().refine(v=>!v.enabled||!!v.id&&v.approved).refine(v=>!v.approved||!!v.id);
const copy=(max:number)=>z.object({ar:z.string().trim().min(1).max(max),en:z.string().trim().min(1).max(max)}).strict();
export const adPixelSettingsSchema=z.object({enabled:z.boolean(),image:z.string().regex(/^[a-f0-9]{64}$/).nullable().optional(),meta:provider('meta'),tiktok:provider('tiktok'),snap:provider('snap'),heading:copy(180),description:copy(500),cta:copy(60)}).strict();
export type AdPixelSettings=z.infer<typeof adPixelSettingsSchema>;
export const defaultAdPixels=():AdPixelSettings=>({enabled:false,image:null,meta:{id:'',enabled:false,approved:false},tiktok:{id:'',enabled:false,approved:false},snap:{id:'',enabled:false,approved:false},heading:{ar:'اكتشفي اختيارات المتجر',en:'Discover the boutique'},description:{ar:'تصفحي المجموعة واختاري ما يناسب ذوقك.',en:'Explore the collection and find something that suits your style.'},cta:{ar:'تصفح المتجر',en:'Browse the shop'}});

export type PixelRuntimeStatus='approved'|'blocked'|'kill-switch';
