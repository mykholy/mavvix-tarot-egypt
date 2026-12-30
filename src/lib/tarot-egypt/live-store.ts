import {bookingFilterSql,type BookingFilters} from './booking-filters';
import {applyAdminChanges,changedConfigScopes,scopedActionScopes,scopeRevisionSafe,type AdminChange,mergeProduct} from './editor-rebase';
import {checkoutCountryAllowed} from './checkout-countries.mjs';
import {orderFunnel} from './order-funnel-store';
import {promotionPerformance} from './promotion-performance-store';
import {customerDirectory} from './customer-directory-store';
import {listOwnerOrders,readOwnerOrder,exportOwnerOrders} from './owner-orders-store';
import 'server-only';
import {ensureAttributionTables,saveAttribution,attributionReport} from './attribution-store';
import {ensureRefundTables,refundView,recordRefund} from './refund-store';
import {ensureShipmentTables,shipmentEvents,recordShipment,shipmentBlocksCancellation} from './shipment-store';
import {loyaltyValue} from './loyalty-model';
import {growthStudioMetrics} from './growth-studio-model';
import {staffSectionAccess,type StaffSection} from './admin-section-policy';
import {ensureLoyaltyTables,reconcileLoyalty,loyaltySummary,loyaltyBalance} from './loyalty-store';
import {ensureCustomerTables,customerActor,customerAccount} from './customer-account-store';
import type {CustomerAccountAction} from './customer-account-model';
import {richImages} from './rich-content';
import {wysiwygImages,legacyToEditor} from './wysiwyg-model';
import type {ScopedSettingsAction} from './scoped-settings-model';
import {marketingImages,defaultMarketingBanner,defaultMarketingPopup} from './marketing-model';
import {campaignImages,campaignDraft,campaignSectionDraft} from './campaign-model';
import {campaignPreviewConfig} from './scoped-campaign-model';
import {shippingFor} from './shipping-model';
import {ensureRecoveryTables,recoveryAction,completeRecovery} from './recovery-store';
import type {RecoveryAction} from './recovery-model';
import {ensureMediaTables,organizeMedia,restoreReferencedMedia} from './media-store';
import type {MediaAction,MediaListing} from './media-model';
import {isDeepStrictEqual} from 'node:util';
import {defaultAdPixels,pixelKeys} from './ad-pixel-settings';
import {lunarSettings} from './lunar-zodiac';
import {ensureReviewTables,reviewAction} from './review-store';
import type {ReviewAction} from './review-model';
import {pricePromotion} from './promotion-model';
import {DatabaseSync} from 'node:sqlite';
import {mkdirSync,chmodSync,readFileSync} from 'node:fs';
import {dirname,resolve,isAbsolute} from 'node:path';
import {randomBytes,createHash,timingSafeEqual} from 'node:crypto';
import {initialConfig,configSchema,productSchema,emptyProductDetails,allowedSlots,minutes,cairoNow,variantLabel,productStock,normalizePhone,type AnalyticsDays,type LiveAnalytics,type LiveConfig,type LiveProduct,type PublicAction,type AdminAction,type LiveRecord,type OrderStatus} from './live-model';
import {applyEditorialSeed} from './editorial-seed';
import {applyLaunchSeed} from './launch-seed';
import {ensureStaffTables,staffActor,staffLogin,staffLogout,staffAdmin,recordAudit} from './staff-store';
import {actorCanAction,actorCanBulkOrder,actorCanContentAction,actorCanReadCustomerDirectory,actorCanCapability,actorCanCatalogAction,actorCanReadOrders,actorCanReadCustomer,actorCanReadFinance,type AdminActor,type StaffAction} from './staff-model';
import type {ScopedMarketingAction} from './scoped-marketing-model';
import {eligibleSetProduct,projectSetProducts} from './product-set-model';
import type {ContentAction} from './scoped-content-model';
import type {CatalogAction} from './scoped-catalog-model';
import {productCatalogMatches,productCatalogMetrics} from './product-catalog-view-model';
import {validationIssues} from './field-validation';
import {exportCatalogCsv} from './catalog-csv.mjs';
import {featureFlags,effectivePublicConfig,disabledConfigChanged} from './feature-server';
import {ordersEnabled,bookingsEnabled,tabEnabled} from './feature-policy';
import {planCatalogImport} from './catalog-import-plan.mjs';
import {fillMissingProductSkus} from './product-identifiers';
export const ADMIN_COOKIE='tarot_egypt_admin';
export const liveEnabled=()=>process.env.MAVVIX_TAROT_LIVE!=='disabled';
const hash=(v:string|Uint8Array)=>createHash('sha256').update(v).digest('hex');
const equal=(a:string,b:string)=>timingSafeEqual(Buffer.from(hash(a),'hex'),Buffer.from(hash(b),'hex'));
function secret(){const email=process.env.MAVVIX_TAROT_ADMIN_EMAIL?.trim().toLowerCase(),password=process.env.MAVVIX_TAROT_ADMIN_PASSWORD;if(!email||!password||password.length<24||password.length>256)return null;return {email,password};}
let instance:DatabaseSync|undefined;
function db(){
 if(instance)return instance;
 const file=process.env.MAVVIX_TAROT_DB_PATH;
 if(!file||!isAbsolute(file))throw Error('Tarot requires a dedicated absolute persistent database path');
 mkdirSync(dirname(file),{recursive:true,mode:0o700});
 const d=new DatabaseSync(file);chmodSync(file,0o600);
 d.exec('PRAGMA busy_timeout=5000; PRAGMA journal_mode=WAL; PRAGMA foreign_keys=ON;');
 d.exec('BEGIN IMMEDIATE');
 try{
 d.exec(`CREATE TABLE IF NOT EXISTS tarot_config(id INTEGER PRIMARY KEY CHECK(id=1),revision INTEGER NOT NULL,document TEXT NOT NULL);
 CREATE TABLE IF NOT EXISTS tarot_config_scope_state(id INTEGER PRIMARY KEY CHECK(id=1), floor INTEGER NOT NULL, revision INTEGER NOT NULL);
 CREATE TABLE IF NOT EXISTS tarot_config_scope_versions(scope TEXT PRIMARY KEY, revision INTEGER NOT NULL);
 CREATE TABLE IF NOT EXISTS tarot_requests(reference TEXT PRIMARY KEY, request_id TEXT UNIQUE NOT NULL, fingerprint TEXT NOT NULL, kind TEXT NOT NULL CHECK(kind IN ('order','booking')), created_at TEXT NOT NULL, updated_at TEXT NOT NULL, status TEXT NOT NULL, phone_hash TEXT NOT NULL, payload TEXT NOT NULL);
 CREATE TABLE IF NOT EXISTS tarot_payment_proofs(reference TEXT PRIMARY KEY REFERENCES tarot_requests(reference),bytes BLOB NOT NULL,updated_at TEXT NOT NULL);
 CREATE INDEX IF NOT EXISTS tarot_requests_kind ON tarot_requests(kind,created_at);
 CREATE INDEX IF NOT EXISTS tarot_requests_created ON tarot_requests(created_at);
 CREATE TABLE IF NOT EXISTS tarot_media(id TEXT PRIMARY KEY, bytes BLOB NOT NULL, created_at TEXT NOT NULL);
 CREATE TABLE IF NOT EXISTS tarot_admin_sessions(token_hash TEXT PRIMARY KEY, credential_hash TEXT NOT NULL,expires_at INTEGER NOT NULL);
 CREATE INDEX IF NOT EXISTS tarot_requests_customer ON tarot_requests(phone_hash,kind,created_at);
 CREATE TABLE IF NOT EXISTS tarot_order_notes(id INTEGER PRIMARY KEY AUTOINCREMENT,reference TEXT NOT NULL,note TEXT NOT NULL,at TEXT NOT NULL,FOREIGN KEY(reference) REFERENCES tarot_requests(reference));
 CREATE TABLE IF NOT EXISTS tarot_customer_tags(phone_hash TEXT PRIMARY KEY,tag TEXT NOT NULL CHECK(tag IN ('standard','vip','followup')),updated_at TEXT NOT NULL);
 CREATE TABLE IF NOT EXISTS tarot_promotion_uses(promotion_id TEXT NOT NULL,reference TEXT PRIMARY KEY REFERENCES tarot_requests(reference),created_at TEXT NOT NULL);
 CREATE INDEX IF NOT EXISTS tarot_promotion_uses_rule ON tarot_promotion_uses(promotion_id);
 CREATE TABLE IF NOT EXISTS tarot_seed_history(version TEXT PRIMARY KEY,applied_at TEXT NOT NULL);
 CREATE TABLE IF NOT EXISTS tarot_schema_history(version TEXT PRIMARY KEY,applied_at TEXT NOT NULL);
 CREATE TABLE IF NOT EXISTS tarot_status_history(id INTEGER PRIMARY KEY AUTOINCREMENT,reference TEXT NOT NULL,status TEXT NOT NULL,at TEXT NOT NULL,FOREIGN KEY(reference) REFERENCES tarot_requests(reference));
 `);
 ensureStaffTables(d);
 ensureReviewTables(d);
 ensureMediaTables(d);
 ensureRecoveryTables(d);
 ensureCustomerTables(d);
 ensureLoyaltyTables(d);
 ensureShipmentTables(d);
 ensureRefundTables(d);
 ensureAttributionTables(d);
 d.prepare('INSERT OR IGNORE INTO tarot_config VALUES(1,0,?)').run(JSON.stringify(initialConfig));
 const version='editorial-catalog-v1';
 if(!d.prepare('SELECT 1 FROM tarot_seed_history WHERE version=?').get(version)){
  const row=d.prepare('SELECT revision,document FROM tarot_config WHERE id=1').get()!;
  const old=configSchema.parse(JSON.parse(String(row.document)));
  const next=configSchema.parse(applyEditorialSeed(old));
  d.prepare('UPDATE tarot_config SET revision=?,document=? WHERE id=1').run(Number(row.revision)+1,JSON.stringify(next));
  d.prepare('INSERT INTO tarot_seed_history VALUES(?,?)').run(version,new Date().toISOString());
 }
 const launchVersion='launch-catalog-v1';
 if(!d.prepare('SELECT 1 FROM tarot_seed_history WHERE version=?').get(launchVersion)){
  const row=d.prepare('SELECT revision,document FROM tarot_config WHERE id=1').get()!;
  const old=configSchema.parse(JSON.parse(String(row.document)));
  const media=(name:string)=>{if(!/^[a-zA-Z0-9-]+$/.test(name))throw Error('Invalid seed image');const bytes=readFileSync(resolve('public/assets/tarot-egypt/generated',name+'.webp'));if(bytes.subarray(0,4).toString()!=='RIFF'||bytes.subarray(8,12).toString()!=='WEBP')throw Error('Invalid seed WebP');const id=hash(bytes);d.prepare('INSERT OR IGNORE INTO tarot_media VALUES(?,?,?)').run(id,bytes,new Date().toISOString());return id;};
  const next=configSchema.parse(applyLaunchSeed(old,media,Number(row.revision)<=1));
  d.prepare('UPDATE tarot_config SET revision=?,document=? WHERE id=1').run(Number(row.revision)+1,JSON.stringify(next));
  d.prepare('INSERT INTO tarot_seed_history VALUES(?,?)').run(launchVersion,new Date().toISOString());
 }
 d.prepare('INSERT OR IGNORE INTO tarot_schema_history VALUES(?,?)').run('schema-v1',new Date().toISOString());
 ensureConfigScopeState(d,Number(d.prepare('SELECT revision FROM tarot_config WHERE id=1').get()!.revision));
 d.exec('COMMIT');
 }catch(e){d.exec('ROLLBACK');d.close();throw e;}
 instance=d;return d;
}
function transaction<T>(fn:(d:DatabaseSync)=>T){const d=db();d.exec('BEGIN IMMEDIATE');try{const value=fn(d);d.exec('COMMIT');return value;}catch(e){d.exec('ROLLBACK');throw e;}}
function read(d=db()){const row=d.prepare('SELECT revision,document FROM tarot_config WHERE id=1').get()!;return {revision:Number(row.revision),config:configSchema.parse(JSON.parse(String(row.document)))};}
function ensureConfigScopeState(d:DatabaseSync,revision:number){
 const state=d.prepare('SELECT floor,revision FROM tarot_config_scope_state WHERE id=1').get();
 // A migration / external writer may bypass the tracked path. Never infer missing history.
 if(!state||Number(state.revision)!==revision){
  d.exec('DELETE FROM tarot_config_scope_versions');
  d.prepare('INSERT INTO tarot_config_scope_state VALUES(1,?,?) ON CONFLICT(id) DO UPDATE SET floor=excluded.floor,revision=excluded.revision').run(revision,revision);
 }
}
function write(d:DatabaseSync,revision:number,config:LiveConfig){
 const old=d.prepare('SELECT revision,document FROM tarot_config WHERE id=1').get()!;
 if(Number(old.revision)!==revision)throw Error('Config revision changed within transaction');
 ensureConfigScopeState(d,revision);
 const document=JSON.stringify(config),scopes=changedConfigScopes(JSON.parse(String(old.document)),JSON.parse(document));
 const mark=d.prepare('INSERT INTO tarot_config_scope_versions(scope,revision) VALUES(?,?) ON CONFLICT(scope) DO UPDATE SET revision=excluded.revision');
 for(const scope of scopes)mark.run(scope,revision+1);
 d.prepare('UPDATE tarot_config SET revision=?,document=? WHERE id=1').run(revision+1,document);
 d.prepare('UPDATE tarot_config_scope_state SET revision=? WHERE id=1').run(revision+1);
}
function scopedRevisionAllowed(d:DatabaseSync,current:number,a:{revision:number},optIn:boolean){
 if(a.revision===current)return true;
 if(!optIn)return false;
 const state=d.prepare('SELECT floor,revision FROM tarot_config_scope_state WHERE id=1').get();
 if(!state||Number(state.revision)!==current)return false;
 const last=d.prepare('SELECT revision FROM tarot_config_scope_versions WHERE scope=?');
 return scopeRevisionSafe(a.revision,current,Number(state.floor),scopedActionScopes(a),scope=>Number(last.get(scope)?.revision??0));
}
function rowRecord(row:Record<string,unknown>):LiveRecord{return {reference:String(row.reference),kind:row.kind as LiveRecord['kind'],status:row.status as OrderStatus,createdAt:String(row.created_at),updatedAt:String(row.updated_at),payload:JSON.parse(String(row.payload))};}
export function getPublic(){return effectivePublicConfig(read().config);}
export function getAdLandingSettings(){const {config}=read();return {settings:featureFlags().adPixels?config.adPixels:undefined,brand:config.brand};}
export function getAdmin(page=1,query='',kind?:'order'|'booking',filters:BookingFilters={}){
 const criteria=bookingFilterSql(kind==='booking'?filters:{});
 const flags=featureFlags();const d=db(),where="WHERE ((?=1 AND kind='order') OR (?=1 AND kind='booking')) AND "+'(? IS NULL OR kind=?) AND (? = \'\' OR instr(lower(reference),lower(?))>0 OR instr(lower(payload),lower(?))>0)'+criteria.where;
 const args=[Number(flags.orders),Number(flags.bookings),kind??null,kind??null,query,query,query,...criteria.args] as const;
 const total=Number(d.prepare('SELECT count(*) AS n FROM tarot_requests '+where).get(...args)?.n);
 const stats=d.prepare("SELECT count(*) AS total,coalesce(sum(kind='order'),0) AS orders,coalesce(sum(kind='booking'),0) AS bookings,coalesce(sum(status='pending'),0) AS pending FROM tarot_requests").get()!;
 const pages=Math.max(1,Math.ceil(total/50)),current=Math.min(page,pages);
 return {...read(),records:d.prepare('SELECT * FROM tarot_requests '+where+' ORDER BY '+criteria.order+' LIMIT 50 OFFSET ?').all(...args,(current-1)*50).map(rowRecord),page:current,pages,total,stats:{orders:Number(stats.orders),bookings:Number(stats.bookings),pending:Number(stats.pending)}};
}
export function adminActor(token:string|undefined):AdminActor|null{const s=secret();if(!s||!token||!/^[a-f0-9]{64}$/.test(token))return null;const d=db();if(d.prepare('SELECT 1 FROM tarot_admin_sessions WHERE token_hash=? AND credential_hash=? AND expires_at>?').get(hash(token),hash(s.email+'\0'+s.password),Date.now()))return {id:'owner',email:s.email,name:'Owner',role:'owner'};return staffActor(d,token,s.email);}
export function adminValid(token:string|undefined){return adminActor(token)?.role==='owner';}
export function adminLogin(email:string,password:string){const s=secret();if(!s)return null;const normalized=email.trim().toLowerCase();if(normalized!==s.email)return transaction(d=>staffLogin(d,normalized,password));if(!equal(s.password,password))return null;return transaction(d=>{d.prepare('DELETE FROM tarot_admin_sessions WHERE expires_at<=?').run(Date.now());const token=randomBytes(32).toString('hex');d.prepare('INSERT INTO tarot_admin_sessions VALUES(?,?,?)').run(hash(token),hash(s.email+'\0'+s.password),Date.now()+8*3600000);return token;});}
export function adminLogout(token:string|undefined){if(token&&/^[a-f0-9]{64}$/.test(token))transaction(d=>{d.prepare('DELETE FROM tarot_admin_sessions WHERE token_hash=?').run(hash(token));staffLogout(d,token);});}
export function manageStaff(a:StaffAction,actor:AdminActor){const s=secret();if(!s)return {error:'unauthorized'};return !['staffRead','staffBookingRead','staffList','staffAudit','staffRoleList'].includes(a.action)?transaction(d=>staffAdmin(d,a,actor,s.email)):staffAdmin(db(),a,actor,s.email);}
function reserved(d:DatabaseSync,date:string){return d.prepare("SELECT payload FROM tarot_requests WHERE kind='booking' AND status!='cancelled' AND json_extract(payload,'$.date')=?").all(date).map(x=>{const p=JSON.parse(String(x.payload));return {start:minutes(p.slot),end:minutes(p.slot)+p.duration};});}
function images(c:LiveConfig){return [c.logo,c.adPixels?.image,...(c.lunarZodiac?.signs??[]).map(x=>x.image),...(c.giftCards??[]).map(x=>x.image),...marketingImages(c.marketing),...(c.campaigns??[]).flatMap(campaignImages),...c.slides.map(x=>x.image),...c.categories.map(x=>x.image),...c.products.flatMap(x=>[x.image,...richImages(x.richDescription),...wysiwygImages(x.wysiwygDescription),...(x.details?.gallery??[]),...(x.variations?.items??[]).map(v=>v.image)]),...c.services.map(x=>x.image),...c.blocks.map(x=>x.image),...(c.articles??[]).flatMap(x=>[x.image,...richImages(x.richBody),...wysiwygImages(x.wysiwygBody)]),...(c.zodiac??[]).map(x=>x.image)].filter((x):x is string=>!!x);}
export function storeMedia(bytes:Uint8Array,actor:AdminActor){return transaction(d=>{const id=hash(bytes);if(!d.prepare('SELECT 1 FROM tarot_media WHERE id=?').get(id)){const size=Number(d.prepare('SELECT coalesce(sum(length(bytes)),0) AS n FROM tarot_media').get()?.n);if(size+bytes.byteLength>500*1024*1024)return null;d.prepare('INSERT INTO tarot_media VALUES(?,?,?)').run(id,bytes,new Date().toISOString());}if(actorCanCapability(actor,'mediaRestore'))restoreReferencedMedia(d,[id],actor,'mediaRestoreUpload');return id;});}
export function manageMedia(a:MediaAction,actor:AdminActor){return transaction(d=>organizeMedia(d,a,actor,new Set(images(read(d).config))));}
export function listMedia(page:number,folder='all',query=''):MediaListing{
 const d=db(),used=new Set(images(read(d).config));
 const where=" WHERE ((?='archived' AND ma.media_id IS NOT NULL) OR (ma.media_id IS NULL AND (?='all' OR (?='unassigned' AND md.folder_id IS NULL) OR md.folder_id=?))) AND (?='' OR instr(lower(coalesce(md.title,'')),lower(?))>0 OR instr(m.id,lower(?))>0)";
 const args=[folder,folder,folder,folder,query,query,query];const from=' FROM tarot_media m LEFT JOIN tarot_media_metadata md ON md.media_id=m.id LEFT JOIN tarot_media_archive ma ON ma.media_id=m.id';
 const total=Number(d.prepare('SELECT count(*) AS n'+from+where).get(...args)?.n),pages=Math.max(1,Math.ceil(total/24)),current=Math.min(page,pages);
 const rows=d.prepare('SELECT m.id,m.created_at,length(m.bytes) AS size,md.folder_id,ma.media_id AS archived_id,coalesce(md.title,\'\') AS title'+from+where+' ORDER BY m.created_at DESC,m.id DESC LIMIT 24 OFFSET ?').all(...args,(current-1)*24);
 const folders=d.prepare('SELECT f.id,f.name,count(CASE WHEN ma.media_id IS NULL THEN md.media_id END) AS n FROM tarot_media_folders f LEFT JOIN tarot_media_metadata md ON md.folder_id=f.id LEFT JOIN tarot_media_archive ma ON ma.media_id=md.media_id GROUP BY f.id ORDER BY f.name').all().map(row=>({id:String(row.id),name:String(row.name),count:Number(row.n)}));
 return {page:current,pages,total,folders,items:rows.map(row=>({id:String(row.id),createdAt:String(row.created_at),size:Number(row.size),used:used.has(String(row.id)),archived:row.archived_id!=null,folderId:row.folder_id===null?null:String(row.folder_id),title:String(row.title)}))};
}
export function readMedia(id:string,admin=false){
 if(!/^[a-f0-9]{64}$/.test(id))return null;
 const d=db();
 if(!admin){const {config}=read(d),landing=config.adPixels;
  if(!(landing?.enabled&&landing.image===id)&&!images(effectivePublicConfig(config)).includes(id))return null;
 }
 return d.prepare('SELECT bytes FROM tarot_media WHERE id=?').get(id)?.bytes as Uint8Array|undefined;
}
function cartLines(c:LiveConfig,items:Extract<PublicAction,{action:'quote'}>['items']){
  const lines=[];for(const line of items){const p=c.products.find(x=>x.id===line.id&&x.visible);if(!p)return {error:'stock'};const v=p.variations?.items.find(v=>v.id===line.variantId&&v.visible);if((p.variations&&!v)||(!p.variations&&line.variantId))return {error:'variantUnavailable'};const unitPrice=v?v.price:p.price,stock=v?v.stock:p.stock;if(unitPrice===null||(!p.requestOnly&&stock<line.quantity))return {error:'stock'};const name=v?{ar:p.name.ar+' — '+variantLabel(p,v,'ar'),en:p.name.en+' — '+variantLabel(p,v,'en')}:p.name;lines.push({id:p.id,category:p.category,name,quantity:line.quantity,unitPrice,fulfillment:p.fulfillment??'physical',reservedStock:!p.requestOnly,...(v?{variantId:v.id,sku:v.sku,variantOptions:v.options}: {})});}
 return {lines};
}
function quoteCart(d:DatabaseSync,c:LiveConfig,lines:NonNullable<ReturnType<typeof cartLines>['lines']>,coupon?:string,governorate?:string,redeemPoints?:number,accountId?:string){const flags=featureFlags(),needsShipping=lines.some(x=>x.fulfillment==='physical');const quote=pricePromotion(flags.promotions?c.promotions:undefined,lines,!needsShipping?0:c.shippingZones?.enabled?null:c.shippingEnabled?c.shipping:null,coupon,id=>Number(d.prepare('SELECT count(*) AS n FROM tarot_promotion_uses WHERE promotion_id=?').get(id)?.n));if('error'in quote)return quote;let redemption:{points:number;discount:number}|null=null;if(redeemPoints!==undefined){const rule=c.loyalty?.redemption;if(!flags.loyalty||!accountId||!c.loyalty?.enabled||!rule?.enabled||(needsShipping&&!c.shippingZones?.enabled&&!c.shippingEnabled)||coupon||quote.promotion||lines.some(x=>!x.reservedStock)||redeemPoints>loyaltyBalance(d,accountId).points)return {error:'rewardUnavailable' as const};const discount=redeemPoints*rule.valuePerPoint;if(discount>Math.floor(quote.subtotal*rule.maxPercent/100)||discount>=quote.subtotal)return {error:'rewardUnavailable' as const};quote.discount=discount;quote.netSubtotal=quote.subtotal-discount;quote.total=quote.shipping===null?null:quote.netSubtotal+quote.shipping;redemption={points:redeemPoints,discount};}const delivery=needsShipping?shippingFor(c.shippingZones,governorate,quote.netSubtotal):null;if(needsShipping&&c.shippingZones?.enabled&&governorate&&!delivery)return {error:'shippingUnavailable' as const};return {...quote,needsShipping,redemption,delivery,shipping:delivery?delivery.fee:quote.shipping,total:delivery?quote.netSubtotal+delivery.fee:quote.total};}
export function manageRecovery(a:RecoveryAction,actor?:AdminActor){if(!featureFlags().cartRecovery&&!['cartForget','cartRecoveryRemove','cartRecoveryPurge'].includes(a.action))return {error:'featureDisabled'};return transaction(d=>{const c=read(d).config;return recoveryAction(d,c,a,actor,items=>!('error'in cartLines(c,items)));});}
export function manageReviews(a:ReviewAction,actor?:AdminActor){return a.action==='reviewSubmit'||a.action==='reviewModerate'?transaction(d=>reviewAction(d,read(d).config,a,actor)):reviewAction(db(),read().config,a,actor);}
export function getCustomerActor(token?:string){return customerActor(db(),token);}
export function manageCustomerAccount(a:CustomerAccountAction,token?:string){return transaction(d=>customerAccount(d,a,token,id=>loyaltySummary(d,id,featureFlags().loyalty?read(d).config.loyalty:undefined)));}
export function mutatePublic(a:PublicAction,accountId?:string){
 if(a.action==='quote'){if(!ordersEnabled(featureFlags()))return {error:'featureDisabled'};const d=db(),c=read(d).config;const prepared=cartLines(c,a.items);if('error'in prepared)return {error:prepared.error};const quote=quoteCart(d,c,prepared.lines!,a.coupon,a.governorate,a.redeemPoints,accountId);if('error'in quote)return quote;return {quote:{...quote,promotion:quote.promotion?{name:quote.promotion.name,codeApplied:quote.promotion.codeApplied}:null}};}
 if(a.action==='track'){const d=db();const row=d.prepare('SELECT * FROM tarot_requests WHERE reference=? AND phone_hash=?').get(a.reference,hash(a.phone));if(!row)return {error:'notFound'};const x=rowRecord(row);const events=d.prepare('SELECT status,at FROM tarot_status_history WHERE reference=? ORDER BY id ASC LIMIT 100').all(x.reference).map(e=>({status:String(e.status),at:String(e.at)}));return {receipt:{reference:x.reference,kind:x.kind,status:x.status,createdAt:x.createdAt,updatedAt:x.updatedAt,events,...(x.kind==='booking'?{date:x.payload.date,slot:x.payload.slot}:{subtotal:x.payload.subtotal,grossSubtotal:x.payload.grossSubtotal??x.payload.subtotal,discount:x.payload.discount??0,total:x.payload.total,shipping:x.payload.shipping,paymentMethod:x.payload.paymentMethod??'confirm',paymentStatus:x.payload.paymentStatus??'pending',paymentRecipient:x.payload.paymentRecipient,paymentProofEnabled:x.payload.paymentProofEnabled===true,proofSubmitted:x.payload.proofSubmitted===true,shipmentEvents:shipmentEvents(d,x.reference),refundedAmount:x.payload.refundedAmount??0})}};}
 if(a.action==='availability'){if(!bookingsEnabled(featureFlags()))return {slots:[]};const d=db(),c=read(d).config,s=c.services.find(v=>v.id===a.service);return {slots:s?allowedSlots(c,s,a.date,reserved(d,a.date)):[]};}
 return transaction(d=>{
 if(a.saveToAccount&&!accountId)return {error:'unauthorized'};if(a.action==='checkout'&&a.redeemPoints&&(!a.saveToAccount||!accountId||!a.expected))return {error:'rewardUnavailable'};
 const {attribution,...requestBody}=a;
 const fingerprint=hash(JSON.stringify(requestBody)+(a.saveToAccount?'\0'+accountId:''));const previous=d.prepare('SELECT * FROM tarot_requests WHERE request_id=?').get(a.id);
 if(previous){if(previous.fingerprint!==fingerprint)return {error:'conflict'};const x=rowRecord(previous);return {receipt:{reference:x.reference,status:x.status,kind:x.kind,createdAt:x.createdAt,...(x.kind==='order'?{subtotal:x.payload.subtotal,grossSubtotal:x.payload.grossSubtotal??x.payload.subtotal,discount:x.payload.discount??0,total:x.payload.total,shipping:x.payload.shipping,paymentMethod:x.payload.paymentMethod??'confirm',paymentStatus:x.payload.paymentStatus??'pending',paymentRecipient:x.payload.paymentRecipient,paymentProofEnabled:x.payload.paymentProofEnabled===true,proofSubmitted:x.payload.proofSubmitted===true}:{date:x.payload.date,slot:x.payload.slot})},config:effectivePublicConfig(read(d).config)};}
 if(a.action==='checkout'?!ordersEnabled(featureFlags()):!bookingsEnabled(featureFlags()))return {error:'featureDisabled'};
 const {revision,config:c}=read(d);const now=new Date().toISOString();const kind=a.action==='checkout'?'order':'booking';let payload:Record<string,unknown>;
 if(a.action==='checkout'){
  const paymentMethod=a.paymentMethod??'confirm';if((paymentMethod==='confirm'&&c.payment?.confirmEnabled===false)||(paymentMethod==='whatsapp'&&!c.payment?.whatsapp)||(paymentMethod==='instapay'&&!c.payment?.instapay)||(paymentMethod==='vodafoneCash'&&!c.payment?.vodafoneCash))return {error:'paymentUnavailable'};
  const prepared=cartLines(c,a.items);if('error'in prepared)return {error:prepared.error};const lines=prepared.lines!;
  const needsShipping=lines.some(x=>x.fulfillment==='physical');
  if(needsShipping&&(!a.address||!checkoutCountryAllowed(c,a.address.country)||c.shippingZones?.enabled&&(!['Egypt','مصر'].includes(a.address.country)||!a.expected)))return {error:'shippingUnavailable'};
  const quote=quoteCart(d,c,lines,a.coupon,needsShipping?a.address?.governorate:undefined,a.redeemPoints,accountId);if('error'in quote)return quote;
  if(a.expected&&(a.expected.subtotal!==quote.subtotal||a.expected.discount!==quote.discount||a.expected.shipping!==quote.shipping))return {error:'priceChanged'};
  if(a.redeemPoints&&quote.total===null)return {error:'rewardUnavailable'};if(needsShipping&&c.shippingZones?.enabled&&!quote.delivery)return {error:'shippingUnavailable'};
  payload={customer:a.customer,needsShipping,...(needsShipping?{address:quote.delivery?{...a.address,governorate:quote.delivery.name.en}:a.address}:{}),...(quote.delivery?{delivery:quote.delivery}:{}),items:lines,grossSubtotal:quote.subtotal,subtotal:quote.netSubtotal,discount:quote.discount,promotion:quote.promotion,shipping:quote.shipping,total:quote.total,paymentMethod,paymentStatus:'pending',...((paymentMethod==='instapay'||paymentMethod==='vodafoneCash')?{paymentRecipient:paymentMethod==='instapay'?c.payment?.instapayAddress:c.payment?.vodafoneCashNumber,paymentProofEnabled:c.payment?.proofEnabled!==false}:{}),...(quote.redemption?{redeemedPoints:quote.redemption.points,rewardDiscount:quote.redemption.discount}:{}),...(a.saveToAccount&&accountId&&featureFlags().loyalty&&c.loyalty?.enabled&&quote.total!==null?{loyaltyPoints:Math.floor(quote.netSubtotal/c.loyalty.spendPerPoint)}:{})};
  for(const line of lines)if(line.reservedStock){const p=c.products.find(x=>x.id===line.id)!;const target=line.variantId?p.variations!.items.find(v=>v.id===line.variantId)!:p;target.stock-=line.quantity;}
  write(d,revision,c);
 }else{
  const service=c.services.find(s=>s.id===a.service&&s.visible);if(!service||service.price===null||!allowedSlots(c,service,a.date,reserved(d,a.date)).includes(a.slot))return {error:'availability'};
  payload={customer:a.customer,serviceId:service.id,name:service.name,price:service.price,duration:service.duration,date:a.date,slot:a.slot};
 }
 const reference='TE-'+(kind==='order'?'O':'B')+'-'+randomBytes(8).toString('hex').toUpperCase();
 d.prepare('INSERT INTO tarot_requests VALUES(?,?,?,?,?,?,?,?,?)').run(reference,a.id,fingerprint,kind,now,now,'pending',hash(a.customer.phone),JSON.stringify(payload));
 if(attribution&&featureFlags().campaigns)saveAttribution(d,reference,attribution);
 if(a.saveToAccount&&accountId)d.prepare('INSERT INTO tarot_customer_requests VALUES(?,?)').run(reference,accountId);
 if(a.action==='checkout'&&featureFlags().cartRecovery)completeRecovery(d,a.recoveryToken,a.items,a.customer.phone,reference);
 if(kind==='order'&&payload.promotion){const used=payload.promotion as {id:string};d.prepare('INSERT INTO tarot_promotion_uses VALUES(?,?,?)').run(used.id,reference,now);}
 d.prepare('INSERT INTO tarot_status_history(reference,status,at) VALUES(?,?,?)').run(reference,'pending',now);
 return {receipt:{reference,status:'pending',kind,createdAt:now,...(kind==='order'?{subtotal:payload.subtotal,grossSubtotal:payload.grossSubtotal,discount:payload.discount,total:payload.total,shipping:payload.shipping,paymentMethod:payload.paymentMethod,paymentStatus:payload.paymentStatus,paymentRecipient:payload.paymentRecipient,paymentProofEnabled:payload.paymentProofEnabled===true,proofSubmitted:false}:{date:payload.date,slot:payload.slot})},config:effectivePublicConfig(c)};
 });
}
function orderDetails(d:DatabaseSync,reference:string){const row=d.prepare("SELECT * FROM tarot_requests WHERE reference=? AND kind='order'").get(reference);if(!row)return {error:'notFound'};const phoneHash=String(row.phone_hash);const stats=d.prepare("SELECT count(*) AS total,coalesce(sum(status='completed'),0) AS completed,coalesce(sum(status='cancelled'),0) AS cancelled FROM tarot_requests WHERE phone_hash=? AND kind='order'").get(phoneHash)!;const history=d.prepare("SELECT reference,status,created_at FROM tarot_requests WHERE phone_hash=? AND kind='order' ORDER BY created_at DESC LIMIT 50").all(phoneHash).map(x=>({reference:String(x.reference),status:String(x.status),createdAt:String(x.created_at)}));const events=d.prepare('SELECT status,at FROM tarot_status_history WHERE reference=? ORDER BY id DESC LIMIT 100').all(reference).map(x=>({status:String(x.status),at:String(x.at)}));const notes=d.prepare('SELECT id,note,at FROM tarot_order_notes WHERE reference=? ORDER BY id DESC LIMIT 100').all(reference).map(x=>({id:Number(x.id),note:String(x.note),at:String(x.at)}));const tag=String(d.prepare('SELECT tag FROM tarot_customer_tags WHERE phone_hash=?').get(phoneHash)?.tag??'standard');return {stats:{total:Number(stats.total),completed:Number(stats.completed),cancelled:Number(stats.cancelled)},history,events,notes,tag};}
function bulkOrderPreview(d:DatabaseSync,a:{references:string[];target:'confirmed'|'processing'},actorScope='owner'){
 const rows=a.references.slice().sort().map(reference=>{const row=d.prepare("SELECT status,updated_at,payload FROM tarot_requests WHERE reference=? AND kind='order'").get(reference);return {reference,status:row?String(row.status):'missing',updated:row?String(row.updated_at):'',payload:row?String(row.payload):'',eligible:!!row&&row.status===(a.target==='confirmed'?'pending':'confirmed')&&!JSON.parse(String(row.payload)).refundedAmount}});
 return {rows:rows.map(({reference,status,eligible})=>({reference,status,eligible})),eligible:rows.filter(row=>row.eligible).length,token:hash(JSON.stringify([actorScope,a.target,rows]))};
}

