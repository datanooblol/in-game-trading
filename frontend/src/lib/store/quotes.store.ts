import { create } from "zustand";
import { persist } from "zustand/middleware";
import { v4 as uuid } from "uuid";
import type {
  QuoteRequest, QuoteRequestItem, QuoteStatus,
  ConfirmationItem, Confirmation, DiscountType,
} from "@/types";

export interface ProposalItemInput {
  item_id: string;
  item_name: string;
  image_url: string | null;
  units_requested: number;
  units_sold: number;
  price_original: number | null;
  loyalty_discount_type: DiscountType | null;
  loyalty_discount_value: number | null;
  item_discount_type: DiscountType | null;
  item_discount_value: number | null;
  remark: string | null;
}

export function calcFinalPrice(
  price_original: number | null,
  loyalty_discount_type: DiscountType | null,
  loyalty_discount_value: number | null,
  item_discount_type: DiscountType | null,
  item_discount_value: number | null,
): number | null {
  if (price_original == null) return null;
  let price = price_original;
  if (loyalty_discount_type && loyalty_discount_value) {
    price = loyalty_discount_type === "percentage"
      ? price * (1 - loyalty_discount_value / 100)
      : price - loyalty_discount_value;
  }
  if (item_discount_type && item_discount_value) {
    price = item_discount_type === "percentage"
      ? price * (1 - item_discount_value / 100)
      : price - item_discount_value;
  }
  return Math.max(0, Math.round(price * 100) / 100);
}

function buildConfirmationItems(inputItems: ProposalItemInput[]): ConfirmationItem[] {
  return inputItems.map((i) => ({
    ...i,
    price_final: calcFinalPrice(
      i.price_original,
      i.loyalty_discount_type,
      i.loyalty_discount_value,
      i.item_discount_type,
      i.item_discount_value,
    ),
  }));
}

function calcTotal(items: ConfirmationItem[]): number {
  return items.reduce((sum, ci) => {
    if (ci.price_final == null) return sum;
    return sum + ci.price_final * ci.units_sold;
  }, 0);
}

interface QuoteStore {
  quotes: QuoteRequest[];

  submitQuote: (
    customer_id: string,
    buyer_discord: string,
    buyer_note: string | null,
    items: QuoteRequestItem[]
  ) => QuoteRequest;

  markContacted: (quote_id: string) => void;

  saveProposal: (
    quote_id: string,
    items: ProposalItemInput[],
    seller_note: string | null,
  ) => void;

  markAgreed: (quote_id: string) => void;

  completeOrder: (
    quote_id: string,
    closing_remark: string | null,
    lotItems: Array<{ lot_id: string; item_id: string; units_remaining: number; created_at: string }>,
    lotLabels: Record<string, string>,
    deductFn: (lot_id: string, item_id: string, units: number) => void,
    addTransaction: (tx: import("@/types").Transaction) => void,
  ) => { ok: boolean; error?: string };

  cancelOrder: (quote_id: string, reason: string) => void;

  buyerUpdateRequest: (
    quote_id: string,
    items: QuoteRequestItem[],
    buyer_note: string | null,
  ) => void;

  buyerAddCounterNote: (quote_id: string, note: string) => void;
}

