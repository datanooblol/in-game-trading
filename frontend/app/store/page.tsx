"use client";

import { useMemo, useState } from "react";
import { useItemStore } from "@/lib/store/items.store";
import { useLotStore } from "@/lib/store/lots.store";
import { useCategoryStore } from "@/lib/store/categories.store";
import { useCartStore } from "@/lib/store/cart.store";
import { Badge } from "@/components/atoms";

type ViewMode = "card" | "list";

export default function StorePage() {
  const allItems = useItemStore((s) => s.items);
  const allLotItems = useLotStore((s) => s.lotItems);
  const categories = useCategoryStore((s) => s.categories);
  const cartItems = useCartStore((s) => s.items);
  const addItem = useCartStore((s) => s.addItem);

  const [search, setSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("");
  const [minReal, setMinReal] = useState("");
  const [maxReal, setMaxReal] = useState("");
  const [view, setView] = useState<ViewMode>("card");
  const [added, setAdded] = useState<Record<string, boolean>>({});

  const categoryMap = useMemo(
    () => Object.fromEntries(categories.map((c) => [c.category_id, c])),
    [categories]
  );
  const topLevelCategories = useMemo(
    () => categories.filter((c) => c.parent_id === null),
    [categories]
  );
  const getCategoryLabel = (category_id: string | null) => {
    if (!category_id) return null;
    const cat = categoryMap[category_id];
    if (!cat) return null;
    if (cat.parent_id) {
      const parent = categoryMap[cat.parent_id];
      return parent ? `${parent.name} / ${cat.name}` : cat.name;
    }
    return cat.name;
  };

  const catalog = useMemo(() => {
    return allItems
      .filter((item) => item.is_active)
      .map((item) => {
        const lots = allLotItems.filter((li) => li.item_id === item.item_id);
        const units_remaining = lots.reduce((sum, li) => sum + li.units_remaining, 0);
        return { ...item, units_remaining };
      })
      .filter((item) => item.units_remaining > 0);
  }, [allItems, allLotItems]);

  const filtered = useMemo(() => {
    return catalog.filter((item) => {
      if (search && !item.name.toLowerCase().includes(search.toLowerCase())) return false;
      if (categoryFilter) {
        if (!item.category_id) return false;
        const cat = categoryMap[item.category_id];
        if (!cat) return false;
        if (item.category_id !== categoryFilter && cat.parent_id !== categoryFilter) return false;
      }
      if (minReal && item.price_real != null && item.price_real < Number(minReal)) return false;
      if (maxReal && item.price_real != null && item.price_real > Number(maxReal)) return false;
      return true;
    });
  }, [catalog, search, categoryFilter, minReal, maxReal, categoryMap]);

  const handleAddToCart = (item_id: string) => {
    addItem(item_id, 1);
    setAdded((prev) => ({ ...prev, [item_id]: true }));
    setTimeout(() => setAdded((prev) => { const n = { ...prev }; delete n[item_id]; return n; }), 1500);
  };

  const cartMap = useMemo(
    () => Object.fromEntries(cartItems.map((i) => [i.item_id, i.units])),
    [cartItems]
  );

  const imgPlaceholder = (size: "sm" | "lg") => (
    <div className={`${size === "lg" ? "w-full aspect-square" : "w-14 h-14"} bg-slate-100 flex items-center justify-center rounded-xl shrink-0`}>
      <svg className={`${size === "lg" ? "w-10 h-10" : "w-6 h-6"} text-slate-300`} fill="none" viewBox="0 0 24 24" stroke="currentColor">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
      </svg>
    </div>
  );

  return (
    <>
      {/* Filters row */}
      <div className="flex flex-col gap-3 mb-6">
        <div className="flex flex-col sm:flex-row gap-3">
          <input
            type="text"
            placeholder="Search items..."
            className="flex-1 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm outline-none focus:border-sky-500 focus:ring-2 focus:ring-sky-100"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
          <select
            className="rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm outline-none focus:border-sky-500 w-full sm:w-52"
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
          >
            <option value="">All categories</option>
            {topLevelCategories.map((p) => (
              <optgroup key={p.category_id} label={p.name}>
                <option value={p.category_id}>{p.name} (all)</option>
                {categories
                  .filter((c) => c.parent_id === p.category_id)
                  .map((c) => (
                    <option key={c.category_id} value={c.category_id}>{c.name}</option>
                  ))}
              </optgroup>
            ))}
          </select>
        </div>

        {/* Price range + view toggle row */}
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-2 flex-1">
            <span className="text-xs text-slate-500 whitespace-nowrap">Real price ฿</span>
            <input
              type="number"
              placeholder="Min"
              className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-sky-500 focus:ring-2 focus:ring-sky-100 w-28"
              value={minReal}
              onChange={(e) => setMinReal(e.target.value)}
            />
            <span className="text-slate-300 text-sm">—</span>
            <input
              type="number"
              placeholder="Max"
              className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-sky-500 focus:ring-2 focus:ring-sky-100 w-28"
              value={maxReal}
              onChange={(e) => setMaxReal(e.target.value)}
            />
          </div>

          {/* View toggle */}
          <div className="flex rounded-xl border border-slate-200 bg-white overflow-hidden shrink-0">
            <button
              onClick={() => setView("card")}
              title="Card view"
              className={`px-3 py-2 transition-colors ${view === "card" ? "bg-sky-600 text-white" : "text-slate-400 hover:text-slate-600"}`}
            >
              {/* Grid icon */}
              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2V6zM14 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2V6zM4 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2v-2zM14 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2v-2z" />
              </svg>
            </button>
            <button
              onClick={() => setView("list")}
              title="List view"
              className={`px-3 py-2 transition-colors ${view === "list" ? "bg-sky-600 text-white" : "text-slate-400 hover:text-slate-600"}`}
            >
              {/* List icon */}
              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 10h16M4 14h16M4 18h16" />
              </svg>
            </button>
          </div>
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-24 text-center">
          <p className="text-slate-500 font-medium">No items found</p>
          <p className="text-slate-400 text-sm mt-1">Try adjusting your filters.</p>
        </div>
      ) : (
        <>
          <p className="text-sm text-slate-400 mb-4">
            {filtered.length} item{filtered.length !== 1 ? "s" : ""} available
          </p>

          {/* ── Card view ── */}
          {view === "card" && (
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
              {filtered.map((item) => {
                const catLabel = getCategoryLabel(item.category_id);
                const inCart = cartMap[item.item_id] ?? 0;
                const isAdded = added[item.item_id];
                return (
                  <div key={item.item_id} className="bg-white rounded-2xl border border-slate-200 overflow-hidden flex flex-col">
                    <div className="p-3">
                      {item.image_url
                        ? <img src={item.image_url} alt={item.name} className="w-full aspect-square object-cover rounded-xl" />
                        : imgPlaceholder("lg")
                      }
                    </div>
                    <div className="px-4 pb-4 flex flex-col gap-2 flex-1">
                      <div>
                        <p className="font-semibold text-slate-800 text-sm leading-tight">{item.name}</p>
                        {catLabel && <Badge variant="default">{catLabel}</Badge>}
                        {item.description && (
                          <p className="text-xs text-slate-400 mt-1 line-clamp-2">{item.description}</p>
                        )}
                        {item.ingame_location && (
                          <p className="text-xs text-sky-500 mt-1">📍 {item.ingame_location}</p>
                        )}
                      </div>
                      <div className="flex flex-wrap gap-2 mt-auto pt-2">
                        {item.price_ingame != null && (
                          <div className="bg-sky-50 rounded-lg px-2.5 py-1">
                            <p className="text-xs text-sky-500 font-medium leading-none mb-0.5">In-game ¥</p>
                            <p className="text-sm font-semibold text-sky-700">{item.price_ingame.toLocaleString()}</p>
                          </div>
                        )}
                        {item.price_real != null && (
                          <div className="bg-emerald-50 rounded-lg px-2.5 py-1">
                            <p className="text-xs text-emerald-500 font-medium leading-none mb-0.5">Real ฿</p>
                            <p className="text-sm font-semibold text-emerald-700">{item.price_real.toLocaleString()}</p>
                          </div>
                        )}
                      </div>
                      <div className="flex items-center justify-between">
                        <span className="text-xs text-slate-400">{item.units_remaining} left</span>
                        {inCart > 0 && <span className="text-xs text-sky-600 font-medium">{inCart} in cart</span>}
                      </div>
                      <button
                        onClick={() => handleAddToCart(item.item_id)}
                        className={`w-full rounded-xl py-2 text-sm font-medium transition-colors ${isAdded ? "bg-emerald-500 text-white" : "bg-sky-600 text-white hover:bg-sky-700"}`}
                      >
                        {isAdded ? "✓ Added" : "Add to cart"}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {/* ── List view ── */}
          {view === "list" && (
            <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden">
              {filtered.map((item, idx) => {
                const catLabel = getCategoryLabel(item.category_id);
                const inCart = cartMap[item.item_id] ?? 0;
                const isAdded = added[item.item_id];
                return (
                  <div
                    key={item.item_id}
                    className={`flex items-center gap-4 px-5 py-4 ${idx > 0 ? "border-t border-slate-100" : ""}`}
                  >
                    {item.image_url
                      ? <img src={item.image_url} alt={item.name} className="w-14 h-14 rounded-xl object-cover border border-slate-200 shrink-0" />
                      : imgPlaceholder("sm")
                    }
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <p className="font-semibold text-slate-800 text-sm">{item.name}</p>
                        {catLabel && <Badge variant="default">{catLabel}</Badge>}
                      </div>
                      {item.description && (
                        <p className="text-xs text-slate-400 mt-0.5 line-clamp-1">{item.description}</p>
                      )}
                      {item.ingame_location && (
                        <p className="text-xs text-sky-500 mt-0.5">📍 {item.ingame_location}</p>
                      )}
                    </div>
                    <div className="flex items-center gap-4 shrink-0">
                      {item.price_ingame != null && (
                        <div className="text-right">
                          <p className="text-xs text-sky-500 font-medium">In-game ¥</p>
                          <p className="text-sm font-semibold text-sky-700">{item.price_ingame.toLocaleString()}</p>
                        </div>
                      )}
                      {item.price_real != null && (
                        <div className="text-right">
                          <p className="text-xs text-emerald-500 font-medium">Real ฿</p>
                          <p className="text-sm font-semibold text-emerald-700">{item.price_real.toLocaleString()}</p>
                        </div>
                      )}
                      <div className="text-right">
                        <p className="text-xs text-slate-400">{item.units_remaining} left</p>
                        {inCart > 0 && <p className="text-xs text-sky-600 font-medium">{inCart} in cart</p>}
                      </div>
                      <button
                        onClick={() => handleAddToCart(item.item_id)}
                        className={`rounded-xl px-4 py-2 text-sm font-medium transition-colors whitespace-nowrap ${isAdded ? "bg-emerald-500 text-white" : "bg-sky-600 text-white hover:bg-sky-700"}`}
                      >
                        {isAdded ? "✓ Added" : "Add to cart"}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </>
      )}
    </>
  );
}
