import 'server-only';
import type {DatabaseSync} from 'node:sqlite';
import type {OrderStatus} from './live-model';
import type {NotificationFeed} from './customer-notification-model';

export function ensureNotificationTables(d:DatabaseSync){
 d.exec(`
 CREATE TABLE IF NOT EXISTS tarot_customer_notification_reads(
  account_id TEXT PRIMARY KEY REFERENCES tarot_customer_accounts(id) ON DELETE CASCADE,
  through_id INTEGER NOT NULL CHECK(through_id>=0)
 );
 CREATE INDEX IF NOT EXISTS tarot_status_history_reference ON tarot_status_history(reference,id);
 `);
}

// Only events belonging to explicitly linked requests are visible.
const linkedEvents=" FROM tarot_customer_requests l JOIN tarot_status_history h ON h.reference=l.reference JOIN tarot_requests r ON r.reference=l.reference WHERE l.account_id=?";
export function notificationFeed(d:DatabaseSync,accountId:string,page=1):NotificationFeed{
 const cursor=Number(d.prepare('SELECT through_id FROM tarot_customer_notification_reads WHERE account_id=?').get(accountId)?.through_id??0);
 const counts=d.prepare('SELECT count(*) AS total,coalesce(max(h.id),0) AS latest,coalesce(sum(h.id>?),0) AS unread'+linkedEvents).get(cursor,accountId)!;
 const total=Number(counts.total),pages=Math.max(1,Math.ceil(total/20)),current=Math.min(page,pages);
 const items=d.prepare('SELECT h.id,h.reference,h.status,h.at,r.kind'+linkedEvents+' ORDER BY h.id DESC LIMIT 20 OFFSET ?').all(accountId,(current-1)*20).map(row=>({
  id:Number(row.id),reference:String(row.reference),kind:row.kind as 'order'|'booking',status:row.status as OrderStatus,at:String(row.at),unread:Number(row.id)>cursor
 }));
 return {items,page:current,pages,total,unread:Number(counts.unread),latestId:Number(counts.latest)};
}

// An older client cannot accidentally mark a newer event read. The cursor is
// monotonic and the requested boundary must belong to this account.
export function markNotificationsRead(d:DatabaseSync,accountId:string,through:number):boolean{
 if(!d.prepare('SELECT 1'+linkedEvents+' AND h.id=?').get(accountId,through))return false;
 d.prepare('INSERT INTO tarot_customer_notification_reads VALUES(?,?) ON CONFLICT(account_id) DO UPDATE SET through_id=max(through_id,excluded.through_id)').run(accountId,through);
 return true;
}
