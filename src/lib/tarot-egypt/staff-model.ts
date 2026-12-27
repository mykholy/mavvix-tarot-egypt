import {z} from 'zod';
import {bookingFilters} from './booking-filters';
import {customRoleActions,customRoleCan,type CustomRole} from './custom-role-model';
export const staffRoleSchema=z.enum(['orders','finance','support']);
export type StaffRole=z.infer<typeof staffRoleSchema>;
export const staffPermissionSchema=z.enum(['status','orderDetails','orderNote','customerTag','paymentStatus']);
export type StaffPermission=z.infer<typeof staffPermissionSchema>;
const permissions=z.array(staffPermissionSchema).max(5).refine(v=>new Set(v).size===v.length);
export const rolePermissions:Record<StaffRole,StaffPermission[]>={orders:['status','orderDetails','orderNote','customerTag'],finance:['paymentStatus'],support:[]};
export function validPermissions(role:StaffRole,v:StaffPermission[]){return v.every(p=>rolePermissions[role].includes(p))&&(!v.some(p=>p==='orderNote'||p==='customerTag')||v.includes('orderDetails'));}
export function effectivePermissions(role:StaffRole,v?:StaffPermission[]):StaffPermission[]{return v===undefined?[...rolePermissions[role]]:validPermissions(role,v)?v:[];}
export type AdminActor={id:string;email:string;name:string;role:StaffRole|'owner';permissions?:StaffPermission[];customRole?:CustomRole};
export type StaffAccount={id:string;email:string;name:string;role:StaffRole;permissions:StaffPermission[]|null;customRole:CustomRole|null;active:boolean;credentialResetRequired?:boolean;createdAt:string;updatedAt:string};
const name=z.string().trim().min(2).max(100),email=z.email().max(160).transform(v=>v.toLowerCase()),password=z.string().min(16).max(128);
export const staffActionSchema=z.discriminatedUnion('action',[
 z.object({action:z.literal('staffRead'),page:z.number().int().min(1).max(100000).optional(),query:z.string().trim().max(120).optional()}).strict(),
 z.object({action:z.literal('staffBookingRead'),page:z.number().int().min(1).max(100000).optional(),query:z.string().trim().max(120).optional(),...bookingFilters}).strict(),
 z.object({action:z.literal('staffList')}).strict(),
 z.object({action:z.literal('staffCreate'),name,email,password,role:staffRoleSchema,permissions:permissions.optional(),customRoleId:z.uuid().optional(),expectedRole:z.string().max(8192).optional()}).strict(),
 z.object({action:z.literal('staffUpdate'),id:z.uuid(),name:name.optional(),role:staffRoleSchema.optional(),active:z.boolean().optional(),password:password.optional(),permissions:permissions.nullable().optional()}).strict(),
 z.object({action:z.literal('staffAudit')}).strict(),
 ...customRoleActions
]);
export type StaffAction=z.infer<typeof staffActionSchema>;
export function staffCan(role:StaffRole,action:string,reference?:string,permissions?:StaffPermission[]){
 return !!reference?.startsWith('TE-O-')&&effectivePermissions(role,permissions).some(p=>p===action);
}

export function actorCanReadOrders(actor:AdminActor){return actor.role==='owner'||!actor.customRole||customRoleCan(actor.customRole,'orderRead');}
export function actorCanReadCustomer(actor:AdminActor){return actor.role==='owner'||(actor.customRole?customRoleCan(actor.customRole,'customerRead'):actor.role!=='finance');}
export function actorCanReadFinance(actor:AdminActor){return !actor.customRole||customRoleCan(actor.customRole,'financeRead');}
export function actorCanAction(actor:AdminActor,action:string,reference?:string,status?:string){
 if(actor.role==='owner')return true;
 if(action==='staffOrderList'||action==='staffOrderRead')return actorCanReadOrders(actor);
 if(action==='staffBulkPreview'||action==='staffBulkApply')return actorCanBulkOrder(actor,status);
 if(action==='staffCustomerList')return actorCanReadCustomerDirectory(actor);
 if(action==='staffOrderExport')return actorCanCapability(actor,'orderExport');
 if(action==='analytics')return actorCanCapability(actor,'analyticsOverviewRead');
 if(reference?.startsWith('TE-B-')&&action==='status')return actorCanCapability(actor,bookingStatusCapability(status));
 if(reference?.startsWith('TE-O-')&&['shipmentRead','refundRead','refundRecord'].includes(action))return actorCanCapability(actor,action);
 if(reference?.startsWith('TE-O-')&&action==='shipmentRecord')return actorCanCapability(actor,shipmentStatusCapability(status));
 if(actor.customRole&&action==='paymentStatus'&&reference?.startsWith('TE-O-'))return customRoleCan(actor.customRole,'paymentStatus')||customRoleCan(actor.customRole,status==='verified'?'paymentVerify':status==='pending'?'paymentReverse':'');
 if(actor.customRole&&action==='status'&&reference?.startsWith('TE-O-'))return customRoleCan(actor.customRole,'status')||customRoleCan(actor.customRole,orderStatusCapability(status));
 if(actor.customRole)return !!reference?.startsWith('TE-O-')&&['status','orderDetails','orderNote','customerTag','paymentStatus'].includes(action)&&customRoleCan(actor.customRole,action);
 return staffCan(actor.role,action,reference,actor.permissions);
}

