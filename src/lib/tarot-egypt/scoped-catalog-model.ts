import {z} from 'zod';
import {categorySchema,productSchema} from './live-model';
const revision=z.number().int().nonnegative(),id=productSchema.shape.id;
const productCopy=productSchema.pick({name:true,description:true,category:true,image:true}).strict();
const categoryCopy=categorySchema.pick({name:true,description:true,image:true}).strict();
export const catalogActionSchema=z.discriminatedUnion('action',[
 z.object({action:z.literal('catalogProductRead'),page:z.number().int().min(1).max(100000).optional(),query:z.string().trim().max(120).optional()}).strict(),
 z.object({action:z.literal('catalogCategoryRead'),page:z.number().int().min(1).max(100000).optional(),query:z.string().trim().max(120).optional()}).strict(),
 z.object({action:z.literal('catalogProductCreate'),revision,id,copy:productCopy}).strict(),
 z.object({action:z.literal('catalogProductEdit'),revision,id,copy:productCopy}).strict(),
 z.object({action:z.literal('catalogProductPrice'),revision,id,price:productSchema.shape.price}).strict(),
 z.object({action:z.literal('catalogProductStock'),revision,id,stock:productSchema.shape.stock}).strict(),
 z.object({action:z.literal('catalogProductPublish'),revision,id,visible:z.boolean()}).strict(),
 z.object({action:z.literal('catalogProductDelete'),revision,id}).strict(),
 z.object({action:z.literal('catalogCategoryCreate'),revision,id,copy:categoryCopy}).strict(),
 z.object({action:z.literal('catalogCategoryEdit'),revision,id,copy:categoryCopy}).strict(),
 z.object({action:z.literal('catalogCategoryPublish'),revision,id,visible:z.boolean()}).strict(),
 z.object({action:z.literal('catalogCategoryDelete'),revision,id}).strict()
]);
export type CatalogAction=z.infer<typeof catalogActionSchema>;
export type CatalogProductRow=z.infer<typeof productSchema>;
export type CatalogCategoryRow=z.infer<typeof categorySchema>;
