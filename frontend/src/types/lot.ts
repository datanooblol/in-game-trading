export interface Lot {
  lot_id: string;
  label: string;
  cost: number;
  created_at: string;
  updated_at: string;
}

export interface LotItem {
  lot_id: string;
  item_id: string;
  units: number;
  units_sold: number;
  units_remaining: number;
  created_at: string;
}

export interface LotDetail extends Lot {
  lot_items: Array<LotItem & {
    name: string;
    image_url: string | null;
  }>;
}

export interface CreateLotInput {
  label: string;
  cost: number;
}

export interface UpdateLotInput {
  label?: string;
  cost?: number;
}
