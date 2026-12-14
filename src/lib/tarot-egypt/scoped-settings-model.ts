import {z} from 'zod';
import {configSchema} from './live-model';
import {sitePresentationSchema} from './site-presentation';
export const navigationCopySchema=z.object({navigation:sitePresentationSchema.shape.navigation}).strict();
export type NavigationCopy=z.infer<typeof navigationCopySchema>;
const revision=z.number().int().nonnegative();
// WhatsApp is excluded: it also participates in payment instructions.
export const contactCopySchema=z.object({phone:configSchema.shape.phone,email:configSchema.shape.email,address:configSchema.shape.address}).strict();
export const shippingCopySchema=z.object({shipping:configSchema.shape.shipping,shippingEnabled:configSchema.shape.shippingEnabled,shippingZones:configSchema.shape.shippingZones}).strict();
export const brandCopySchema=z.object({brand:configSchema.shape.brand,headline:configSchema.shape.headline,intro:configSchema.shape.intro,announcement:configSchema.shape.announcement,announcementEnabled:configSchema.shape.announcementEnabled}).strict();
export type BrandCopy=z.infer<typeof brandCopySchema>;
export const scopedSettingsSchema=z.discriminatedUnion('action',[
 z.object({action:z.literal('settingsNavigationRead')}).strict(),
 z.object({action:z.literal('settingsNavigationEdit'),revision,copy:navigationCopySchema}).strict(),
 z.object({action:z.literal('settingsBrandRead')}).strict(),
 z.object({action:z.literal('settingsBrandEdit'),revision,copy:brandCopySchema}).strict(),
 z.object({action:z.literal('settingsContactRead')}).strict(),
 z.object({action:z.literal('settingsContactEdit'),revision,copy:contactCopySchema}).strict(),
 z.object({action:z.literal('settingsShippingRead')}).strict(),
 z.object({action:z.literal('settingsShippingEdit'),revision,copy:shippingCopySchema}).strict()
]);
export type ScopedSettingsAction=z.infer<typeof scopedSettingsSchema>;
export type ContactCopy=z.infer<typeof contactCopySchema>;
export type ShippingCopy=z.infer<typeof shippingCopySchema>;