export const useQuoteStore = create<QuoteStore>()(
  persist(
    (set, get) => ({
      quotes: [],

      submitQuote: (customer_id, buyer_discord, buyer_note, items) => {
        const quote: QuoteRequest = {
          quote_id: uuid(),
          customer_id,
          buyer_discord,
          buyer_note,
          buyer_counter_note: null,
          status: "new",
          items,
          confirmation: null,
          created_at: new Date().toISOString(),
        };
        set((s) => ({ quotes: [quote, ...s.quotes] }));
        return quote;
      },

      markContacted: (quote_id) => {
        set((s) => ({
          quotes: s.quotes.map((q) =>
            q.quote_id === quote_id && q.status === "new"
              ? { ...q, status: "contacted" as QuoteStatus }
              : q
          ),
        }));
      },

      saveProposal: (quote_id, inputItems, seller_note) => {
        const now = new Date().toISOString();
        const items = buildConfirmationItems(inputItems);
        const confirmation: Confirmation = {
          updated_at: now,
          seller_note,
          closing_remark: null,
          cancellation_reason: null,
          items,
          total_real: calcTotal(items),
          total_ingame: null,
        };
        set((s) => ({
          quotes: s.quotes.map((q) =>
            q.quote_id === quote_id
              ? { ...q, status: "proposed" as QuoteStatus, confirmation }
              : q
          ),
        }));
      },

      markAgreed: (quote_id) => {
        set((s) => ({
          quotes: s.quotes.map((q) =>
            q.quote_id === quote_id && q.status === "proposed"
              ? { ...q, status: "agreed" as QuoteStatus }
              : q
          ),
        }));
      },

      completeOrder: (quote_id, closing_remark, lotItems, lotLabels, deductFn, addTransaction) => {
        const now = new Date().toISOString();
        const quote = get().quotes.find((q) => q.quote_id === quote_id);
        if (!quote || !quote.confirmation) return { ok: false, error: "NO_PROPOSAL" };

        const items = quote.confirmation.items;

        // Validate inventory
        for (const ci of items) {
          if (ci.units_sold <= 0) continue;
          const available = lotItems
            .filter((li) => li.item_id === ci.item_id)
            .reduce((sum, li) => sum + li.units_remaining, 0);
          if (available < ci.units_sold) {
            return { ok: false, error: `INSUFFICIENT_STOCK:${ci.item_name}` };
          }
        }

        // FIFO deduction + transactions
        for (const ci of items) {
          if (ci.units_sold <= 0) continue;
          const eligible = [...lotItems.filter((li) => li.item_id === ci.item_id && li.units_remaining > 0)]
            .sort((a, b) => new Date(a.created_at).getTime() - new Date(b.created_at).getTime());

          const trail: Array<{ lot_id: string; lot_label: string; units_deducted: number }> = [];
          let remaining = ci.units_sold;
          for (const li of eligible) {
            if (remaining <= 0) break;
            const deduct = Math.min(li.units_remaining, remaining);
            deductFn(li.lot_id, ci.item_id, deduct);
            trail.push({ lot_id: li.lot_id, lot_label: lotLabels[li.lot_id] ?? li.lot_id, units_deducted: deduct });
            remaining -= deduct;
          }

          addTransaction({
            tx_id: uuid(),
            listing_id: quote_id,
            item_id: ci.item_id,
            item_name: ci.item_name,
            units_sold: ci.units_sold,
            price_ingame: null,
            price_real: ci.price_final,
            total_ingame: null,
            total_real: ci.price_final != null ? ci.price_final * ci.units_sold : null,
            fifo_trail: trail,
            source: "order",
            customer_id: quote.customer_id,
            sold_at: now,
          });
        }

        set((s) => ({
          quotes: s.quotes.map((q) => {
            if (q.quote_id !== quote_id || !q.confirmation) return q;
            return {
              ...q,
              status: "completed" as QuoteStatus,
              confirmation: {
                ...q.confirmation,
                closing_remark,
                updated_at: now,
              },
            };
          }),
        }));

        return { ok: true };
      },

      cancelOrder: (quote_id, reason) => {
        const now = new Date().toISOString();
        set((s) => ({
          quotes: s.quotes.map((q) => {
            if (q.quote_id !== quote_id) return q;
            return {
              ...q,
              status: "cancelled" as QuoteStatus,
              confirmation: {
                updated_at: now,
                seller_note: q.confirmation?.seller_note ?? null,
                closing_remark: null,
                cancellation_reason: reason,
                items: q.confirmation?.items ?? [],
                total_real: q.confirmation?.total_real ?? null,
                total_ingame: null,
              },
            };
          }),
        }));
      },

      buyerUpdateRequest: (quote_id, items, buyer_note) => {
        set((s) => ({
          quotes: s.quotes.map((q) => {
            if (q.quote_id !== quote_id) return q;
            if (q.status !== "new" && q.status !== "contacted") return q;
            return { ...q, items, buyer_note };
          }),
        }));
      },

      buyerAddCounterNote: (quote_id, note) => {
        set((s) => ({
          quotes: s.quotes.map((q) =>
            q.quote_id === quote_id ? { ...q, buyer_counter_note: note } : q
          ),
        }));
      },
    }),
    { name: "igt-quotes" }
  )
);
