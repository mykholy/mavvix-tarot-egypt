import {z} from 'zod';
export const customCapabilitySchema=z.enum(['orderRead','customerRead','financeRead','status','orderDetails','orderNote','customerTag','paymentStatus','paymentProofRead','reviewsModerateList','reviewApprove','reviewHide','cartRecoveryList','cartRecoveryContactRead','cartRecoveryContacted','cartRecoveryRemove','cartRecoveryPurge','catalogProductRead','catalogProductCreate','catalogProductEdit','catalogProductPrice','catalogProductStock','catalogProductPublish','catalogProductDelete','catalogCategoryRead','catalogCategoryCreate','catalogCategoryEdit','catalogCategoryPublish','catalogCategoryDelete','bookingRead','bookingCustomerRead','bookingConfirm','bookingComplete','bookingCancel','shipmentRead','shipmentDispatch','shipmentDeliver','shipmentReturn','refundRead','refundRecord','mediaRead','mediaUpload','mediaFolderCreate','mediaFolderRename','mediaFolderRemove','mediaOrganize','mediaArchive','mediaRestore','catalogProductVariantPrice','catalogProductVariantStock','catalogProductVariantPublish','contentFaqRead','contentFaqCreate','contentFaqEdit','contentFaqDelete','orderConfirm','orderProcess','orderShip','orderComplete','orderCancel','marketingPromotionRead','marketingPromotionPublish','marketingPromotionEngine','contentZodiacRead','contentZodiacEdit','paymentVerify','paymentReverse']);
export type CustomCapability=z.infer<typeof customCapabilitySchema>;
export const customCapabilities=customCapabilitySchema.options;
export const capabilityDependencies:Partial<Record<CustomCapability,CustomCapability[]>>={
 // Guest tracking accepts order reference + phone and reveals payment state.
 customerRead:['orderRead','financeRead'],financeRead:['orderRead'],status:['orderRead'],orderDetails:['orderRead','customerRead'],orderNote:['orderRead','customerRead','orderDetails'],customerTag:['orderRead','customerRead','orderDetails'],paymentStatus:['orderRead','financeRead'],paymentProofRead:['orderRead','financeRead'],reviewApprove:['reviewsModerateList'],reviewHide:['reviewsModerateList'],cartRecoveryContactRead:['cartRecoveryList'],cartRecoveryContacted:['cartRecoveryList','cartRecoveryContactRead'],cartRecoveryRemove:['cartRecoveryList'],cartRecoveryPurge:['cartRecoveryList'],catalogProductCreate:['catalogProductRead'],catalogProductEdit:['catalogProductRead'],catalogProductPrice:['catalogProductRead'],catalogProductStock:['catalogProductRead'],catalogProductPublish:['catalogProductRead'],catalogProductDelete:['catalogProductRead'],catalogCategoryCreate:['catalogCategoryRead'],catalogCategoryEdit:['catalogCategoryRead'],catalogCategoryPublish:['catalogCategoryRead'],catalogCategoryDelete:['catalogCategoryRead'],bookingCustomerRead:['bookingRead'],bookingConfirm:['bookingRead'],bookingComplete:['bookingRead'],bookingCancel:['bookingRead'],shipmentRead:['orderRead'],shipmentDispatch:['shipmentRead'],shipmentDeliver:['shipmentRead'],shipmentReturn:['shipmentRead'],refundRead:['orderRead','financeRead'],refundRecord:['refundRead'],mediaUpload:['mediaRead'],mediaFolderCreate:['mediaRead'],mediaFolderRename:['mediaRead'],mediaFolderRemove:['mediaRead'],mediaOrganize:['mediaRead'],mediaArchive:['mediaRead'],mediaRestore:['mediaRead'],catalogProductVariantPrice:['catalogProductRead'],catalogProductVariantStock:['catalogProductRead'],catalogProductVariantPublish:['catalogProductRead'],contentFaqCreate:['contentFaqRead'],contentFaqEdit:['contentFaqRead'],contentFaqDelete:['contentFaqRead'],orderConfirm:['orderRead'],orderProcess:['orderRead'],orderShip:['orderRead'],orderComplete:['orderRead'],orderCancel:['orderRead'],marketingPromotionPublish:['marketingPromotionRead'],marketingPromotionEngine:['marketingPromotionRead'],contentZodiacEdit:['contentZodiacRead'],paymentVerify:['orderRead','financeRead'],paymentReverse:['orderRead','financeRead']
};
export function validCustomCapabilities(values:CustomCapability[]){
 return new Set(values).size===values.length&&values.every(v=>customCapabilitySchema.safeParse(v).success&&(capabilityDependencies[v]??[]).every(d=>values.includes(d)));
}
const permissions=z.array(customCapabilitySchema).max(customCapabilities.length).refine(validCustomCapabilities);
const name=z.string().trim().min(2).max(80);
export const customRoleActions=[
 z.object({action:z.literal('staffRoleList')}).strict(),
 z.object({action:z.literal('staffRoleCreate'),name,permissions}).strict(),
 z.object({action:z.literal('staffRoleUpdate'),id:z.uuid(),name,permissions}).strict(),
 z.object({action:z.literal('staffRoleDelete'),id:z.uuid()}).strict(),
 z.object({action:z.literal('staffRoleAssign'),staffId:z.uuid(),roleId:z.uuid().nullable()}).strict()
] as const;
export type CustomRoleAction=z.infer<(typeof customRoleActions)[number]>;
export type CustomRole={id:string;name:string;permissions:CustomCapability[]};
export function customRoleCan(role:CustomRole,capability:string){
 return validCustomCapabilities(role.permissions)&&role.permissions.some(p=>p===capability);
}
