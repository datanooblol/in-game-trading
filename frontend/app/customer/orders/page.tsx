"use client";

import { useMemo } from "react";
import Link from "next/link";
import { useQuoteStore } from "@/lib/store/quotes.store";
import { useCustomerAuthStore } from "@/lib/store/customer-auth.store";
import { Badge } from "@/components/atoms";
import { getTier, getNextTier, calcCustomerStats } from "@/lib/loyalty";
import type { QuoteStatus } from "@/types";

const statusVariant: Record<QuoteStatus, "info" | "warning" | "success" | "danger" | "default"> = {
  new: "info", contacted: "warning", proposed: "warning",
  agreed: "success", completed: "success", cancelled: "danger",
};
const statusLabel: Record<QuoteStatus, string> = {
  new: "Pending review", contacted: "In discussion", proposed: "Proposal received",
  agreed: "Agreed", completed: "Completed", cancelled: "Cancelled",
};

export default function CustomerOrdersPage() {
  return <CustomerGuarded />;
}

function CustomerGuarded() {
  const session = useCustomerAuthStore((s) => s.session);
  const quotes = useQuoteStore((s) => s.quotes);

  const myQuotes = useMemo(
    () => session ? quotes.filter((q) => q.customer_id === session.customer_id) : [],
    [quotes, session]
  );

  const { totalSpent, orderCount } = useMemo(
    () => session ? calcCustomerStats(session.customer_id, quotes) : { totalSpent: 0, orderCount: 0 },
    [session, quotes]
  );

  const tier = getTier(totalSpent);
  const nextTier = getNextTier(totalSpent);

  if (!session) return null;

  return (
    <div className="flex flex-col gap-6">
      {/* Loyalty card */}
      <div className="bg-slate-900 rounded-2xl px-6 py-6 text-white">
        <div className="flex items-center justify-between mb-4">
          <div>
            <p className="text-slate-400 text-xs font-medium mb-1">Welcome back</p>
            <p className="text-xl font-bold">{session.username}</p>
          </div>
          {tier ? (
            <span className={`inline-flex items-center gap-1.5 text-sm font-semibold px-3 py-1.5 rounded-full border ${tier.color}`}>
              {tier.emoji} {tier.name}
            </span>
          ) : (
            <span className="text-xs text-slate-500 border border-slate-700 rounded-full px-3 py-1.5">No tier yet</span>
          )}
        </div>
        <div className="flex gap-6 mb-4">
          <div>
            <p className="text-slate-400 text-xs">Total spent</p>
            <p className="text-lg font-semibold">{totalSpent.toLocaleString()} ฿</p>
          </div>
          <div>
            <p className="text-slate-400 text-xs">Orders</p>
            <p className="text-lg font-semibold">{orderCount}</p>
          </div>
        </div>
        {nextTier && (
          <div>
            <div className="flex justify-between text-xs text-slate-400 mb-1">
              <span>{tier?.name ?? "Start"}</span>
              <span>{nextTier.tier.emoji} {nextTier.tier.name} in {nextTier.remaining.toLocaleString()} ฿</span>
            </div>
            <div className="h-1.5 bg-slate-700 rounded-full overflow-hidden">
              <div
                className="h-full bg-sky-500 rounded-full transition-all"
                style={{
                  width: `${Math.min(100, ((totalSpent - (tier?.min ?? 0)) / ((nextTier.tier.min) - (tier?.min ?? 0))) * 100)}%`
                }}
              />
            </div>
          </div>
        )}
      </div>

      {/* Orders */}
      <div>
        <h2 className="text-base font-semibold text-slate-800 mb-3">My orders</h2>
        {myQuotes.length === 0 ? (
          <div className="text-center py-12 bg-white rounded-2xl border border-slate-200">
            <p className="text-slate-500 font-medium">No orders yet</p>
            <Link href="/store" className="text-sky-600 text-sm mt-2 inline-block hover:underline">
              Browse the store
            </Link>
          </div>
        ) : (
          <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden">
            {myQuotes.map((q, idx) => (
              <Link
                key={q.quote_id}
                href={`/customer/orders/${q.quote_id}`}
                className={`flex items-center gap-4 px-5 py-4 hover:bg-slate-50 transition-colors ${idx > 0 ? "border-t border-slate-100" : ""}`}
              >
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <p className="text-sm font-medium text-slate-800">
                      {q.items.length} item{q.items.length !== 1 ? "s" : ""}
                    </p>
                    <Badge variant={statusVariant[q.status]}>{statusLabel[q.status]}</Badge>
                  </div>
                  <p className="text-xs text-slate-400 mt-0.5">
                    {q.items.slice(0, 2).map((i) => i.item_name).join(", ")}
                    {q.items.length > 2 ? ` +${q.items.length - 2} more` : ""}
                  </p>
                </div>
                <div className="text-right shrink-0">
                  {q.confirmation?.total_real != null && (
                    <p className="text-sm font-semibold text-emerald-700">{q.confirmation.total_real.toLocaleString()} ฿</p>
                  )}
                  <p className="text-xs text-slate-400">{new Date(q.created_at).toLocaleDateString()}</p>
                </div>
                <svg className="w-4 h-4 text-slate-300 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                </svg>
              </Link>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
