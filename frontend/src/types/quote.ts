export type QuoteStatus = "new" | "contacted" | "proposed" | "agreed" | "completed" | "cancelled";
export type DiscountType = "percentage" | "fixed";

export interface QuoteRequestItem {
  item_id: string;
  item_name: string;
  image_url: string | null;
  units_requested: number;
  price_ingame_at_request: number | null;
  price_real_at_request: number | null;
}

export interface ConfirmationItem {
  item_id: string;
  item_name: string;
  image_url: string | null;
  units_requested: number;
  units_sold: number;
  price_original: number | null;
  // Loyalty discount — applies to all items in the order
  loyalty_discount_type: DiscountType | null;
  loyalty_discount_value: number | null;
  // Item-specific discount — applies only to this item
  item_discount_type: DiscountType | null;
  item_discount_value: number | null;
  price_final: number | null;
  remark: string | null;
}

export interface Confirmation {
  updated_at: string;
  seller_note: string | null;
  closing_remark: string | null;
  cancellation_reason: string | null;
  items: ConfirmationItem[];
  total_real: number | null;
  total_ingame: number | null;
}

export interface QuoteRequest {
  quote_id: string;
  customer_id: string;
  buyer_discord: string;
  buyer_note: string | null;
  buyer_counter_note: string | null;
  status: QuoteStatus;
  items: QuoteRequestItem[];
  confirmation: Confirmation | null;
  created_at: string;
}

export interface CartItem {
  item_id: string;
  units: number;
}