export function actorCanCapability(actor:AdminActor|undefined,capability:string){return !!actor&&(actor.role==='owner'||!!actor.customRole&&customRoleCan(actor.customRole,capability));}
export function reviewCapability(action:string,status?:string){return action==='reviewsModerateList'?'reviewsModerateList':status==='approved'?'reviewApprove':'reviewHide';}

export function bookingStatusCapability(status?:string){return status==='confirmed'?'bookingConfirm':status==='completed'?'bookingComplete':status==='cancelled'?'bookingCancel':'';}

export function shipmentStatusCapability(status?:string){return status==='dispatched'?'shipmentDispatch':status==='delivered'?'shipmentDeliver':status==='returned'?'shipmentReturn':'';}

export function orderStatusCapability(status?:string){return status==='confirmed'?'orderConfirm':status==='processing'?'orderProcess':status==='shipped'?'orderShip':status==='completed'?'orderComplete':status==='cancelled'?'orderCancel':'';}

export function actorCanCatalogAction(actor:AdminActor|undefined,action:string){
 if(action==='catalogCategoryEditorCreate')return actorCanCapability(actor,'catalogCategoryCreate');
 if(action==='catalogCategoryEditorSave')return ['Edit','MediaEdit','Publish'].some(s=>actorCanCapability(actor,'catalogCategory'+s));
 if(action==='catalogProductEditorCreate')return actorCanCapability(actor,'catalogProductCreate');
 if(action==='catalogProductEditorSave')return ['Edit','SkuEdit','FulfillmentEdit','RequestOnlyEdit','FeaturedEdit','IllustrativeEdit','InlineMediaEdit','MediaEdit','RichEdit','DetailsEdit','GalleryEdit','RecommendationsEdit','Price','Stock','Publish','VariantStructure','VariantSku','VariantMediaEdit','VariantPrice','VariantStock','VariantPublish'].some(s=>actorCanCapability(actor,'catalogProduct'+s));
 return action==='catalogProductVariationsSave'?['Structure','Sku','MediaEdit','Price','Stock','Publish'].some(s=>actorCanCapability(actor,'catalogProductVariant'+s)):actorCanCapability(actor,action);
}

export function actorCanReadCustomerDirectory(actor:AdminActor|undefined){
 return !!actor&&(actor.role==='owner'||actorCanCapability(actor,'customerDirectoryRead')&&actorCanReadOrders(actor)&&actorCanReadCustomer(actor)&&actorCanReadFinance(actor)&&actorCanCapability(actor,'shipmentRead')&&actorCanCapability(actor,'orderDetails'));
}

