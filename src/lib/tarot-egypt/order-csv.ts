import type {OrderRow} from './owner-orders-model';
// Export deliberately omits customer identifiers and addresses. Quote every cell and neutralize formula prefixes.
function cell(value:string|number|null){let text=value==null?'':String(value);if(/^[\s]*[=+\-@]|^[\t\r\n]/.test(text))text="'"+text;return '"'+text.replaceAll('"','""')+'"'}
export function orderCsv(rows:Pick<OrderRow,'reference'|'createdAt'|'status'|'payment'|'delivery'|'items'|'total'>[]){
 return '\uFEFF'+[['Order reference','Created UTC','Status','Payment','Delivery','Items','Total EGP'],...rows.map(r=>[r.reference,r.createdAt,r.status,r.payment,r.delivery,r.items,r.total===null?null:(r.total/100).toFixed(2)])].map(row=>row.map(cell).join(',')).join('\r\n');
}
