import { create } from "zustand";
import { persist } from "zustand/middleware";
import { v4 as uuid } from "uuid";
import type { Lot, CreateLotInput, UpdateLotInput, LotItem } from "@/types";

interface LotStore {
  lots: Lot[];
  lotItems: LotItem[];
  createLot: (input: CreateLotInput) => Lot;
  updateLot: (lot_id: string, input: UpdateLotInput) => Lot | null;
  deleteLot: (lot_id: string) => { ok: boolean; error?: string };
  assignItem: (lot_id: string, item_id: string, units: number) => LotItem;
  updateLotItem: (lot_id: string, item_id: string, units: number) => { ok: boolean; error?: string };
  removeLotItem: (lot_id: string, item_id: string) => { ok: boolean; error?: string };
  deductLotItemUnits: (lot_id: string, item_id: string, units: number) => void;
}

export const useLotStore = create<LotStore>()(
  persist(
    (set, get) => ({
      lots: [],
      lotItems: [],

      createLot: (input) => {
        const now = new Date().toISOString();
        const lot: Lot = {
          lot_id: uuid(),
          label: input.label,
          cost: input.cost,
          created_at: now,
          updated_at: now,
        };
        set((s) => ({ lots: [...s.lots, lot] }));
        return lot;
      },

      updateLot: (lot_id, input) => {
        let updated: Lot | null = null;
        set((s) => ({
          lots: s.lots.map((l) => {
            if (l.lot_id !== lot_id) return l;
            updated = { ...l, ...input, updated_at: new Date().toISOString() };
            return updated;
          }),
        }));
        return updated;
      },

      deleteLot: (lot_id) => {
        const hasItems = get().lotItems.some((li) => li.lot_id === lot_id);
        if (hasItems) return { ok: false, error: "LOT_HAS_ITEMS" };
        set((s) => ({ lots: s.lots.filter((l) => l.lot_id !== lot_id) }));
        return { ok: true };
      },

      assignItem: (lot_id, item_id, units) => {
        const existing = get().lotItems.find(
          (li) => li.lot_id === lot_id && li.item_id === item_id
        );
        if (existing) {
          set((s) => ({
            lotItems: s.lotItems.map((li) =>
              li.lot_id === lot_id && li.item_id === item_id
                ? { ...li, units, units_remaining: units - li.units_sold }
                : li
            ),
          }));
          return { ...existing, units, units_remaining: units - existing.units_sold };
        }
        const now = new Date().toISOString();
        const lotItem: LotItem = {
          lot_id,
          item_id,
          units,
          units_sold: 0,
          units_remaining: units,
          created_at: now,
        };
        set((s) => ({ lotItems: [...s.lotItems, lotItem] }));
        return lotItem;
      },

      updateLotItem: (lot_id, item_id, units) => {
        const li = get().lotItems.find(
          (l) => l.lot_id === lot_id && l.item_id === item_id
        );
        if (!li) return { ok: false, error: "NOT_FOUND" };
        if (units < li.units_sold) return { ok: false, error: "UNITS_BELOW_SOLD" };
        set((s) => ({
          lotItems: s.lotItems.map((l) =>
            l.lot_id === lot_id && l.item_id === item_id
              ? { ...l, units, units_remaining: units - l.units_sold }
              : l
          ),
        }));
        return { ok: true };
      },

      removeLotItem: (lot_id, item_id) => {
        const li = get().lotItems.find(
          (l) => l.lot_id === lot_id && l.item_id === item_id
        );
        if (!li) return { ok: false, error: "NOT_FOUND" };
        if (li.units_sold > 0) return { ok: false, error: "HAS_SOLD_UNITS" };
        set((s) => ({
          lotItems: s.lotItems.filter(
            (l) => !(l.lot_id === lot_id && l.item_id === item_id)
          ),
        }));
        return { ok: true };
      },

      deductLotItemUnits: (lot_id, item_id, units) => {
        set((s) => ({
          lotItems: s.lotItems.map((l) =>
            l.lot_id === lot_id && l.item_id === item_id
              ? {
                  ...l,
                  units_sold: l.units_sold + units,
                  units_remaining: l.units_remaining - units,
                }
              : l
          ),
        }));
      },
    }),
    { name: "igt-lots" }
  )
);
