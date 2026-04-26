"use client";

import { use, useState, useMemo } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { useQuoteStore, ProposalItemInput, calcFinalPrice } from "@/lib/store/quotes.store";
import { useCustomersStore } from "@/lib/store/customers.store";
import { useLotStore } from "@/lib/store/lots.store";
import { useListingStore } from "@/lib/store/listings.store";
import { Badge, Button, Modal, Input } from "@/components/atoms";
import { PageHeader } from "@/components/molecules";
import { getTier, getNextTier, calcCustomerStats } from "@/lib/loyalty";
import type { DiscountType, QuoteStatus } from "@/types";

interface ProposalRow {
  item_id: string;
  item_name: string;
  image_url: string | null;
  units_requested: number;
  units_sold: string;
  price_original: number | null;
  loyalty_discount_type: DiscountType | "";
  loyalty_discount_value: string;
  item_discount_type: DiscountType | "";
  item_discount_value: string;
  remark: string;
}

const STATUS_VARIANT: Record<QuoteStatus, "info" | "warning" | "success" | "danger" | "default"> = {
  new: "info", contacted: "warning", proposed: "warning",
  agreed: "success", completed: "success", cancelled: "danger",
};
const STATUS_LABEL: Record<QuoteStatus, string> = {
  new: "New", contacted: "Contacted", proposed: "Proposed",
  agreed: "Agreed", completed: "Completed", cancelled: "Cancelled",
};

