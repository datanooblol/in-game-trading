export interface FifoTrailEntry {
  lot_id: string;
  lot_label: string;
  units_deducted: number;
}

export interface Transaction {
  tx_id: string;
  listing_id: string;
  item_id: string;
  item_name: string;
  units_sold: number;
  price_ingame: number | null;
  price_real: number | null;
  total_ingame: number | null;
  total_real: number | null;
  fifo_trail: FifoTrailEntry[];
  source: "listing" | "order";
  customer_id: string | null;
  sold_at: string;
}

// One sale line = one item sold under one currency type
export interface SaleLine {
  item_id: string;
  units_sold: number;
  currency: "ingame" | "real" | "both" | null;
}

export interface RecordSaleItemInput {
  item_id: string;
  units_sold: number;
}

export interface RecordSaleInput {
  items: RecordSaleItemInput[];
}

export interface AdhocSaleItemInput {
  item_id: string;
  units_sold: number;
  price_ingame?: number | null;
  price_real?: number | null;
}

export interface AdhocSaleInput {
  items: AdhocSaleItemInput[];
}
