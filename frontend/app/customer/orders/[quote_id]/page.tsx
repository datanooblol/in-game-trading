"use client";

import { use, useMemo, useState } from "react";
import Link from "next/link";
import { useQuoteStore } from "@/lib/store/quotes.store";
import { useCustomerAuthStore } from "@/lib/store/customer-auth.store";
import { useItemStore } from "@/lib/store/items.store";
import { useLotStore } from "@/lib/store/lots.store";
import { Badge, Button, Input } from "@/components/atoms";
import type { QuoteStatus, QuoteRequestItem } from "@/types";

const STATUS_LABEL: Record<QuoteStatus, string> = {
  new: "Pending review",
  contacted: "In discussion",
  proposed: "Proposal received",
  agreed: "Agreed — awaiting payment",
  completed: "Completed",
  cancelled: "Cancelled",
};

export default function CustomerOrderDetailPage({ params }: { params: Promise<{ quote_id: string }> }) {
  const { quote_id } = use(params);
  const session = useCustomerAuthStore((s) => s.session);
  const quotes = useQuoteStore((s) => s.quotes);
  const buyerUpdateRequest = useQuoteStore((s) => s.buyerUpdateRequest);
  const buyerAddCounterNote = useQuoteStore((s) => s.buyerAddCounterNote);
  const allItems = useItemStore((s) => s.items);
  const allLotItems = useLotStore((s) => s.lotItems);

  const quote = useMemo(() => quotes.find((q) => q.quote_id === quote_id), [quotes, quote_id]);

  const itemMap = useMemo(() => Object.fromEntries(allItems.map((i) => [i.item_id, i])), [allItems]);
  const stockMap = useMemo(() => {
    const map: Record<string, number> = {};
    for (const li of allLotItems) map[li.item_id] = (map[li.item_id] ?? 0) + li.units_remaining;
    return map;
  }, [allLotItems]);

  const [editMode, setEditMode] = useState(false);
  const [editItems, setEditItems] = useState<QuoteRequestItem[]>([]);
  const [editNote, setEditNote] = useState("");
  const [counterNote, setCounterNote] = useState("");
  const [counterSaved, setCounterSaved] = useState(false);

  if (!session || !quote || quote.customer_id !== session.customer_id) {
    return (
      <div className="text-center py-16">
        <p className="text-slate-500 font-medium">Order not found.</p>
        <Link href="/customer/orders" className="text-sky-600 text-sm mt-2 inline-block hover:underline">Back to my orders</Link>
      </div>
    );
  }

  const canEdit = quote.status === "new" || quote.status === "contacted";
  const canCounterNote = quote.status === "proposed" || quote.status === "agreed";
  const isPending = quote.status === "new" || quote.status === "contacted";
  const isProposed = quote.status === "proposed";
  const isAgreed = quote.status === "agreed";
  const isCompleted = quote.status === "completed";
  const isCancelled = quote.status === "cancelled";

  const openEdit = () => {
    setEditItems(quote.items.map((i) => ({ ...i })));
    setEditNote(quote.buyer_note ?? "");
    setEditMode(true);
  };

  const updateEditUnit = (item_id: string, units: number) => {
    setEditItems((prev) => prev.map((i) => i.item_id === item_id ? { ...i, units_requested: Math.max(1, units) } : i));
  };

  const removeEditItem = (item_id: string) => {
    setEditItems((prev) => prev.filter((i) => i.item_id !== item_id));
  };

  const handleSaveEdit = () => {
    if (editItems.length === 0) return;
    buyerUpdateRequest(quote_id, editItems, editNote || null);
    setEditMode(false);
  };

  const handleCounterNote = () => {
    if (!counterNote.trim()) return;
    buyerAddCounterNote(quote_id, counterNote.trim());
    setCounterSaved(true);
    setCounterNote("");
  };

  const statusColor: Record<QuoteStatus, string> = {
    new: "bg-sky-50 border-sky-200 text-sky-800",
    contacted: "bg-amber-50 border-amber-200 text-amber-800",
    proposed: "bg-violet-50 border-violet-200 text-violet-800",
    agreed: "bg-emerald-50 border-emerald-200 text-emerald-800",
    completed: "bg-emerald-50 border-emerald-200 text-emerald-800",
    cancelled: "bg-red-50 border-red-200 text-red-800",
  };

  const statusEmoji: Record<QuoteStatus, string> = {
    new: "⏳", contacted: "💬", proposed: "📋", agreed: "🤝", completed: "✅", cancelled: "❌",
  };

  return (
    <div className="max-w-xl mx-auto flex flex-col gap-6">
      <div className="flex items-center justify-between">
        <Link href="/customer/orders" className="text-sm text-slate-400 hover:text-slate-600 transition-colors">← My orders</Link>
        <span className="text-xs text-slate-400">{new Date(quote.created_at).toLocaleString()}</span>
      </div>

      {/* Status banner */}
      <div className={`rounded-2xl border px-6 py-5 text-center ${statusColor[quote.status]}`}>
        <p className="text-2xl mb-2">{statusEmoji[quote.status]}</p>
        <p className="font-semibold">{STATUS_LABEL[quote.status]}</p>
        {isPending && <p className="text-sm mt-1 opacity-75">We'll reach out on Discord: <span className="font-medium">{quote.buyer_discord}</span></p>}
        {isAgreed && <p className="text-sm mt-1 opacity-75">Please transfer payment and contact seller on Discord: <span className="font-medium">{quote.buyer_discord}</span></p>}
        {isCompleted && quote.confirmation?.closing_remark && <p className="text-sm mt-1 opacity-75">{quote.confirmation.closing_remark}</p>}
        {isCancelled && quote.confirmation?.cancellation_reason && <p className="text-sm mt-1 opacity-75">{quote.confirmation.cancellation_reason}</p>}
      </div>

      {/* Items — edit mode */}
      {editMode ? (
        <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden">
          <div className="px-5 py-3 border-b border-slate-100 bg-slate-50 flex items-center justify-between">
            <p className="text-sm font-medium text-slate-700">Edit request</p>
            <button onClick={() => setEditMode(false)} className="text-xs text-slate-400 hover:text-slate-600">Cancel</button>
          </div>
          <div className="divide-y divide-slate-100">
            {editItems.map((item) => {
              const meta = itemMap[item.item_id];
              const stock = stockMap[item.item_id] ?? 0;
              return (
                <div key={item.item_id} className="flex items-center gap-4 px-5 py-4">
                  {meta?.image_url ? <img src={meta.image_url} alt={item.item_name} className="w-12 h-12 rounded-xl object-cover border border-slate-200 shrink-0" /> : <div className="w-12 h-12 rounded-xl bg-slate-100 shrink-0" />}
                  <div className="flex-1 min-w-0">
                    <p className="font-medium text-slate-800 text-sm">{item.item_name}</p>
                    <p className="text-xs text-slate-400">{stock} in stock</p>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <button onClick={() => updateEditUnit(item.item_id, item.units_requested - 1)} className="w-7 h-7 rounded-lg border border-slate-200 flex items-center justify-center text-slate-500 hover:bg-slate-50">−</button>
                    <span className="w-8 text-center text-sm font-medium">{item.units_requested}</span>
                    <button onClick={() => updateEditUnit(item.item_id, item.units_requested + 1)} disabled={item.units_requested >= stock} className="w-7 h-7 rounded-lg border border-slate-200 flex items-center justify-center text-slate-500 hover:bg-slate-50 disabled:opacity-30">+</button>
                    <button onClick={() => removeEditItem(item.item_id)} className="ml-1 text-slate-300 hover:text-red-400 text-lg leading-none">×</button>
                  </div>
                </div>
              );
            })}
          </div>
          <div className="px-5 py-4 border-t border-slate-100 flex flex-col gap-3">
            <Input
              label="Note (optional)"
              value={editNote}
              onChange={(e) => setEditNote(e.target.value)}
              placeholder="Any special requests..."
            />
            <Button onClick={handleSaveEdit} disabled={editItems.length === 0}>Save changes</Button>
          </div>
        </div>
      ) : (
        /* Items — view mode */
        <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden">
          <div className="px-5 py-3 border-b border-slate-100 bg-slate-50 flex items-center justify-between">
            <p className="text-sm font-medium text-slate-700">
              {isCompleted && quote.confirmation ? "Confirmed items" : "Requested items"}
            </p>
            {canEdit && (
              <button onClick={openEdit} className="text-xs text-sky-600 hover:text-sky-700 font-medium">Edit request</button>
            )}
          </div>

          {isCompleted && quote.confirmation ? (
            <>
              {quote.confirmation.items.map((ci, idx) => (
                <div key={ci.item_id} className={`flex items-center gap-4 px-5 py-4 ${idx > 0 ? "border-t border-slate-100" : ""}`}>
                  {ci.image_url ? <img src={ci.image_url} alt={ci.item_name} className="w-12 h-12 rounded-xl object-cover border border-slate-200 shrink-0" /> : <div className="w-12 h-12 rounded-xl bg-slate-100 shrink-0" />}
                  <div className="flex-1 min-w-0">
                    <p className="font-medium text-slate-800 text-sm">{ci.item_name}</p>
                    <p className="text-xs text-slate-500">× {ci.units_sold} units</p>
                    {ci.remark && <p className="text-xs text-amber-600 mt-0.5">Note: {ci.remark}</p>}
                  </div>
                  <div className="text-right shrink-0">
                    {ci.price_original !== ci.price_final && ci.price_original != null && (
                      <p className="text-xs text-slate-400 line-through">{ci.price_original.toLocaleString()} ฿</p>
                    )}
                    <p className="text-sm font-semibold text-emerald-700">{ci.price_final?.toLocaleString()} ฿</p>
                  </div>
                </div>
              ))}
              <div className="px-5 py-3 bg-slate-50 border-t border-slate-100 flex justify-between">
                <span className="text-sm font-medium text-slate-700">Total</span>
                <span className="text-sm font-semibold text-emerald-700">{quote.confirmation.total_real?.toLocaleString()} ฿</span>
              </div>
            </>
          ) : isProposed && quote.confirmation ? (
            <>
              {quote.confirmation.items.map((ci, idx) => (
                <div key={ci.item_id} className={`flex items-center gap-4 px-5 py-4 ${idx > 0 ? "border-t border-slate-100" : ""}`}>
                  {ci.image_url ? <img src={ci.image_url} alt={ci.item_name} className="w-12 h-12 rounded-xl object-cover border border-slate-200 shrink-0" /> : <div className="w-12 h-12 rounded-xl bg-slate-100 shrink-0" />}
                  <div className="flex-1 min-w-0">
                    <p className="font-medium text-slate-800 text-sm">{ci.item_name}</p>
                    <p className="text-xs text-slate-500">× {ci.units_sold} units</p>
                    {ci.remark && <p className="text-xs text-amber-600 mt-0.5">{ci.remark}</p>}
                  </div>
                  <div className="text-right shrink-0">
                    {ci.price_original !== ci.price_final && ci.price_original != null && (
                      <p className="text-xs text-slate-400 line-through">{ci.price_original.toLocaleString()} ฿</p>
                    )}
                    <p className="text-sm font-semibold text-violet-700">{ci.price_final?.toLocaleString()} ฿</p>
                  </div>
                </div>
              ))}
              <div className="px-5 py-3 bg-slate-50 border-t border-slate-100 flex justify-between">
                <span className="text-sm font-medium text-slate-700">Proposed total</span>
                <span className="text-sm font-semibold text-violet-700">{quote.confirmation.total_real?.toLocaleString()} ฿</span>
              </div>
              {quote.confirmation.seller_note && (
                <div className="px-5 py-3 border-t border-slate-100">
                  <p className="text-xs text-slate-500 font-medium mb-1">Message from seller</p>
                  <p className="text-sm text-slate-700">{quote.confirmation.seller_note}</p>
                </div>
              )}
            </>
          ) : (
            quote.items.map((item, idx) => (
              <div key={item.item_id} className={`flex items-center gap-4 px-5 py-4 ${idx > 0 ? "border-t border-slate-100" : ""}`}>
                {item.image_url ? <img src={item.image_url} alt={item.item_name} className="w-12 h-12 rounded-xl object-cover border border-slate-200 shrink-0" /> : <div className="w-12 h-12 rounded-xl bg-slate-100 shrink-0" />}
                <div className="flex-1 min-w-0">
                  <p className="font-medium text-slate-800 text-sm">{item.item_name}</p>
                  <p className="text-xs text-slate-500">× {item.units_requested} units</p>
                </div>
                <div className="text-right shrink-0">
                  {item.price_real_at_request != null && (
                    <p className="text-sm text-slate-600">{item.price_real_at_request.toLocaleString()} ฿</p>
                  )}
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {/* Counter-note (when proposal received) */}
      {canCounterNote && (
        <div className="bg-white rounded-2xl border border-slate-200 px-5 py-4 flex flex-col gap-3">
          <p className="text-sm font-medium text-slate-700">Send a note to the seller</p>
          <p className="text-xs text-slate-400">Ask for a different price or leave a comment.</p>
          {quote.buyer_counter_note && (
            <div className="bg-amber-50 rounded-lg px-3 py-2">
              <p className="text-xs text-amber-600 font-medium mb-0.5">Your last note</p>
              <p className="text-sm text-amber-800">{quote.buyer_counter_note}</p>
            </div>
          )}
          {counterSaved && <p className="text-xs text-emerald-600">✓ Note sent</p>}
          <textarea
            rows={2}
            placeholder="e.g. Can you do 10% more off?"
            className="rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-sky-500 focus:ring-2 focus:ring-sky-100 resize-none"
            value={counterNote}
            onChange={(e) => { setCounterNote(e.target.value); setCounterSaved(false); }}
          />
          <Button size="sm" variant="secondary" onClick={handleCounterNote} disabled={!counterNote.trim()}>
            Send note
          </Button>
        </div>
      )}

      {/* Buyer note */}
      {quote.buyer_note && !editMode && (
        <div className="bg-slate-50 rounded-xl px-5 py-4">
          <p className="text-xs text-slate-500 font-medium mb-1">Your note</p>
          <p className="text-sm text-slate-700">{quote.buyer_note}</p>
        </div>
      )}
    </div>
  );
}
