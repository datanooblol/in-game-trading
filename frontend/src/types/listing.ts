export type ListingType = "standard" | "adhoc";

export interface ListingItem {
  item_id: string;
  name: string;
  image_url: string | null;
  units_offered: number;
  units_remaining: number;
  price_ingame: number | null;
  price_real: number | null;
}

export interface Listing {
  listing_id: string;
  title: string;
  share_token: string;
  share_url: string;
  is_active: boolean;
  type: ListingType;
  created_at: string;
  updated_at: string;
}

export interface ListingDetail extends Listing {
  items: ListingItem[];
}

export interface ListingItemInput {
  item_id: string;
  units_offered: number;
  price_ingame?: number | null;
  price_real?: number | null;
}

export interface CreateListingInput {
  title: string;
  items: ListingItemInput[];
}

export interface UpdateListingInput {
  title?: string;
  is_active?: boolean;
  items?: ListingItemInput[];
}

export interface PublicListingItem {
  name: string;
  image_url: string | null;
  description: string | null;
  units_remaining: number;
  price_ingame: number | null;
  price_real: number | null;
}

export interface PublicListing {
  title: string;
  is_active: boolean;
  items: PublicListingItem[];
}
