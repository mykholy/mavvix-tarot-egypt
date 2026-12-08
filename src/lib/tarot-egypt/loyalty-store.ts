import 'server-only';
import type {DatabaseSync} from 'node:sqlite';
import type {LoyaltySettings,LoyaltySummary} from './loyalty-model';
export function ensureLoyaltyTables(d:DatabaseSync){d.exec(`CREATE TABLE IF NOT EXISTS tarot_loyalty_awards(reference TEXT PRIMARY KEY REFERENCES tarot_customer_requests(reference) ON DELETE CASCADE,points INTEGER NOT NULL CHECK(points>=0),active INTEGER NOT NULL CHECK(active IN (0,1)),updated_at TEXT NOT NULL);`);}
export function reconcileLoyalty(d:DatabaseSync,reference:string,now:string){
 const row=d.prepare("SELECT r.status,r.payload FROM tarot_requests r JOIN tarot_customer_requests l ON l.reference=r.reference WHERE r.reference=? AND r.kind='order'").get(reference);if(!row)return;
 const p=JSON.parse(String(row.payload)),points=p.loyaltyPoints;
 if(!Number.isSafeInteger(points)||points<=0)return;
 const earned=row.status==='completed'&&p.paymentStatus==='verified'&&!p.refundedAmount&&typeof p.total==='number';
 if(earned)d.prepare("INSERT INTO tarot_loyalty_awards VALUES(?,?,1,?) ON CONFLICT(reference) DO UPDATE SET active=1,updated_at=excluded.updated_at WHERE active=0").run(reference,points,now);
 else d.prepare("UPDATE tarot_loyalty_awards SET active=0,updated_at=? WHERE reference=? AND active=1").run(now,reference);
}
export function loyaltyBalance(d:DatabaseSync,accountId:string){const earned=Number(d.prepare("SELECT coalesce(sum(a.points),0) n FROM tarot_loyalty_awards a JOIN tarot_customer_requests l ON l.reference=a.reference WHERE l.account_id=? AND a.active=1").get(accountId)?.n);const spent=Number(d.prepare("SELECT coalesce(sum(json_extract(r.payload,'$.redeemedPoints')),0) n FROM tarot_requests r JOIN tarot_customer_requests l ON l.reference=r.reference WHERE l.account_id=? AND r.kind='order' AND r.status!='cancelled' AND coalesce(json_extract(r.payload,'$.refundedAmount'),0)=0").get(accountId)?.n);return {points:earned-spent,spent};}
export function loyaltySummary(d:DatabaseSync,accountId:string,settings?:LoyaltySettings):LoyaltySummary{
 const {points,spent}=loyaltyBalance(d,accountId);
 const pending=Number(d.prepare("SELECT coalesce(sum(json_extract(r.payload,'$.loyaltyPoints')),0) n FROM tarot_requests r JOIN tarot_customer_requests l ON l.reference=r.reference LEFT JOIN tarot_loyalty_awards a ON a.reference=r.reference WHERE l.account_id=? AND r.kind='order' AND r.status!='cancelled' AND coalesce(json_extract(r.payload,'$.refundedAmount'),0)=0 AND coalesce(a.active,0)=0").get(accountId)?.n);
 const awards=d.prepare("SELECT a.reference,a.points,a.active,a.updated_at FROM tarot_loyalty_awards a JOIN tarot_customer_requests l ON l.reference=a.reference WHERE l.account_id=? ORDER BY a.updated_at DESC,a.reference LIMIT 20").all(accountId).map(x=>({reference:String(x.reference),points:Number(x.points),active:!!x.active,at:String(x.updated_at)}));
 return {enabled:!!settings?.enabled,spendPerPoint:settings?.spendPerPoint??10000,points,pending,spent,awards,redemptionEnabled:!!settings?.enabled&&!!settings.redemption?.enabled,valuePerPoint:settings?.redemption?.valuePerPoint??100,maxPercent:settings?.redemption?.maxPercent??10};
}