function saveConfig(d:DatabaseSync,current:{revision:number;config:LiveConfig},revision:number,config:LiveConfig,actor:AdminActor|undefined,auditAction:string,auditTarget:string){
  if(revision!==current.revision)return {error:'conflict'};
  if(disabledConfigChanged(current.config,config))return {error:'featureDisabled'};
  if(images(config).some(id=>!d.prepare('SELECT 1 FROM tarot_media WHERE id=?').get(id)))return {error:'missingImage'};
  // Existing active orders must remain restockable; archived products may be hidden.
  const active=d.prepare("SELECT payload FROM tarot_requests WHERE kind='order' AND status NOT IN ('cancelled','completed')").all();
  if(active.some(row=>JSON.parse(String(row.payload)).items.some((line:{id:string;variantId?:string;reservedStock?:boolean;sku?:string;variantOptions?:Record<string,string>})=>{const p=config.products.find(p=>p.id===line.id);if(!p)return true;if(!line.variantId)return line.reservedStock!==false&&!!p.variations;const v=p.variations?.items.find(v=>v.id===line.variantId);return !v||v.sku!==line.sku||Object.keys(v.options).length!==Object.keys(line.variantOptions??{}).length||Object.entries(v.options).some(([k,value])=>line.variantOptions?.[k]!==value);})))return {error:'activeOrderProduct'};
  const pixels=config.adPixels,previous=current.config.adPixels;
  if(pixels&&previous){const copyChanged=JSON.stringify([pixels.heading,pixels.description,pixels.cta,pixels.image??null,config.brand])!==JSON.stringify([previous.heading,previous.description,previous.cta,previous.image??null,current.config.brand]);for(const key of ['meta','tiktok','snap'] as const){if(previous[key].approved&&(copyChanged||pixels[key].id!==previous[key].id)){pixels[key].approved=false;pixels[key].enabled=false;}}}
  restoreReferencedMedia(d,images(config),actor);write(d,current.revision,config);recordAudit(d,actor,auditAction,auditTarget);return {ok:true};
}
export function manageScopedMarketing(a:ScopedMarketingAction,actor:AdminActor,scopedRebase=false){
 if(!featureFlags().promotions)return {error:'featureDisabled'};
 if(!actorCanCapability(actor,a.action))return {error:'forbidden'};
 if(a.action==='marketingPromotionRead'){const {revision,config}=read(),promotions=config.promotions??{enabled:false,rules:[]};const used=new Set(db().prepare('SELECT DISTINCT promotion_id FROM tarot_promotion_uses').all().map(row=>String(row.promotion_id)));return {revision,promotions,editableIds:promotions.rules.filter(r=>!r.active&&!used.has(r.id)).map(r=>r.id),targets:{category:config.categories.filter(r=>r.visible).map(({id,name})=>({id,name})),product:config.products.filter(r=>r.visible).map(({id,name})=>({id,name}))}};}
 const mutation=a;return transaction(d=>{
  const current=read(d);if(!scopedRevisionAllowed(d,current.revision,mutation,scopedRebase))return {error:'conflict'};const a={...mutation,revision:current.revision};
  const config=structuredClone(current.config),promotions=config.promotions??{enabled:false,rules:[]};config.promotions=promotions;
  if(a.action==='marketingPromotionEngine')promotions.enabled=a.enabled;
  else if(a.action==='marketingPromotionCreate'||a.action==='marketingPromotionEdit'){
   const rule=a.rule,index=promotions.rules.findIndex(r=>r.id===rule.id);
   if(rule.scope!=='cart'){const allowed=new Set((rule.scope==='category'?config.categories:config.products).filter(r=>r.visible).map(r=>r.id));if(rule.targets.some(id=>!allowed.has(id)))return {error:'invalid'};}
   if(a.action==='marketingPromotionCreate'){if(index!==-1||d.prepare('SELECT 1 FROM tarot_promotion_uses WHERE promotion_id=?').get(rule.id))return {error:'duplicate'};promotions.rules.push(rule);}
   else {if(index===-1)return {error:'notFound'};if(promotions.rules[index].active||d.prepare('SELECT 1 FROM tarot_promotion_uses WHERE promotion_id=?').get(rule.id))return {error:'conflict'};promotions.rules[index]=rule;}
  }else {const rule=promotions.rules.find(r=>r.id===a.id);if(!rule)return {error:'notFound'};rule.active=a.active;}
  const parsed=configSchema.safeParse(config);if(!parsed.success)return {error:'invalid',issues:validationIssues(parsed.error)};
  const result=saveConfig(d,current,a.revision,parsed.data,actor,a.action,a.action==='marketingPromotionEngine'?'promotion-engine':'rule'in a?a.rule.id:a.id);
  return 'error'in result?result:{ok:true,revision:current.revision+1};
 });
}

