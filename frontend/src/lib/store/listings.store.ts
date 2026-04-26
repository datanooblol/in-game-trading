import { create } from "zustand";
import { persist } from "zustand/middleware";
import { v4 as uuid } from "uuid";
import type {
  Listing, ListingDetail, ListingItem,
  CreateListingInput, UpdateListingInput,
  Transaction, AdhocSaleInput,
} from "@/types";

interface StoredListingItem {
  item_id: string;
  units_offered: number;
  units_remaining: number;
  price_ingame: number | null;
  price_real: number | null;
}

interface ListingStore {
  listings: Listing[];
  listingItems: Record<string, StoredListingItem[]>; // keyed by listing_id
  transactions: Transaction[];

  createListing: (input: CreateListingInput) => ListingDetail;
  updateListing: (listing_id: string, input: UpdateListingInput) => ListingDetail | null;
  duplicateListing: (listing_id: string) => ListingDetail | null;
  deleteListing: (listing_id: string) => void;
  getListingDetail: (listing_id: string) => ListingDetail | null;
  getByToken: (token: string) => ListingDetail | null;
  addTransaction: (tx: Transaction) => void;

  recordSale: (
    listing_id: string,
    lines: Array<{ item_id: string; units_sold: number; currency: "ingame" | "real" | "both" | null }>,
    lotItems: Array<{ lot_id: string; item_id: string; units_remaining: number; created_at: string }>,
    lotLabels: Record<string, string>,
    deductFn: (lot_id: string, item_id: string, units: number) => void
  ) => Transaction[];

  recordAdhocSale: (
    input: AdhocSaleInput,
    lotItems: Array<{ lot_id: string; item_id: string; units_remaining: number; created_at: string }>,
    lotLabels: Record<string, string>,
    itemNames: Record<string, string>,
    deductFn: (lot_id: string, item_id: string, units: number) => void
  ) => Transaction[];
}

function buildDetail(
  listing: Listing,
  storedItems: StoredListingItem[],
  itemMeta: Record<string, { name: string; image_url: string | null }>
): ListingDetail {
  const items: ListingItem[] = storedItems.map((si) => ({
    ...si,
    name: itemMeta[si.item_id]?.name ?? si.item_id,
    image_url: itemMeta[si.item_id]?.image_url ?? null,
  }));
  return { ...listing, items };
}

function fifo(
  item_id: string,
  units_needed: number,
  lotItems: Array<{ lot_id: string; item_id: string; units_remaining: number; created_at: string }>,
  lotLabels: Record<string, string>,
  deductFn: (lot_id: string, item_id: string, units: number) => void
): Array<{ lot_id: string; lot_label: string; units_deducted: number }> {
  const trail: Array<{ lot_id: string; lot_label: string; units_deducted: number }> = [];
  const eligible = [...lotItems.filter((li) => li.item_id === item_id && li.units_remaining > 0)]
    .sort((a, b) => new Date(a.created_at).getTime() - new Date(b.created_at).getTime());

  let remaining = units_needed;
  for (const li of eligible) {
    if (remaining <= 0) break;
    const deduct = Math.min(li.units_remaining, remaining);
    deductFn(li.lot_id, item_id, deduct);
    trail.push({ lot_id: li.lot_id, lot_label: lotLabels[li.lot_id] ?? li.lot_id, units_deducted: deduct });
    remaining -= deduct;
  }
  return trail;
}

