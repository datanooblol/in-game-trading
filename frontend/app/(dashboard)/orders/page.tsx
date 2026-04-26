"use client";

import { useMemo } from "react";
import Link from "next/link";
import { useQuoteStore } from "@/lib/store/quotes.store";
import { useCustomersStore } from "@/lib/store/customers.store";
import { Badge } from "@/components/atoms";
import { PageHeader } from "@/components/molecules";
import { getTier, calcCustomerStats } from "@/lib/loyalty";
import type { QuoteStatus } from "@/types";

const STATUS_VARIANT: Record<QuoteStatus, "info" | "warning" | "success" | "danger" | "default"> = {
  new: "info", contacted: "warning", proposed: "warning",
  agreed: "success", completed: "success", cancelled: "danger",
};
const STATUS_LABEL: Record<QuoteStatus, string> = {
  new: "New", contacted: "Contacted", proposed: "Proposed",
  agreed: "Agreed", completed: "Completed", cancelled: "Cancelled",
};

export default function OrdersPage() {
  const quotes = useQuoteStore((s) => s.quotes);
  const findById = useCustomersStore((s) => s.findById);

  const newCount = useMemo(() => quotes.filter((q) => q.status === "new").length, [quotes]);
  const contactedCount = useMemo(() => quotes.filter((q) => q.status === "contacted").length, [quotes]);

  return (
    <>
      <PageHeader title="Orders" description="Incoming quote requests from buyers." />

      <div className="grid grid-cols-3 gap-4 mb-6">
        <div className="bg-white rounded-xl border border-slate-200 px-5 py-4">
          <p className="text-xs text-slate-500 mb-1">New requests</p>
          <p className="text-2xl font-semibold text-sky-600">{newCount}</p>
        </div>
        <div className="bg-white rounded-xl border border-slate-200 px-5 py-4">
          <p className="text-xs text-slate-500 mb-1">Contacted</p>
          <p className="text-2xl font-semibold text-amber-500">{contactedCount}</p>
        </div>
        <div className="bg-white rounded-xl border border-slate-200 px-5 py-4">
          <p className="text-xs text-slate-500 mb-1">Total</p>
          <p className="text-2xl font-semibold text-slate-800">{quotes.length}</p>
        </div>
      </div>

      {quotes.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-24 text-center">
          <div className="w-12 h-12 rounded-full bg-slate-100 flex items-center justify-center mb-4">
            <svg className="w-6 h-6 text-slate-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M20 13V6a2 2 0 00-2-2H6a2 2 0 00-2 2v7m16 0v5a2 2 0 01-2 2H6a2 2 0 01-2-2v-5m16 0h-2.586a1 1 0 00-.707.293l-2.414 2.414a1 1 0 01-.707.293h-3.172a1 1 0 01-.707-.293l-2.414-2.414A1 1 0 006.586 13H4" />
            </svg>
          </div>
          <p className="text-sm font-medium text-slate-600">No orders yet</p>
          <p className="text-sm text-slate-400 mt-1">Quote requests from buyers will appear here.</p>
        </div>
      ) : (
        <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50">
                <th className="text-left px-5 py-3 font-medium text-slate-500">Buyer</th>
                <th className="text-left px-5 py-3 font-medium text-slate-500">Items</th>
                <th className="text-left px-5 py-3 font-medium text-slate-500">Status</th>
                <th className="text-left px-5 py-3 font-medium text-slate-500">Received</th>
                <th className="px-5 py-3" />
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {quotes.map((q) => {
                const customer = findById(q.customer_id);
                const { totalSpent, orderCount } = calcCustomerStats(q.customer_id, quotes);
                const tier = getTier(totalSpent);
                return (
                  <tr key={q.quote_id} className="hover:bg-slate-50 transition-colors">
                    <td className="px-5 py-3.5">
                      <div className="flex items-center gap-2">
                        <p className="font-medium text-slate-800">{customer?.username ?? q.buyer_discord}</p>
                        {tier ? (
                          <span className={`inline-flex items-center gap-1 text-xs font-medium px-2 py-0.5 rounded-full border ${tier.color}`}>
                            {tier.emoji} {tier.name}
                          </span>
                        ) : null}
                      </div>
                      <p className="text-xs text-slate-400 mt-0.5">{orderCount} orders · {totalSpent.toLocaleString()} ฿</p>
                    </td>
                    <td className="px-5 py-3.5">
                      <div className="flex flex-col gap-0.5">
                        {q.items.slice(0, 2).map((item) => (
                          <span key={item.item_id} className="text-xs text-slate-600">
                            {item.item_name} × {item.units_requested}
                          </span>
                        ))}
                        {q.items.length > 2 && (
                          <span className="text-xs text-slate-400">+{q.items.length - 2} more</span>
                        )}
                      </div>
                    </td>
                    <td className="px-5 py-3.5">
                      <Badge variant={STATUS_VARIANT[q.status]}>{STATUS_LABEL[q.status]}</Badge>
                    </td>
                    <td className="px-5 py-3.5 text-slate-400">
                      {new Date(q.created_at).toLocaleDateString()}
                    </td>
                    <td className="px-5 py-3.5">
                      <Link
                        href={`/orders/${q.quote_id}`}
                        className="text-sm text-sky-600 hover:text-sky-700 font-medium transition-colors"
                      >
                        View →
                      </Link>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
}
