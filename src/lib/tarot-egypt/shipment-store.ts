import 'server-only';
import type {DatabaseSync} from 'node:sqlite';
import {nextShipmentStatuses,shipmentEventSchema,type ShipmentInput,type ShipmentEvent} from './shipment-model';
import {actorCanCapability,shipmentStatusCapability,type AdminActor} from './staff-model';
import {recordAudit} from './staff-store';

export function ensureShipmentTables(d:DatabaseSync){
 d.exec(`
 CREATE TABLE IF NOT EXISTS tarot_shipment_events(
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  reference TEXT NOT NULL REFERENCES tarot_requests(reference),
  status TEXT NOT NULL CHECK(status IN ('dispatched','delivered','returned')),
  document TEXT NOT NULL,at TEXT NOT NULL,
  UNIQUE(reference,status)
 );
 CREATE INDEX IF NOT EXISTS tarot_shipment_reference ON tarot_shipment_events(reference,id);
 `);
}
export function shipmentEvents(d:DatabaseSync,reference:string):ShipmentEvent[]{
 return d.prepare('SELECT document,at FROM tarot_shipment_events WHERE reference=? ORDER BY id').all(reference).map(row=>({...shipmentEventSchema.parse(JSON.parse(String(row.document))),at:String(row.at)}));
}
export function shipmentBlocksCancellation(d:DatabaseSync,reference:string){
 const last=shipmentEvents(d,reference).at(-1)?.status;return last==='dispatched'||last==='delivered';
}
// Called inside the request transaction. This is evidence recorded by the owner,
// not a courier integration and not a payment, stock or fulfilment mutation.
export function recordShipment(d:DatabaseSync,reference:string,event:ShipmentInput,actor:AdminActor){
 if(!actorCanCapability(actor,shipmentStatusCapability(event.status)))return {error:'forbidden'};
 const row=d.prepare("SELECT status,payload FROM tarot_requests WHERE reference=? AND kind='order'").get(reference);if(!row)return {error:'notFound'};
 if(JSON.parse(String(row.payload)).needsShipping===false)return {error:'shipmentTransition'};
 const events=shipmentEvents(d,reference),existing=events.find(e=>e.status===event.status);
 if(existing){const {at,...stored}=existing;return JSON.stringify(stored)===JSON.stringify(event)?{events}:{error:'shipmentTransition'};}
 if(!['shipped','completed'].includes(String(row.status))||!nextShipmentStatuses(events.at(-1)?.status).includes(event.status))return {error:'shipmentTransition'};
 d.prepare('INSERT INTO tarot_shipment_events(reference,status,document,at) VALUES(?,?,?,?)').run(reference,event.status,JSON.stringify(event),new Date().toISOString());recordAudit(d,actor,'shipment:'+event.status,reference);
 return {events:shipmentEvents(d,reference)};
}
