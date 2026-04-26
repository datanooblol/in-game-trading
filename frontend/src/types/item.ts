export interface Item {
  item_id: string;
  name: string;
  image_s3_key: string | null;
  image_url: string | null;
  description: string | null;
  category_id: string | null;
  price_ingame: number | null;
  price_real: number | null;
  ingame_location: string | null;
  is_active: boolean;
  total_units: number;
  total_units_sold: number;
  total_units_remaining: number;
  created_at: string;
  updated_at: string;
}

export interface ItemLotBreakdown {
  lot_id: string;
  label: string;
  units: number;
  units_sold: number;
  units_remaining: number;
  lot_created_at: string;
}

export interface ItemDetail extends Item {
  lot_breakdown: ItemLotBreakdown[];
}

export interface CreateItemInput {
  name: string;
  description?: string;
  image_s3_key?: string;
  image_url?: string;
  category_id?: string | null;
}

export interface UpdateItemInput {
  name?: string;
  description?: string;
  image_s3_key?: string;
  image_url?: string;
  category_id?: string | null;
  price_ingame?: number | null;
  price_real?: number | null;
  ingame_location?: string | null;
  is_active?: boolean;
}

export interface AssignItemToLotInput {
  item_id: string;
  units: number;
}
