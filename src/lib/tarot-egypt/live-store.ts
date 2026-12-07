import 'server-only';
import {DatabaseSync} from 'node:sqlite';
import {mkdirSync,chmodSync,readFileSync} from 'node:fs';
import {dirname,resolve,isAbsolute} from 'node:path';
import {randomBytes,randomUUID,createHash,timingSafeEqual,scryptSync} from 'node:crypto';
import {initialConfig,configSchema,publicConfig,allowedSlots,minutes,cairoNow,type AnalyticsDays,type LiveAnalytics,type LiveConfig,type PublicAction,type AdminAction,type LiveRecord,type OrderStatus} from './live-model';
import {applyEditorialSeed} from './editorial-seed';
import {applyLaunchSeed} from './launch-seed';
import {can,fieldPermission,type Actor,type StaffAccount,type StaffRole,type MediaItem} from './permissions';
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
 d.exec(`PRAGMA journal_mode=WAL; PRAGMA busy_timeout=5000; PRAGMA foreign_keys=ON;
 CREATE TABLE IF NOT EXISTS tarot_config(id INTEGER PRIMARY KEY CHECK(id=1),revision INTEGER NOT NULL,document TEXT NOT NULL);
 CREATE TABLE IF NOT EXISTS tarot_requests(reference TEXT PRIMARY KEY, request_id TEXT UNIQUE NOT NULL, fingerprint TEXT NOT NULL, kind TEXT NOT NULL CHECK(kind IN ('order','booking')), created_at TEXT NOT NULL, updated_at TEXT NOT NULL, status TEXT NOT NULL, phone_hash TEXT NOT NULL, payload TEXT NOT NULL);
 CREATE INDEX IF NOT EXISTS tarot_requests_kind ON tarot_requests(kind,created_at);
 CREATE INDEX IF NOT EXISTS tarot_requests_created ON tarot_requests(created_at);
 CREATE TABLE IF NOT EXISTS tarot_media(id TEXT PRIMARY KEY, bytes BLOB NOT NULL, created_at TEXT NOT NULL);
 CREATE TABLE IF NOT EXISTS tarot_admin_sessions(token_hash TEXT PRIMARY KEY, credential_hash TEXT NOT NULL,expires_at INTEGER NOT NULL);
 CREATE TABLE IF NOT EXISTS tarot_staff(id TEXT PRIMARY KEY,email TEXT NOT NULL UNIQUE,name TEXT NOT NULL,role TEXT NOT NULL CHECK(role IN ('manager','editor','operator','analyst')),password_hash TEXT NOT NULL,enabled INTEGER NOT NULL CHECK(enabled IN (0,1)),created_at TEXT NOT NULL);
 CREATE TABLE IF NOT EXISTS tarot_staff_sessions(token_hash TEXT PRIMARY KEY,staff_id TEXT NOT NULL REFERENCES tarot_staff(id) ON DELETE CASCADE,expires_at INTEGER NOT NULL);
 CREATE TABLE IF NOT EXISTS tarot_media_meta(id TEXT PRIMARY KEY REFERENCES tarot_media(id) ON DELETE CASCADE,name TEXT NOT NULL,alt TEXT NOT NULL DEFAULT '',folder TEXT NOT NULL DEFAULT '');
 CREATE TABLE IF NOT EXISTS tarot_audit(id INTEGER PRIMARY KEY AUTOINCREMENT,actor_id TEXT NOT NULL,action TEXT NOT NULL,target TEXT NOT NULL,at TEXT NOT NULL);
 CREATE TABLE IF NOT EXISTS tarot_seed_history(version TEXT PRIMARY KEY,applied_at TEXT NOT NULL);
 CREATE TABLE IF NOT EXISTS tarot_status_history(id INTEGER PRIMARY KEY AUTOINCREMENT,reference TEXT NOT NULL,status TEXT NOT NULL,at TEXT NOT NULL,FOREIGN KEY(reference) REFERENCES tarot_requests(reference));
 `);
 d.exec('BEGIN IMMEDIATE');
 try{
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
 const manifest=JSON.parse(readFileSync(resolve('public/assets/tarot-egypt/generated/manifest.json'),'utf8')) as Record<string,{sha256:string}>;for(const [name,meta] of Object.entries(manifest))if(d.prepare('SELECT 1 FROM tarot_media WHERE id=?').get(meta.sha256))d.prepare('INSERT OR IGNORE INTO tarot_media_meta(id,name,alt,folder) VALUES(?,?,?,?)').run(meta.sha256,name,'',name.startsWith('TE-')?'Products':name.startsWith('category-')?'Categories':name.startsWith('hero-')?'Hero':'Editorial');
 d.exec('COMMIT');
 }catch(e){d.exec('ROLLBACK');d.close();throw e;}
 instance=d;return d;
}
function transaction<T>(fn:(d:DatabaseSync)=>T){const d=db();d.exec('BEGIN IMMEDIATE');try{const value=fn(d);d.exec('COMMIT');return value;}catch(e){d.exec('ROLLBACK');throw e;}}
function read(d=db()){const row=d.prepare('SELECT revision,document FROM tarot_config WHERE id=1').get()!;return {revision:Number(row.revision),config:configSchema.parse(JSON.parse(String(row.document)))};}
function write(d:DatabaseSync,revision:number,config:LiveConfig){d.prepare('UPDATE tarot_config SET revision=?,document=? WHERE id=1').run(revision+1,JSON.stringify(config));}
function rowRecord(row:Record<string,unknown>):LiveRecord{return {reference:String(row.reference),kind:row.kind as LiveRecord['kind'],status:row.status as OrderStatus,createdAt:String(row.created_at),updatedAt:String(row.updated_at),payload:JSON.parse(String(row.payload))};}
export function getPublic(){return publicConfig(read().config);}
export function getAdmin(actor:Actor,page=1,query='',kind?:'order'|'booking'){
 const d=db(),order=can(actor,'orders'),booking=can(actor,'bookings'),requested=kind??(order&&!booking?'order':booking&&!order?'booking':undefined);
 const allowed=(!order&&!booking)||(kind==='order'&&!order)||(kind==='booking'&&!booking)?' AND 0=1':'';
 const where='WHERE (? IS NULL OR kind=?) AND (? = \'\' OR instr(lower(reference),lower(?))>0 OR instr(lower(payload),lower(?))>0)'+allowed;
 const args=[requested??null,requested??null,query,query,query] as const;
 const total=Number(d.prepare('SELECT count(*) AS n FROM tarot_requests '+where).get(...args)?.n);
 const stats=d.prepare("SELECT count(*) AS total,coalesce(sum(kind='order'),0) AS orders,coalesce(sum(kind='booking'),0) AS bookings,coalesce(sum(status='pending'),0) AS pending FROM tarot_requests").get()!;
 const pages=Math.max(1,Math.ceil(total/50)),current=Math.min(page,pages);
 return {...read(),actor,records:d.prepare('SELECT * FROM tarot_requests '+where+' ORDER BY created_at DESC LIMIT 50 OFFSET ?').all(...args,(current-1)*50).map(rowRecord),page:current,pages,total,stats:{orders:order||can(actor,'analytics')?Number(stats.orders):0,bookings:booking||can(actor,'analytics')?Number(stats.bookings):0,pending:can(actor,'analytics')?Number(stats.pending):0}};
}
const passwordHash=(password:string,salt=randomBytes(16).toString('hex'))=>salt+':'+scryptSync(password,salt,64).toString('hex');
const passwordMatches=(password:string,stored:string)=>equal(passwordHash(password,stored.split(':')[0]),stored);
function audit(d:DatabaseSync,actor:Actor,action:string,target:string){d.prepare('INSERT INTO tarot_audit(actor_id,action,target,at) VALUES(?,?,?,?)').run(actor.id,action,target,new Date().toISOString());}
export function adminActor(token:string|undefined):Actor|null{
 if(!token||! /^[a-f0-9]{64}$/.test(token))return null;const d=db(),s=secret(),key=hash(token);
 if(s&&d.prepare('SELECT 1 FROM tarot_admin_sessions WHERE token_hash=? AND credential_hash=? AND expires_at>?').get(key,hash(s.email+'\0'+s.password),Date.now()))return {id:'owner',email:s.email,name:'Owner',role:'owner'};
 const row=d.prepare('SELECT u.id,u.name,u.email,u.role FROM tarot_staff_sessions s JOIN tarot_staff u ON u.id=s.staff_id WHERE s.token_hash=? AND s.expires_at>? AND u.enabled=1').get(key,Date.now());return row?{id:String(row.id),email:String(row.email),name:String(row.name),role:row.role as StaffRole}:null;
}
export function adminValid(token:string|undefined){return !!adminActor(token);}
export function adminLogin(email:string,password:string){
 const s=secret(),normalized=email.trim().toLowerCase(),owner=!!s&&equal(s.email,normalized)&&equal(s.password,password),d=db();
 const row=owner?undefined:d.prepare('SELECT * FROM tarot_staff WHERE email=? AND enabled=1').get(normalized);
 if(!owner&&!passwordMatches(password,row?String(row.password_hash):'00000000000000000000000000000000:'+'0'.repeat(128)))return null;
 if(!owner&&!row)return null;
 return transaction(d=>{d.prepare('DELETE FROM tarot_admin_sessions WHERE expires_at<=?').run(Date.now());d.prepare('DELETE FROM tarot_staff_sessions WHERE expires_at<=?').run(Date.now());const token=randomBytes(32).toString('hex'),expiry=Date.now()+8*3600000;if(owner&&s)d.prepare('INSERT INTO tarot_admin_sessions VALUES(?,?,?)').run(hash(token),hash(s.email+'\0'+s.password),expiry);else d.prepare('INSERT INTO tarot_staff_sessions VALUES(?,?,?)').run(hash(token),String(row!.id),expiry);return token;});
}
export function adminLogout(token:string|undefined){if(token&&/^[a-f0-9]{64}$/.test(token))transaction(d=>{d.prepare('DELETE FROM tarot_admin_sessions WHERE token_hash=?').run(hash(token));d.prepare('DELETE FROM tarot_staff_sessions WHERE token_hash=?').run(hash(token));});}
function listStaff(d=db()):StaffAccount[]{return d.prepare('SELECT id,email,name,role,enabled,created_at FROM tarot_staff ORDER BY created_at DESC').all().map(x=>({id:String(x.id),email:String(x.email),name:String(x.name),role:x.role as StaffRole,enabled:!!x.enabled,createdAt:String(x.created_at)}));}
function staffSave(actor:Actor,a:Extract<AdminAction,{action:'staffSave'}>){return transaction(d=>{const email=a.email.toLowerCase(),old=a.id?d.prepare('SELECT * FROM tarot_staff WHERE id=?').get(a.id):undefined;if(a.id&&!old)return {error:'notFound'};if(email===secret()?.email||d.prepare('SELECT id FROM tarot_staff WHERE email=? AND id!=?').get(email,a.id??''))return {error:'duplicateEmail'};if(!old&&!a.password)return {error:'passwordRequired'};if(!old&&Number(d.prepare('SELECT count(*) n FROM tarot_staff').get()?.n)>=100)return {error:'capacity'};const id=a.id??randomUUID(),pw=a.password?passwordHash(a.password):String(old!.password_hash);if(old){d.prepare('UPDATE tarot_staff SET email=?,name=?,role=?,enabled=?,password_hash=? WHERE id=?').run(email,a.name,a.role,a.enabled?1:0,pw,id);d.prepare('DELETE FROM tarot_staff_sessions WHERE staff_id=?').run(id);}else d.prepare('INSERT INTO tarot_staff VALUES(?,?,?,?,?,?,?)').run(id,email,a.name,a.role,pw,a.enabled?1:0,new Date().toISOString());audit(d,actor,'staff.save',id);return {staff:listStaff(d)};});}
function reserved(d:DatabaseSync,date:string){return d.prepare("SELECT payload FROM tarot_requests WHERE kind='booking' AND status!='cancelled' AND json_extract(payload,'$.date')=?").all(date).map(x=>{const p=JSON.parse(String(x.payload));return {start:minutes(p.slot),end:minutes(p.slot)+p.duration};});}
function images(c:LiveConfig){return [c.logo,...c.slides.map(x=>x.image),...c.categories.map(x=>x.image),...c.products.map(x=>x.image),...c.services.map(x=>x.image),...c.blocks.map(x=>x.image),...(c.articles??[]).map(x=>x.image),...(c.zodiac??[]).map(x=>x.image)].filter((x):x is string=>!!x);}
export function storeMedia(bytes:Uint8Array,name='Image'){return transaction(d=>{const id=hash(bytes);if(!d.prepare('SELECT 1 FROM tarot_media WHERE id=?').get(id)){const size=Number(d.prepare('SELECT coalesce(sum(length(bytes)),0) AS n FROM tarot_media').get()?.n);if(size+bytes.byteLength>500*1024*1024)return null;d.prepare('INSERT INTO tarot_media VALUES(?,?,?)').run(id,bytes,new Date().toISOString());}d.prepare("INSERT OR IGNORE INTO tarot_media_meta(id,name,alt,folder) VALUES(?,?,'','')").run(id,name.slice(0,120)||'Image');return id;});}
export function readMedia(id:string,admin=false){if(!/^[a-f0-9]{64}$/.test(id)||(!admin&&!images(getPublic()).includes(id)))return null;return db().prepare('SELECT bytes FROM tarot_media WHERE id=?').get(id)?.bytes as Uint8Array|undefined;}
export function mutatePublic(a:PublicAction){
 if(a.action==='track'){const row=db().prepare('SELECT * FROM tarot_requests WHERE reference=? AND phone_hash=?').get(a.reference,hash(a.phone));if(!row)return {error:'notFound'};const x=rowRecord(row);return {receipt:{reference:x.reference,kind:x.kind,status:x.status,createdAt:x.createdAt,updatedAt:x.updatedAt,...(x.kind==='booking'?{date:x.payload.date,slot:x.payload.slot}:{subtotal:x.payload.subtotal,total:x.payload.total,shipping:x.payload.shipping})}};}
 if(a.action==='availability'){const d=db(),c=read(d).config,s=c.services.find(v=>v.id===a.service);return {slots:s?allowedSlots(c,s,a.date,reserved(d,a.date)):[]};}
 return transaction(d=>{
 const fingerprint=hash(JSON.stringify(a));const previous=d.prepare('SELECT * FROM tarot_requests WHERE request_id=?').get(a.id);
 if(previous){if(previous.fingerprint!==fingerprint)return {error:'conflict'};const x=rowRecord(previous);return {receipt:{reference:x.reference,status:x.status,kind:x.kind,createdAt:x.createdAt,...(x.kind==='order'?{subtotal:x.payload.subtotal,total:x.payload.total,shipping:x.payload.shipping,items:x.payload.items}:{date:x.payload.date,slot:x.payload.slot,price:x.payload.price,name:x.payload.name})},config:publicConfig(read(d).config)};}
 const {revision,config:c}=read(d);const now=new Date().toISOString();const kind=a.action==='checkout'?'order':'booking';let payload:Record<string,unknown>;
 if(a.action==='checkout'){
  const lines=[];for(const line of a.items){const p=c.products.find(x=>x.id===line.id&&x.visible);if(!p||p.price===null||(!p.requestOnly&&p.stock<line.quantity))return {error:'stock'};lines.push({id:p.id,name:p.name,quantity:line.quantity,unitPrice:p.price,reservedStock:!p.requestOnly});}
  const subtotal=lines.reduce((s,p)=>s+p.unitPrice*p.quantity,0),shipping=c.shippingEnabled?c.shipping:null;
  payload={customer:a.customer,address:a.address,items:lines,subtotal,shipping,total:shipping===null?null:subtotal+shipping};
  for(const line of lines)if(line.reservedStock)c.products.find(x=>x.id===line.id)!.stock-=line.quantity;
  write(d,revision,c);
 }else{
  const service=c.services.find(s=>s.id===a.service&&s.visible);if(!service||service.price===null||!allowedSlots(c,service,a.date,reserved(d,a.date)).includes(a.slot))return {error:'availability'};
  payload={customer:a.customer,serviceId:service.id,name:service.name,price:service.price,duration:service.duration,date:a.date,slot:a.slot};
 }
 const reference='TE-'+(kind==='order'?'O':'B')+'-'+randomBytes(8).toString('hex').toUpperCase();
 d.prepare('INSERT INTO tarot_requests VALUES(?,?,?,?,?,?,?,?,?)').run(reference,a.id,fingerprint,kind,now,now,'pending',hash(a.customer.phone),JSON.stringify(payload));
 d.prepare('INSERT INTO tarot_status_history(reference,status,at) VALUES(?,?,?)').run(reference,'pending',now);
 return {receipt:{reference,status:'pending',kind,createdAt:now,...(kind==='order'?{subtotal:payload.subtotal,total:payload.total,shipping:payload.shipping,items:payload.items}:{date:payload.date,slot:payload.slot,price:payload.price,name:payload.name})},config:publicConfig(c)};
 });
}
export function mutateAdmin(a:AdminAction,actor:Actor){
 if(a.action==='staffList'||a.action==='staffSave'){if(!can(actor,'team'))return {error:'forbidden'};return a.action==='staffList'?{staff:listStaff()}:staffSave(actor,a);}
 if(a.action==='mediaList'||a.action==='mediaUpdate'||a.action==='mediaDelete'){if(!can(actor,'media'))return {error:'forbidden'};return mediaAction(actor,a);}
 if(a.action==='analytics')return can(actor,'analytics')?getAnalytics(a.days):{error:'forbidden'};
 if(a.action==='read'){if(a.kind&&!can(actor,a.kind==='order'?'orders':'bookings'))return {error:'forbidden'};return getAdmin(actor,a.page??1,a.query??'',a.kind);}
 const result=transaction(d=>{
 const current=read(d);
 if(a.action==='save'){
  if(a.revision!==current.revision)return {error:'conflict'};
  for(const key of new Set([...Object.keys(current.config),...Object.keys(a.config)])){const k=key as keyof LiveConfig;if(JSON.stringify(current.config[k])!==JSON.stringify(a.config[k])&&(!fieldPermission[key]||!can(actor,fieldPermission[key])))return {error:'forbidden'};}
  if(images(a.config).some(id=>!d.prepare('SELECT 1 FROM tarot_media WHERE id=?').get(id)))return {error:'missingImage'};
  // Existing active orders must remain restockable; archived products may be hidden.
  const active=d.prepare("SELECT payload FROM tarot_requests WHERE kind='order' AND status NOT IN ('cancelled','completed')").all();
  if(active.some(row=>JSON.parse(String(row.payload)).items.some((line:{id:string})=>!a.config.products.some(p=>p.id===line.id))))return {error:'activeOrderProduct'};
  write(d,current.revision,a.config);audit(d,actor,'config.save',String(current.revision+1));return {ok:true};
 }
 const row=d.prepare('SELECT * FROM tarot_requests WHERE reference=?').get(a.reference);if(!row)return {error:'notFound'};
 const record=rowRecord(row);
 if(!can(actor,record.kind==='order'?'orders':'bookings'))return {error:'forbidden'};
 if(a.action==='paymentStatus'){if(!can(actor,'payments'))return {error:'forbidden'};if(record.status==='cancelled')return {error:'transition'};record.payload.paymentStatus=a.paid?'paid':'unpaid';d.prepare('UPDATE tarot_requests SET payload=?,updated_at=? WHERE reference=?').run(JSON.stringify(record.payload),new Date().toISOString(),a.reference);audit(d,actor,a.paid?'payment.confirm':'payment.clear',a.reference);return {ok:true};}
 const transitions:Record<string,string[]> = record.kind==='order'?{pending:['confirmed','cancelled'],confirmed:['processing','cancelled'],processing:['shipped','completed','cancelled'],shipped:['completed','cancelled']}:{pending:['confirmed','cancelled'],confirmed:['completed','cancelled']};
 if(!transitions[record.status]?.includes(a.status))return {error:'transition'};
 if(a.status==='cancelled'&&record.kind==='order'){
  for(const line of record.payload.items as {id:string;quantity:number;reservedStock?:boolean}[]){if(line.reservedStock===false)continue;const p=current.config.products.find(p=>p.id===line.id);if(p){if(p.stock+line.quantity>100000)return {error:'stockLimit'};p.stock+=line.quantity;}}
  write(d,current.revision,current.config);
 }
 const now=new Date().toISOString();d.prepare('UPDATE tarot_requests SET status=?,updated_at=? WHERE reference=?').run(a.status,now,a.reference);
 d.prepare('INSERT INTO tarot_status_history(reference,status,at) VALUES(?,?,?)').run(a.reference,a.status,now);audit(d,actor,'request.'+a.status,a.reference);return {ok:true};
 });
 return 'error'in result?result:getAdmin(actor);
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
 const amount="CASE WHEN kind='order' THEN coalesce(json_extract(payload,'$.subtotal'),0) ELSE coalesce(json_extract(payload,'$.price'),0) END";
 const stats=d.prepare(`SELECT coalesce(sum(kind='order'),0) orders,coalesce(sum(kind='booking'),0) bookings,coalesce(sum(status='pending'),0) pending,coalesce(sum(status IN ('confirmed','processing','shipped')),0) confirmed,coalesce(sum(status='completed'),0) completed,coalesce(sum(status='cancelled'),0) cancelled,coalesce(sum(CASE WHEN kind='order' AND status!='cancelled' THEN ${amount} ELSE 0 END),0) orderValue,coalesce(sum(CASE WHEN kind='booking' AND status!='cancelled' THEN ${amount} ELSE 0 END),0) bookingValue,coalesce(sum(CASE WHEN status='completed' THEN ${amount} ELSE 0 END),0) completedValue,coalesce(sum(kind='order' AND status!='cancelled' AND json_extract(payload,'$.shipping') IS NULL),0) unknownShipping FROM tarot_requests WHERE ${range}`).get(from,to)!;
 const daily=d.prepare(`SELECT json_extract(j.value,'$.date') date,coalesce(sum(r.kind='order'),0) orders,coalesce(sum(r.kind='booking'),0) bookings,coalesce(sum(CASE WHEN r.status!='cancelled' THEN ${amount} ELSE 0 END),0) value FROM json_each(?) j LEFT JOIN tarot_requests r ON r.created_at>=json_extract(j.value,'$.start') AND r.created_at<json_extract(j.value,'$.end') GROUP BY j.key ORDER BY j.key`).all(JSON.stringify(intervals)).map(x=>({date:String(x.date),orders:Number(x.orders),bookings:Number(x.bookings),value:Number(x.value)}));
 const statuses=d.prepare(`SELECT kind,status,count(*) count FROM tarot_requests WHERE ${range} GROUP BY kind,status ORDER BY kind,status`).all(from,to).map(x=>({kind:x.kind as 'order'|'booking',status:x.status as OrderStatus,count:Number(x.count)}));
 const topProducts=d.prepare(`SELECT json_extract(j.value,'$.id') id,max(json_extract(j.value,'$.name')) name,sum(json_extract(j.value,'$.quantity')) quantity,sum(json_extract(j.value,'$.quantity')*json_extract(j.value,'$.unitPrice')) value FROM tarot_requests r,json_each(r.payload,'$.items') j WHERE r.kind='order' AND r.status!='cancelled' AND r.created_at>=? AND r.created_at<? GROUP BY id ORDER BY quantity DESC,id LIMIT 5`).all(from,to).map(x=>({id:String(x.id),name:JSON.parse(String(x.name)),quantity:Number(x.quantity),value:Number(x.value)}));
 const recent=d.prepare(`SELECT reference,kind,status,created_at FROM tarot_requests WHERE ${range} ORDER BY created_at DESC,reference LIMIT 8`).all(from,to).map(x=>({reference:String(x.reference),kind:x.kind as 'order'|'booking',status:x.status as OrderStatus,createdAt:String(x.created_at)}));
 const products=read(d).config.products,active=products.filter(p=>p.visible),stocked=active.filter(p=>!p.requestOnly);
 const inventory={published:active.length,hidden:products.length-active.length,requestOnly:active.filter(p=>p.requestOnly).length,inStock:stocked.filter(p=>p.stock>0).length,lowStock:stocked.filter(p=>p.stock>0&&p.stock<=5).length,outOfStock:stocked.filter(p=>p.stock===0).length};
 const result={days,from:dates[0],to:today,asOf:now.toISOString(),orders:Number(stats.orders),bookings:Number(stats.bookings),pending:Number(stats.pending),confirmed:Number(stats.confirmed),completed:Number(stats.completed),cancelled:Number(stats.cancelled),orderValue:Number(stats.orderValue),bookingValue:Number(stats.bookingValue),completedValue:Number(stats.completedValue),unknownShipping:Number(stats.unknownShipping),daily,statuses,topProducts,inventory,recent};
 d.exec('COMMIT');return result;
 }catch(e){d.exec('ROLLBACK');throw e;}
}

