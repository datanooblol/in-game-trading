"use client";

import Link from "next/link";
import { useCartStore } from "@/lib/store/cart.store";

export default function StoreLayout({ children }: { children: React.ReactNode }) {
  const items = useCartStore((s) => s.items);
  const totalCount = items.reduce((sum, i) => sum + i.units, 0);

  return (
    <div className="min-h-screen bg-slate-50">
      <header className="bg-slate-900 px-6 py-4 sticky top-0 z-40">
        <div className="max-w-5xl mx-auto flex items-center justify-between">
          <Link href="/store" className="flex items-center gap-2">
            <span className="text-white font-bold text-base tracking-tight">IGT</span>
            <span className="text-slate-400 text-xs">marketplace</span>
          </Link>
          <Link href="/cart" className="relative flex items-center gap-2 text-slate-300 hover:text-white transition-colors">
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M3 3h2l.4 2M7 13h10l4-8H5.4M7 13L5.4 5M7 13l-2.293 2.293c-.63.63-.184 1.707.707 1.707H17m0 0a2 2 0 100 4 2 2 0 000-4zm-8 2a2 2 0 11-4 0 2 2 0 014 0z" />
            </svg>
            <span className="text-sm">Cart</span>
            {totalCount > 0 && (
              <span className="absolute -top-2 -right-2 bg-sky-500 text-white text-xs font-bold rounded-full w-5 h-5 flex items-center justify-center">
                {totalCount > 99 ? "99+" : totalCount}
              </span>
            )}
          </Link>
        </div>
      </header>
      <main className="max-w-5xl mx-auto px-4 py-8">{children}</main>
    </div>
  );
}
