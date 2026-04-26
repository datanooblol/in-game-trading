import { create } from "zustand";
import { persist } from "zustand/middleware";
import type { CartItem } from "@/types";

interface CartStore {
  items: CartItem[];
  addItem: (item_id: string, units?: number) => void;
  updateUnits: (item_id: string, units: number) => void;
  removeItem: (item_id: string) => void;
  clear: () => void;
  totalCount: () => number;
}

export const useCartStore = create<CartStore>()(
  persist(
    (set, get) => ({
      items: [],

      addItem: (item_id, units = 1) => {
        const existing = get().items.find((i) => i.item_id === item_id);
        if (existing) {
          set((s) => ({
            items: s.items.map((i) =>
              i.item_id === item_id ? { ...i, units: i.units + units } : i
            ),
          }));
        } else {
          set((s) => ({ items: [...s.items, { item_id, units }] }));
        }
      },

      updateUnits: (item_id, units) => {
        if (units <= 0) {
          set((s) => ({ items: s.items.filter((i) => i.item_id !== item_id) }));
        } else {
          set((s) => ({
            items: s.items.map((i) => (i.item_id === item_id ? { ...i, units } : i)),
          }));
        }
      },

      removeItem: (item_id) =>
        set((s) => ({ items: s.items.filter((i) => i.item_id !== item_id) })),

      clear: () => set({ items: [] }),

      totalCount: () => get().items.reduce((sum, i) => sum + i.units, 0),
    }),
    { name: "igt-cart" }
  )
);
