"use client";

import { useState, useMemo } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useListingStore } from "@/lib/store/listings.store";
import { useItemStore } from "@/lib/store/items.store";
import { useLotStore } from "@/lib/store/lots.store";
import { useCategoryStore } from "@/lib/store/categories.store";
import { Button, Badge, Modal } from "@/components/atoms";
import { PageHeader } from "@/components/molecules";
import { ListingForm } from "@/components/organisms";
import type { Listing, ListingItemInput } from "@/types";

type ModalState =
  | { type: "create" }
  | { type: "edit"; listing: Listing }
  | { type: "delete"; listing: Listing }
  | null;

export default function ListingsPage() {
  const router = useRouter();
  const allListings = useListingStore((s) => s.listings);
  const listingItems = useListingStore((s) => s.listingItems);
  const createListing = useListingStore((s) => s.createListing);
  const updateListing = useListingStore((s) => s.updateListing);
  const deleteListing = useListingStore((s) => s.deleteListing);
  const duplicateListing = useListingStore((s) => s.duplicateListing);

  const allItems = useItemStore((s) => s.items);
  const allLotItems = useLotStore((s) => s.lotItems);
  const categories = useCategoryStore((s) => s.categories);

  const listings = useMemo(
    () => [...allListings.filter((l) => l.type === "standard")]
      .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime()),
    [allListings]
  );

  const inventoryMap = useMemo(() => {
    const map: Record<string, number> = {};
    for (const li of allLotItems) map[li.item_id] = (map[li.item_id] ?? 0) + li.units_remaining;
    return map;
  }, [allLotItems]);

  const itemMap = useMemo(() => Object.fromEntries(allItems.map((i) => [i.item_id, i])), [allItems]);
  const categoryMap = useMemo(() => Object.fromEntries(categories.map((c) => [c.category_id, c])), [categories]);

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

  const availableItems = useMemo(() =>
    allItems.map((i) => ({ item_id: i.item_id, name: i.name, units_remaining: inventoryMap[i.item_id] ?? 0 })),
    [allItems, inventoryMap]
  );

  const [modal, setModal] = useState<ModalState>(null);

  const getEditRows = (listing_id: string) => {
    const items = listingItems[listing_id] ?? [];
    return items.map((si) => ({
      item_id: si.item_id,
      units_offered: String(si.units_offered),
      price_ingame: si.price_ingame != null ? String(si.price_ingame) : "",
      price_real: si.price_real != null ? String(si.price_real) : "",
    }));
  };

  const handleCreate = (title: string, items: ListingItemInput[]) => {
    createListing({ title, items });
    setModal(null);
  };

  const handleEdit = (title: string, items: ListingItemInput[]) => {
    if (modal?.type !== "edit") return;
    updateListing(modal.listing.listing_id, { title, items });
    setModal(null);
  };

  const handleDuplicate = (listing_id: string) => {
    const result = duplicateListing(listing_id);
    if (result) router.push(`/listings/${result.listing_id}`);
  };

  return (
    <>
      <PageHeader
        title="Listings"
        description="Create shareable quotations for buyers."
        action={<Button onClick={() => setModal({ type: "create" })}>+ New listing</Button>}
      />

      {listings.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-24 text-center">
          <div className="w-12 h-12 rounded-full bg-slate-100 flex items-center justify-center mb-4">
            <svg className="w-6 h-6 text-slate-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
            </svg>
          </div>
          <p className="text-sm font-medium text-slate-600">No listings yet</p>
          <p className="text-sm text-slate-400 mt-1">Create a listing to share prices with buyers.</p>
          <Button className="mt-4" onClick={() => setModal({ type: "create" })}>+ New listing</Button>
        </div>
      ) : (
        <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50">
                <th className="text-left px-5 py-3 font-medium text-slate-500">Title</th>
                <th className="text-left px-5 py-3 font-medium text-slate-500">Items</th>
                <th className="text-left px-5 py-3 font-medium text-slate-500">Status</th>
                <th className="text-left px-5 py-3 font-medium text-slate-500">Created</th>
                <th className="px-5 py-3" />
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {listings.map((listing) => {
                const items = listingItems[listing.listing_id] ?? [];
                return (
                  <tr key={listing.listing_id} className="hover:bg-slate-50 transition-colors">
                    <td className="px-5 py-3.5 font-medium text-slate-800">
                      <Link href={`/listings/${listing.listing_id}`} className="hover:text-sky-600 transition-colors">
                        {listing.title}
                      </Link>
                    </td>
                    <td className="px-5 py-3.5">
                      <div className="flex flex-col gap-1">
                        {items.slice(0, 3).map((si) => {
                          const item = itemMap[si.item_id];
                          const catLabel = getCategoryLabel(item?.category_id);
                          return (
                            <div key={si.item_id} className="flex items-center gap-2">
                              {item?.image_url ? (
                                <img src={item.image_url} alt={item.name} className="w-6 h-6 rounded object-cover border border-slate-200 shrink-0" />
                              ) : (
                                <div className="w-6 h-6 rounded bg-slate-100 border border-slate-200 flex items-center justify-center text-xs text-slate-400 shrink-0 font-medium">
                                  {(item?.name ?? "?")[0].toUpperCase()}
                                </div>
                              )}
                              <span className="text-slate-700 text-xs truncate max-w-[120px]">{item?.name ?? si.item_id}</span>
                              {catLabel && <Badge variant="default">{catLabel}</Badge>}
                            </div>
                          );
                        })}
                        {items.length > 3 && <span className="text-xs text-slate-400">+{items.length - 3} more</span>}
                      </div>
                    </td>
                    <td className="px-5 py-3.5">
                      <Badge variant={listing.is_active ? "success" : "default"}>
                        {listing.is_active ? "Active" : "Inactive"}
                      </Badge>
                    </td>
                    <td className="px-5 py-3.5 text-slate-400">
                      {new Date(listing.created_at).toLocaleDateString()}
                    </td>
                    <td className="px-5 py-3.5">
                      <div className="flex items-center justify-end gap-2">
                        <Button variant="ghost" size="sm" onClick={() => updateListing(listing.listing_id, { is_active: !listing.is_active })}>
                          {listing.is_active ? "Deactivate" : "Activate"}
                        </Button>
                        <Button variant="ghost" size="sm" onClick={() => setModal({ type: "edit", listing })}>
                          Edit
                        </Button>
                        <Button variant="ghost" size="sm" onClick={() => handleDuplicate(listing.listing_id)}>
                          Duplicate
                        </Button>
                        <Button variant="ghost" size="sm" className="text-red-500 hover:bg-red-50" onClick={() => setModal({ type: "delete", listing })}>
                          Delete
                        </Button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {/* Create modal */}
      <Modal open={modal?.type === "create"} onClose={() => setModal(null)} title="New listing" size="lg"
        footer={
          <>
            <Button variant="secondary" onClick={() => setModal(null)}>Cancel</Button>
            <Button type="submit" form="listing-form">Create</Button>
          </>
        }
      >
        <ListingForm
          availableItems={availableItems}
          onSubmit={handleCreate}
          onCancel={() => setModal(null)}
        />
      </Modal>

      {/* Edit modal */}
      <Modal open={modal?.type === "edit"} onClose={() => setModal(null)} title="Edit listing" size="lg"
        footer={
          <>
            <Button variant="secondary" onClick={() => setModal(null)}>Cancel</Button>
            <Button type="submit" form="listing-form">Save changes</Button>
          </>
        }
      >
        {modal?.type === "edit" && (
          <ListingForm
            initialTitle={modal.listing.title}
            initialRows={getEditRows(modal.listing.listing_id)}
            availableItems={availableItems}
            onSubmit={handleEdit}
            onCancel={() => setModal(null)}
          />
        )}
      </Modal>

      {/* Delete modal */}
      <Modal
        open={modal?.type === "delete"}
        onClose={() => setModal(null)}
        title="Delete listing"
        footer={
          <>
            <Button variant="secondary" onClick={() => setModal(null)}>Cancel</Button>
            <Button variant="danger" onClick={() => { if (modal?.type === "delete") { deleteListing(modal.listing.listing_id); setModal(null); } }}>Delete</Button>
          </>
        }
      >
        <p className="text-sm text-slate-600">Are you sure? This will not affect inventory or transactions.</p>
      </Modal>
    </>
  );
}
