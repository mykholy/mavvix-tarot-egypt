import {z} from 'zod';
export const promiseKeys=['track','sessions','gifts','privacy'] as const;
const copy=z.object({ar:z.string().trim().min(1).max(180),en:z.string().trim().min(1).max(180)}).strict();
export const servicePromisesSchema=z.array(z.object({key:z.enum(promiseKeys),title:copy,description:copy,visible:z.boolean()}).strict()).length(4).refine(items=>new Set(items.map(x=>x.key)).size===4);
export type ServicePromises=z.infer<typeof servicePromisesSchema>;
export function defaultServicePromises():ServicePromises{return [
 {key:'track',title:{ar:'طلبات منظمة',en:'Organized orders'},description:{ar:'رقم تتبع لكل طلب',en:'A reference for every order'},visible:true},
 {key:'sessions',title:{ar:'حجز بسهولة',en:'Easy booking'},description:{ar:'اختاري الموعد المتاح',en:'Choose an available time'},visible:true},
 {key:'gifts',title:{ar:'اختيارات تناسب ذوقك',en:'Thoughtful choices'},description:{ar:'هدايا حسب الفئة والميزانية',en:'Gifts by category and budget'},visible:true},
 {key:'privacy',title:{ar:'بياناتك بخصوصية',en:'Private by design'},description:{ar:'متابعة برقم الطلب والهاتف',en:'Track with reference and phone'},visible:true}
];}