import {defaultNavigation} from './site-presentation';
export function manageScopedSettings(a:ScopedSettingsAction,actor:AdminActor,scopedRebase=false){
 if(!actorCanCapability(actor,a.action))return {error:'forbidden'};
 if(a.action==='settingsNavigationRead'){const {revision,config}=read();return {revision,copy:{navigation:config.sitePresentation?.navigation??defaultNavigation()}};}
 if(a.action==='settingsBrandRead'){const {revision,config}=read();return {revision,copy:{brand:config.brand,headline:config.headline,intro:config.intro,announcement:config.announcement,announcementEnabled:config.announcementEnabled}};}
 if(a.action==='settingsContactRead'){const {revision,config}=read();return {revision,copy:{phone:config.phone,email:config.email,address:config.address}};}
 if(a.action==='settingsShippingRead'){const {revision,config}=read();return {revision,copy:{shipping:config.shipping,shippingEnabled:config.shippingEnabled,shippingZones:config.shippingZones}};}
 const mutation=a;return transaction(d=>{
  const current=read(d);if(!scopedRevisionAllowed(d,current.revision,mutation,scopedRebase))return {error:'conflict'};const a={...mutation,revision:current.revision};
  const config=structuredClone(current.config);
  if(a.action==='settingsBrandEdit'){config.brand=a.copy.brand;config.headline=a.copy.headline;config.intro=a.copy.intro;config.announcement=a.copy.announcement;config.announcementEnabled=a.copy.announcementEnabled;}
  else if(a.action==='settingsContactEdit'){config.phone=a.copy.phone;config.email=a.copy.email;config.address=a.copy.address;}
  else if(a.action==='settingsNavigationEdit'){config.sitePresentation={...(config.sitePresentation??{headings:{}}),navigation:a.copy.navigation};}
  else {config.shipping=a.copy.shipping;config.shippingEnabled=a.copy.shippingEnabled;config.shippingZones=a.copy.shippingZones;}
  const parsed=configSchema.safeParse(config);if(!parsed.success)return {error:'invalid',issues:validationIssues(parsed.error)};
  const result=saveConfig(d,current,a.revision,parsed.data,actor,a.action,a.action==='settingsBrandEdit'?'brand-copy':a.action==='settingsContactEdit'?'public-contact':a.action==='settingsNavigationEdit'?'navigation':'shipping');return 'error'in result?result:{ok:true,revision:current.revision+1};
 });
}

