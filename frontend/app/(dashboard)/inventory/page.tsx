"use client";

import { useMemo, useState } from "react";
import { useItemStore } from "@/lib/store/items.store";
import { useLotStore } from "@/lib/store/lots.store";
import { useCategoryStore } from "@/lib/store/categories.store";
import { Badge, Button, Modal, Input, ImageUpload, CategorySelect } from "@/components/atoms";
import { PageHeader } from "@/components/molecules";

interface EditState {
  item_id: string;
  name: string;
  description: string;
  image_url: string | null;
  category_id: string | null;
}

export default function InventoryPage() {
  const allItems = useItemStore((s) => s.items);
  const allLotItems = useLotStore((s) => s.lotItems);
  const updateItem = useItemStore((s) => s.updateItem);
  const categories = useCategoryStore((s) => s.categories);

  const [editState, setEditState] = useState<EditState | null>(null);
  const [nameError, setNameError] = useState<string | null>(null);

  const categoryMap = useMemo(
    () => Object.fromEntries(categories.map((c) => [c.category_id, c])),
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

  const inventory = useMemo(() => {
    return allItems.map((item) => {
      const lots = allLotItems.filter((li) => li.item_id === item.item_id);
      const total_units = lots.reduce((sum, li) => sum + li.units, 0);
      const total_units_sold = lots.reduce((sum, li) => sum + li.units_sold, 0);
      const total_units_remaining = lots.reduce((sum, li) => sum + li.units_remaining, 0);
      return { ...item, total_units, total_units_sold, total_units_remaining };
    });
  }, [allItems, allLotItems]);

  const totalItems = inventory.length;
  const totalUnits = useMemo(() => inventory.reduce((s, i) => s + i.total_units_remaining, 0), [inventory]);

  const openEdit = (item: typeof inventory[number]) => {
    setEditState({
      item_id: item.item_id,
      name: item.name,
      description: item.description ?? "",
      image_url: item.image_url,
      category_id: item.category_id ?? null,
    });
    setNameError(null);
  };

  const handleSave = () => {
    if (!editState) return;
    if (!editState.name.trim()) { setNameError("Name is required."); return; }
    updateItem(editState.item_id, {
      name: editState.name.trim(),
      description: editState.description.trim() || undefined,
      image_url: editState.image_url ?? undefined,
      category_id: editState.category_id,
    });
    setEditState(null);
  };

  return (
    <>
      <PageHeader
        title="Inventory"
        description="All registered items and their available units across all lots."
      />

      <div className="grid grid-cols-2 gap-4 mb-6 sm:grid-cols-3">
        <div className="bg-white rounded-xl border border-slate-200 px-5 py-4">
          <p className="text-xs text-slate-500 mb-1">Total items</p>
          <p className="text-2xl font-semibold text-slate-800">{totalItems}</p>
        </div>
        <div className="bg-white rounded-xl border border-slate-200 px-5 py-4">
          <p className="text-xs text-slate-500 mb-1">Units in stock</p>
          <p className="text-2xl font-semibold text-slate-800">{totalUnits.toLocaleString()}</p>
        </div>
      </div>

      {inventory.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-24 text-center">
          <div className="w-12 h-12 rounded-full bg-slate-100 flex items-center justify-center mb-4">
            <svg className="w-6 h-6 text-slate-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M20 13V6a2 2 0 00-2-2H6a2 2 0 00-2 2v7m16 0v5a2 2 0 01-2 2H6a2 2 0 01-2-2v-5m16 0h-2.586a1 1 0 00-.707.293l-2.414 2.414a1 1 0 01-.707.293h-3.172a1 1 0 01-.707-.293l-2.414-2.414A1 1 0 006.586 13H4" />
            </svg>
          </div>
          <p className="text-sm font-medium text-slate-600">No items yet</p>
          <p className="text-sm text-slate-400 mt-1">Add items to a lot to see them here.</p>
        </div>
      ) : (
        <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50">
                <th className="text-left px-5 py-3 font-medium text-slate-500">Item</th>
                <th className="text-left px-5 py-3 font-medium text-slate-500">Category</th>
                <th className="text-left px-5 py-3 font-medium text-slate-500">Total units</th>
                <th className="text-left px-5 py-3 font-medium text-slate-500">Sold</th>
                <th className="text-left px-5 py-3 font-medium text-slate-500">In stock</th>
                <th className="px-5 py-3" />
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {inventory.map((item) => (
                <tr key={item.item_id} className="hover:bg-slate-50 transition-colors">
                  <td className="px-5 py-3">
                    <div className="flex items-center gap-3">
                      {item.image_url ? (
                        <img src={item.image_url} alt={item.name} className="w-10 h-10 rounded-lg object-cover border border-slate-200 shrink-0" />
                      ) : (
                        <div className="w-10 h-10 rounded-lg bg-slate-100 border border-slate-200 flex items-center justify-center shrink-0">
                          <svg className="w-5 h-5 text-slate-300" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
                          </svg>
                        </div>
                      )}
                      <div>
                        <p className="font-medium text-slate-800">{item.name}</p>
                        {item.description && (
                          <p className="text-xs text-slate-400 mt-0.5 line-clamp-1">{item.description}</p>
                        )}
                      </div>
                    </div>
                  </td>
                  <td className="px-5 py-3">
                    {getCategoryLabel(item.category_id) ? (
                      <Badge variant="default">{getCategoryLabel(item.category_id)}</Badge>
                    ) : (
                      <span className="text-slate-300 text-xs">—</span>
                    )}
                  </td>
                  <td className="px-5 py-3 text-slate-600">{item.total_units.toLocaleString()}</td>
                  <td className="px-5 py-3 text-slate-500">{item.total_units_sold.toLocaleString()}</td>
                  <td className="px-5 py-3">
                    <Badge variant={item.total_units_remaining > 0 ? "success" : "danger"}>
                      {item.total_units_remaining.toLocaleString()} ea
                    </Badge>
                  </td>
                  <td className="px-5 py-3 text-right">
                    <Button variant="ghost" size="sm" onClick={() => openEdit(item)}>Edit</Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <Modal
        open={!!editState}
        onClose={() => setEditState(null)}
        title="Edit item"
        footer={
          <>
            <Button variant="secondary" onClick={() => setEditState(null)}>Cancel</Button>
            <Button onClick={handleSave}>Save</Button>
          </>
        }
      >
        {editState && (
          <div className="flex flex-col gap-4">
            <Input
              label="Name"
              value={editState.name}
              onChange={(e) => setEditState({ ...editState, name: e.target.value })}
              error={nameError ?? undefined}
              autoFocus
            />
            <Input
              label="Description (optional)"
              value={editState.description}
              onChange={(e) => setEditState({ ...editState, description: e.target.value })}
            />
            <CategorySelect
              value={editState.category_id}
              onChange={(id) => setEditState({ ...editState, category_id: id })}
            />
            <ImageUpload
              value={editState.image_url}
              onChange={(url) => setEditState({ ...editState, image_url: url })}
            />
          </div>
        )}
      </Modal>
    </>
  );
}
