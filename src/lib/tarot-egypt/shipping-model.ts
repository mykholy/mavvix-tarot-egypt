import {z} from 'zod';
export const governorates=[
 ['cairo','القاهرة','Cairo'],['giza','الجيزة','Giza'],['alexandria','الإسكندرية','Alexandria'],['qalyubia','القليوبية','Qalyubia'],['menoufia','المنوفية','Menoufia'],['gharbia','الغربية','Gharbia'],['dakahlia','الدقهلية','Dakahlia'],['sharqia','الشرقية','Sharqia'],['beheira','البحيرة','Beheira'],['kafr-el-sheikh','كفر الشيخ','Kafr El Sheikh'],['damietta','دمياط','Damietta'],['port-said','بورسعيد','Port Said'],['ismailia','الإسماعيلية','Ismailia'],['suez','السويس','Suez'],['fayoum','الفيوم','Fayoum'],['beni-suef','بني سويف','Beni Suef'],['minya','المنيا','Minya'],['assiut','أسيوط','Assiut'],['sohag','سوهاج','Sohag'],['qena','قنا','Qena'],['luxor','الأقصر','Luxor'],['aswan','أسوان','Aswan'],['red-sea','البحر الأحمر','Red Sea'],['new-valley','الوادي الجديد','New Valley'],['matrouh','مطروح','Matrouh'],['north-sinai','شمال سيناء','North Sinai'],['south-sinai','جنوب سيناء','South Sinai']
] as const;
export type Governorate=typeof governorates[number][0];
const region=z.enum(governorates.map(g=>g[0]) as [Governorate,...Governorate[]]);
const price=z.number().int().min(0).max(100000000);
const zone=z.object({region,active:z.boolean(),fee:price,freeAbove:price.min(1).nullable(),minDays:z.number().int().min(1).max(60),maxDays:z.number().int().min(1).max(90)}).strict().refine(z=>z.minDays<=z.maxDays,'Invalid delivery window');
export const shippingZonesSchema=z.object({enabled:z.boolean(),zones:z.array(zone).max(27).refine(a=>new Set(a.map(z=>z.region)).size===a.length)}).strict().refine(s=>!s.enabled||s.zones.some(z=>z.active),'Enable at least one delivery region');
export type ShippingZones=z.infer<typeof shippingZonesSchema>;
export type ShippingZone=ShippingZones['zones'][number];
export type DeliveryQuote={region:Governorate;name:{ar:string;en:string};minDays:number;maxDays:number;fee:number;freeAbove:number|null};
export function regionName(id:string){const g=governorates.find(g=>g[0]===id);return g?{ar:g[1],en:g[2]}:undefined}
export function shippingFor(settings:ShippingZones|undefined,region:string|undefined,netSubtotal:number):DeliveryQuote|null{
 if(!settings?.enabled)return null;const z=settings.zones.find(z=>z.active&&z.region===region);if(!z)return null;
 return {region:z.region,name:regionName(z.region)!,minDays:z.minDays,maxDays:z.maxDays,fee:z.freeAbove!==null&&netSubtotal>=z.freeAbove?0:z.fee,freeAbove:z.freeAbove};
}