export function manageScopedContent(a:ContentAction,actor:AdminActor,scopedRebase=false){
 if(!actorCanContentAction(actor,a.action))return {error:'forbidden'};
 if(a.action==='serviceRead'){if(!featureFlags().services)return {error:'featureDisabled'};const {revision,config}=read();return {revision,rows:config.services};}
 if(a.action==='growthRead'){const flags=featureFlags();if(!flags.growthStudio)return {error:'featureDisabled'};const access=staffSectionAccess(actor,flags),{config}=read();return {metrics:growthStudioMetrics(config,id=>tabEnabled(flags,id)&&(actor.role==='owner'||access[(id==='sections'?'homepage':id) as StaffSection]===true))};}
 if(a.action==='loyaltyRead'){if(!featureFlags().loyalty)return {error:'featureDisabled'};const {revision,config}=read();return {revision,value:loyaltyValue(config.loyalty)};}
 if(a.action==='adPixelRead'){if(!featureFlags().adPixels)return {error:'featureDisabled'};const {revision,config}=read();return {revision,value:config.adPixels??defaultAdPixels()};}
 if(a.action==='productSetRead'){if(!featureFlags().productBundles)return {error:'featureDisabled'};const {revision,config}=read();return {revision,value:config.productSets??[],products:projectSetProducts(config.products,config.productSets??[])};}
 if(a.action==='marketingDisplayRead'){if(!featureFlags().marketingDisplay)return {error:'featureDisabled'};const {revision,config}=read();return {revision,value:config.marketing??{}};}
 if(a.action==='campaignRead'){if(!featureFlags().campaigns)return {error:'featureDisabled'};const {revision,config}=read();return {revision,campaigns:config.campaigns??[],preview:campaignPreviewConfig(config)};}
 if(a.action==='contentSlideRead'){if(!featureFlags().slides)return {error:'featureDisabled'};const {revision,config}=read(),advanced=actorCanCapability(actor,'contentSlideAdvancedRead');return {revision,value:{slides:config.slides.map(s=>advanced?s:{...s,cta:{ar:'تصفح المتجر',en:'Explore shop'},route:'shop',customUrl:undefined}),autoplay:advanced?config.autoplay:false}};}
 if('kind'in a&&a.kind==='slide'&&a.action.startsWith('contentHome')){if(!featureFlags().slides||a.action==='contentHomeMediaEdit'&&!featureFlags().media)return {error:'featureDisabled'};if(!actorCanCapability(actor,a.action.replace('contentHome','contentSlide')))return {error:'forbidden'};}
 if(a.action==='scheduleRead'){if(!featureFlags().schedule)return {error:'featureDisabled'};const {revision,config:{week,exceptions,step,bookingHorizon}}=read();return {revision,value:{week,exceptions,step,bookingHorizon}};}
 if(a.action==='contentLunarRead'){if(!featureFlags().lunarZodiac)return {error:'featureDisabled'};const {revision,config}=read();return {revision,value:lunarSettings(config.lunarZodiac)};}
 if(a.action==='contentArticleRead'){const {revision,config}=read();return {revision,rows:(config.articles??[]).map(({id,title,excerpt,category,visible,image})=>({id,title,excerpt,category,visible,image}))};}
 if(a.action==='contentArticleBodyRead'){const {revision,config}=read();const row=config.articles?.find(x=>x.id===a.id);if(!row)return {error:'notFound'};return {revision,body:{body:row.body,wysiwygBody:row.wysiwygBody,richBody:row.richBody}};}
 if(a.action==='contentHomeRead'){const {revision,config}=read();return {revision,rows:[...(featureFlags().slides&&actorCanCapability(actor,'contentSlideRead')?config.slides:[]).map(({id,title,description,visible,image})=>({id,title,description,visible,image,kind:'slide' as const})),...config.blocks.map(({id,title,description,visible,image})=>({id,title,description,visible,image:image??null,kind:'section' as const}))]};}
 if(a.action==='contentZodiacRead'){const {revision,config}=read();return {revision,rows:(config.zodiac??[]).map(({id,name,period,description,stone})=>({id,name,period,description,stone}))};}
 if(a.action==='contentFaqRead'){const {revision,config}=read();return {revision,rows:config.faq};}
 const mutation=a;return transaction(d=>{
  const current=read(d);if(!scopedRevisionAllowed(d,current.revision,mutation,scopedRebase))return {error:'conflict'};const a={...mutation,revision:current.revision};
  const config=structuredClone(current.config);
  if(a.action==='serviceSave'){
   const flags=featureFlags();if(!flags.services)return {error:'featureDisabled'};
   const before=config.services,after=a.rows,can=(p:string)=>actorCanCapability(actor,p);
   const beforeById=new Map(before.map(row=>[row.id,row]));const nextIds=new Set(after.map(row=>row.id));
   if(before.some(row=>!nextIds.has(row.id))&&!can('serviceDelete'))return {error:'forbidden'};
   // Existing records retain their order. New drafts are appended just as in the owner editor.
   if(!isDeepStrictEqual(after.map(row=>row.id),[...before.filter(row=>nextIds.has(row.id)).map(row=>row.id),...after.filter(row=>!beforeById.has(row.id)).map(row=>row.id)]))return {error:'forbidden'};
   for(const row of after){
    const old=beforeById.get(row.id);
    if(!old&&!can('serviceCreate'))return {error:'forbidden'};
    if(old&&(!isDeepStrictEqual(old.name,row.name)||!isDeepStrictEqual(old.description,row.description))&&!can('serviceTextEdit'))return {error:'forbidden'};
    if(row.price!==(old?.price??null)&&!can('servicePriceEdit')||row.duration!==(old?.duration??60)&&!can('serviceDurationEdit')||row.visible!==(old?.visible??false)&&!can('servicePublish'))return {error:'forbidden'};
    if(row.image!==(old?.image??null)){
     if(!flags.media||!can('serviceMediaEdit'))return {error:'forbidden'};
     if(row.image&&(!d.prepare('SELECT 1 FROM tarot_media WHERE id=?').get(row.image)||d.prepare('SELECT 1 FROM tarot_media_archive WHERE media_id=?').get(row.image)))return {error:'invalid'};
    }
   }
   config.services=after;const parsed=configSchema.safeParse(config);if(!parsed.success)return {error:'invalid',issues:validationIssues(parsed.error)};
   const result=saveConfig(d,current,a.revision,parsed.data,actor,a.action,'services');return 'error'in result?result:{ok:true,revision:current.revision+1};
  }
  if(a.action==='loyaltySave'){
   if(!featureFlags().loyalty)return {error:'featureDisabled'};
   const before=loyaltyValue(config.loyalty),after=a.value,can=(p:string)=>actorCanCapability(actor,p);
   if(before.enabled!==after.enabled&&!can('loyaltyEarningToggle')||before.spendPerPoint!==after.spendPerPoint&&!can('loyaltySpendEdit')||before.redemption.enabled!==after.redemption.enabled&&!can('loyaltyRedemptionToggle')||before.redemption.valuePerPoint!==after.redemption.valuePerPoint&&!can('loyaltyPointValueEdit')||before.redemption.maxPercent!==after.redemption.maxPercent&&!can('loyaltyMaxDiscountEdit'))return {error:'forbidden'};
   if(isDeepStrictEqual(before,after))return {ok:true,revision:current.revision};
   config.loyalty={...after,...(!config.loyalty?.redemption&&isDeepStrictEqual(before.redemption,after.redemption)?{redemption:undefined}:{})};
   const parsed=configSchema.safeParse(config);if(!parsed.success)return {error:'invalid',issues:validationIssues(parsed.error)};
   const result=saveConfig(d,current,a.revision,parsed.data,actor,a.action,'loyalty');return 'error'in result?result:{ok:true,revision:current.revision+1};
  }
  if(a.action==='adPixelSave'){
   const flags=featureFlags();if(!flags.adPixels)return {error:'featureDisabled'};
   const before=config.adPixels??defaultAdPixels(),after=a.value,can=(p:string)=>actorCanCapability(actor,p);
   const copyChanged=!isDeepStrictEqual([before.heading,before.description,before.cta],[after.heading,after.description,after.cta]);
   const mediaChanged=(before.image??null)!==(after.image??null);
   if(before.enabled!==after.enabled&&!can('adPixelPublish')||copyChanged&&!can('adPixelCopyEdit')||mediaChanged&&(!flags.media||!can('adPixelMediaEdit')))return {error:'forbidden'};
   if(mediaChanged&&after.image&&(!d.prepare('SELECT 1 FROM tarot_media WHERE id=?').get(after.image)||d.prepare('SELECT 1 FROM tarot_media_archive WHERE media_id=?').get(after.image)))return {error:'invalid'};
   for(const key of pixelKeys){
    const old=before[key],next=after[key],prefix='adPixel'+({meta:'Meta',tiktok:'Tiktok',snap:'Snap'}[key]);
    const idChanged=old.id!==next.id;
    if(idChanged&&!can(prefix+'Id'))return {error:'forbidden'};
    const reset=copyChanged||mediaChanged||idChanged;
    if(reset){if(next.approved||next.enabled)return {error:'forbidden'};}
    else {
     if(old.approved!==next.approved&&!can(prefix+'Approval'))return {error:'forbidden'};
     const safetyDisable=old.approved&&!next.approved&&!next.enabled;
     if(old.enabled!==next.enabled&&!safetyDisable&&!can(prefix+'Enable'))return {error:'forbidden'};
    }
   }
   config.adPixels=after;const parsed=configSchema.safeParse(config);if(!parsed.success)return {error:'invalid',issues:validationIssues(parsed.error)};
   const result=saveConfig(d,current,a.revision,parsed.data,actor,a.action,'adPixels');return 'error'in result?result:{ok:true,revision:current.revision+1};
  }
  if(a.action==='productSetSave'){
   if(!featureFlags().productBundles)return {error:'featureDisabled'};
   const before=config.productSets??[],after=a.value,can=(key:string)=>actorCanCapability(actor,key);
   const eligible=config.products.filter(eligibleSetProduct).map(p=>p.id),beforeIds=new Set(before.map(s=>s.id)),afterIds=new Set(after.map(s=>s.id));
   if(before.some(s=>!afterIds.has(s.id))&&!can('productSetDelete'))return {error:'forbidden'};
   if(!isDeepStrictEqual(before.filter(s=>afterIds.has(s.id)).map(s=>s.id),after.filter(s=>beforeIds.has(s.id)).map(s=>s.id)))return {error:'forbidden'};
   for(const next of after){
    const existing=before.find(s=>s.id===next.id);
    if(!existing&&(!can('productSetCreate')||eligible.length<2))return {error:'forbidden'};
    const old=existing??{title:{ar:'مجموعة جديدة',en:'New set'},description:{ar:'',en:''},active:false,products:eligible.slice(0,2)};
    if(!isDeepStrictEqual([old.title,old.description],[next.title,next.description])&&!can('productSetCopyEdit'))return {error:'forbidden'};
    if(old.active!==next.active&&!can('productSetPublish'))return {error:'forbidden'};
    const added=next.products.filter(id=>!old.products.includes(id)),removed=old.products.filter(id=>!next.products.includes(id));
    if(added.length&&!can('productSetItemAdd')||removed.length&&!can('productSetItemRemove'))return {error:'forbidden'};
    if(added.some(id=>!eligible.includes(id)))return {error:'invalid'};
    if(!isDeepStrictEqual(old.products.filter(id=>next.products.includes(id)),next.products.filter(id=>old.products.includes(id))))return {error:'forbidden'};
   }
   config.productSets=after;const parsed=configSchema.safeParse(config);if(!parsed.success)return {error:'invalid',issues:validationIssues(parsed.error)};
   const result=saveConfig(d,current,a.revision,parsed.data,actor,a.action,'productSets');return 'error'in result?result:{ok:true,revision:current.revision+1};
  }
  if(a.action==='marketingDisplaySave'){
   const flags=featureFlags();if(!flags.marketingDisplay)return {error:'featureDisabled'};
   const before=config.marketing??{},after=a.value,can=(p:string)=>actorCanCapability(actor,'marketingDisplay'+p);
   const different=(a:unknown,b:unknown)=>!isDeepStrictEqual(a,b);
   if(!before.banner&&after.banner&&!can('BannerConfigure')||before.banner&&!after.banner&&!can('BannerRemove')||!before.popup&&after.popup&&!can('PopupConfigure')||before.popup&&!after.popup&&!can('PopupRemove'))return {error:'forbidden'};
   if(after.banner){
    const b=after.banner,old=before.banner??defaultMarketingBanner(b.version);
    if(different(old.enabled,b.enabled)&&!can('BannerEnable')||different(old.message,b.message)&&!can('BannerCopy')||different(old.style,b.style)&&!can('BannerStyle')||different(old.dismissible,b.dismissible)&&!can('BannerDismiss')||different(old.motion,b.motion)&&!can('BannerMotion')||different(old.cta,b.cta)&&!can('BannerCta')||different(old.schedule,b.schedule)&&!can('BannerSchedule')||different(old.version,b.version)&&!can('BannerReset'))return {error:'forbidden'};
   }
   if(after.popup){
    const p=after.popup,old=before.popup??defaultMarketingPopup(p.version);
    if(different(old.enabled,p.enabled)&&!can('PopupEnable')||different([old.title,old.body],[p.title,p.body])&&!can('PopupCopy')||different(old.cta,p.cta)&&!can('PopupCta')||different(old.schedule,p.schedule)&&!can('PopupSchedule')||different(old.delaySeconds,p.delaySeconds)&&!can('PopupDelay')||different(old.frequency,p.frequency)&&!can('PopupFrequency')||different(old.pages,p.pages)&&!can('PopupPages')||different(old.version,p.version)&&!can('PopupReset'))return {error:'forbidden'};
    if(p.image!==old.image){if(!flags.media||!can('PopupMedia'))return {error:'forbidden'};if(p.image&&(!d.prepare('SELECT 1 FROM tarot_media WHERE id=?').get(p.image)||d.prepare('SELECT 1 FROM tarot_media_archive WHERE media_id=?').get(p.image)))return {error:'invalid'};}
   }
   config.marketing=after;const parsed=configSchema.safeParse(config);if(!parsed.success)return {error:'invalid',issues:validationIssues(parsed.error)};
   const result=saveConfig(d,current,a.revision,parsed.data,actor,a.action,'marketing-display');return 'error'in result?result:{ok:true,revision:current.revision+1};
  }
  if(a.action==='campaignSave'){
   const flags=featureFlags();if(!flags.campaigns)return {error:'featureDisabled'};
   const before=config.campaigns??[],items=a.items,can=(p:string)=>actorCanCapability(actor,p),same=isDeepStrictEqual;
   const originals=items.flatMap(i=>i.originalId?[i.originalId]:[]);
   if(originals.some(id=>!before.some(c=>c.id===id)))return {error:'notFound'};
   if(before.some(c=>!originals.includes(c.id))&&!can('campaignDelete'))return {error:'forbidden'};
   // New pages are inserted at the front; the builder offers no page-level reorder.
   if(!same(before.filter(c=>originals.includes(c.id)).map(c=>c.id),originals)||items.some((x,i)=>!x.originalId&&items.slice(0,i).some(y=>!!y.originalId)))return {error:'forbidden'};
   const media=(oldIds:(string|null)[],newIds:(string|null)[],permission:string)=>{
    if(same(oldIds,newIds))return null;
    if(!flags.media||!can(permission))return 'forbidden';
    if(newIds.some(id=>id&&!oldIds.includes(id)&&(!d.prepare('SELECT 1 FROM tarot_media WHERE id=?').get(id)||d.prepare('SELECT 1 FROM tarot_media_archive WHERE media_id=?').get(id))))return 'invalid';
    return null;
   };
   for(const item of items){
    const c=item.campaign,old=item.originalId?before.find(x=>x.id===item.originalId)!:campaignDraft(c.id);
    if(!item.originalId&&!can('campaignCreate'))return {error:'forbidden'};
    if(c.id!==old.id&&!can('campaignSlugEdit')||!same([old.title,old.description],[c.title,c.description])&&!can('campaignCopyEdit')||!same([old.seoTitle,old.seoDescription],[c.seoTitle,c.seoDescription])&&!can('campaignSeoEdit')||!same(old.cta,c.cta)&&!can('campaignCtaEdit')||old.published!==c.published&&!can('campaignPublish')||old.indexable!==c.indexable&&!can('campaignIndexEdit'))return {error:'forbidden'};
    const heroError=media([old.hero],[c.hero],'campaignHeroEdit');if(heroError)return {error:heroError};
    if(!same(old.products,c.products)){if(!flags.products||!can('campaignProductsEdit'))return {error:'forbidden'};if(c.products.some(id=>!old.products.includes(id)&&!config.products.some(p=>p.id===id&&p.visible)))return {error:'invalid'};}
    const oldSections=old.sections,newSections=c.sections;
    if(oldSections.some(s=>!newSections.some(x=>x.id===s.id))&&!can('campaignSectionRemove'))return {error:'forbidden'};
    const surviving=oldSections.filter(s=>newSections.some(x=>x.id===s.id)).map(s=>s.id);
    if((!same(surviving,newSections.filter(s=>surviving.includes(s.id)).map(s=>s.id))||newSections.some((s,i)=>!surviving.includes(s.id)&&newSections.slice(i+1).some(x=>surviving.includes(x.id))))&&!can('campaignSectionReorder'))return {error:'forbidden'};
    for(const section of newSections){
     const previous=oldSections.find(s=>s.id===section.id);
     if(!previous&&!can('campaignSectionAdd'))return {error:'forbidden'};
     const prior=previous??campaignSectionDraft(section.id);
     if(!same([prior.title,prior.body],[section.title,section.body])&&!can('campaignSectionCopyEdit')||prior.layout!==section.layout&&!can('campaignSectionLayoutEdit')||!same(prior.cta,section.cta)&&!can('campaignSectionCtaEdit')||!same(prior.content,section.content)&&!can('campaignSectionRichEdit'))return {error:'forbidden'};
     const imageError=media([prior.image],[section.image],'campaignSectionImageEdit');if(imageError)return {error:imageError};
     for(const lang of ['ar','en'] as const){const singleLanguageImages=(content:typeof section.content)=>content?wysiwygImages({ar:content[lang],en:[]}):[];const inlineError=media(singleLanguageImages(prior.content),singleLanguageImages(section.content),'campaignSectionInlineMediaEdit');if(inlineError)return {error:inlineError};}
    }
   }
   const next=items.map(i=>i.campaign);if(same(before,next))return {ok:true,revision:current.revision};
   config.campaigns=next;const parsed=configSchema.safeParse(config);if(!parsed.success)return {error:'invalid',issues:validationIssues(parsed.error)};
   const result=saveConfig(d,current,a.revision,parsed.data,actor,a.action,'campaigns');return 'error'in result?result:{ok:true,revision:current.revision+1};
  }
  if(a.action==='contentSlideSave'){
   const flags=featureFlags();if(!flags.slides)return {error:'featureDisabled'};
   const can=(p:string)=>actorCanCapability(actor,p),advanced=can('contentSlideAdvancedRead'),before=config.slides,after=a.value.slides;
   const beforeIds=new Set(before.map(s=>s.id)),afterIds=new Set(after.map(s=>s.id));
   if(before.some(s=>!afterIds.has(s.id)&&(!can('contentSlideDelete')||s.visible&&!can('contentSlidePublish'))))return {error:'forbidden'};
   if(a.value.autoplay!==(advanced?config.autoplay:false)&&!can('contentSlideAutoplayEdit'))return {error:'forbidden'};
   const expected=[...before.filter(s=>afterIds.has(s.id)).map(s=>s.id),...after.filter(s=>!beforeIds.has(s.id)).map(s=>s.id)];
   if(!isDeepStrictEqual(expected,after.map(s=>s.id))&&!can('contentSlideReorder'))return {error:'forbidden'};
   const defaults={cta:{ar:'تصفح المتجر',en:'Explore shop'},route:'shop' as const,customUrl:undefined,art:'hero-01' as const,visible:false,image:null};
   const copy=(s:typeof before[number])=>[s.title,s.description];
   const links=(s:Pick<typeof before[number],'cta'|'route'|'customUrl'>)=>[s.cta,s.route,s.customUrl];
   for(const next of after){
    const old=before.find(s=>s.id===next.id);
    if(!old&&!can('contentSlideCreate'))return {error:'forbidden'};
    if(old&&!isDeepStrictEqual(copy(old),copy(next))&&!can('contentSlideTextEdit'))return {error:'forbidden'};
    if(!isDeepStrictEqual(links(advanced?old??defaults:defaults),links(next))&&!can('contentSlideCtaEdit'))return {error:'forbidden'};
    if(next.art!==(old??defaults).art)return {error:'forbidden'};
    if(next.visible!==(old??defaults).visible&&!can('contentSlidePublish'))return {error:'forbidden'};
    if(next.image!==(old??defaults).image){if(!flags.media||!can('contentSlideMediaEdit'))return {error:'forbidden'};if(next.image&&(!d.prepare('SELECT 1 FROM tarot_media WHERE id=?').get(next.image)||d.prepare('SELECT 1 FROM tarot_media_archive WHERE media_id=?').get(next.image)))return {error:'invalid'};}
   }
   config.slides=after.map(s=>{const old=before.find(row=>row.id===s.id)??defaults;return advanced?s:{...s,cta:old.cta,route:old.route,customUrl:old.customUrl};});
   if(advanced)config.autoplay=a.value.autoplay;
   const parsed=configSchema.safeParse(config);if(!parsed.success)return {error:'invalid',issues:validationIssues(parsed.error)};
   const result=saveConfig(d,current,a.revision,parsed.data,actor,a.action,'slides');return 'error'in result?result:{ok:true,revision:current.revision+1};
  }
  if(a.action==='scheduleSave'){
   if(!featureFlags().schedule)return {error:'featureDisabled'};
   const next=a.value,can=(key:string)=>actorCanCapability(actor,key);
   const subsequence=(small:unknown[],big:unknown[])=>{let i=0;for(const item of big)if(i<small.length&&isDeepStrictEqual(item,small[i]))i++;return i===small.length};
   const allowed=(before:unknown[],after:unknown[],prefix:string)=>{
    if(isDeepStrictEqual(before,after))return true;
    if(after.length>before.length&&!can(prefix+'Add')||after.length<before.length&&!can(prefix+'Remove'))return false;
    if(can(prefix+'Edit'))return true;
    return after.length>before.length?subsequence(before,after):after.length<before.length?subsequence(after,before):false;
   };
   if(next.step!==config.step&&!can('scheduleIntervalEdit')||next.bookingHorizon!==config.bookingHorizon&&!can('scheduleHorizonEdit')||config.week.some((day,i)=>!allowed(day,next.week[i],'scheduleWeek'))||!allowed(config.exceptions,next.exceptions,'scheduleException'))return {error:'forbidden'};
   Object.assign(config,next);const parsed=configSchema.safeParse(config);if(!parsed.success)return {error:'invalid',issues:validationIssues(parsed.error)};
   const result=saveConfig(d,current,a.revision,parsed.data,actor,a.action,'schedule');return 'error'in result?result:{ok:true,revision:current.revision+1};
  }
  if(a.action==='contentLunarSave'){
   const flags=featureFlags();if(!flags.lunarZodiac)return {error:'featureDisabled'};
   const before=lunarSettings(config.lunarZodiac),after=a.value;
   const visibility=(v:typeof before)=>[v.enabled,v.showHome,v.showDirectory];
   const copy=(v:typeof before)=>[v.title,v.intro,v.credit,v.button,v.cta,v.ctaRoute,v.notice,[...v.signs].sort((a,b)=>a.month-b.month).map(({month,name,description})=>({month,name,description}))];
   if(!isDeepStrictEqual(visibility(before),visibility(after))&&!actorCanCapability(actor,'contentLunarVisibility'))return {error:'forbidden'};
   if(!isDeepStrictEqual(copy(before),copy(after))&&!actorCanCapability(actor,'contentLunarCopyEdit'))return {error:'forbidden'};
   for(const sign of after.signs){const old=before.signs.find(s=>s.month===sign.month)!;if(sign.image!==old.image){if(!flags.media||!actorCanCapability(actor,'contentLunarMediaEdit'))return {error:'forbidden'};if(sign.image&&(!d.prepare('SELECT 1 FROM tarot_media WHERE id=?').get(sign.image)||d.prepare('SELECT 1 FROM tarot_media_archive WHERE media_id=?').get(sign.image)))return {error:'invalid'};}}
   config.lunarZodiac={...after,signs:[...after.signs].sort((a,b)=>a.month-b.month)};
   const parsed=configSchema.safeParse(config);if(!parsed.success)return {error:'invalid',issues:validationIssues(parsed.error)};
   const result=saveConfig(d,current,a.revision,parsed.data,actor,a.action,'lunarZodiac');return 'error'in result?result:{ok:true,revision:current.revision+1};
  }
  if(a.action==='contentHomeCreate'||a.action==='contentHomeDelete'||a.action==='contentHomeMediaEdit'){
   const records=a.kind==='slide'?config.slides:config.blocks;
   // Built-in route content is managed by the owner; new scoped sections use custom IDs.
   const reserved=new Set(['collections','featured','story','gifts','services','tools','guide','social','faq','promise','gift-occasions','journal','contact','tracking']);
   if(a.action==='contentHomeCreate'){
    if(records.some(x=>x.id===a.draft.id)||(a.kind==='section'&&reserved.has(a.draft.id)))return {error:'duplicate'};
    if(a.kind==='slide')config.slides.push({...a.draft,visible:false,image:null,art:'hero-01',cta:{ar:'تصفح المتجر',en:'Explore shop'},route:'shop'});
    else config.blocks.push({...a.draft,visible:false,image:null});
   }else{
    const row=records.find(x=>x.id===a.id);if(!row)return {error:'notFound'};
    if(a.action==='contentHomeDelete'){if(row.visible||(a.kind==='section'&&reserved.has(a.id)))return {error:'conflict'};if(a.kind==='slide')config.slides=config.slides.filter(x=>x.id!==a.id);else config.blocks=config.blocks.filter(x=>x.id!==a.id);}
    else {if(a.image&&a.image!==row.image&&(!d.prepare('SELECT 1 FROM tarot_media WHERE id=?').get(a.image)||d.prepare('SELECT 1 FROM tarot_media_archive WHERE media_id=?').get(a.image)))return {error:'invalid'};row.image=a.image;}
   }
   const parsed=configSchema.safeParse(config);if(!parsed.success)return {error:'invalid',issues:validationIssues(parsed.error)};
   const result=saveConfig(d,current,a.revision,parsed.data,actor,a.action,a.kind+'/'+('draft'in a?a.draft.id:a.id));return 'error'in result?result:{ok:true,revision:current.revision+1};
  }
  if(a.action==='contentHomeReorder'){
   const records=a.kind==='slide'?config.slides:config.blocks;
   if(a.ids.length!==records.length||a.ids.some(id=>!records.some(row=>row.id===id)))return {error:'invalid'};
   if(a.kind==='slide')config.slides=a.ids.map(id=>config.slides.find(row=>row.id===id)!);
   else config.blocks=a.ids.map(id=>config.blocks.find(row=>row.id===id)!);
   const parsed=configSchema.safeParse(config);if(!parsed.success)return {error:'invalid',issues:validationIssues(parsed.error)};
   const result=saveConfig(d,current,a.revision,parsed.data,actor,a.action,a.kind);return 'error'in result?result:{ok:true,revision:current.revision+1};
  }
  if(a.action==='contentHomeTextEdit'||a.action==='contentHomePublish'){
   const row=(a.kind==='slide'?config.slides:config.blocks).find(x=>x.id===a.id);if(!row)return {error:'notFound'};
   if(a.action==='contentHomeTextEdit')Object.assign(row,a.copy);else row.visible=a.visible;
   const parsed=configSchema.safeParse(config);if(!parsed.success)return {error:'invalid',issues:validationIssues(parsed.error)};
   const result=saveConfig(d,current,a.revision,parsed.data,actor,a.action,a.kind+'/'+a.id);return 'error'in result?result:{ok:true,revision:current.revision+1};
  }
  if(a.action==='contentArticleCreate'){
   const articles=config.articles??(config.articles=[]);
   if(articles.some(x=>x.id===a.draft.id))return {error:'duplicate'};
   articles.push({...a.draft,art:'editorial-guide',image:null,visible:false});
   const parsed=configSchema.safeParse(config);if(!parsed.success)return {error:'invalid',issues:validationIssues(parsed.error)};
   const result=saveConfig(d,current,a.revision,parsed.data,actor,a.action,a.draft.id);
   return 'error'in result?result:{ok:true,revision:current.revision+1};
  }
  if(a.action==='contentArticleBodyEdit'||a.action==='contentArticleMediaEdit'||a.action==='contentArticleDelete'){
   const article=config.articles?.find(x=>x.id===a.id);if(!article)return {error:'notFound'};
   if(a.action==='contentArticleDelete'){if(article.visible)return {error:'conflict'};config.articles=config.articles!.filter(x=>x.id!==a.id);}
   else if(a.action==='contentArticleMediaEdit'){if(a.image&&a.image!==article.image&&(!d.prepare('SELECT 1 FROM tarot_media WHERE id=?').get(a.image)||d.prepare('SELECT 1 FROM tarot_media_archive WHERE media_id=?').get(a.image)))return {error:'invalid'};article.image=a.image;}
   else {
    // Text-only grant cannot insert, remove, reorder or change alt text of existing inline media.
    const imageOps=(ops:ReturnType<typeof legacyToEditor>)=>ops.filter(op=>typeof op.insert==='object');
    for(const lang of ['ar','en'] as const){
     const before=article.wysiwygBody?.[lang]?.length?article.wysiwygBody[lang]:legacyToEditor(article.richBody?.[lang],article.body[lang]);
     const after=a.copy.wysiwygBody?.[lang]?.length?a.copy.wysiwygBody[lang]:legacyToEditor(article.richBody?.[lang],a.copy.body[lang]);
     if(!isDeepStrictEqual(imageOps(before),imageOps(after)))return {error:'invalid'};
    }
    article.body=a.copy.body;if(a.copy.wysiwygBody!==undefined)article.wysiwygBody=a.copy.wysiwygBody;
   }
   const parsed=configSchema.safeParse(config);if(!parsed.success)return {error:'invalid',issues:validationIssues(parsed.error)};
   const result=saveConfig(d,current,a.revision,parsed.data,actor,a.action,a.id);return 'error'in result?result:{ok:true,revision:current.revision+1};
  }
  if(a.action==='contentArticleEdit'||a.action==='contentArticlePublish'){
   const article=config.articles?.find(x=>x.id===a.id);if(!article)return {error:'notFound'};
   if(a.action==='contentArticleEdit')Object.assign(article,a.copy);else article.visible=a.visible;
   const parsed=configSchema.safeParse(config);if(!parsed.success)return {error:'invalid',issues:validationIssues(parsed.error)};
   const result=saveConfig(d,current,a.revision,parsed.data,actor,a.action,a.id);return 'error'in result?result:{ok:true,revision:current.revision+1};
  }
  if(a.action==='contentZodiacEdit'){
   const row=config.zodiac?.find(x=>x.id===a.id);if(!row)return {error:'notFound'};Object.assign(row,a.copy);
   const parsed=configSchema.safeParse(config);if(!parsed.success)return {error:'invalid',issues:validationIssues(parsed.error)};
   const result=saveConfig(d,current,a.revision,parsed.data,actor,a.action,a.id);return 'error'in result?result:{ok:true,revision:current.revision+1};
  }
  const existing=config.faq.find(x=>x.id===a.id);
  if(a.action==='contentFaqCreate'){if(existing)return {error:'duplicate'};config.faq.push({id:a.id,...a.copy});}
  else if(a.action==='contentFaqEdit'){if(!existing)return {error:'notFound'};Object.assign(existing,a.copy);}
  else {if(!existing)return {error:'notFound'};config.faq=config.faq.filter(x=>x.id!==a.id);}
  const parsed=configSchema.safeParse(config);if(!parsed.success)return {error:'invalid',issues:validationIssues(parsed.error)};
  const result=saveConfig(d,current,a.revision,parsed.data,actor,a.action,a.id);
  return 'error'in result?result:{ok:true,revision:current.revision+1};
 });
}