export default function MerchantOrderDetailPage({ params }: { params: Promise<{ quote_id: string }> }) {
  const { quote_id } = use(params);
  const router = useRouter();

  const quotes = useQuoteStore((s) => s.quotes);
  const markContacted = useQuoteStore((s) => s.markContacted);
  const saveProposal = useQuoteStore((s) => s.saveProposal);
  const markAgreed = useQuoteStore((s) => s.markAgreed);
  const completeOrder = useQuoteStore((s) => s.completeOrder);
  const cancelOrder = useQuoteStore((s) => s.cancelOrder);
  const findById = useCustomersStore((s) => s.findById);
  const allLotItems = useLotStore((s) => s.lotItems);
  const allLots = useLotStore((s) => s.lots);
  const deductLotItemUnits = useLotStore((s) => s.deductLotItemUnits);
  const addTransaction = useListingStore((s) => s.addTransaction);

  const quote = useMemo(() => quotes.find((q) => q.quote_id === quote_id), [quotes, quote_id]);
  const customer = useMemo(() => quote ? findById(quote.customer_id) : null, [quote, findById]);
  const { totalSpent, orderCount } = useMemo(
    () => quote ? calcCustomerStats(quote.customer_id, quotes) : { totalSpent: 0, orderCount: 0 },
    [quote, quotes]
  );
  const tier = getTier(totalSpent);
  const nextTier = getNextTier(totalSpent);
  const lotLabels = useMemo(() => Object.fromEntries(allLots.map((l) => [l.lot_id, l.label])), [allLots]);

  const initRows = (q: typeof quote): ProposalRow[] => {
    if (!q) return [];
    // If proposal exists, pre-fill from it
    if (q.confirmation?.items.length) {
      return q.confirmation.items.map((ci) => ({
        item_id: ci.item_id,
        item_name: ci.item_name,
        image_url: ci.image_url,
        units_requested: ci.units_requested,
        units_sold: String(ci.units_sold),
        price_original: ci.price_original,
        loyalty_discount_type: ci.loyalty_discount_type ?? "",
        loyalty_discount_value: ci.loyalty_discount_value != null ? String(ci.loyalty_discount_value) : "",
        item_discount_type: ci.item_discount_type ?? "",
        item_discount_value: ci.item_discount_value != null ? String(ci.item_discount_value) : "",
        remark: ci.remark ?? "",
      }));
    }
    return q.items.map((i) => ({
      item_id: i.item_id,
      item_name: i.item_name,
      image_url: i.image_url,
      units_requested: i.units_requested,
      units_sold: String(i.units_requested),
      price_original: i.price_real_at_request,
      loyalty_discount_type: "",
      loyalty_discount_value: "",
      item_discount_type: "",
      item_discount_value: "",
      remark: "",
    }));
  };

  const [rows, setRows] = useState<ProposalRow[]>(() => initRows(quote));
  const [sellerNote, setSellerNote] = useState(() => quote?.confirmation?.seller_note ?? "");
  const [cancelOpen, setCancelOpen] = useState(false);
  const [cancelReason, setCancelReason] = useState("");
  const [cancelError, setCancelError] = useState<string | null>(null);
  const [completeOpen, setCompleteOpen] = useState(false);
  const [closingRemark, setClosingRemark] = useState("");
  const [completeError, setCompleteError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);

  if (!quote) { router.replace("/orders"); return null; }

  const isEditable = quote.status !== "completed" && quote.status !== "cancelled";
  const canPropose = isEditable;
  const canComplete = quote.status === "proposed" || quote.status === "agreed";

  const updateRow = (idx: number, field: keyof ProposalRow, value: string) => {
    setSaved(false);
    setRows((r) => r.map((row, i) => i === idx ? { ...row, [field]: value } : row));
  };

  const handleSaveProposal = () => {
    const items: ProposalItemInput[] = rows.map((r) => ({
      item_id: r.item_id,
      item_name: r.item_name,
      image_url: r.image_url,
      units_requested: r.units_requested,
      units_sold: Number(r.units_sold) || 0,
      price_original: r.price_original,
      loyalty_discount_type: (r.loyalty_discount_type as DiscountType) || null,
      loyalty_discount_value: r.loyalty_discount_value ? Number(r.loyalty_discount_value) : null,
      item_discount_type: (r.item_discount_type as DiscountType) || null,
      item_discount_value: r.item_discount_value ? Number(r.item_discount_value) : null,
      remark: r.remark || null,
    }));
    saveProposal(quote_id, items, sellerNote || null);
    setSaved(true);
  };

  const handleComplete = () => {
    setCompleteError(null);
    const result = completeOrder(
      quote_id,
      closingRemark || null,
      allLotItems,
      lotLabels,
      deductLotItemUnits,
      addTransaction,
    );
    if (!result.ok) {
      const itemName = result.error?.split(":")?.[1] ?? "an item";
      setCompleteError(`Not enough stock for ${itemName}. Update units and save proposal first.`);
      return;
    }
    setCompleteOpen(false);
  };

  const handleCancel = () => {
    if (!cancelReason.trim()) { setCancelError("Please provide a reason."); return; }
    cancelOrder(quote_id, cancelReason.trim());
    setCancelOpen(false);
  };

  return (
    <>
      <div className="mb-1">
        <Link href="/orders" className="text-sm text-slate-400 hover:text-slate-600 transition-colors">← Orders</Link>
      </div>

      <PageHeader
        title={`Order — ${customer?.username ?? quote.buyer_discord}`}
        description={`Received ${new Date(quote.created_at).toLocaleString()}`}
        action={<Badge variant={STATUS_VARIANT[quote.status]}>{STATUS_LABEL[quote.status]}</Badge>}
      />

      {/* Customer CRM panel */}
      <div className="bg-white rounded-xl border border-slate-200 px-6 py-5 mb-6">
        <div className="flex items-center gap-4">
          <div className="w-12 h-12 rounded-full bg-slate-100 flex items-center justify-center text-lg font-bold text-slate-600 shrink-0">
            {(customer?.username ?? quote.buyer_discord)[0].toUpperCase()}
          </div>
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <p className="font-semibold text-slate-800">{customer?.username ?? quote.buyer_discord}</p>
              {tier ? (
                <span className={`inline-flex items-center gap-1 text-xs font-medium px-2 py-0.5 rounded-full border ${tier.color}`}>
                  {tier.emoji} {tier.name}
                </span>
              ) : <span className="text-xs text-slate-400">No tier yet</span>}
            </div>
            <p className="text-sm text-slate-500 mt-0.5">
              {orderCount} order{orderCount !== 1 ? "s" : ""} completed · {totalSpent.toLocaleString()} ฿ lifetime
            </p>
            {nextTier && (
              <p className="text-xs text-slate-400 mt-0.5">
                {nextTier.remaining.toLocaleString()} ฿ to {nextTier.tier.emoji} {nextTier.tier.name}
              </p>
            )}
          </div>
          <div className="text-right shrink-0">
            <p className="text-xs text-slate-400">Discord</p>
            <p className="text-sm font-medium text-slate-700">{quote.buyer_discord}</p>
          </div>
        </div>
      </div>

      {/* Buyer notes */}
      {(quote.buyer_note || quote.buyer_counter_note) && (
        <div className="flex flex-col gap-2 mb-6">
          {quote.buyer_note && (
            <div className="bg-slate-50 rounded-xl px-5 py-3">
              <p className="text-xs text-slate-500 font-medium mb-1">Buyer note</p>
              <p className="text-sm text-slate-700">{quote.buyer_note}</p>
            </div>
          )}
          {quote.buyer_counter_note && (
            <div className="bg-amber-50 border border-amber-200 rounded-xl px-5 py-3">
              <p className="text-xs text-amber-600 font-medium mb-1">Buyer counter-note</p>
              <p className="text-sm text-amber-800">{quote.buyer_counter_note}</p>
            </div>
          )}
        </div>
      )}

      {/* Proposal form — editable until completed/cancelled */}
      {isEditable && (
        <div className="flex flex-col gap-4 mb-6">
          <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
            <div className="px-5 py-3 border-b border-slate-100 bg-slate-50 flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-slate-700">Price proposal</p>
                <p className="text-xs text-slate-400 mt-0.5">Adjust units and discounts. Save to send proposal to buyer.</p>
              </div>
              {saved && <span className="text-xs text-emerald-600 font-medium">✓ Saved</span>}
            </div>

            <div className="divide-y divide-slate-100">
              {rows.map((row, idx) => {
                const finalPrice = calcFinalPrice(
                  row.price_original,
                  (row.loyalty_discount_type as DiscountType) || null,
                  row.loyalty_discount_value ? Number(row.loyalty_discount_value) : null,
                  (row.item_discount_type as DiscountType) || null,
                  row.item_discount_value ? Number(row.item_discount_value) : null,
                );
                const loyaltyDiscount = row.loyalty_discount_type && row.loyalty_discount_value
                  ? row.loyalty_discount_type === "percentage"
                    ? `${row.loyalty_discount_value}% off`
                    : `${Number(row.loyalty_discount_value).toLocaleString()} ฿ off`
                  : null;
                const itemDiscount = row.item_discount_type && row.item_discount_value
                  ? row.item_discount_type === "percentage"
                    ? `${row.item_discount_value}% off`
                    : `${Number(row.item_discount_value).toLocaleString()} ฿ off`
                  : null;

                return (
                  <div key={row.item_id} className="px-5 py-4 flex flex-col gap-4">
                    {/* Item header */}
                    <div className="flex items-center gap-3">
                      {row.image_url
                        ? <img src={row.image_url} alt={row.item_name} className="w-10 h-10 rounded-lg object-cover border border-slate-200 shrink-0" />
                        : <div className="w-10 h-10 rounded-lg bg-slate-100 shrink-0" />
                      }
                      <div>
                        <p className="font-medium text-slate-800 text-sm">{row.item_name}</p>
                        <p className="text-xs text-slate-400">
                          Requested: {row.units_requested} · Original price: {row.price_original?.toLocaleString() ?? "—"} ฿
                        </p>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      {/* Units */}
                      <div className="flex flex-col gap-1">
                        <label className="text-xs font-medium text-slate-600">Units to sell</label>
                        <input type="number" min={0} max={row.units_requested}
                          className="rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-sky-500 focus:ring-2 focus:ring-sky-100"
                          value={row.units_sold}
                          onChange={(e) => updateRow(idx, "units_sold", e.target.value)}
                        />
                        {Number(row.units_sold) < row.units_requested && (
                          <p className="text-xs text-amber-600">Partial: {row.units_requested - Number(row.units_sold)} unit(s) not fulfilled</p>
                        )}
                      </div>

                      {/* Final price preview */}
                      <div className="flex flex-col gap-1">
                        <label className="text-xs font-medium text-slate-600">Final price / unit</label>
                        <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm font-semibold text-emerald-700 flex items-center justify-between">
                          <span>{finalPrice != null ? `${finalPrice.toLocaleString()} ฿` : "—"}</span>
                          {finalPrice != null && row.price_original != null && finalPrice < row.price_original && (
                            <span className="text-xs text-emerald-500 font-normal">
                              saved {(row.price_original - finalPrice).toLocaleString()} ฿
                            </span>
                          )}
                        </div>
                        {/* Calculation breakdown */}
                        {(loyaltyDiscount || itemDiscount) && row.price_original != null && (
                          <p className="text-xs text-slate-400">
                            {row.price_original.toLocaleString()} ฿
                            {loyaltyDiscount && <span className="text-amber-500"> − loyalty {loyaltyDiscount}</span>}
                            {itemDiscount && <span className="text-sky-500"> − item {itemDiscount}</span>}
                            {" = "}{finalPrice?.toLocaleString()} ฿
                          </p>
                        )}
                      </div>

                      {/* Loyalty discount */}
                      <div className="flex flex-col gap-1">
                        <label className="text-xs font-medium text-slate-600">
                          Loyalty discount
                          <span className="text-slate-400 font-normal ml-1">(applies to all items)</span>
                        </label>
                        <div className="flex gap-2">
                          <select
                            className="rounded-lg border border-slate-300 px-2 py-2 text-sm outline-none focus:border-sky-500 w-24"
                            value={row.loyalty_discount_type}
                            onChange={(e) => updateRow(idx, "loyalty_discount_type", e.target.value)}
                          >
                            <option value="">None</option>
                            <option value="percentage">% off</option>
                            <option value="fixed">฿ off</option>
                          </select>
                          <input type="number" min={0} placeholder="0"
                            className="rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-sky-500 flex-1 disabled:bg-slate-50 disabled:text-slate-400"
                            value={row.loyalty_discount_value}
                            onChange={(e) => updateRow(idx, "loyalty_discount_value", e.target.value)}
                            disabled={!row.loyalty_discount_type}
                          />
                        </div>
                      </div>

                      {/* Item-specific discount */}
                      <div className="flex flex-col gap-1">
                        <label className="text-xs font-medium text-slate-600">
                          Item discount
                          <span className="text-slate-400 font-normal ml-1">(this item only)</span>
                        </label>
                        <div className="flex gap-2">
                          <select
                            className="rounded-lg border border-slate-300 px-2 py-2 text-sm outline-none focus:border-sky-500 w-24"
                            value={row.item_discount_type}
                            onChange={(e) => updateRow(idx, "item_discount_type", e.target.value)}
                          >
                            <option value="">None</option>
                            <option value="percentage">% off</option>
                            <option value="fixed">฿ off</option>
                          </select>
                          <input type="number" min={0} placeholder="0"
                            className="rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-sky-500 flex-1 disabled:bg-slate-50 disabled:text-slate-400"
                            value={row.item_discount_value}
                            onChange={(e) => updateRow(idx, "item_discount_value", e.target.value)}
                            disabled={!row.item_discount_type}
                          />
                        </div>
                      </div>
                    </div>

                    {/* Remark */}
                    <Input
                      label="Remark to buyer (optional)"
                      placeholder="e.g. 1 unit was out of stock, gave you a discount"
                      value={row.remark}
                      onChange={(e) => updateRow(idx, "remark", e.target.value)}
                    />
                  </div>
                );
              })}
            </div>

            {/* Seller note */}
            <div className="px-5 py-4 border-t border-slate-100">
              <label className="text-xs font-medium text-slate-600 block mb-1">
                Message to buyer (optional)
              </label>
              <textarea
                rows={2}
                placeholder="Any message for the buyer..."
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-sky-500 focus:ring-2 focus:ring-sky-100 resize-none"
                value={sellerNote}
                onChange={(e) => { setSellerNote(e.target.value); setSaved(false); }}
              />
            </div>
          </div>

          {/* Action buttons */}
          <div className="flex flex-wrap gap-3">
            {canPropose && (
              <Button onClick={handleSaveProposal} variant="secondary">
                Save proposal
              </Button>
            )}
            {quote.status === "new" && (
              <Button onClick={() => markContacted(quote_id)} variant="secondary">
                Mark contacted
              </Button>
            )}
            {quote.status === "proposed" && (
              <Button onClick={() => markAgreed(quote_id)} variant="secondary">
                Mark agreed
              </Button>
            )}
            {canComplete && (
              <Button onClick={() => { setCompleteError(null); setCompleteOpen(true); }}>
                Complete order
              </Button>
            )}
            <Button variant="danger" onClick={() => { setCancelError(null); setCancelOpen(true); }}>
              Cancel order
            </Button>
          </div>
        </div>
      )}

      {/* Completed summary */}
      {quote.status === "completed" && quote.confirmation && (
        <div className="flex flex-col gap-4">
          <div className="bg-emerald-50 border border-emerald-200 rounded-xl px-5 py-4">
            <p className="text-sm font-medium text-emerald-800">Order completed</p>
            <p className="text-xs text-emerald-600 mt-0.5">{new Date(quote.confirmation.updated_at).toLocaleString()}</p>
            {quote.confirmation.closing_remark && (
              <p className="text-sm text-emerald-700 mt-2">{quote.confirmation.closing_remark}</p>
            )}
          </div>
          <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
            {quote.confirmation.items.map((ci, idx) => (
              <div key={ci.item_id} className={`flex items-center gap-3 px-5 py-4 ${idx > 0 ? "border-t border-slate-100" : ""}`}>
                {ci.image_url ? <img src={ci.image_url} alt={ci.item_name} className="w-10 h-10 rounded-lg object-cover border border-slate-200 shrink-0" /> : <div className="w-10 h-10 rounded-lg bg-slate-100 shrink-0" />}
                <div className="flex-1 min-w-0">
                  <p className="font-medium text-slate-800 text-sm">{ci.item_name}</p>
                  <p className="text-xs text-slate-500">
                    {ci.units_sold} units · {ci.price_original?.toLocaleString()} ฿ → {ci.price_final?.toLocaleString()} ฿
                  </p>
                  {ci.remark && <p className="text-xs text-slate-400 mt-0.5">{ci.remark}</p>}
                </div>
                <p className="text-sm font-semibold text-emerald-700 shrink-0">
                  {ci.price_final != null ? (ci.price_final * ci.units_sold).toLocaleString() : "—"} ฿
                </p>
              </div>
            ))}
            <div className="px-5 py-3 bg-slate-50 border-t border-slate-100 flex justify-between">
              <span className="text-sm font-medium text-slate-700">Total</span>
              <span className="text-sm font-semibold text-emerald-700">{quote.confirmation.total_real?.toLocaleString()} ฿</span>
            </div>
          </div>
        </div>
      )}

      {/* Cancelled */}
      {quote.status === "cancelled" && quote.confirmation?.cancellation_reason && (
        <div className="bg-red-50 border border-red-200 rounded-xl px-5 py-4">
          <p className="text-sm font-medium text-red-800 mb-1">Order cancelled</p>
          <p className="text-sm text-red-700">{quote.confirmation.cancellation_reason}</p>
        </div>
      )}

      {/* Complete order modal */}
      <Modal
        open={completeOpen}
        onClose={() => setCompleteOpen(false)}
        title="Complete order"
        footer={
          <>
            <Button variant="secondary" onClick={() => setCompleteOpen(false)}>Back</Button>
            <Button onClick={handleComplete}>Confirm completion</Button>
          </>
        }
      >
        <div className="flex flex-col gap-3">
          <p className="text-sm text-slate-600">
            This will deduct inventory and record the transaction. This action cannot be undone.
          </p>
          <div className="flex flex-col gap-1">
            <label className="text-sm font-medium text-slate-700">Closing remark (optional)</label>
            <textarea
              rows={2}
              placeholder="e.g. Payment received, items transferred in-game"
              className="rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-sky-500 focus:ring-2 focus:ring-sky-100 resize-none"
              value={closingRemark}
              onChange={(e) => setClosingRemark(e.target.value)}
            />
          </div>
          {completeError && <p className="text-sm text-red-600 bg-red-50 rounded-lg px-3 py-2">{completeError}</p>}
        </div>
      </Modal>

      {/* Cancel modal */}
      <Modal
        open={cancelOpen}
        onClose={() => setCancelOpen(false)}
        title="Cancel order"
        footer={
          <>
            <Button variant="secondary" onClick={() => setCancelOpen(false)}>Back</Button>
            <Button variant="danger" onClick={handleCancel}>Confirm cancellation</Button>
          </>
        }
      >
        <div className="flex flex-col gap-3">
          <p className="text-sm text-slate-600">Provide a reason — the buyer will see this.</p>
          <textarea
            rows={3}
            placeholder="e.g. Item is no longer available"
            className="rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-sky-500 focus:ring-2 focus:ring-sky-100 resize-none"
            value={cancelReason}
            onChange={(e) => setCancelReason(e.target.value)}
          />
          {cancelError && <p className="text-sm text-red-600 bg-red-50 rounded-lg px-3 py-2">{cancelError}</p>}
        </div>
      </Modal>
    </>
  );
}
