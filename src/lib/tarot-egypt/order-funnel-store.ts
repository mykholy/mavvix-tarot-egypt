import 'server-only';
import type {DatabaseSync} from 'node:sqlite';
import type {OrderFunnel} from './order-funnel-model';

/** Count each order once within its creation-date cohort. Preserve reached
 * milestones after cancellation; shipment is optional, not a funnel stage.
 * Current state also covers older rows missing historical events. */
export function orderFunnel(d: DatabaseSync, from: string, to: string): OrderFunnel {
  const result = d.prepare(`
    WITH cohort AS (
      SELECT reference, status FROM tarot_requests
      WHERE kind = 'order' AND created_at >= ? AND created_at < ?
    ), milestones AS (
      SELECT c.reference, c.status,
        max(CASE WHEN h.status IN ('confirmed','processing','shipped','completed')
          OR c.status IN ('confirmed','processing','shipped','completed') THEN 1 ELSE 0 END) AS confirmed,
        max(CASE WHEN h.status IN ('processing','shipped','completed')
          OR c.status IN ('processing','shipped','completed') THEN 1 ELSE 0 END) AS processing,
        max(CASE WHEN h.status = 'completed' OR c.status = 'completed' THEN 1 ELSE 0 END) AS completed,
        max(CASE WHEN h.status = 'shipped' OR c.status = 'shipped' THEN 1 ELSE 0 END) AS shipped
      FROM cohort c LEFT JOIN tarot_status_history h ON h.reference = c.reference
      GROUP BY c.reference, c.status
    )
    SELECT count(*) AS created, coalesce(sum(confirmed),0) AS confirmed,
      coalesce(sum(processing),0) AS processing, coalesce(sum(completed),0) AS completed,
      coalesce(sum(shipped),0) AS shipped, coalesce(sum(status = 'cancelled'),0) AS cancelled
    FROM milestones
  `).get(from, to)!;
  return {
    created: Number(result.created),
    confirmed: Number(result.confirmed),
    processing: Number(result.processing),
    completed: Number(result.completed),
    shipped: Number(result.shipped),
    cancelled: Number(result.cancelled),
  };
}