// Reconstruct an allowed catalog from the old snapshot. Anything outside the
// explicit field grants (including identity, media and variant structure) is denied.
function restrictedCsvAllowed(before:LiveConfig['products'],after:LiveConfig['products'],actor:AdminActor){
 if(before.length!==after.length)return false;
 const allowed=structuredClone(before);
 for(const next of after){
  const old=allowed.find(p=>p.id===next.id);if(!old)return false;
  if(actorCanCapability(actor,'catalogProductEdit')){old.name=next.name;old.description=next.description;old.category=next.category;}
  if(!old.variations&&!next.variations){
   if(actorCanCapability(actor,'catalogProductPrice'))old.price=next.price;
   if(actorCanCapability(actor,'catalogProductStock'))old.stock=next.stock;
  }
  if(actorCanCapability(actor,'catalogProductPublish'))old.visible=next.visible;
  for(const v of next.variations?.items??[]){
   const original=old.variations?.items.find(x=>x.id===v.id);if(!original)return false;
   if(actorCanCapability(actor,'catalogProductVariantPrice'))original.price=v.price;
   if(actorCanCapability(actor,'catalogProductVariantStock'))original.stock=v.stock;
   if(actorCanCapability(actor,'catalogProductVariantPublish'))original.visible=v.visible;
  }
 }
 return isDeepStrictEqual(allowed,after);
}
const csvPreviewToken=(revision:number,csv:string,mode:string)=>hash(JSON.stringify([revision,mode,csv]));
function scopedVariationError(d:DatabaseSync,actor:AdminActor,p:LiveProduct,after:LiveProduct['variations'],newPrice=p.price,newVisible=p.visible):{error:string}|undefined{
    const before=p.variations;
    const can=(suffix:string)=>actorCanCapability(actor,'catalogProductVariant'+suffix);
    const structure=(v:typeof before)=>v?{attributes:v.attributes,items:v.items.map(({id,options})=>({id,options}))}:null;
    if(!can('Structure')&&!isDeepStrictEqual(structure(before),structure(after)))return {error:'forbidden'};
    if(!!before!==!!after&&(p.visible||newVisible)&&!actorCanCapability(actor,'catalogProductPublish'))return {error:'forbidden'};
    const old=before?.items??[],next=after?.items??[];
    for(const item of old){
     if(next.some(n=>n.id===item.id))continue;
     if((item.stock!==0&&!can('Stock'))||(item.visible&&!can('Publish'))||(item.image&&(!can('MediaEdit')||!featureFlags().media)))return {error:'forbidden'};
    }
    for(const item of next){
     const previous=old.find(x=>x.id===item.id);
     const defaults={sku:p.id.slice(0,20)+'-'+item.id.slice(0,8),price:newPrice??0,stock:0,image:null,visible:false};
     const base=previous??defaults;
     if((item.sku!==base.sku&&!can('Sku'))||(item.price!==base.price&&!can('Price'))||(item.stock!==base.stock&&!can('Stock'))||(item.visible!==base.visible&&!can('Publish')))return {error:'forbidden'};
     if(item.image!==base.image){
      if(!can('MediaEdit')||!featureFlags().media)return {error:'forbidden'};
      if(item.image&&(!d.prepare('SELECT 1 FROM tarot_media WHERE id=?').get(item.image)||d.prepare('SELECT 1 FROM tarot_media_archive WHERE media_id=?').get(item.image)))return {error:'invalid'};
     }
    }

}
function scopedProductEditorError(d:DatabaseSync,actor:AdminActor,previous:LiveProduct,next:LiveProduct,config:LiveConfig,creating:boolean):{error:string}|undefined{
 const can=(suffix:string)=>actorCanCapability(actor,'catalogProduct'+suffix);
 const same=isDeepStrictEqual,validMedia=(id:string)=>!!d.prepare('SELECT 1 FROM tarot_media WHERE id=?').get(id)&&!d.prepare('SELECT 1 FROM tarot_media_archive WHERE media_id=?').get(id);
 if(previous.id!==next.id||!same(previous.richDescription,next.richDescription))return {error:'forbidden'};
 if(!creating&&!can('Edit')&&(!same(previous.name,next.name)||!same(previous.description,next.description)||previous.category!==next.category))return {error:'forbidden'};
 for(const [field,cap] of [['sku','SkuEdit'],['price','Price'],['stock','Stock'],['visible','Publish'],['featured','FeaturedEdit']] as const)if(!same(previous[field],next[field])&&!can(cap))return {error:'forbidden'};
 if((previous.fulfillment??'physical')!==(next.fulfillment??'physical')&&!can('FulfillmentEdit'))return {error:'forbidden'};
 if(!!previous.requestOnly!==!!next.requestOnly&&!can('RequestOnlyEdit'))return {error:'forbidden'};
 if(previous.image!==next.image){
  if(!can('MediaEdit')||!featureFlags().media)return {error:'forbidden'};
  if(next.image&&!validMedia(next.image))return {error:'invalid'};
 }
 if(!!previous.illustrativeImage!==!!next.illustrativeImage&&!can('IllustrativeEdit')&&!(previous.image!==next.image&&!next.illustrativeImage))return {error:'forbidden'};
 if(!same(previous.wysiwygDescription,next.wysiwygDescription)){
  if(!can('RichEdit'))return {error:'forbidden'};
  for(const lang of ['ar','en'] as const){
   const before=previous.wysiwygDescription?.[lang]?.length?previous.wysiwygDescription[lang]:legacyToEditor(previous.richDescription?.[lang],previous.description[lang]);
   const after=next.wysiwygDescription?.[lang]?.length?next.wysiwygDescription[lang]:legacyToEditor(next.richDescription?.[lang],next.description[lang]);
   const images=(ops:typeof before)=>ops.filter(op=>typeof op.insert==='object');
   if(!same(images(before),images(after))){
    if(!can('InlineMediaEdit')||!featureFlags().media)return {error:'forbidden'};
    const existing=new Set(before.flatMap(op=>typeof op.insert==='object'?[op.insert.image]:[]));
    if(after.some(op=>typeof op.insert==='object'&&!existing.has(op.insert.image)&&!validMedia(op.insert.image)))return {error:'invalid'};
   }
  }
 }
 const prev=previous.details??emptyProductDetails(),details=next.details??emptyProductDetails();
 const copy=(d:typeof prev)=>({video:d.video,highlights:d.highlights,specifications:d.specifications,care:d.care,faq:d.faq});
 if(!same(copy(prev),copy(details))&&!can('DetailsEdit'))return {error:'forbidden'};
 if(!same(prev.gallery,details.gallery)){
  if(!can('GalleryEdit')||!featureFlags().media)return {error:'forbidden'};
  if(details.gallery.some(id=>!prev.gallery.includes(id)&&(id===next.image||!validMedia(id))))return {error:'invalid'};
 }
 if(!same(prev.related,details.related)||!same(prev.crossSell,details.crossSell)){
  if(!can('RecommendationsEdit'))return {error:'forbidden'};
  if([...details.related,...details.crossSell].some(id=>id===next.id||!config.products.some(item=>item.id===id)))return {error:'invalid'};
 }
 if(!same(previous.variations,next.variations))return scopedVariationError(d,actor,previous,next.variations,next.price,next.visible);
}

