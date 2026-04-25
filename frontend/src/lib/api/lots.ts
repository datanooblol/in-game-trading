import { useLotStore } from "@/lib/store/lots.store";
import type { CreateLotInput, UpdateLotInput } from "@/types";

const store = () => useLotStore.getState();

export const lotsApi = {
  list: () => Promise.resolve({ items: [...store().lots].sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime()) }),

  get: (lot_id: string) => {
    const lot = store().lots.find((l) => l.lot_id === lot_id);
    if (!lot) return Promise.reject({ error: "NOT_FOUND", message: "Lot not found." });
    const lot_items = store().lotItems.filter((li) => li.lot_id === lot_id);
    return Promise.resolve({ ...lot, lot_items });
  },

  create: (input: CreateLotInput) => {
    const lot = store().createLot(input);
    return Promise.resolve(lot);
  },

  update: (lot_id: string, input: UpdateLotInput) => {
    const lot = store().updateLot(lot_id, input);
    if (!lot) return Promise.reject({ error: "NOT_FOUND", message: "Lot not found." });
    return Promise.resolve(lot);
  },

  delete: (lot_id: string) => {
    const result = store().deleteLot(lot_id);
    if (!result.ok) return Promise.reject({ error: result.error, message: "Cannot delete lot." });
    return Promise.resolve();
  },
};
