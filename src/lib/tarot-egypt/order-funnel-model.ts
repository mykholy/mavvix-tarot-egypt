/** Operational order lifecycle, not a visitor or payment conversion funnel. */
export type OrderFunnel = {
  created: number;
  confirmed: number;
  processing: number;
  completed: number;
  shipped: number;
  cancelled: number;
};