export function manageScopedCatalog(a:CatalogAction,actor:AdminActor,scopedRebase=false){
 if(!actorCanCatalogAction(actor,a.action))return {error:'forbidden'};
 if(a.action==='catalogProductCsvExport')return transaction(d=>{
  const {revision,config}=read(d);
  try{const csv=exportCatalogCsv(config.products);recordAudit(d,actor,a.action,'catalog');return {revision,csv};}catch{return {error:'csvExportReviewRequired'};}
 });
 if(a.action==='catalogProductCsvApply')return transaction(d=>{
  const current=read(d);if(current.revision!==a.revision||csvPreviewToken(a.revision,a.csv,a.mode)!==a.token)return {error:'conflict'};
  try{
   const plan=planCatalogImport(a.csv,current.config.products,a.mode);
   if(!plan.ok||!plan.products||!plan.changes.length)return {error:'invalidCsv'};
   const parsed=configSchema.safeParse({...current.config,products:plan.products});if(!parsed.success)return {error:'invalid',issues:validationIssues(parsed.error)};
   if(!restrictedCsvAllowed(current.config.products,parsed.data.products,actor))return {error:'forbidden'};
   if(isDeepStrictEqual(current.config.products,parsed.data.products))return {ok:true,revision:current.revision};
   const result=saveConfig(d,current,a.revision,parsed.data,actor,a.action,'catalog');
   return 'error'in result?result:{ok:true,revision:current.revision+1};
  }catch{return {error:'invalidCsv'};}
 });
 if(a.action==='catalogProductCsvPreview'){
  const {revision,config}=read();
  try{
   const plan=planCatalogImport(a.csv,config.products,a.mode);
   const checked=plan.ok&&plan.products?configSchema.safeParse({...config,products:plan.products}):null;
   const errors=[...plan.errors,...(checked&&!checked.success?checked.error.issues.map(i=>({record:0,message:i.path.join('.')+': '+i.message})):[])];
   const canApply=actorCanCapability(actor,'catalogProductCsvApply')&&a.mode==='update'&&!!checked?.success&&plan.changes.length>0&&restrictedCsvAllowed(config.products,checked.data.products,actor);
   return {revision,canApply,token:csvPreviewToken(revision,a.csv,a.mode),ok:plan.ok&&!!checked?.success,errors:errors.slice(0,100),errorCount:errors.length,changes:plan.changes.slice(0,100),changeCount:plan.changes.length};
  }catch{return {error:'invalidCsv'};}
 }
 if(a.action==='catalogProductRead'&&(a.pageSize!==undefined||a.category!==undefined||a.filter!==undefined)){
  const {revision,config}=read(),size=a.pageSize??25,rows=config.products.filter(p=>productCatalogMatches(p,a.query??'',a.category??'',a.filter??'all')),total=rows.length,pages=Math.max(1,Math.ceil(total/size)),page=Math.min(a.page??1,pages);
  return {revision,rows:rows.slice((page-1)*size,page*size),total,pages,page,metrics:productCatalogMetrics(config.products),categories:config.categories.map(c=>({id:c.id,name:c.name,visible:c.visible})),...(actorCanCapability(actor,'catalogProductRecommendationsEdit')?{recommendations:config.products.map(({id,name,visible})=>({id,name,visible}))}:{})};
 }
 if(a.action==='catalogProductRead'||a.action==='catalogCategoryRead'){
  const {revision,config}=read(),q=(a.query??'').toLowerCase();
  const matches=(values:string[])=>!q||values.some(v=>v.toLowerCase().includes(q));const rows=a.action==='catalogProductRead'?config.products.filter(p=>matches([p.id,p.name.ar,p.name.en,...(p.sku?[p.sku]:[]),...(p.variations?.items.map(v=>v.sku)??[])])):config.categories.filter(c=>matches([c.id,c.name.ar,c.name.en]));
  const total=rows.length,pages=Math.max(1,Math.ceil(total/25)),page=Math.min(a.page??1,pages);
  return {revision,rows:rows.slice((page-1)*25,page*25),total,pages,page,...(a.action==='catalogProductRead'?{categories:config.categories.map(c=>({id:c.id,name:c.name,visible:c.visible})),...(actorCanCapability(actor,'catalogProductRecommendationsEdit')?{recommendations:config.products.map(({id,name,visible})=>({id,name,visible}))}:{})}:{categoryOrder:config.categories.map(c=>c.id),...(featureFlags().products&&actorCanCapability(actor,'catalogProductRead')?{productMetrics:{published:config.products.filter(p=>p.visible).length,counts:Object.fromEntries(config.categories.map(c=>[c.id,config.products.filter(p=>p.category===c.id).length]))}}:{})})};
 }
 const mutation=a;return transaction(d=>{
  let request=mutation;const current=read(d);
   const safeRevision=scopedRevisionAllowed(d,current.revision,mutation,scopedRebase);
   if(scopedRebase&&mutation.action==='catalogProductEditorSave'&&mutation.baseProduct){
    if(mutation.revision>current.revision)return {error:'conflict'};
    const latest=current.config.products.find(p=>p.id===mutation.id);
    if(!latest)return {error:'notFound'};
    if(!isDeepStrictEqual(mutation.baseProduct,latest)){
     const merged=mergeProduct(mutation.baseProduct,mutation.product,latest),parsed=productSchema.safeParse(merged);
     if(!parsed.success)return {error:'conflict'};
     request={...mutation,product:parsed.data};
    }
   }else if(!safeRevision)return {error:'conflict'};
   const a={...request,revision:current.revision};
  const config=structuredClone(current.config),p=config.products.find(x=>x.id===a.id),c=config.categories.find(x=>x.id===a.id);
  switch(a.action){
   case 'catalogProductCreate':if(p)return {error:'duplicateProduct'};{const created={id:a.id,...a.copy,image:null,price:null,stock:0,visible:false,featured:false,requestOnly:false};const withSku=fillMissingProductSkus([...config.products,created]).at(-1)!;config.products.push(withSku);}break;
   case 'catalogProductEdit':if(!p)return {error:'notFound'};Object.assign(p,a.copy);break;
   case 'catalogProductMediaEdit':case 'catalogCategoryMediaEdit':{
    if(!featureFlags().media)return {error:'featureDisabled'};
    const target=a.action==='catalogProductMediaEdit'?p:c;if(!target)return {error:'notFound'};
    if(a.image&&a.image!==target.image&&(!d.prepare('SELECT 1 FROM tarot_media WHERE id=?').get(a.image)||d.prepare('SELECT 1 FROM tarot_media_archive WHERE media_id=?').get(a.image)))return {error:'invalid'};
    if(target.image!==a.image){target.image=a.image;if(a.action==='catalogProductMediaEdit'&&p)p.illustrativeImage=false;}break;
   }
   case 'catalogProductRichEdit':{
    if(!p)return {error:'notFound'};
    const imageOps=(ops:ReturnType<typeof legacyToEditor>)=>ops.filter(op=>typeof op.insert==='object');
    for(const lang of ['ar','en'] as const){
     const before=p.wysiwygDescription?.[lang]?.length?p.wysiwygDescription[lang]:legacyToEditor(p.richDescription?.[lang],p.description[lang]);
     const after=a.content[lang].length?a.content[lang]:legacyToEditor(p.richDescription?.[lang],p.description[lang]);
     if(!isDeepStrictEqual(imageOps(before),imageOps(after)))return {error:'invalid'};
    }
    p.wysiwygDescription=a.content;break;
   }
   case 'catalogProductDetailsEdit':if(!p)return {error:'notFound'};p.details={...(p.details??emptyProductDetails()),...a.copy};break;
   case 'catalogProductGalleryEdit':{
    if(!p)return {error:'notFound'};if(!featureFlags().media)return {error:'featureDisabled'};
    const previous=p.details?.gallery??[];
    if(a.gallery.some(id=>!previous.includes(id)&&(id===p.image||!d.prepare('SELECT 1 FROM tarot_media WHERE id=?').get(id)||d.prepare('SELECT 1 FROM tarot_media_archive WHERE media_id=?').get(id))))return {error:'invalid'};
    p.details={...(p.details??emptyProductDetails()),gallery:a.gallery};break;
   }
   case 'catalogProductRecommendationsEdit':if(!p)return {error:'notFound'};if([...a.copy.related,...a.copy.crossSell].some(id=>id===p.id||!config.products.some(item=>item.id===id)))return {error:'invalid'};p.details={...(p.details??emptyProductDetails()),...a.copy};break;
   case 'catalogCategoryReorder':{
    if(!c)return {error:'notFound'};const at=config.categories.findIndex(x=>x.id===a.id),target=at+(a.direction==='up'?-1:1);
    if(target<0||target>=config.categories.length)return {error:'conflict'};
    [config.categories[at],config.categories[target]]=[config.categories[target],config.categories[at]];break;
   }
   case 'catalogProductPrice':if(!p)return {error:'notFound'};if(p.variations)return {error:'variantEditorRequired'};p.price=a.price;break;
   case 'catalogProductStock':if(!p)return {error:'notFound'};if(p.variations)return {error:'variantEditorRequired'};p.stock=a.stock;break;
   case 'catalogProductVariationsSave':{
    if(!p)return {error:'notFound'};
    const denied=scopedVariationError(d,actor,p,a.variations??undefined);if(denied)return denied;
    p.variations=a.variations??undefined;break;
   }
   case 'catalogProductEditorCreate':case 'catalogProductEditorSave':{
    const creating=a.action==='catalogProductEditorCreate';
    if(creating&&p)return {error:'duplicateProduct'};
    if(!creating&&!p)return {error:'notFound'};
    if(a.product.id!==a.id)return {error:'forbidden'};
    const baseline:LiveProduct=p??{id:a.id,sku:'P-'+a.id,category:a.product.category,name:a.product.name,description:a.product.description,price:null,stock:0,image:null,visible:false,featured:false};
    const denied=scopedProductEditorError(d,actor,baseline,a.product,config,creating);if(denied)return denied;
    if(creating)config.products.unshift(a.product);else config.products[config.products.findIndex(x=>x.id===a.id)]=a.product;
    break;
   }
   case 'catalogProductVariantPrice':case 'catalogProductVariantStock':case 'catalogProductVariantPublish':{
    const variant=p?.variations?.items.find(v=>v.id===a.variantId);if(!variant)return {error:'notFound'};
    if(a.action==='catalogProductVariantPrice')variant.price=a.price;else if(a.action==='catalogProductVariantStock')variant.stock=a.stock;else variant.visible=a.visible;break;
   }
   case 'catalogProductPublish':if(!p)return {error:'notFound'};p.visible=a.visible;break;
   case 'catalogProductDelete':if(!p)return {error:'notFound'};if(p.visible)return {error:'hideBeforeDelete'};config.products=config.products.filter(x=>x.id!==a.id);break;
   case 'catalogCategoryEditorCreate':case 'catalogCategoryEditorSave':{
    const creating=a.action==='catalogCategoryEditorCreate';
    if(creating&&c)return {error:'duplicateCategory'};
    if(!creating&&!c)return {error:'notFound'};
    if(a.category.id!==a.id)return {error:'forbidden'};
    const before=c??{id:a.id,name:a.category.name,description:a.category.description,image:null,visible:false};
    if(!creating&&!actorCanCapability(actor,'catalogCategoryEdit')&&(!isDeepStrictEqual(before.name,a.category.name)||!isDeepStrictEqual(before.description,a.category.description)))return {error:'forbidden'};
    if(before.visible!==a.category.visible&&!actorCanCapability(actor,'catalogCategoryPublish'))return {error:'forbidden'};
    if(before.image!==a.category.image){
     if(!actorCanCapability(actor,'catalogCategoryMediaEdit')||!featureFlags().media)return {error:'forbidden'};
     const id=a.category.image;if(id&&(!d.prepare('SELECT 1 FROM tarot_media WHERE id=?').get(id)||d.prepare('SELECT 1 FROM tarot_media_archive WHERE media_id=?').get(id)))return {error:'invalid'};
    }
    if(creating)config.categories.push(a.category);else config.categories[config.categories.findIndex(x=>x.id===a.id)]=a.category;break;
   }
   case 'catalogCategoryCreate':if(c)return {error:'duplicateCategory'};config.categories.push({id:a.id,...a.copy,image:null,visible:false});break;
   case 'catalogCategoryEdit':if(!c)return {error:'notFound'};Object.assign(c,a.copy);break;
   case 'catalogCategoryPublish':if(!c)return {error:'notFound'};c.visible=a.visible;break;
   case 'catalogCategoryDelete':if(!c)return {error:'notFound'};if(c.visible)return {error:'hideBeforeDelete'};config.categories=config.categories.filter(x=>x.id!==a.id);break;
  }
  const parsed=configSchema.safeParse(config);if(!parsed.success)return {error:'invalid',issues:validationIssues(parsed.error)};
  const result=saveConfig(d,current,a.revision,parsed.data,actor,a.action,'variantId'in a?a.id+'/'+a.variantId:a.id);
  return 'error'in result?result:{ok:true,revision:current.revision+1};
 });
}