function mediaAction(actor:Actor,a:Extract<AdminAction,{action:'mediaList'|'mediaUpdate'|'mediaDelete'}>){
 const d=db();
 if(a.action==='mediaList'){const query=a.query??'',folder=a.folder??'',where="WHERE (?='' OR instr(lower(coalesce(m.name,b.id)),lower(?))>0 OR instr(lower(coalesce(m.alt,'')),lower(?))>0) AND (?='' OR coalesce(m.folder,'')=?)",args=[query,query,query,folder,folder] as const;const total=Number(d.prepare('SELECT count(*) n FROM tarot_media b LEFT JOIN tarot_media_meta m ON b.id=m.id '+where).get(...args)?.n),pages=Math.max(1,Math.ceil(total/24)),page=Math.min(a.page??1,pages),used=new Set(images(read(d).config));const items:MediaItem[]=d.prepare("SELECT b.id,length(b.bytes) bytes,b.created_at,coalesce(m.name,'Image '||substr(b.id,1,8)) name,coalesce(m.alt,'') alt,coalesce(m.folder,'') folder FROM tarot_media b LEFT JOIN tarot_media_meta m ON b.id=m.id "+where+' ORDER BY b.created_at DESC,b.id LIMIT 24 OFFSET ?').all(...args,(page-1)*24).map(x=>({id:String(x.id),name:String(x.name),alt:String(x.alt),folder:String(x.folder),bytes:Number(x.bytes),createdAt:String(x.created_at),used:used.has(String(x.id))}));return {items,total,pages,page,folders:d.prepare("SELECT DISTINCT folder FROM tarot_media_meta WHERE folder!='' ORDER BY folder").all().map(x=>String(x.folder))};}
 return transaction(d=>{if(!d.prepare('SELECT 1 FROM tarot_media WHERE id=?').get(a.id))return {error:'notFound'};if(a.action==='mediaDelete'){if(images(read(d).config).includes(a.id))return {error:'mediaInUse'};d.prepare('DELETE FROM tarot_media WHERE id=?').run(a.id);audit(d,actor,'media.delete',a.id);}else{d.prepare('INSERT INTO tarot_media_meta VALUES(?,?,?,?) ON CONFLICT(id) DO UPDATE SET name=excluded.name,alt=excluded.alt,folder=excluded.folder').run(a.id,a.name,a.alt,a.folder);audit(d,actor,'media.update',a.id);}return {ok:true};});
}
