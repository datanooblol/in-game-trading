"use client";

import { useMemo, useState, useRef, useEffect } from "react";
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
  price_ingame: string;
  price_real: string;
  ingame_location: string;
}

interface InlineEdit {
  item_id: string;
  price_ingame: string;
  price_real: string;
}

export default function InventoryPage() {
  const allItems = useItemStore((s) => s.items);
  const allLotItems = useLotStore((s) => s.lotItems);
  const updateItem = useItemStore((s) => s.updateItem);
  const toggleActive = useItemStore((s) => s.toggleActive);
  const categories = useCategoryStore((s) => s.categories);

  const [editState, setEditState] = useState<EditState | null>(null);
  const [nameError, setNameError] = useState<string | null>(null);
  const [toggleError, setToggleError] = useState<Record<string, string>>({});
  const [inlineEdit, setInlineEdit] = useState<InlineEdit | null>(null);
  const inlineRef = useRef<HTMLTableRowElement | null>(null);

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
  const activeItems = useMemo(() => inventory.filter((i) => i.is_active).length, [inventory]);

  // Close inline edit on Escape
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") setInlineEdit(null); };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const openInlineEdit = (item: typeof inventory[number]) => {
    setInlineEdit({
      item_id: item.item_id,
      price_ingame: item.price_ingame != null ? String(item.price_ingame) : "",
      price_real: item.price_real != null ? String(item.price_real) : "",
    });
  };

  const handleInlineSave = () => {
    if (!inlineEdit) return;
    updateItem(inlineEdit.item_id, {
      price_ingame: inlineEdit.price_ingame ? Number(inlineEdit.price_ingame) : null,
      price_real: inlineEdit.price_real ? Number(inlineEdit.price_real) : null,
      is_active: false,
    });
    setInlineEdit(null);
  };

  const openEdit = (item: typeof inventory[number]) => {
    setEditState({
      item_id: item.item_id,
      name: item.name,
      description: item.description ?? "",
      image_url: item.image_url,
      category_id: item.category_id ?? null,
      price_ingame: item.price_ingame != null ? String(item.price_ingame) : "",
      price_real: item.price_real != null ? String(item.price_real) : "",
      ingame_location: item.ingame_location ?? "",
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
      price_ingame: editState.price_ingame ? Number(editState.price_ingame) : null,
      price_real: editState.price_real ? Number(editState.price_real) : null,
      ingame_location: editState.ingame_location.trim() || null,
      is_active: false,
    });
    setEditState(null);
  };

  const handleToggle = (item_id: string, units_remaining: number) => {
    const result = toggleActive(item_id, units_remaining);
    if (!result.ok) {
      const msg =
        result.error === "NO_PRICE" ? "Set at least one price before activating." :
        result.error === "NO_STOCK" ? "Cannot activate an item with no stock." :
        "Toggle failed.";
      setToggleError((prev) => ({ ...prev, [item_id]: msg }));
      setTimeout(() => setToggleError((prev) => { const n = { ...prev }; delete n[item_id]; return n; }), 3000);
    }
  };

  return (
    <>
      <PageHeader
        title="Inventory"
        description="Manage items, set prices, and control storefront visibility."
      />

      <div className="grid grid-cols-3 gap-4 mb-6">
        <div className="bg-white rounded-xl border border-slate-200 px-5 py-4">
          <p className="text-xs text-slate-500 mb-1">Total items</p>
          <p className="text-2xl font-semibold text-slate-800">{totalItems}</p>
        </div>
        <div className="bg-white rounded-xl border border-slate-200 px-5 py-4">
          <p className="text-xs text-slate-500 mb-1">Units in stock</p>
          <p className="text-2xl font-semibold text-slate-800">{totalUnits.toLocaleString()}</p>
        </div>
        <div className="bg-white rounded-xl border border-slate-200 px-5 py-4">
          <p className="text-xs text-slate-500 mb-1">Active on storefront</p>
          <p className="text-2xl font-semibold text-emerald-600">{activeItems}</p>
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
                <th className="text-left px-5 py-3 font-medium text-slate-500">In-game ¥</th>
                <th className="text-left px-5 py-3 font-medium text-slate-500">Real ฿</th>
                <th className="text-left px-5 py-3 font-medium text-slate-500">Stock</th>
                <th className="text-left px-5 py-3 font-medium text-slate-500">Storefront</th>
                <th className="px-5 py-3" />
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {inventory.map((item) => {
                const isInlineEditing = inlineEdit?.item_id === item.item_id;
                return (
                  <tr
                    key={item.item_id}
                    ref={isInlineEditing ? inlineRef : null}
                    className={`transition-colors ${isInlineEditing ? "bg-sky-50" : "hover:bg-slate-50"}`}
                  >
                    {/* Item name + meta */}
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
                          {item.ingame_location && (
                            <p className="text-xs text-sky-500 mt-0.5">📍 {item.ingame_location}</p>
                          )}
                        </div>
                      </div>
                    </td>

                    {/* Category */}
                    <td className="px-5 py-3">
                      {getCategoryLabel(item.category_id)
                        ? <Badge variant="default">{getCategoryLabel(item.category_id)}</Badge>
                        : <span className="text-slate-300 text-xs">—</span>
                      }
                    </td>

                    {/* In-game price — inline editable */}
                    <td className="px-5 py-3">
                      {isInlineEditing ? (
                        <input
                          type="number"
                          min={0}
                          placeholder="—"
                          autoFocus
                          className="w-28 rounded-lg border border-sky-400 px-2 py-1.5 text-sm outline-none focus:ring-2 focus:ring-sky-100 bg-white"
                          value={inlineEdit.price_ingame}
                          onChange={(e) => setInlineEdit({ ...inlineEdit, price_ingame: e.target.value })}
                          onKeyDown={(e) => e.key === "Enter" && handleInlineSave()}
                        />
                      ) : (
                        <button
                          onClick={() => openInlineEdit(item)}
                          className="text-left text-slate-600 hover:text-sky-600 hover:underline transition-colors min-w-[60px]"
                          title="Click to edit price"
                        >
                          {item.price_ingame != null ? item.price_ingame.toLocaleString() : <span className="text-slate-300">—</span>}
                        </button>
                      )}
                    </td>

                    {/* Real price — inline editable */}
                    <td className="px-5 py-3">
                      {isInlineEditing ? (
                        <input
                          type="number"
                          min={0}
                          placeholder="—"
                          className="w-24 rounded-lg border border-sky-400 px-2 py-1.5 text-sm outline-none focus:ring-2 focus:ring-sky-100 bg-white"
                          value={inlineEdit.price_real}
                          onChange={(e) => setInlineEdit({ ...inlineEdit, price_real: e.target.value })}
                          onKeyDown={(e) => e.key === "Enter" && handleInlineSave()}
                        />
                      ) : (
                        <button
                          onClick={() => openInlineEdit(item)}
                          className="text-left text-slate-600 hover:text-sky-600 hover:underline transition-colors min-w-[60px]"
                          title="Click to edit price"
                        >
                          {item.price_real != null ? item.price_real.toLocaleString() : <span className="text-slate-300">—</span>}
                        </button>
                      )}
                    </td>

                    {/* Stock */}
                    <td className="px-5 py-3">
                      <Badge variant={item.total_units_remaining > 0 ? "success" : "danger"}>
                        {item.total_units_remaining.toLocaleString()} ea
                      </Badge>
                    </td>

                    {/* Storefront status */}
                    <td className="px-5 py-3">
                      <div className="flex flex-col gap-1">
                        <Badge variant={item.is_active ? "success" : "default"}>
                          {item.is_active ? "Active" : "Inactive"}
                        </Badge>
                        {toggleError[item.item_id] && (
                          <p className="text-xs text-red-500">{toggleError[item.item_id]}</p>
                        )}
                      </div>
                    </td>

                    {/* Actions */}
                    <td className="px-5 py-3">
                      {isInlineEditing ? (
                        <div className="flex items-center justify-end gap-2">
                          <Button size="sm" onClick={handleInlineSave}>Save</Button>
                          <Button size="sm" variant="ghost" onClick={() => setInlineEdit(null)}>Cancel</Button>
                        </div>
                      ) : (
                        <div className="flex items-center justify-end gap-2">
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => handleToggle(item.item_id, item.total_units_remaining)}
                          >
                            {item.is_active ? "Deactivate" : "Activate"}
                          </Button>
                          <Button variant="ghost" size="sm" onClick={() => openEdit(item)}>Edit</Button>
                        </div>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>

          {/* Inline edit hint */}
          {!inlineEdit && (
            <div className="px-5 py-2 border-t border-slate-100 bg-slate-50">
              <p className="text-xs text-slate-400">💡 Click any price to edit it inline. Saving will deactivate the item for review.</p>
            </div>
          )}
        </div>
      )}

      {/* Detail edit modal */}
      <Modal
        open={!!editState}
        onClose={() => setEditState(null)}
        title="Edit item"
        footer={
          <>
            <Button variant="secondary" onClick={() => setEditState(null)}>Cancel</Button>
            <Button onClick={handleSave}>Save & deactivate for review</Button>
          </>
        }
      >
        {editState && (
          <div className="flex flex-col gap-4">
            <p className="text-xs text-amber-600 bg-amber-50 rounded-lg px-3 py-2">
              Saving will deactivate this item. Review the price then reactivate when ready.
            </p>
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
            <div className="grid grid-cols-2 gap-3">
              <Input
                label="In-game price ¥"
                type="number"
                min={0}
                placeholder="—"
                value={editState.price_ingame}
                onChange={(e) => setEditState({ ...editState, price_ingame: e.target.value })}
              />
              <Input
                label="Real price ฿"
                type="number"
                min={0}
                placeholder="—"
                value={editState.price_real}
                onChange={(e) => setEditState({ ...editState, price_real: e.target.value })}
              />
            </div>
            <Input
              label="In-game location (optional)"
              placeholder="e.g. Prontera 145, 210"
              value={editState.ingame_location}
              onChange={(e) => setEditState({ ...editState, ingame_location: e.target.value })}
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