export function saveOwnerChanges(revision:number,changes:AdminChange[],actor:AdminActor){
 if(actor.role!=='owner')return {error:'forbidden'};
 const result=transaction(d=>{
  const current=read(d);
  if(revision>current.revision)return {error:'conflict'};
  const applied=applyAdminChanges(current.config,changes,new Set(Object.keys(configSchema.shape)));
  if('error'in applied)return applied;
  const parsed=configSchema.safeParse(applied.config);
  if(!parsed.success)return {error:'invalid',issues:validationIssues(parsed.error).map(i=>{
   const list=(applied.config as unknown as Record<string,unknown>)[String(i.path[0])];
   const row=Array.isArray(list)&&typeof i.path[1]==='number'?list[i.path[1]]:undefined;
   return {...i,path:['config',...i.path],...(row&&typeof row.id==='string'?{recordId:row.id}:{})};
  })};
  return saveConfig(d,current,current.revision,parsed.data,actor,'save','config');
 });
 return 'error'in result?result:getAdmin();
}
export function mutateAdmin(a:AdminAction,actor?:AdminActor){
 if(actor?.role!=='owner'&&a.action==='status'&&(!actor||!actorCanAction(actor,a.action,a.reference,a.status)))return {error:'forbidden'};
 if(a.action==='ownerBulkPreview'||a.action==='ownerBulkApply'||a.action==='staffBulkPreview'||a.action==='staffBulkApply'){
  const scoped=a.action==='staffBulkPreview'||a.action==='staffBulkApply';
  if(!actor||(!scoped&&actor.role!=='owner')||(scoped&&!actorCanBulkOrder(actor,a.target)))return {error:'forbidden'};
  if(!featureFlags().orders)return {error:'featureDisabled'};
  const actorScope=scoped?'staff:'+actor.id:'owner';
  if(a.action==='ownerBulkPreview'||a.action==='staffBulkPreview')return bulkOrderPreview(db(),a,actorScope);
  return transaction(d=>{const preview=bulkOrderPreview(d,a,actorScope);if(preview.token!==a.token||preview.eligible!==a.references.length)return {error:'transition'};
   const now=new Date().toISOString();
   for(const reference of a.references){d.prepare('UPDATE tarot_requests SET status=?,updated_at=? WHERE reference=?').run(a.target,now,reference);d.prepare('INSERT INTO tarot_status_history(reference,status,at) VALUES(?,?,?)').run(reference,a.target,now);reconcileLoyalty(d,reference,now);recordAudit(d,actor,'status:'+a.target,reference)}
   return {updated:a.references.length};
  });
 }
 if(a.action==='ownerCustomerList'||a.action==='staffCustomerList'){
  if(a.action==='ownerCustomerList'?actor?.role!=='owner':!actorCanReadCustomerDirectory(actor))return {error:'forbidden'};
  const flags=featureFlags();if(!flags.customers||(a.action==='staffCustomerList'&&!flags.orders))return {error:'featureDisabled'};
  return customerDirectory(db(),a);
 }
 if(a.action==='staffOrderRead'){
  if(!actor||!actorCanReadOrders(actor)||!featureFlags().orders)return {error:'forbidden'};
  const result=readOwnerOrder(db(),a.reference);if('error'in result)return result;
  const canCustomer=actorCanReadCustomer(actor),canFinance=actorCanReadFinance(actor),canShipping=actorCanCapability(actor,'shipmentRead'),canHistory=canCustomer&&actorCanAction(actor,'orderDetails',a.reference);
  const p=result.record.payload as Record<string,unknown>;
  // Deliberately project operational fields, never forward the unfiltered owner snapshot.
  const payload={needsShipping:p.needsShipping,subtotal:p.subtotal,grossSubtotal:p.grossSubtotal,shipping:p.shipping,total:p.total,discount:p.discount,items:actor.customRole||canCustomer?p.items:undefined,...(canCustomer?{customer:p.customer,address:p.address,delivery:p.delivery}:{}),...(canFinance?{paymentMethod:p.paymentMethod,paymentStatus:p.paymentStatus,paymentVerifiedAt:p.paymentVerifiedAt,refundedAmount:p.refundedAmount}:{}),...(actorCanCapability(actor,'paymentProofRead')?{proofSubmitted:p.proofSubmitted===true}:{})};
  const c=result.customer;
  return {record:{...result.record,payload},...(canShipping?{delivery:result.delivery}:{}),...(canHistory?{customer:{total:c.total,completed:c.completed,cancelled:c.cancelled,...(canShipping?{delivered:c.delivered,returned:c.returned,dispatched:c.dispatched,unrecorded:c.unrecorded,notRequired:c.notRequired}:{}),...(canFinance?{verifiedValue:c.verifiedValue}:{}),history:c.history.map(({reference,createdAt,status,delivery,total})=>({reference,createdAt,status,...(canShipping?{delivery}:{}),...(canFinance?{total}:{})}))}}:{}),...(actorCanCapability(actor,'analyticsAdvancedRead')&&featureFlags().advancedAnalytics?{campaign:result.campaign}:{})};
 }
 if(a.action==='staffOrderList'||a.action==='staffOrderExport'){
  if(!actor||!actorCanReadOrders(actor)||!featureFlags().orders)return {error:'forbidden'};
  const customer=actorCanReadCustomer(actor),finance=actorCanReadFinance(actor),shipping=actorCanCapability(actor,'shipmentRead');
  if((a.payment&&!finance)||(a.delivery&&!shipping)||((a.sort==='valueHigh'||a.sort==='valueLow')&&!finance))return {error:'forbidden'};
  if(a.action==='staffOrderExport'){
   if(!actorCanCapability(actor,'orderExport')||!finance||!shipping)return {error:'forbidden'};
   return exportOwnerOrders(db(),{...a,action:'ownerOrderExport'},customer);
  }
  const listing=listOwnerOrders(db(),{...a,action:'ownerOrderList'},customer);
  const {delivered,returned,value,unknown,...basic}=listing.metrics;
  return {...listing,metrics:{...basic,...(shipping?{delivered,returned}:{}),...(finance?{value,unknown}:{})},rows:listing.rows.map(({name,phone,city,payment,delivery,...row})=>({...row,...(customer?{name,phone,city}:{}),...(finance?{payment}:{}),...(shipping?{delivery}:{})}))};
 }
 if(a.action==='ownerOrderList'||a.action==='ownerOrderRead'||a.action==='ownerOrderExport'){if(actor?.role!=='owner')return {error:'forbidden'};return a.action==='ownerOrderList'?listOwnerOrders(db(),a):a.action==='ownerOrderExport'?exportOwnerOrders(db(),a):readOwnerOrder(db(),a.reference);}
 if(a.action==='refundRead'||a.action==='refundRecord'){if(!actor||!actorCanAction(actor,a.action,a.reference))return {error:'forbidden'};return a.action==='refundRead'?refundView(db(),a.reference):transaction(d=>recordRefund(d,a.reference,a.amount,a.evidence,actor));}
 if(a.action==='shipmentRead'||a.action==='shipmentRecord'){if(!actor||!actorCanAction(actor,a.action,a.reference,a.action==='shipmentRecord'?a.event.status:undefined))return {error:'forbidden'};if(a.action==='shipmentRead'){const d=db();if(!d.prepare("SELECT 1 FROM tarot_requests WHERE reference=? AND kind='order'").get(a.reference))return {error:'notFound'};return {events:shipmentEvents(d,a.reference)};}return transaction(d=>recordShipment(d,a.reference,a.event,actor));}
 if(a.action==='orderDetails')return orderDetails(db(),a.reference);
 if(a.action==='orderNote'||a.action==='customerTag')return transaction(d=>{const row=d.prepare("SELECT phone_hash FROM tarot_requests WHERE reference=? AND kind='order'").get(a.reference);if(!row)return {error:'notFound'};const now=new Date().toISOString();if(a.action==='orderNote'){const count=Number(d.prepare('SELECT count(*) AS n FROM tarot_order_notes WHERE reference=?').get(a.reference)?.n);if(count>=100)return {error:'noteLimit'};d.prepare('INSERT INTO tarot_order_notes(reference,note,at) VALUES(?,?,?)').run(a.reference,a.note,now);}else{d.prepare('INSERT INTO tarot_customer_tags(phone_hash,tag,updated_at) VALUES(?,?,?) ON CONFLICT(phone_hash) DO UPDATE SET tag=excluded.tag,updated_at=excluded.updated_at').run(String(row.phone_hash),a.tag,now);}recordAudit(d,actor,a.action,a.reference);return orderDetails(d,a.reference);});
 if(a.action==='analytics'){
  const flags=featureFlags(),owner=actor?.role==='owner';
  if(!actor||!actorCanCapability(actor,'analyticsOverviewRead'))return {error:'forbidden'};
  const advanced=flags.advancedAnalytics&&actorCanCapability(actor,'analyticsAdvancedRead');
  if(!flags.overview&&!advanced)return {error:'featureDisabled'};
  const data=getAnalytics(a.days);
  if(!owner)data.recent=data.recent.filter(r=>r.kind==='order'?flags.orders&&actorCanReadOrders(actor):flags.bookings&&actorCanCapability(actor,'bookingRead'));
  if(advanced)return data;const {funnel:_,promotions:__,attribution:___,...basic}=data;return basic;
 }
 if(a.action==='read')return getAdmin(a.page??1,a.query??'',a.kind,a);
 const result=transaction(d=>{
 const current=read(d);
 if(a.action==='save'){
  if(actor?.role!=='owner')return {error:'forbidden'};
  return saveConfig(d,current,a.revision,a.config,actor,'save','config');
 }
 const row=d.prepare('SELECT * FROM tarot_requests WHERE reference=?').get(a.reference);if(!row)return {error:'notFound'};
 const record=rowRecord(row);
 if(a.action==='paymentStatus'){
  if(!actor||!actorCanAction(actor,a.action,a.reference,a.status))return {error:'forbidden'};
  if(record.kind!=='order'||record.payload.refundedAmount||record.status==='cancelled'||(a.status==='verified'&&(record.status==='pending'||typeof record.payload.total!=='number')))return {error:'paymentTransition'};
  const now=new Date().toISOString();const payload={...record.payload,paymentStatus:a.status,paymentVerifiedAt:a.status==='verified'?now:null};d.prepare('UPDATE tarot_requests SET payload=?,updated_at=? WHERE reference=?').run(JSON.stringify(payload),now,a.reference);reconcileLoyalty(d,a.reference,now);recordAudit(d,actor,'payment:'+a.status,a.reference);return {ok:true};
 }
 const transitions:Record<string,string[]> = record.kind==='order'?{pending:['confirmed','cancelled'],confirmed:['processing','cancelled'],processing:['shipped','completed','cancelled'],shipped:['completed','cancelled']}:{pending:['confirmed','cancelled'],confirmed:['completed','cancelled']};
 if(record.kind==='order'&&record.payload.needsShipping===false&&a.status==='shipped'||!transitions[record.status]?.includes(a.status)||record.payload.refundedAmount&&a.status!=='cancelled')return {error:'transition'};
 if(a.status==='cancelled'&&record.kind==='order'){
  if(record.payload.paymentStatus==='verified'&&!record.payload.refundedAmount)return {error:'paymentTransition'};
  if(shipmentBlocksCancellation(d,a.reference))return {error:'shipmentReturnRequired'};
  for(const line of record.payload.items as {id:string;variantId?:string;quantity:number;reservedStock?:boolean}[]){if(line.reservedStock===false)continue;const p=current.config.products.find(p=>p.id===line.id);const target=line.variantId?p?.variations?.items.find(v=>v.id===line.variantId):p;if(!target)return {error:'activeOrderProduct'};if(target.stock+line.quantity>100000)return {error:'stockLimit'};target.stock+=line.quantity;}
  write(d,current.revision,current.config);
 }
 const now=new Date().toISOString();d.prepare('UPDATE tarot_requests SET status=?,updated_at=? WHERE reference=?').run(a.status,now,a.reference);
 d.prepare('INSERT INTO tarot_status_history(reference,status,at) VALUES(?,?,?)').run(a.reference,a.status,now);reconcileLoyalty(d,a.reference,now);recordAudit(d,actor,'status:'+a.status,a.reference);return {ok:true};
 });
 return 'error'in result?result:actor?.role==='owner'?getAdmin():{ok:true};
}

