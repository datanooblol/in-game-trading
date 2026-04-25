"use client";

import { use, useMemo } from "react";
import { useListingStore } from "@/lib/store/listings.store";
import { useItemStore } from "@/lib/store/items.store";
import { useCategoryStore } from "@/lib/store/categories.store";

export default function SharePage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = use(params);

  const allListings = useListingStore((s) => s.listings);
  const allListingItems = useListingStore((s) => s.listingItems);
  const allItems = useItemStore((s) => s.items);

  const listing = useMemo(
    () => allListings.find((l) => l.share_token === token),
    [allListings, token]
  );
  const storedItems = useMemo(
    () => listing ? (allListingItems[listing.listing_id] ?? []) : [],
    [listing, allListingItems]
  );
  const itemMap = useMemo(
    () => Object.fromEntries(allItems.map((i) => [i.item_id, i])),
    [allItems]
  );

  const categories = useCategoryStore((s) => s.categories);
  const categoryMap = useMemo(
    () => Object.fromEntries(categories.map((c) => [c.category_id, c])),
    [categories]
  );
  const getCategoryLabel = (category_id: string | null | undefined) => {
    if (!category_id) return null;
    const cat = categoryMap[category_id];
    if (!cat) return null;
    if (cat.parent_id) {
      const parent = categoryMap[cat.parent_id];
      return parent ? `${parent.name} / ${cat.name}` : cat.name;
    }
    return cat.name;
  };

  if (!listing || !listing.is_active) {
    return (
      <div className="min-h-screen bg-slate-900 flex items-center justify-center px-4">
        <div className="text-center">
          <p className="text-white font-semibold text-lg">Listing not available</p>
          <p className="text-slate-400 text-sm mt-1">This listing may have been removed or deactivated.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50">
      {/* Header */}
      <div className="bg-slate-900 px-6 py-4">
        <span className="text-white font-bold text-base tracking-tight">IGT</span>
        <span className="text-slate-400 text-xs ml-2">in-game trading</span>
      </div>

      <div className="max-w-2xl mx-auto px-4 py-8">
        <h1 className="text-2xl font-bold text-slate-800 mb-1">{listing.title}</h1>
        <p className="text-sm text-slate-400 mb-8">
          {storedItems.length} item{storedItems.length !== 1 ? "s" : ""} available
        </p>

        <div className="flex flex-col gap-4">
          {storedItems.map((si) => {
            const item = itemMap[si.item_id];
            return (
              <div key={si.item_id} className="bg-white rounded-2xl border border-slate-200 p-5 flex gap-4">
                {item?.image_url ? (
                  <img
                    src={item.image_url}
                    alt={item?.name}
                    className="w-20 h-20 rounded-xl object-cover border border-slate-200 shrink-0"
                  />
                ) : (
                  <div className="w-20 h-20 rounded-xl bg-slate-100 border border-slate-200 flex items-center justify-center shrink-0">
                    <svg className="w-8 h-8 text-slate-300" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
                    </svg>
                  </div>
                )}
                <div className="flex-1 min-w-0">
                  <p className="font-semibold text-slate-800 text-base">{item?.name ?? si.item_id}</p>
                  {getCategoryLabel(item?.category_id) && (
                    <span className="inline-block mt-1 text-xs font-medium bg-slate-100 text-slate-500 rounded-full px-2.5 py-0.5">
                      {getCategoryLabel(item?.category_id)}
                    </span>
                  )}
                  {item?.description && (
                    <p className="text-sm text-slate-400 mt-1">{item.description}</p>
                  )}
                  <div className="flex flex-wrap gap-3 mt-3">
                    {si.price_ingame != null && (
                      <div className="bg-sky-50 rounded-lg px-3 py-1.5">
                        <p className="text-xs text-sky-500 font-medium">In-game</p>
                        <p className="text-sm font-semibold text-sky-700">{si.price_ingame.toLocaleString()}</p>
                      </div>
                    )}
                    {si.price_real != null && (
                      <div className="bg-emerald-50 rounded-lg px-3 py-1.5">
                        <p className="text-xs text-emerald-500 font-medium">Real</p>
                        <p className="text-sm font-semibold text-emerald-700">{si.price_real.toLocaleString()}</p>
                      </div>
                    )}
                    <div className="bg-slate-50 rounded-lg px-3 py-1.5">
                      <p className="text-xs text-slate-400 font-medium">Available</p>
                      <p className="text-sm font-semibold text-slate-600">{si.units_remaining} ea</p>
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