export function actorCanContentAction(actor:AdminActor|undefined,action:string){
 if(action==='serviceSave')return actorCanCapability(actor,'serviceRead')&&["serviceCreate","serviceTextEdit","servicePriceEdit","serviceDurationEdit","serviceMediaEdit","servicePublish","serviceDelete"].some(p=>actorCanCapability(actor,p));
 if(action==='loyaltySave')return actorCanCapability(actor,'loyaltyRead')&&["loyaltyEarningToggle","loyaltySpendEdit","loyaltyRedemptionToggle","loyaltyPointValueEdit","loyaltyMaxDiscountEdit"].some(p=>actorCanCapability(actor,p));
 if(action==='adPixelSave')return actorCanCapability(actor,'adPixelRead')&&["adPixelPublish","adPixelCopyEdit","adPixelMediaEdit","adPixelMetaId","adPixelMetaApproval","adPixelMetaEnable","adPixelTiktokId","adPixelTiktokApproval","adPixelTiktokEnable","adPixelSnapId","adPixelSnapApproval","adPixelSnapEnable"].some(p=>actorCanCapability(actor,p));
 if(action==='productSetSave')return actorCanCapability(actor,'productSetRead')&&['productSetCreate', 'productSetCopyEdit', 'productSetItemAdd', 'productSetItemRemove', 'productSetPublish', 'productSetDelete'].some(p=>actorCanCapability(actor,p));
 if(action==='marketingDisplaySave')return actorCanCapability(actor,'marketingDisplayRead')&&["marketingDisplayBannerConfigure","marketingDisplayBannerRemove","marketingDisplayBannerEnable","marketingDisplayBannerCopy","marketingDisplayBannerStyle","marketingDisplayBannerDismiss","marketingDisplayBannerMotion","marketingDisplayBannerCta","marketingDisplayBannerSchedule","marketingDisplayBannerReset","marketingDisplayPopupConfigure","marketingDisplayPopupRemove","marketingDisplayPopupEnable","marketingDisplayPopupCopy","marketingDisplayPopupMedia","marketingDisplayPopupCta","marketingDisplayPopupSchedule","marketingDisplayPopupDelay","marketingDisplayPopupFrequency","marketingDisplayPopupPages","marketingDisplayPopupReset"].some(p=>actorCanCapability(actor,p));
 if(action==='campaignSave')return actorCanCapability(actor,'campaignRead')&&["campaignCreate","campaignDelete","campaignSlugEdit","campaignCopyEdit","campaignSeoEdit","campaignHeroEdit","campaignCtaEdit","campaignPublish","campaignIndexEdit","campaignSectionAdd","campaignSectionRemove","campaignSectionReorder","campaignSectionCopyEdit","campaignSectionLayoutEdit","campaignSectionImageEdit","campaignSectionCtaEdit","campaignSectionRichEdit","campaignSectionInlineMediaEdit","campaignProductsEdit"].some(p=>actorCanCapability(actor,p));
 if(action==='contentSlideSave')return actorCanCapability(actor,'contentSlideRead')&&['contentSlideCreate', 'contentSlideTextEdit', 'contentSlideMediaEdit', 'contentSlidePublish', 'contentSlideDelete', 'contentSlideReorder', 'contentSlideCtaEdit', 'contentSlideAutoplayEdit'].some(p=>actorCanCapability(actor,p));
 if(action==='scheduleSave')return actorCanCapability(actor,'scheduleRead')&&["scheduleIntervalEdit","scheduleHorizonEdit","scheduleWeekAdd","scheduleWeekEdit","scheduleWeekRemove","scheduleExceptionAdd","scheduleExceptionEdit","scheduleExceptionRemove"].some(p=>actorCanCapability(actor,p));
 if(action==='contentLunarSave')return actorCanCapability(actor,'contentLunarRead')&&['contentLunarCopyEdit','contentLunarMediaEdit','contentLunarVisibility'].some(p=>actorCanCapability(actor,p));
 return actorCanCapability(actor,action);
}

/** Delegated staff administrators may never take over a peer, a legacy preset, or the owner. */
export function canDelegateStaffRole(actor:AdminActor,role:CustomRole|null|undefined){return actor.role==='owner'||!!role&&role.permissions.every(p=>!p.startsWith('staff')&&actorCanCapability(actor,p));}
export function canManageStaffAccount(actor:AdminActor,target:StaffAccount){return actor.role==='owner'||target.id!==actor.id&&!!target.customRole&&canDelegateStaffRole(actor,target.customRole);}
export function actorCanStaffAction(actor:AdminActor,a:StaffAction){
 if(actor.role==='owner')return true;
 if(a.action==='staffRead')return actorCanReadOrders(actor);
 if(a.action==='staffBookingRead')return actorCanCapability(actor,'bookingRead');
 if(!actorCanCapability(actor,'staffDirectoryRead'))return false;
 if(a.action==='staffList'||a.action==='staffRoleList')return true;
 if(a.action==='staffAudit')return actorCanCapability(actor,'staffAuditRead');
 if(a.action==='staffCreate')return actorCanCapability(actor,'staffAccountCreate')&&a.role==='support'&&!!a.customRoleId&&a.permissions===undefined;
 if(a.action==='staffRoleAssign')return actorCanCapability(actor,'staffAccountAssign')&&!!a.roleId&&a.staffId!==actor.id;
 if(a.action==='staffUpdate')return a.id!==actor.id&&a.role===undefined&&a.permissions===undefined&&(a.name!==undefined||a.active!==undefined||a.password!==undefined)&&(a.name===undefined||actorCanCapability(actor,'staffAccountNameEdit'))&&(a.active===undefined||actorCanCapability(actor,'staffAccountActive'))&&(a.password===undefined||actorCanCapability(actor,'staffAccountPassword'));
 return false;
}

export function actorCanBulkOrder(actor:AdminActor|undefined,target?:string){
 if(!actor||(target!=='confirmed'&&target!=='processing'))return false;
 return actor.role==='owner'||actorCanReadOrders(actor)&&actorCanCapability(actor,target==='confirmed'?'orderBulkConfirm':'orderBulkProcess')&&actorCanCapability(actor,target==='confirmed'?'orderConfirm':'orderProcess');
}

