import {z} from 'zod';
import {productCatalogFilters} from './product-catalog-view-model';
import {categorySchema,productSchema,variantSchema,productDetailsSchema} from './live-model';
const revision=z.number().int().nonnegative(),id=productSchema.shape.id;
const productCopy=productSchema.pick({name:true,description:true,category:true}).strict();
const categoryCopy=categorySchema.pick({name:true,description:true}).strict();
export const catalogActionSchema=z.discriminatedUnion('action',[
 z.object({action:z.literal('catalogProductCsvApply'),revision,csv:z.string().min(1).max(1000000),mode:z.literal('update'),token:z.string().regex(/^[a-f0-9]{64}$/)}).strict(),
 z.object({action:z.literal('catalogProductCsvExport')}).strict(),
 z.object({action:z.literal('catalogProductCsvPreview'),csv:z.string().min(1).max(1000000),mode:z.enum(['create','update','upsert'])}).strict(),
 z.object({action:z.literal('catalogProductRead'),page:z.number().int().min(1).max(100000).optional(),query:z.string().trim().max(120).optional(),pageSize:z.union([z.literal(12),z.literal(25),z.literal(50),z.literal(100)]).optional(),category:z.union([id,z.literal('')]).optional(),filter:z.enum(productCatalogFilters).optional()}).strict(),
 z.object({action:z.literal('catalogCategoryRead'),page:z.number().int().min(1).max(100000).optional(),query:z.string().trim().max(120).optional()}).strict(),
 z.object({action:z.literal('catalogProductEditorCreate'),revision,id,product:productSchema}).strict(),
 z.object({action:z.literal('catalogProductEditorSave'),revision,id,product:productSchema,baseProduct:productSchema.optional()}).strict(),
 z.object({action:z.literal('catalogProductCreate'),revision,id,copy:productCopy}).strict(),
 z.object({action:z.literal('catalogProductEdit'),revision,id,copy:productCopy}).strict(),
 z.object({action:z.literal('catalogProductMediaEdit'),revision,id,image:productSchema.shape.image}).strict(),
 z.object({action:z.literal('catalogProductRichEdit'),revision,id,content:productSchema.shape.wysiwygDescription.unwrap()}).strict(),
 z.object({action:z.literal('catalogProductDetailsEdit'),revision,id,copy:productDetailsSchema.pick({video:true,highlights:true,specifications:true,care:true,faq:true}).strict()}).strict(),
 z.object({action:z.literal('catalogProductGalleryEdit'),revision,id,gallery:productDetailsSchema.shape.gallery}).strict(),
 z.object({action:z.literal('catalogProductRecommendationsEdit'),revision,id,copy:productDetailsSchema.pick({related:true,crossSell:true}).strict()}).strict(),
 z.object({action:z.literal('catalogProductPrice'),revision,id,price:productSchema.shape.price}).strict(),
 z.object({action:z.literal('catalogProductStock'),revision,id,stock:productSchema.shape.stock}).strict(),
 z.object({action:z.literal('catalogProductVariationsSave'),revision,id,variations:productSchema.shape.variations.unwrap().nullable()}).strict(),
 z.object({action:z.literal('catalogProductVariantPrice'),revision,id,variantId:variantSchema.shape.id,price:variantSchema.shape.price}).strict(),
 z.object({action:z.literal('catalogProductVariantStock'),revision,id,variantId:variantSchema.shape.id,stock:variantSchema.shape.stock}).strict(),
 z.object({action:z.literal('catalogProductVariantPublish'),revision,id,variantId:variantSchema.shape.id,visible:z.boolean()}).strict(),
 z.object({action:z.literal('catalogProductPublish'),revision,id,visible:z.boolean()}).strict(),
 z.object({action:z.literal('catalogProductDelete'),revision,id}).strict(),
 z.object({action:z.literal('catalogCategoryEditorCreate'),revision,id,category:categorySchema}).strict(),
 z.object({action:z.literal('catalogCategoryEditorSave'),revision,id,category:categorySchema}).strict(),
 z.object({action:z.literal('catalogCategoryCreate'),revision,id,copy:categoryCopy}).strict(),
 z.object({action:z.literal('catalogCategoryEdit'),revision,id,copy:categoryCopy}).strict(),
 z.object({action:z.literal('catalogCategoryMediaEdit'),revision,id,image:categorySchema.shape.image}).strict(),
 z.object({action:z.literal('catalogCategoryReorder'),revision,id,direction:z.enum(['up','down'])}).strict(),
 z.object({action:z.literal('catalogCategoryPublish'),revision,id,visible:z.boolean()}).strict(),
 z.object({action:z.literal('catalogCategoryDelete'),revision,id}).strict()
]);
export type CatalogAction=z.infer<typeof catalogActionSchema>;
export type CatalogProductRow=z.infer<typeof productSchema>;
export type CatalogCategoryRow=z.infer<typeof categorySchema>;