function cairoMidnight(date:string){
 // Find first instant in this local calendar day, including midnight DST transitions.
 let lo=Date.parse(date+'T00:00:00Z')-86400000,hi=lo+172800000;
 const fmt=new Intl.DateTimeFormat('en-CA',{timeZone:'Africa/Cairo',year:'numeric',month:'2-digit',day:'2-digit'});
 while(hi-lo>1){const mid=Math.floor((lo+hi)/2);const parts=fmt.formatToParts(mid),get=(key:string)=>parts.find(p=>p.type===key)?.value??'';if(get('year')+'-'+get('month')+'-'+get('day')<date)lo=mid;else hi=mid;}
 return new Date(hi).toISOString();
}
export function getAnalytics(days:AnalyticsDays):LiveAnalytics{
 const d=db(),now=new Date(),today=cairoNow(now).date,mid=Date.parse(today+'T00:00:00Z');
 const dates=Array.from({length:days+1},(_,i)=>new Date(mid+(i-days+1)*86400000).toISOString().slice(0,10));
 const bounds=dates.map(cairoMidnight),from=bounds[0],to=bounds[days];
 const intervals=dates.slice(0,-1).map((date,i)=>({date,start:bounds[i],end:bounds[i+1]}));
 // Read a consistent snapshot across all aggregates, independent of the paginated inbox.
 d.exec('BEGIN');
 try{
 const range='created_at>=? AND created_at<?';
 const amount="CASE WHEN kind='order' THEN CASE WHEN coalesce(json_extract(payload,'$.refundedAmount'),0)>0 THEN 0 ELSE coalesce(json_extract(payload,'$.subtotal'),0) END ELSE coalesce(json_extract(payload,'$.price'),0) END";
 const stats=d.prepare(`SELECT coalesce(sum(kind='order'),0) orders,coalesce(sum(kind='booking'),0) bookings,coalesce(sum(status='pending'),0) pending,coalesce(sum(status IN ('confirmed','processing','shipped')),0) confirmed,coalesce(sum(status='completed'),0) completed,coalesce(sum(status='cancelled'),0) cancelled,coalesce(sum(CASE WHEN kind='order' AND status!='cancelled' THEN ${amount} ELSE 0 END),0) orderValue,coalesce(sum(CASE WHEN kind='booking' AND status!='cancelled' THEN ${amount} ELSE 0 END),0) bookingValue,coalesce(sum(CASE WHEN status='completed' THEN ${amount} ELSE 0 END),0) completedValue,coalesce(sum(kind='order' AND status!='cancelled' AND json_extract(payload,'$.shipping') IS NULL),0) unknownShipping FROM tarot_requests WHERE ${range}`).get(from,to)!;
 const daily=d.prepare(`SELECT json_extract(j.value,'$.date') date,coalesce(sum(r.kind='order'),0) orders,coalesce(sum(r.kind='booking'),0) bookings,coalesce(sum(CASE WHEN r.status!='cancelled' THEN ${amount} ELSE 0 END),0) value FROM json_each(?) j LEFT JOIN tarot_requests r ON r.created_at>=json_extract(j.value,'$.start') AND r.created_at<json_extract(j.value,'$.end') GROUP BY j.key ORDER BY j.key`).all(JSON.stringify(intervals)).map(x=>({date:String(x.date),orders:Number(x.orders),bookings:Number(x.bookings),value:Number(x.value)}));
 const statuses=d.prepare(`SELECT kind,status,count(*) count FROM tarot_requests WHERE ${range} GROUP BY kind,status ORDER BY kind,status`).all(from,to).map(x=>({kind:x.kind as 'order'|'booking',status:x.status as OrderStatus,count:Number(x.count)}));
 const topProducts=d.prepare(`SELECT json_extract(j.value,'$.id')||coalesce(':'||json_extract(j.value,'$.variantId'),'') id,max(json_extract(j.value,'$.name')) name,sum(json_extract(j.value,'$.quantity')) quantity,sum(json_extract(j.value,'$.quantity')*json_extract(j.value,'$.unitPrice')) value FROM tarot_requests r,json_each(r.payload,'$.items') j WHERE r.kind='order' AND r.status!='cancelled' AND coalesce(json_extract(r.payload,'$.refundedAmount'),0)=0 AND r.created_at>=? AND r.created_at<? GROUP BY id ORDER BY quantity DESC,id LIMIT 5`).all(from,to).map(x=>({id:String(x.id),name:JSON.parse(String(x.name)),quantity:Number(x.quantity),value:Number(x.value)}));
 const recent=d.prepare(`SELECT reference,kind,status,created_at FROM tarot_requests WHERE ${range} ORDER BY created_at DESC,reference LIMIT 8`).all(from,to).map(x=>({reference:String(x.reference),kind:x.kind as 'order'|'booking',status:x.status as OrderStatus,createdAt:String(x.created_at)}));
 const products=read(d).config.products,active=products.filter(p=>p.visible),stocked=active.filter(p=>!p.requestOnly);
 const inventory={published:active.length,hidden:products.length-active.length,requestOnly:active.filter(p=>p.requestOnly).length,inStock:stocked.filter(p=>productStock(p)>0).length,lowStock:stocked.filter(p=>productStock(p)>0&&productStock(p)<=5).length,outOfStock:stocked.filter(p=>productStock(p)===0).length};
 const result={funnel:orderFunnel(d,from,to),promotions:promotionPerformance(d,from,to),attribution:attributionReport(d,from,to),days,from:dates[0],to:today,asOf:now.toISOString(),orders:Number(stats.orders),bookings:Number(stats.bookings),pending:Number(stats.pending),confirmed:Number(stats.confirmed),completed:Number(stats.completed),cancelled:Number(stats.cancelled),orderValue:Number(stats.orderValue),bookingValue:Number(stats.bookingValue),completedValue:Number(stats.completedValue),unknownShipping:Number(stats.unknownShipping),daily,statuses,topProducts,inventory,recent};
 d.exec('COMMIT');return result;
 }catch(e){d.exec('ROLLBACK');throw e;}
}

function paymentProofOrder(d:DatabaseSync,reference:string,phone:string){
 if(!/^TE-O-[A-F0-9]{16}$/.test(reference)||!/^\d{8,15}$/.test(normalizePhone(phone)))return null;
 const row=d.prepare("SELECT * FROM tarot_requests WHERE reference=? AND phone_hash=? AND kind='order'").get(reference,hash(normalizePhone(phone)));
 if(!row)return null;const order=rowRecord(row),p=order.payload;
 return order.status!=='cancelled'&&p.paymentStatus!=='verified'&&!p.refundedAmount&&p.paymentProofEnabled===true&&typeof p.total==='number'&&p.total>0&&['instapay','vodafoneCash'].includes(String(p.paymentMethod))?order:null;
}
export function canSubmitPaymentProof(reference:string,phone:string){return !!paymentProofOrder(db(),reference,phone);}
export function storePaymentProof(reference:string,phone:string,bytes:Uint8Array){return transaction(d=>{
 const order=paymentProofOrder(d,reference,phone);if(!order)return false;
 const current=d.prepare('SELECT length(bytes) AS n FROM tarot_payment_proofs WHERE reference=?').get(reference);
 const size=Number(d.prepare('SELECT coalesce(sum(length(bytes)),0) AS n FROM tarot_payment_proofs').get()?.n);
 if(size-Number(current?.n??0)+bytes.byteLength>200*1024*1024)return false;
 const now=new Date().toISOString();d.prepare('INSERT INTO tarot_payment_proofs(reference,bytes,updated_at) VALUES(?,?,?) ON CONFLICT(reference) DO UPDATE SET bytes=excluded.bytes,updated_at=excluded.updated_at').run(reference,bytes,now);
 d.prepare('UPDATE tarot_requests SET payload=?,updated_at=? WHERE reference=?').run(JSON.stringify({...order.payload,proofSubmitted:true,proofUpdatedAt:now}),now,reference);return true;
});}
export function readPaymentProof(reference:string){if(!/^TE-O-[A-F0-9]{16}$/.test(reference))return null;const row=db().prepare('SELECT bytes FROM tarot_payment_proofs WHERE reference=?').get(reference);return row?.bytes instanceof Uint8Array?row.bytes:null;}

