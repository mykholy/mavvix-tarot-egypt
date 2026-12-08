import {attributionSchema,parseCampaign,type Attribution} from './attribution-model';
const key='te-campaign-consent-v1',ttl=30*60*1000;
export function campaignFromLocation(){return typeof window==='undefined'?undefined:parseCampaign(new URLSearchParams(window.location.search))}
export function sameCampaign(a:Attribution|undefined,b:Attribution|undefined){return !!a&&!!b&&a.source===b.source&&a.medium===b.medium&&a.campaign===b.campaign}
export function forgetAttribution(){try{sessionStorage.removeItem(key)}catch{}}
export function readAttribution():Attribution|undefined{
 try{const raw=sessionStorage.getItem(key);if(!raw)return;const stored=JSON.parse(raw),parsed=attributionSchema.safeParse(stored.campaign);
 if(!parsed.success||!Number.isFinite(stored.until)||stored.until<=Date.now()||stored.until>Date.now()+ttl){forgetAttribution();return}
 const incoming=campaignFromLocation();if(incoming&&!sameCampaign(parsed.data,incoming)){forgetAttribution();return}
 return parsed.data;
 }catch{return undefined}
}
export function attributionExpiresAt(){try{const raw=sessionStorage.getItem(key);if(!raw)return 0;const until=JSON.parse(raw).until;return Number.isFinite(until)?Number(until):0}catch{return 0}}
export function acceptAttribution(campaign:Attribution){
 try{sessionStorage.setItem(key,JSON.stringify({campaign,until:Date.now()+ttl}));return true}catch{return false}
}
