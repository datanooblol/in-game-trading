"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCartStore } from "@/lib/store/cart.store";
import { useItemStore } from "@/lib/store/items.store";
import { useLotStore } from "@/lib/store/lots.store";
import { useQuoteStore } from "@/lib/store/quotes.store";
import { useCustomerAuthStore } from "@/lib/store/customer-auth.store";
import { Button, Input } from "@/components/atoms";

export default function CartPage() {
  const router = useRouter();
  const session = useCustomerAuthStore((s) => s.session);
  const cartItems = useCartStore((s) => s.items);
  const updateUnits = useCartStore((s) => s.updateUnits);
  const removeItem = useCartStore((s) => s.removeItem);
  const clearCart = useCartStore((s) => s.clear);
  const submitQuote = useQuoteStore((s) => s.submitQuote);
  const allItems = useItemStore((s) => s.items);
  const allLotItems = useLotStore((s) => s.lotItems);

  const [discord, setDiscord] = useState("");
  const [note, setNote] = useState("");
  const [discordError, setDiscordError] = useState<string | null>(null);
  const [submittedQuoteId, setSubmittedQuoteId] = useState<string | null>(null);

  const itemMap = useMemo(() => Object.fromEntries(allItems.map((i) => [i.item_id, i])), [allItems]);
  const stockMap = useMemo(() => {
    const map: Record<string, number> = {};
    for (const li of allLotItems) map[li.item_id] = (map[li.item_id] ?? 0) + li.units_remaining;
    return map;
  }, [allLotItems]);

  const enrichedCart = useMemo(() =>
    cartItems.map((ci) => ({ ...ci, item: itemMap[ci.item_id], stock: stockMap[ci.item_id] ?? 0 })),
    [cartItems, itemMap, stockMap]
  );

  const handleSubmit = () => {
    setDiscordError(null);
    if (!discord.trim()) { setDiscordError("Discord username is required."); return; }
    if (!session) return;

    const quoteItems = enrichedCart.map((ci) => ({
      item_id: ci.item_id,
      item_name: ci.item?.name ?? ci.item_id,
      image_url: ci.item?.image_url ?? null,
      units_requested: ci.units,
      price_ingame_at_request: ci.item?.price_ingame ?? null,
      price_real_at_request: ci.item?.price_real ?? null,
    }));

    const quote = submitQuote(session.customer_id, discord.trim(), note.trim() || null, quoteItems);
    clearCart();
    setSubmittedQuoteId(quote.quote_id);
  };

  // Success screen
  if (submittedQuoteId) {
    return (
      <div className="min-h-screen bg-slate-50">
        <header className="bg-slate-900 px-6 py-4">
          <div className="max-w-5xl mx-auto">
            <Link href="/store" className="flex items-center gap-2">
              <span className="text-white font-bold text-base tracking-tight">IGT</span>
              <span className="text-slate-400 text-xs">marketplace</span>
            </Link>
          </div>
        </header>
        <div className="max-w-md mx-auto px-4 py-16 text-center">
          <div className="w-16 h-16 rounded-full bg-emerald-100 flex items-center justify-center mx-auto mb-4">
            <svg className="w-8 h-8 text-emerald-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
            </svg>
          </div>
          <h1 className="text-xl font-bold text-slate-800 mb-2">Quote request sent!</h1>
          <p className="text-slate-500 text-sm mb-6">
            We'll reach out to you on Discord to finalize the deal.
          </p>
          <div className="flex flex-col gap-3">
            <Button onClick={() => router.push(`/customer/orders/${submittedQuoteId}`)}>
              Track my order
            </Button>
            <Button variant="secondary" onClick={() => router.push("/store")}>
              Back to store
            </Button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50">
      <header className="bg-slate-900 px-6 py-4 sticky top-0 z-40">
        <div className="max-w-5xl mx-auto flex items-center justify-between">
          <Link href="/store" className="flex items-center gap-2">
            <span className="text-white font-bold text-base tracking-tight">IGT</span>
            <span className="text-slate-400 text-xs">marketplace</span>
          </Link>
          <Link href="/store" className="text-slate-400 hover:text-white text-sm transition-colors">
            ← Back to store
          </Link>
        </div>
      </header>

      <div className="max-w-2xl mx-auto px-4 py-8">
        <h1 className="text-xl font-bold text-slate-800 mb-6">Your cart</h1>

        {/* Not logged in prompt */}
        {!session && (
          <div className="bg-amber-50 border border-amber-200 rounded-xl px-5 py-4 mb-6 flex items-center justify-between gap-4">
            <p className="text-sm text-amber-700">Sign in to submit your order and track it later.</p>
            <div className="flex gap-2 shrink-0">
              <Link href="/customer/login">
                <Button size="sm" variant="secondary">Sign in</Button>
              </Link>
              <Link href="/customer/register">
                <Button size="sm">Register</Button>
              </Link>
            </div>
          </div>
        )}

        {cartItems.length === 0 ? (
          <div className="text-center py-16">
            <p className="text-slate-500 font-medium">Your cart is empty</p>
            <Link href="/store" className="text-sky-600 text-sm mt-2 inline-block hover:underline">
              Browse items
            </Link>
          </div>
        ) : (
          <div className="flex flex-col gap-6">
            <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden">
              {enrichedCart.map((ci, idx) => (
                <div key={ci.item_id} className={`flex items-center gap-4 px-5 py-4 ${idx > 0 ? "border-t border-slate-100" : ""}`}>
                  {ci.item?.image_url ? (
                    <img src={ci.item.image_url} alt={ci.item.name} className="w-14 h-14 rounded-xl object-cover border border-slate-200 shrink-0" />
                  ) : (
                    <div className="w-14 h-14 rounded-xl bg-slate-100 border border-slate-200 shrink-0" />
                  )}
                  <div className="flex-1 min-w-0">
                    <p className="font-medium text-slate-800 truncate">{ci.item?.name ?? ci.item_id}</p>
                    <div className="flex gap-3 mt-1">
                      {ci.item?.price_ingame != null && (
                        <span className="text-xs text-sky-600">{ci.item.price_ingame.toLocaleString()} ¥</span>
                      )}
                      {ci.item?.price_real != null && (
                        <span className="text-xs text-emerald-600">{ci.item.price_real.toLocaleString()} ฿</span>
                      )}
                    </div>
                    <p className="text-xs text-slate-400 mt-0.5">{ci.stock} in stock</p>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <button onClick={() => updateUnits(ci.item_id, ci.units - 1)} className="w-7 h-7 rounded-lg border border-slate-200 flex items-center justify-center text-slate-500 hover:bg-slate-50 transition-colors">−</button>
                    <span className="w-8 text-center text-sm font-medium text-slate-700">{ci.units}</span>
                    <button onClick={() => updateUnits(ci.item_id, Math.min(ci.units + 1, ci.stock))} disabled={ci.units >= ci.stock} className="w-7 h-7 rounded-lg border border-slate-200 flex items-center justify-center text-slate-500 hover:bg-slate-50 disabled:opacity-30 transition-colors">+</button>
                    <button onClick={() => removeItem(ci.item_id)} className="ml-1 text-slate-300 hover:text-red-400 transition-colors text-lg leading-none">×</button>
                  </div>
                </div>
              ))}
            </div>

            <div className="bg-white rounded-2xl border border-slate-200 px-6 py-5 flex flex-col gap-4">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-semibold text-slate-700">Contact info</h2>
                {session && <span className="text-xs text-emerald-600 font-medium">✓ Signed in as {session.username}</span>}
              </div>
              <Input
                label="Discord username"
                placeholder="e.g. yourname#1234"
                value={discord}
                onChange={(e) => setDiscord(e.target.value)}
                error={discordError ?? undefined}
              />
              <div className="flex flex-col gap-1">
                <label className="text-sm font-medium text-slate-700">Note (optional)</label>
                <textarea
                  rows={3}
                  placeholder="Any special requests or questions..."
                  className="rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 outline-none focus:border-sky-500 focus:ring-2 focus:ring-sky-100 resize-none"
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                />
              </div>
            </div>

            <Button
              className="w-full justify-center"
              onClick={handleSubmit}
              disabled={!session}
            >
              {session ? "Submit quote request" : "Sign in to submit"}
            </Button>
          </div>
        )}
      </div>
    </div>
  );
}
