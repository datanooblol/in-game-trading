import { create } from "zustand";
import { persist } from "zustand/middleware";
import { v4 as uuid } from "uuid";
import type { Item, CreateItemInput, UpdateItemInput } from "@/types";

interface ItemStore {
  items: Item[];
  createItem: (input: CreateItemInput) => Item;
  updateItem: (item_id: string, input: UpdateItemInput) => Item | null;
  toggleActive: (item_id: string, units_remaining: number) => { ok: boolean; error?: string };
  deleteItem: (item_id: string) => { ok: boolean; error?: string };
}

export const useItemStore = create<ItemStore>()(
  persist(
    (set, get) => ({
      items: [],

      createItem: (input) => {
        const now = new Date().toISOString();
        const item: Item = {
          item_id: uuid(),
          name: input.name,
          description: input.description ?? null,
          image_s3_key: input.image_s3_key ?? null,
          image_url: input.image_url ?? null,
          category_id: input.category_id ?? null,
          price_ingame: null,
          price_real: null,
          ingame_location: null,
          is_active: false,
          total_units: 0,
          total_units_sold: 0,
          total_units_remaining: 0,
          created_at: now,
          updated_at: now,
        };
        set((s) => ({ items: [...s.items, item] }));
        return item;
      },

      updateItem: (item_id, input) => {
        let updated: Item | null = null;
        set((s) => ({
          items: s.items.map((i) => {
            if (i.item_id !== item_id) return i;
            updated = { ...i, ...input, updated_at: new Date().toISOString() };
            return updated;
          }),
        }));
        return updated;
      },

      toggleActive: (item_id, units_remaining) => {
        const item = get().items.find((i) => i.item_id === item_id);
        if (!item) return { ok: false, error: "NOT_FOUND" };

        if (!item.is_active) {
          if (item.price_ingame == null && item.price_real == null)
            return { ok: false, error: "NO_PRICE" };
          if (units_remaining === 0)
            return { ok: false, error: "NO_STOCK" };
        }

        set((s) => ({
          items: s.items.map((i) =>
            i.item_id === item_id
              ? { ...i, is_active: !i.is_active, updated_at: new Date().toISOString() }
              : i
          ),
        }));
        return { ok: true };
      },

      deleteItem: (item_id) => {
        const item = get().items.find((i) => i.item_id === item_id);
        if (!item) return { ok: false, error: "NOT_FOUND" };
        if (item.total_units_remaining > 0) return { ok: false, error: "ITEM_HAS_INVENTORY" };
        set((s) => ({ items: s.items.filter((i) => i.item_id !== item_id) }));
        return { ok: true };
      },
    }),
    { name: "igt-items" }
  )
);