export const useListingStore = create<ListingStore>()(
  persist(
    (set, get) => ({
      listings: [],
      listingItems: {},
      transactions: [],

      createListing: (input) => {
        const now = new Date().toISOString();
        const listing: Listing = {
          listing_id: uuid(),
          title: input.title,
          share_token: uuid().replace(/-/g, "").slice(0, 12),
          share_url: "",
          is_active: true,
          type: "standard",
          created_at: now,
          updated_at: now,
        };
        const storedItems: StoredListingItem[] = input.items.map((i) => ({
          item_id: i.item_id,
          units_offered: i.units_offered,
          units_remaining: i.units_offered,
          price_ingame: i.price_ingame ?? null,
          price_real: i.price_real ?? null,
        }));
        set((s) => ({
          listings: [...s.listings, listing],
          listingItems: { ...s.listingItems, [listing.listing_id]: storedItems },
        }));
        return buildDetail(listing, storedItems, {});
      },

      updateListing: (listing_id, input) => {
        let updated: Listing | null = null;
        set((s) => {
          const listings = s.listings.map((l) => {
            if (l.listing_id !== listing_id) return l;
            updated = { ...l, ...input, updated_at: new Date().toISOString() };
            return updated;
          });
          const listingItems = { ...s.listingItems };
          if (input.items) {
            listingItems[listing_id] = input.items.map((i) => ({
              item_id: i.item_id,
              units_offered: i.units_offered,
              units_remaining: i.units_offered,
              price_ingame: i.price_ingame ?? null,
              price_real: i.price_real ?? null,
            }));
          }
          return { listings, listingItems };
        });
        if (!updated) return null;
        return buildDetail(updated, get().listingItems[listing_id] ?? [], {});
      },

      deleteListing: (listing_id) => {
        set((s) => {
          const listingItems = { ...s.listingItems };
          delete listingItems[listing_id];
          return { listings: s.listings.filter((l) => l.listing_id !== listing_id), listingItems };
        });
      },

      duplicateListing: (listing_id) => {
        const source = get().listings.find((l) => l.listing_id === listing_id);
        const sourceItems = get().listingItems[listing_id] ?? [];
        if (!source) return null;
        const now = new Date().toISOString();
        const newListing: Listing = {
          ...source,
          listing_id: uuid(),
          title: `Copy of ${source.title}`,
          share_token: uuid().replace(/-/g, "").slice(0, 12),
          share_url: "",
          is_active: false,
          created_at: now,
          updated_at: now,
        };
        const newItems: StoredListingItem[] = sourceItems.map((si) => ({ ...si }));
        set((s) => ({
          listings: [...s.listings, newListing],
          listingItems: { ...s.listingItems, [newListing.listing_id]: newItems },
        }));
        return buildDetail(newListing, newItems, {});
      },

      getListingDetail: (listing_id) => {
        const listing = get().listings.find((l) => l.listing_id === listing_id);
        if (!listing) return null;
        return buildDetail(listing, get().listingItems[listing_id] ?? [], {});
      },

      getByToken: (token) => {
        const listing = get().listings.find((l) => l.share_token === token);
        if (!listing) return null;
        return buildDetail(listing, get().listingItems[listing.listing_id] ?? [], {});
      },

      addTransaction: (tx) => {
        set((s) => ({ transactions: [...s.transactions, tx] }));
      },

      recordSale: (listing_id, lines, lotItems, lotLabels, deductFn) => {
        const listing = get().listings.find((l) => l.listing_id === listing_id);
        if (!listing) return [];
        const storedItems = get().listingItems[listing_id] ?? [];
        const now = new Date().toISOString();
        const txs: Transaction[] = [];
        const updatedStoredItems = [...storedItems];

        // Group lines by item to deduct inventory once per item total
        const unitsByItem: Record<string, number> = {};
        for (const line of lines) {
          unitsByItem[line.item_id] = (unitsByItem[line.item_id] ?? 0) + line.units_sold;
        }

        // Run FIFO once per item, get trail
        const trailByItem: Record<string, ReturnType<typeof fifo>> = {};
        for (const [item_id, total] of Object.entries(unitsByItem)) {
          trailByItem[item_id] = fifo(item_id, total, lotItems, lotLabels, deductFn);
        }

        // Create one transaction per sale line
        for (const line of lines) {
          const si = updatedStoredItems.find((i) => i.item_id === line.item_id);
          if (!si) continue;
          const price_ingame = line.currency === "ingame" || line.currency === "both" ? si.price_ingame : null;
          const price_real = line.currency === "real" || line.currency === "both" ? si.price_real : null;
          const tx: Transaction = {
            tx_id: uuid(),
            listing_id,
            item_id: line.item_id,
            item_name: line.item_id,
            units_sold: line.units_sold,
            price_ingame,
            price_real,
            total_ingame: price_ingame != null ? price_ingame * line.units_sold : null,
            total_real: price_real != null ? price_real * line.units_sold : null,
            fifo_trail: trailByItem[line.item_id] ?? [],
            source: "listing",
            customer_id: null,
            sold_at: now,
          };
          txs.push(tx);
        }

        // Deduct units_remaining from listing items by total per item
        for (const [item_id, total] of Object.entries(unitsByItem)) {
          const idx = updatedStoredItems.findIndex((i) => i.item_id === item_id);
          if (idx >= 0) {
            updatedStoredItems[idx] = {
              ...updatedStoredItems[idx],
              units_remaining: updatedStoredItems[idx].units_remaining - total,
            };
          }
        }

        set((s) => ({
          transactions: [...s.transactions, ...txs],
          listingItems: { ...s.listingItems, [listing_id]: updatedStoredItems },
        }));
        return txs;
      },

      recordAdhocSale: (input, lotItems, lotLabels, itemNames, deductFn) => {
        const now = new Date().toISOString();
        const listing_id = uuid();
        const adhocListing: Listing = {
          listing_id,
          title: `Adhoc ${new Date().toLocaleDateString()}`,
          share_token: uuid().replace(/-/g, "").slice(0, 12),
          share_url: "",
          is_active: false,
          type: "adhoc",
          created_at: now,
          updated_at: now,
        };

        const txs: Transaction[] = input.items.map(({ item_id, units_sold, price_ingame, price_real }) => {
          const trail = fifo(item_id, units_sold, lotItems, lotLabels, deductFn);
          return {
            tx_id: uuid(),
            listing_id,
            item_id,
            item_name: itemNames[item_id] ?? item_id,
            units_sold,
            price_ingame: price_ingame ?? null,
            price_real: price_real ?? null,
            total_ingame: price_ingame != null ? price_ingame * units_sold : null,
            total_real: price_real != null ? price_real * units_sold : null,
            fifo_trail: trail,
            source: "listing",
            customer_id: null,
            sold_at: now,
          };
        });

        set((s) => ({
          listings: [...s.listings, adhocListing],
          transactions: [...s.transactions, ...txs],
        }));
        return txs;
      },
    }),
    { name: "igt-listings" }
  )
);
