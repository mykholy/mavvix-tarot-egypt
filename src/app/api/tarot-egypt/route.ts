import {NextRequest,NextResponse} from 'next/server';
import {featureFlags} from '@/lib/tarot-egypt/feature-server';
import {actionFeature,statusFeature} from '@/lib/tarot-egypt/feature-policy';
import {customerAccountSchema} from '@/lib/tarot-egypt/customer-account-model';
import {CUSTOMER_COOKIE} from '@/lib/tarot-egypt/customer-account-store';
import {checkRateLimit,getRequestIdentity} from '@/lib/security/rate-limit';
import {liveEnabled,adminActor,adminLogin,adminLogout,ADMIN_COOKIE,mutatePublic,mutateAdmin,manageStaff,manageReviews,manageMedia,manageRecovery,getCustomerActor,manageCustomerAccount,manageScopedCatalog,manageScopedContent,manageScopedMarketing,manageScopedSettings,saveOwnerChanges} from '@/lib/tarot-egypt/live-store';
import {publicActionSchema,adminActionSchema} from '@/lib/tarot-egypt/live-model';
import {z} from 'zod';
import {validationIssues} from '@/lib/tarot-egypt/field-validation';
import {recoverySchema} from '@/lib/tarot-egypt/recovery-model';
import {mediaActionSchema} from '@/lib/tarot-egypt/media-model';
import {reviewActionSchema} from '@/lib/tarot-egypt/review-model';
import {scopedMarketingSchema} from '@/lib/tarot-egypt/scoped-marketing-model';
import {contentActionSchema} from '@/lib/tarot-egypt/scoped-content-model';
import {scopedSettingsSchema} from '@/lib/tarot-egypt/scoped-settings-model';
import {catalogActionSchema} from '@/lib/tarot-egypt/scoped-catalog-model';
import {actorCanStaffAction,actorCanContentAction,staffActionSchema,actorCanAction,actorCanReadOrders,actorCanCapability,actorCanCatalogAction,reviewCapability} from '@/lib/tarot-egypt/staff-model';
export const runtime='nodejs';
export const dynamic='force-dynamic';
const json=(data:object,status=200)=>NextResponse.json(data,{status,headers:{'Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff'}});
export async function POST(request:NextRequest){
 if(!liveEnabled())return json({error:'notFound'},404);
 const origin=process.env.TAROT_PUBLIC_ORIGIN||(process.env.NODE_ENV==='production'?'':request.nextUrl.origin);
 if(request.headers.get('origin')!==origin||(request.headers.get('sec-fetch-site')&&!['same-origin'].includes(request.headers.get('sec-fetch-site')!)))return json({error:'origin'},403);
 if(request.headers.get('content-type')?.split(';')[0]!=='application/json')return json({error:'invalid'},415);
 const reader=request.body?.getReader();if(!reader)return json({error:'invalid'},400);
 let size=0,raw:unknown;const chunks:Uint8Array[]=[];
 try{for(;;){const {done,value}=await reader.read();if(done)break;size+=value.byteLength;if(size>2*1024*1024){await reader.cancel();return json({error:'tooLarge'},413);}chunks.push(value);}raw=JSON.parse(Buffer.concat(chunks).toString('utf8'));}catch{return json({error:'invalid'},400);}finally{reader.releaseLock();}
 if(!raw||typeof raw!=='object'||!('action'in raw))return json({error:'invalid'},422);
 const key=getRequestIdentity(request),action=raw.action,token=request.cookies.get(ADMIN_COOKIE)?.value;
 const scopedRebase=request.headers.get('x-tarot-scoped-rebase')==='1';
 const flags=featureFlags(),module=actionFeature(action);if(module&&!flags[module])return json({error:'featureDisabled'},403);
 try{
 if(action==='login'){
  if(!checkRateLimit('tarot-login:'+key,5,300000).allowed||!checkRateLimit('tarot-login-global',100,300000).allowed)return json({error:'rateLimit'},429);
  const parsed=z.object({action:z.literal('login'),email:z.email().max(160),password:z.string().min(1).max(256)}).strict().safeParse(raw);if(!parsed.success)return json({error:'invalid'},422);
  const session=adminLogin(parsed.data.email,parsed.data.password);if(!session)return json({error:'credentials'},401);
  const response=json({ok:true});response.cookies.set(ADMIN_COOKIE,session,{httpOnly:true,secure:process.env.NODE_ENV==='production',sameSite:'strict',maxAge:8*3600,path:'/'});return response;
 }
 if(action==='logout'){adminLogout(token);const response=json({ok:true});response.cookies.set(ADMIN_COOKIE,'',{httpOnly:true,secure:process.env.NODE_ENV==='production',sameSite:'strict',maxAge:0,path:'/'});return response;}
 if(action==='saveChanges'){
  const actor=adminActor(token);if(!actor)return json({error:'unauthorized'},401);if(actor.role!=='owner')return json({error:'forbidden'},403);
  const key=z.string().min(1).max(80),box=z.object({value:z.unknown().optional()}).strict(),ids=z.array(z.string().min(1).max(120)).max(1000);
  const change=z.discriminatedUnion('kind',[
   z.object({kind:z.literal('value'),key,before:box,after:box}).strict(),
   z.object({kind:z.literal('row'),key,id:z.string().min(1).max(120),before:z.unknown(),after:z.unknown()}).strict(),
   z.object({kind:z.literal('order'),key,before:ids,after:ids}).strict()
  ]);
  const parsed=z.object({action:z.literal('saveChanges'),revision:z.number().int().nonnegative(),changes:z.array(change).min(1).max(2000)}).strict().safeParse(raw);
  if(!parsed.success)return json({error:'invalid',issues:validationIssues(parsed.error)},422);
  const result=saveOwnerChanges(parsed.data.revision,parsed.data.changes,actor);
  return json(result,'error'in result?result.error==='forbidden'||result.error==='featureDisabled'?403:result.error==='invalid'?422:409:200);
 }
 const customer=customerAccountSchema.safeParse(raw);if(customer.success){const a=customer.data,auth=['customerRegister','customerLogin','customerReset','customerDelete'].includes(a.action);if(!checkRateLimit('tarot-customer:'+a.action+':'+key,auth?5:60,300000).allowed||auth&&!checkRateLimit('tarot-customer-global:'+a.action,100,300000).allowed)return json({error:'rateLimit'},429);const result=manageCustomerAccount(a,request.cookies.get(CUSTOMER_COOKIE)?.value);if('error'in result)return json(result,result.error==='unauthorized'||result.error==='credentials'?401:409);const {token:session,clear,...body}=result;const response=json(body);if(session||clear)response.cookies.set(CUSTOMER_COOKIE,session??'',{httpOnly:true,secure:process.env.NODE_ENV==='production',sameSite:'strict',maxAge:clear?0:7*86400,path:'/'});return response;}
 const recovery=recoverySchema.safeParse(raw);if(recovery.success){const a=recovery.data;let actor;if(a.action.startsWith('cartRecovery')){actor=adminActor(token);if(!actor)return json({error:'unauthorized'},401);if(!actorCanCapability(actor,a.action))return json({error:'forbidden'},403);}else if(!checkRateLimit('tarot-recovery:'+a.action+':'+key,a.action==='cartSave'?5:20).allowed||!checkRateLimit('tarot-recovery-global:'+a.action,300).allowed)return json({error:'rateLimit'},429);const result=manageRecovery(a,actor??undefined);return json(result,'error'in result?result.error==='featureDisabled'?403:result.error==='notFound'?404:409:200);}
 const media=mediaActionSchema.safeParse(raw);if(media.success){const actor=adminActor(token);if(!actor)return json({error:'unauthorized'},401);if(!actorCanCapability(actor,media.data.action))return json({error:'forbidden'},403);const result=manageMedia(media.data,actor);return json(result,'error'in result?409:200);}
 const review=reviewActionSchema.safeParse(raw);if(review.success){const a=review.data;let actor;if(a.action==='reviewsModerateList'||a.action==='reviewModerate'){actor=adminActor(token);if(!actor)return json({error:'unauthorized'},401);if(!actorCanCapability(actor,reviewCapability(a.action,a.status)))return json({error:'forbidden'},403);}else if(!checkRateLimit('tarot-reviews:'+a.action+':'+key,a.action==='reviewSubmit'?5:120).allowed)return json({error:'rateLimit'},429);const result=manageReviews(a,actor??undefined);return json(result,'error'in result?result.error==='notFound'?404:409:200);}
 const scopedMarketing=scopedMarketingSchema.safeParse(raw);if(scopedMarketing.success){const actor=adminActor(token);if(!actor)return json({error:'unauthorized'},401);if(!actorCanCapability(actor,scopedMarketing.data.action))return json({error:'forbidden'},403);const result=manageScopedMarketing(scopedMarketing.data,actor,scopedRebase);return json(result,'error'in result?result.error==='featureDisabled'?403:result.error==='invalid'?422:result.error==='notFound'?404:409:200);}
 if(typeof action==='string'&&action.startsWith('marketingPromotion')){const actor=adminActor(token);if(!actor)return json({error:'unauthorized'},401);if(!actorCanCapability(actor,action))return json({error:'forbidden'},403);if(!scopedMarketing.success)return json({error:'invalid',issues:validationIssues(scopedMarketing.error)},422);}
 const settings=scopedSettingsSchema.safeParse(raw);if(settings.success){const actor=adminActor(token);if(!actor)return json({error:'unauthorized'},401);if(!actorCanCapability(actor,settings.data.action))return json({error:'forbidden'},403);const result=manageScopedSettings(settings.data,actor,scopedRebase);return json(result,'error'in result?result.error==='invalid'?422:409:200);}
 if(typeof action==='string'&&(action.startsWith('settingsContact')||action.startsWith('settingsShipping')||action.startsWith('settingsBrand')||action.startsWith('settingsNavigation'))){const actor=adminActor(token);if(!actor)return json({error:'unauthorized'},401);if(!actorCanCapability(actor,action))return json({error:'forbidden'},403);return json({error:'invalid'},422);}
 const content=contentActionSchema.safeParse(raw);if(content.success){const actor=adminActor(token);if(!actor)return json({error:'unauthorized'},401);if(!actorCanContentAction(actor,content.data.action))return json({error:'forbidden'},403);const result=manageScopedContent(content.data,actor,scopedRebase);return json(result,'error'in result?result.error==='forbidden'||result.error==='featureDisabled'?403:result.error==='invalid'?422:result.error==='notFound'?404:409:200);}
 if(typeof action==='string'&&(action==='growthRead'||action==='loyaltyRead'||action==='loyaltySave'||action==='campaignRead'||action==='campaignSave'||['serviceRead','serviceSave','adPixelRead','adPixelSave','productSetRead','productSetSave','marketingDisplayRead','marketingDisplaySave','contentSlideRead','contentSlideSave','scheduleRead','scheduleSave','contentLunarRead','contentLunarSave'].includes(action)||action.startsWith('contentFaq')||action.startsWith('contentZodiac')||action.startsWith('contentArticle')||action.startsWith('contentHome'))){const actor=adminActor(token);if(!actor)return json({error:'unauthorized'},401);if(!actorCanContentAction(actor,action))return json({error:'forbidden'},403);if(!content.success)return json({error:'invalid',issues:validationIssues(content.error)},422);}
 const catalog=catalogActionSchema.safeParse(raw);if(catalog.success){const actor=adminActor(token);if(!actor)return json({error:'unauthorized'},401);if(!actorCanCatalogAction(actor,catalog.data.action))return json({error:'forbidden'},403);const result=manageScopedCatalog(catalog.data,actor,scopedRebase);return json(result,'error'in result?result.error==='forbidden'?403:result.error==='invalid'?422:result.error==='notFound'?404:409:200);}
 if(typeof action==='string'&&action.startsWith('catalogProduct')||typeof action==='string'&&action.startsWith('catalogCategory')){const actor=adminActor(token);if(!actor)return json({error:'unauthorized'},401);if(!actorCanCatalogAction(actor,action as string))return json({error:'forbidden'},403);if(!catalog.success)return json({error:'invalid',issues:validationIssues(catalog.error)},422);}
 const staff=staffActionSchema.safeParse(raw);if(staff.success){const actor=adminActor(token);if(!actor)return json({error:'unauthorized'},401);if(!actorCanStaffAction(actor,staff.data))return json({error:'forbidden'},403);const result=manageStaff(staff.data,actor);return json(result,'error'in result?result.error==='forbidden'?403:409:200);}
 const admin=adminActionSchema.safeParse(raw);if(admin.success){const actor=adminActor(token);if(!actor)return json({error:'unauthorized'},401);if(actor.role!=='owner'&&!actorCanAction(actor,admin.data.action,'reference'in admin.data?admin.data.reference:undefined,(admin.data.action==='status'||admin.data.action==='paymentStatus')?admin.data.status:admin.data.action==='shipmentRecord'?admin.data.event.status:admin.data.action==='staffBulkPreview'||admin.data.action==='staffBulkApply'?admin.data.target:undefined))return json({error:'forbidden'},403);const operation=admin.data.action==='status'?statusFeature(admin.data.reference):undefined;if(operation&&!flags[operation])return json({error:'featureDisabled'},403);const result=mutateAdmin(admin.data,actor);if('error'in result)return json(result,result.error==='featureDisabled'||result.error==='forbidden'?403:409);if(actor.role!=='owner'&&['status','paymentStatus'].includes(admin.data.action))return json({ok:true});return json(result);}
 const parsed=publicActionSchema.safeParse(raw);if(!parsed.success){const issues=action==='save'&&!admin.success?admin.error:parsed.error;return json({error:'invalid',issues:validationIssues(issues)},422);}
 const limit=parsed.data.action==='availability'?120:parsed.data.action==='track'?12:parsed.data.action==='quote'?60:10;
 if(!checkRateLimit('tarot-live:'+parsed.data.action+':'+key,limit).allowed)return json({error:'rateLimit'},429);
 const a=parsed.data;const accountId=('saveToAccount'in a&&a.saveToAccount||'redeemPoints'in a&&a.redeemPoints)?getCustomerActor(request.cookies.get(CUSTOMER_COOKIE)?.value)?.id:undefined;if(('saveToAccount'in a&&a.saveToAccount||'redeemPoints'in a&&a.redeemPoints)&&!accountId)return json({error:'unauthorized'},401);const result=mutatePublic(a,accountId);return json(result,'error'in result?result.error==='featureDisabled'?403:result.error==='notFound'?404:result.error==='unauthorized'?401:409:200);
 }catch{return json({error:'unavailable'},503);}
}
