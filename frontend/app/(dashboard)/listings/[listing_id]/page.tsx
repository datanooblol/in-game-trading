"use client";

import { use, useState, useMemo } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { useListingStore } from "@/lib/store/listings.store";
import { useItemStore } from "@/lib/store/items.store";
import { useLotStore } from "@/lib/store/lots.store";
import { useCategoryStore } from "@/lib/store/categories.store";
import { Button, Badge, Modal } from "@/components/atoms";
import { PageHeader } from "@/components/molecules";
import { ListingForm } from "@/components/organisms";
import type { Transaction, ListingItemInput } from "@/types";

type Currency = "ingame" | "real" | "both";

interface SaleLine {
  item_id: string;
  units: string;
  currency: Currency;
}

export default function ListingDetailPage({ params }: { params: Promise<{ listing_id: string }> }) {
  const { listing_id } = use(params);
  const router = useRouter();

  const allListings = useListingStore((s) => s.listings);
  const allListingItems = useListingStore((s) => s.listingItems);
  const updateListing = useListingStore((s) => s.updateListing);
  const duplicateListing = useListingStore((s) => s.duplicateListing);
  const recordSale = useListingStore((s) => s.recordSale);

  const allItems = useItemStore((s) => s.items);
  const allLotItems = useLotStore((s) => s.lotItems);
  const allLots = useLotStore((s) => s.lots);
  const deductLotItemUnits = useLotStore((s) => s.deductLotItemUnits);
  const categories = useCategoryStore((s) => s.categories);

  const listing = useMemo(() => allListings.find((l) => l.listing_id === listing_id), [allListings, listing_id]);
  const storedItems = useMemo(() => allListingItems[listing_id] ?? [], [allListingItems, listing_id]);
  const itemMap = useMemo(() => Object.fromEntries(allItems.map((i) => [i.item_id, i])), [allItems]);
  const lotLabels = useMemo(() => Object.fromEntries(allLots.map((l) => [l.lot_id, l.label])), [allLots]);
  const categoryMap = useMemo(() => Object.fromEntries(categories.map((c) => [c.category_id, c])), [categories]);
  const inventoryMap = useMemo(() => {
    const map: Record<string, number> = {};
    for (const li of allLotItems) map[li.item_id] = (map[li.item_id] ?? 0) + li.units_remaining;
    return map;
  }, [allLotItems]);
  const availableItems = useMemo(() =>
    allItems.map((i) => ({ item_id: i.item_id, name: i.name, units_remaining: inventoryMap[i.item_id] ?? 0 })),
    [allItems, inventoryMap]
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

  const [saleOpen, setSaleOpen] = useState(false);
  const [saleLines, setSaleLines] = useState<SaleLine[]>([]);
  const [saleError, setSaleError] = useState<string | null>(null);
  const [lastTxs, setLastTxs] = useState<Transaction[] | null>(null);
  const [copied, setCopied] = useState(false);
  const [editOpen, setEditOpen] = useState(false);

  if (!listing) { router.replace("/listings"); return null; }

  const shareUrl = `${typeof window !== "undefined" ? window.location.origin : ""}/share/${listing.share_token}`;

  const handleCopy = () => {
    navigator.clipboard.writeText(shareUrl);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleDuplicate = () => {
    const result = duplicateListing(listing_id);
    if (result) router.push(`/listings/${result.listing_id}`);
  };

  const handleEdit = (title: string, items: ListingItemInput[]) => {
    updateListing(listing_id, { title, items });
    setEditOpen(false);
  };

  const getEditRows = () =>
    storedItems.map((si) => ({
      item_id: si.item_id,
      units_offered: String(si.units_offered),
      price_ingame: si.price_ingame != null ? String(si.price_ingame) : "",
      price_real: si.price_real != null ? String(si.price_real) : "",
    }));

  const openSale = () => {
    setSaleLines(storedItems.map((si) => ({ item_id: si.item_id, units: "", currency: "real" })));
    setSaleError(null);
    setSaleOpen(true);
  };

  const addLine = () => {
    const firstItem = storedItems[0];
    if (firstItem) setSaleLines((l) => [...l, { item_id: firstItem.item_id, units: "", currency: "real" }]);
  };

  const removeLine = (idx: number) => setSaleLines((l) => l.filter((_, i) => i !== idx));

  const updateLine = (idx: number, field: keyof SaleLine, value: string) =>
    setSaleLines((l) => l.map((line, i) => i === idx ? { ...line, [field]: value } : line));

  const handleRecordSale = () => {
    setSaleError(null);
    const active = saleLines.filter((l) => l.units && Number(l.units) > 0);
    if (active.length === 0) { setSaleError("Enter units for at least one line."); return; }

    const totalByItem: Record<string, number> = {};
    for (const line of active) {
      totalByItem[line.item_id] = (totalByItem[line.item_id] ?? 0) + Number(line.units);
    }
    for (const [item_id, total] of Object.entries(totalByItem)) {
      const si = storedItems.find((s) => s.item_id === item_id);
      if (si && total > si.units_remaining) {
        setSaleError(`${itemMap[item_id]?.name ?? item_id} only has ${si.units_remaining} units remaining in this listing.`);
        return;
      }
      const inventoryTotal = allLotItems.filter((li) => li.item_id === item_id).reduce((s, li) => s + li.units_remaining, 0);
      if (total > inventoryTotal) {
        setSaleError(`${itemMap[item_id]?.name ?? item_id} only has ${inventoryTotal} units in inventory.`);
        return;
      }
    }

    const lines = active.map((l) => ({ item_id: l.item_id, units_sold: Number(l.units), currency: l.currency as Currency }));
    const txs = recordSale(listing_id, lines, allLotItems, lotLabels, deductLotItemUnits);
    setLastTxs(txs);
    setSaleOpen(false);
  };

  const currencyColor: Record<Currency, string> = {
    ingame: "bg-sky-50 text-sky-700 border-sky-200",
    real: "bg-emerald-50 text-emerald-700 border-emerald-200",
    both: "bg-violet-50 text-violet-700 border-violet-200",
  };

  const placeholderIcon = (
    <div className="w-10 h-10 rounded-lg bg-slate-100 border border-slate-200 flex items-center justify-center shrink-0">
      <svg className="w-5 h-5 text-slate-300" fill="none" viewBox="0 0 24 24" stroke="currentColor">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
      </svg>
    </div>
  );

  return (
    <>
      <div className="mb-1">
        <Link href="/listings" className="text-sm text-slate-400 hover:text-slate-600 transition-colors">← Listings</Link>
      </div>

      <PageHeader
        title={listing.title}
        description={`Created ${new Date(listing.created_at).toLocaleDateString()}`}
        action={
          <div className="flex gap-2">
            <Button variant="secondary" onClick={() => updateListing(listing_id, { is_active: !listing.is_active })}>
              {listing.is_active ? "Deactivate" : "Activate"}
            </Button>
            <Button variant="secondary" onClick={() => setEditOpen(true)}>Edit</Button>
            <Button variant="secondary" onClick={handleDuplicate}>Duplicate</Button>
            <Button onClick={openSale}>Record sale</Button>
          </div>
        }
      />

      {/* Share link bar */}
      <div className="flex items-center gap-3 bg-white border border-slate-200 rounded-xl px-4 py-3 mb-6">
        <Badge variant={listing.is_active ? "success" : "default"}>{listing.is_active ? "Active" : "Inactive"}</Badge>
        <span className="text-sm text-slate-500 flex-1 truncate">{shareUrl}</span>
        <Button variant="secondary" size="sm" onClick={handleCopy}>{copied ? "Copied!" : "Copy link"}</Button>
      </div>

      {/* Last sale summary */}
      {lastTxs && lastTxs.length > 0 && (
        <div className="bg-green-50 border border-green-200 rounded-xl px-5 py-4 mb-6">
          <div className="flex items-center justify-between mb-2">
            <p className="text-sm font-medium text-green-800">Sale recorded</p>
            <button onClick={() => setLastTxs(null)} className="text-green-400 hover:text-green-600 text-xs">Dismiss</button>
          </div>
          <div className="flex flex-col gap-1">
            {lastTxs.map((tx) => (
              <p key={tx.tx_id} className="text-sm text-green-700">
                {itemMap[tx.item_id]?.name ?? tx.item_id} — {tx.units_sold} unit{tx.units_sold !== 1 ? "s" : ""}
                {tx.total_ingame != null && <span className="ml-1 text-sky-700">· {tx.total_ingame.toLocaleString()} in-game</span>}
                {tx.total_real != null && <span className="ml-1 text-emerald-700">· {tx.total_real.toLocaleString()} real</span>}
              </p>
            ))}
          </div>
        </div>
      )}

      {/* Items table */}
      <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-slate-200 bg-slate-50">
              <th className="text-left px-5 py-3 font-medium text-slate-500">Item</th>
              <th className="text-left px-5 py-3 font-medium text-slate-500">Offered</th>
              <th className="text-left px-5 py-3 font-medium text-slate-500">Remaining</th>
              <th className="text-left px-5 py-3 font-medium text-slate-500">In-game price</th>
              <th className="text-left px-5 py-3 font-medium text-slate-500">Real price</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {storedItems.length === 0 ? (
              <tr><td colSpan={5} className="px-5 py-8 text-center text-sm text-slate-400">No items in this listing.</td></tr>
            ) : storedItems.map((si) => {
              const item = itemMap[si.item_id];
              const catLabel = getCategoryLabel(item?.category_id);
              return (
                <tr key={si.item_id} className="hover:bg-slate-50 transition-colors">
                  <td className="px-5 py-3">
                    <div className="flex items-center gap-3">
                      {item?.image_url
                        ? <img src={item.image_url} alt={item.name} className="w-10 h-10 rounded-lg object-cover border border-slate-200 shrink-0" />
                        : placeholderIcon
                      }
                      <div>
                        <p className="font-medium text-slate-800">{item?.name ?? si.item_id}</p>
                        {catLabel && <Badge variant="default">{catLabel}</Badge>}
                      </div>
                    </div>
                  </td>
                  <td className="px-5 py-3 text-slate-600">{si.units_offered}</td>
                  <td className="px-5 py-3">
                    <Badge variant={si.units_remaining > 0 ? "success" : "danger"}>{si.units_remaining}</Badge>
                  </td>
                  <td className="px-5 py-3 text-slate-600">
                    {si.price_ingame != null ? si.price_ingame.toLocaleString() : <span className="text-slate-300">—</span>}
                  </td>
                  <td className="px-5 py-3 text-slate-600">
                    {si.price_real != null ? si.price_real.toLocaleString() : <span className="text-slate-300">—</span>}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Record sale modal */}
      <Modal
        open={saleOpen}
        onClose={() => setSaleOpen(false)}
        title="Record sale"
        footer={
          <>
            <Button variant="secondary" onClick={() => setSaleOpen(false)}>Cancel</Button>
            <Button onClick={handleRecordSale}>Confirm sale</Button>
          </>
        }
      >
        <div className="flex flex-col gap-4">
          <p className="text-sm text-slate-500">
            Add one line per sale. Split the same item across multiple lines if sold under different currencies.
          </p>
          <div className="grid grid-cols-[1fr_64px_96px_20px] gap-2 text-xs text-slate-400 font-medium px-1">
            <span>Item</span><span>Units</span><span>Currency</span><span />
          </div>
          <div className="flex flex-col gap-2">
            {saleLines.map((line, idx) => {
              const si = storedItems.find((s) => s.item_id === line.item_id);
              return (
                <div key={idx} className="grid grid-cols-[1fr_64px_96px_20px] gap-2 items-center">
                  <select
                    className="rounded-lg border border-slate-300 px-2 py-1.5 text-sm text-slate-900 outline-none focus:border-sky-500 truncate"
                    value={line.item_id}
                    onChange={(e) => updateLine(idx, "item_id", e.target.value)}
                  >
                    {storedItems.map((si) => (
                      <option key={si.item_id} value={si.item_id}>
                        {itemMap[si.item_id]?.name ?? si.item_id} ({si.units_remaining} left)
                      </option>
                    ))}
                  </select>
                  <input
                    type="number" min={0} max={si?.units_remaining} placeholder="0"
                    className="rounded-lg border border-slate-300 px-2 py-1.5 text-sm outline-none focus:border-sky-500 w-full text-right"
                    value={line.units}
                    onChange={(e) => updateLine(idx, "units", e.target.value)}
                  />
                  <select
                    className={`rounded-lg border px-2 py-1.5 text-xs font-medium outline-none ${currencyColor[line.currency]}`}
                    value={line.currency}
                    onChange={(e) => updateLine(idx, "currency", e.target.value)}
                  >
                    <option value="real">Real</option>
                    <option value="ingame">In-game</option>
                    <option value="both">Both</option>
                  </select>
                  <button
                    onClick={() => removeLine(idx)}
                    disabled={saleLines.length === 1}
                    className="text-slate-300 hover:text-red-400 disabled:opacity-30 transition-colors text-lg leading-none"
                  >×</button>
                </div>
              );
            })}
          </div>
          <button onClick={addLine} className="text-sm text-sky-600 hover:text-sky-700 font-medium text-left">
            + Add line
          </button>
          {saleError && (
            <p className="text-sm text-red-600 bg-red-50 rounded-lg px-3 py-2">{saleError}</p>
          )}
        </div>
      </Modal>
      {/* Edit modal */}
      <Modal open={editOpen} onClose={() => setEditOpen(false)} title="Edit listing" size="lg"
        footer={
          <>
            <Button variant="secondary" onClick={() => setEditOpen(false)}>Cancel</Button>
            <Button type="submit" form="listing-form">Save changes</Button>
          </>
        }
      >
        <ListingForm
          initialTitle={listing.title}
          initialRows={getEditRows()}
          availableItems={availableItems}
          onSubmit={handleEdit}
          onCancel={() => setEditOpen(false)}
        />
      </Modal>
    </>
  );
}
