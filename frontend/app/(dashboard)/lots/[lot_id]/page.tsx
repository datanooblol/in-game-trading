"use client";

import { use, useState, useMemo } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { useLotStore } from "@/lib/store/lots.store";
import { useItemStore } from "@/lib/store/items.store";
import { Button, Badge, Modal, Input, ImageUpload, CategorySelect } from "@/components/atoms";
import { PageHeader } from "@/components/molecules";

type Tab = "existing" | "new";
type EditState = { item_id: string; units: string } | null;
type EditItemState = { item_id: string; name: string; description: string; image_url: string | null; category_id: string | null } | null;

export default function LotDetailPage({ params }: { params: Promise<{ lot_id: string }> }) {
  const { lot_id } = use(params);
  const router = useRouter();

  const lot = useLotStore((s) => s.lots.find((l) => l.lot_id === lot_id));
  const allLotItems = useLotStore((s) => s.lotItems);
  const assignItem = useLotStore((s) => s.assignItem);
  const updateLotItem = useLotStore((s) => s.updateLotItem);
  const removeLotItem = useLotStore((s) => s.removeLotItem);

  const allItems = useItemStore((s) => s.items);
  const createItem = useItemStore((s) => s.createItem);
  const updateItem = useItemStore((s) => s.updateItem);

  const lotItems = useMemo(
    () => allLotItems.filter((li) => li.lot_id === lot_id),
    [allLotItems, lot_id]
  );
  const assignedItemIds = useMemo(
    () => new Set(lotItems.map((li) => li.item_id)),
    [lotItems]
  );
  const availableItems = useMemo(
    () => allItems.filter((i) => !assignedItemIds.has(i.item_id)),
    [allItems, assignedItemIds]
  );
  const itemMap = useMemo(
    () => Object.fromEntries(allItems.map((i) => [i.item_id, i])),
    [allItems]
  );

  // Add item modal state
  const [addOpen, setAddOpen] = useState(false);
  const [tab, setTab] = useState<Tab>("existing");
  const [selectedItemId, setSelectedItemId] = useState("");
  const [units, setUnits] = useState("");
  const [newName, setNewName] = useState("");
  const [newDesc, setNewDesc] = useState("");
  const [newImage, setNewImage] = useState<string | null>(null);
  const [newCategoryId, setNewCategoryId] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);

  // Edit units inline state
  const [editUnits, setEditUnits] = useState<EditState>(null);
  const [editUnitsError, setEditUnitsError] = useState<string | null>(null);

  // Edit item info modal state
  const [editItem, setEditItem] = useState<EditItemState>(null);

  // Remove state
  const [removeTarget, setRemoveTarget] = useState<string | null>(null);
  const [removeError, setRemoveError] = useState<string | null>(null);

  if (!lot) {
    router.replace("/lots");
    return null;
  }

  const resetAddModal = () => {
    setTab("existing");
    setSelectedItemId("");
    setUnits("");
    setNewName("");
    setNewDesc("");
    setNewImage(null);
    setNewCategoryId(null);
    setFormError(null);
  };

  const handleAdd = () => {
    setFormError(null);
    const u = Number(units);
    if (!units || isNaN(u) || u <= 0) { setFormError("Enter a valid unit count."); return; }
    if (tab === "existing") {
      if (!selectedItemId) { setFormError("Select an item."); return; }
      assignItem(lot_id, selectedItemId, u);
    } else {
      if (!newName.trim()) { setFormError("Item name is required."); return; }
      const created = createItem({
        name: newName.trim(),
        description: newDesc.trim() || undefined,
        image_url: newImage ?? undefined,
        category_id: newCategoryId,
      });
      assignItem(lot_id, created.item_id, u);
    }
    setAddOpen(false);
    resetAddModal();
  };

  const handleEditUnitsSave = (item_id: string) => {
    if (!editUnits) return;
    const u = Number(editUnits.units);
    if (!editUnits.units || isNaN(u) || u <= 0) { setEditUnitsError("Enter a valid unit count."); return; }
    const result = updateLotItem(lot_id, item_id, u);
    if (!result.ok) {
      setEditUnitsError(result.error === "UNITS_BELOW_SOLD" ? "Cannot set below units already sold." : "Update failed.");
      return;
    }
    setEditUnits(null);
    setEditUnitsError(null);
  };

  const handleEditItemSave = () => {
    if (!editItem) return;
    updateItem(editItem.item_id, {
      name: editItem.name,
      description: editItem.description || undefined,
      image_url: editItem.image_url ?? undefined,
      category_id: editItem.category_id,
    });
    setEditItem(null);
  };

  const handleRemove = (item_id: string) => {
    const result = removeLotItem(lot_id, item_id);
    if (!result.ok) {
      setRemoveError(result.error === "HAS_SOLD_UNITS" ? "Cannot remove an item with sold units." : "Remove failed.");
      return;
    }
    setRemoveTarget(null);
    setRemoveError(null);
  };

  return (
    <>
      <div className="mb-1">
        <Link href="/lots" className="text-sm text-slate-400 hover:text-slate-600 transition-colors">
          ← Lots
        </Link>
      </div>

      <PageHeader
        title={lot.label}
        description={`Cost: ${lot.cost.toLocaleString()} · Created ${new Date(lot.created_at).toLocaleDateString()}`}
        action={
          <Button onClick={() => { resetAddModal(); setAddOpen(true); }}>
            + Add item
          </Button>
        }
      />

      {lotItems.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-24 text-center">
          <div className="w-12 h-12 rounded-full bg-slate-100 flex items-center justify-center mb-4">
            <svg className="w-6 h-6 text-slate-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M20 13V6a2 2 0 00-2-2H6a2 2 0 00-2 2v7m16 0v5a2 2 0 01-2 2H6a2 2 0 01-2-2v-5m16 0h-2.586a1 1 0 00-.707.293l-2.414 2.414a1 1 0 01-.707.293h-3.172a1 1 0 01-.707-.293l-2.414-2.414A1 1 0 006.586 13H4" />
            </svg>
          </div>
          <p className="text-sm font-medium text-slate-600">No items in this lot</p>
          <p className="text-sm text-slate-400 mt-1">Add items you received from this purchase session.</p>
          <Button className="mt-4" onClick={() => { resetAddModal(); setAddOpen(true); }}>
            + Add item
          </Button>
        </div>
      ) : (
        <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50">
                <th className="text-left px-5 py-3 font-medium text-slate-500">Item</th>
                <th className="text-left px-5 py-3 font-medium text-slate-500">Units</th>
                <th className="text-left px-5 py-3 font-medium text-slate-500">Sold</th>
                <th className="text-left px-5 py-3 font-medium text-slate-500">Remaining</th>
                <th className="px-5 py-3" />
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {lotItems.map((li) => {
                const item = itemMap[li.item_id];
                const isEditingUnits = editUnits?.item_id === li.item_id;
                return (
                  <tr key={li.item_id} className="hover:bg-slate-50 transition-colors">
                    <td className="px-5 py-3">
                      <div className="flex items-center gap-3">
                        {item?.image_url ? (
                          <img
                            src={item.image_url}
                            alt={item.name}
                            className="w-10 h-10 rounded-lg object-cover border border-slate-200 shrink-0"
                          />
                        ) : (
                          <div className="w-10 h-10 rounded-lg bg-slate-100 border border-slate-200 flex items-center justify-center shrink-0">
                            <svg className="w-5 h-5 text-slate-300" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
                            </svg>
                          </div>
                        )}
                        <span className="font-medium text-slate-800">{item?.name ?? li.item_id}</span>
                      </div>
                    </td>
                    <td className="px-5 py-3">
                      {isEditingUnits ? (
                        <input
                          type="number"
                          min={1}
                          className="w-20 rounded border border-slate-300 px-2 py-1 text-sm focus:border-sky-500 focus:ring-2 focus:ring-sky-100 outline-none"
                          value={editUnits.units}
                          onChange={(e) => setEditUnits({ ...editUnits, units: e.target.value })}
                          autoFocus
                        />
                      ) : (
                        <span className="text-slate-700">{li.units}</span>
                      )}
                    </td>
                    <td className="px-5 py-3 text-slate-500">{li.units_sold}</td>
                    <td className="px-5 py-3">
                      <Badge variant={li.units_remaining > 0 ? "success" : "danger"}>
                        {li.units_remaining}
                      </Badge>
                    </td>
                    <td className="px-5 py-3">
                      <div className="flex items-center justify-end gap-2">
                        {isEditingUnits ? (
                          <>
                            <Button size="sm" onClick={() => handleEditUnitsSave(li.item_id)}>Save</Button>
                            <Button size="sm" variant="ghost" onClick={() => { setEditUnits(null); setEditUnitsError(null); }}>Cancel</Button>
                          </>
                        ) : (
                          <>
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => {
                                if (!item) return;
                              setEditItem({ item_id: item.item_id, name: item.name, description: item.description ?? "", image_url: item.image_url, category_id: item.category_id ?? null });
                              }}
                            >
                              Edit item
                            </Button>
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => { setEditUnits({ item_id: li.item_id, units: String(li.units) }); setEditUnitsError(null); }}
                            >
                              Edit units
                            </Button>
                            <Button
                              variant="ghost"
                              size="sm"
                              className="text-red-500 hover:bg-red-50"
                              onClick={() => { setRemoveTarget(li.item_id); setRemoveError(null); }}
                            >
                              Remove
                            </Button>
                          </>
                        )}
                      </div>
                      {isEditingUnits && editUnitsError && (
                        <p className="text-xs text-red-600 mt-1 text-right">{editUnitsError}</p>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {/* Add item modal */}
      <Modal
        open={addOpen}
        onClose={() => { setAddOpen(false); resetAddModal(); }}
        title="Add item to lot"
        footer={
          <>
            <Button variant="secondary" onClick={() => { setAddOpen(false); resetAddModal(); }}>Cancel</Button>
            <Button onClick={handleAdd}>Add</Button>
          </>
        }
      >
        <div className="flex flex-col gap-4">
          <div className="flex rounded-lg border border-slate-200 overflow-hidden text-sm font-medium">
            {(["existing", "new"] as Tab[]).map((t) => (
              <button
                key={t}
                onClick={() => { setTab(t); setFormError(null); }}
                className={`flex-1 py-2 transition-colors ${tab === t ? "bg-sky-600 text-white" : "text-slate-500 hover:bg-slate-50"}`}
              >
                {t === "existing" ? "Pick existing" : "Create new"}
              </button>
            ))}
          </div>

          {tab === "existing" ? (
            <div className="flex flex-col gap-1">
              <label className="text-sm font-medium text-slate-700">Item</label>
              {availableItems.length === 0 ? (
                <p className="text-sm text-slate-400 py-2">
                  No items available. All existing items are already in this lot, or none have been created yet.
                </p>
              ) : (
                <select
                  className="rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 outline-none focus:border-sky-500 focus:ring-2 focus:ring-sky-100"
                  value={selectedItemId}
                  onChange={(e) => setSelectedItemId(e.target.value)}
                >
                  <option value="">Select an item...</option>
                  {availableItems.map((i) => (
                    <option key={i.item_id} value={i.item_id}>{i.name}</option>
                  ))}
                </select>
              )}
            </div>
          ) : (
            <div className="flex flex-col gap-3">
              <Input
                label="Item name"
                placeholder="e.g. Sword of Dawn"
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                autoFocus
              />
              <Input
                label="Description (optional)"
                placeholder="e.g. Rare drop from gacha box A"
                value={newDesc}
                onChange={(e) => setNewDesc(e.target.value)}
              />
              <CategorySelect value={newCategoryId} onChange={setNewCategoryId} />
              <ImageUpload value={newImage} onChange={setNewImage} />
            </div>
          )}

          <Input
            label="Units"
            type="number"
            min={1}
            placeholder="0"
            value={units}
            onChange={(e) => setUnits(e.target.value)}
          />

          {formError && (
            <p className="text-sm text-red-600 bg-red-50 rounded-lg px-3 py-2">{formError}</p>
          )}
        </div>
      </Modal>

      {/* Edit item modal */}
      <Modal
        open={!!editItem}
        onClose={() => setEditItem(null)}
        title="Edit item"
        footer={
          <>
            <Button variant="secondary" onClick={() => setEditItem(null)}>Cancel</Button>
            <Button onClick={handleEditItemSave}>Save</Button>
          </>
        }
      >
        {editItem && (
          <div className="flex flex-col gap-4">
            <Input
              label="Item name"
              value={editItem.name}
              onChange={(e) => setEditItem({ ...editItem, name: e.target.value })}
              autoFocus
            />
            <Input
              label="Description (optional)"
              value={editItem.description}
              onChange={(e) => setEditItem({ ...editItem, description: e.target.value })}
            />
            <CategorySelect
              value={editItem.category_id}
              onChange={(id) => setEditItem({ ...editItem, category_id: id })}
            />
            <ImageUpload
              value={editItem.image_url}
              onChange={(url) => setEditItem({ ...editItem, image_url: url })}
            />
          </div>
        )}
      </Modal>

      {/* Remove confirm modal */}
      <Modal
        open={!!removeTarget}
        onClose={() => { setRemoveTarget(null); setRemoveError(null); }}
        title="Remove item"
        footer={
          <>
            <Button variant="secondary" onClick={() => { setRemoveTarget(null); setRemoveError(null); }}>Cancel</Button>
            <Button variant="danger" onClick={() => removeTarget && handleRemove(removeTarget)}>Remove</Button>
          </>
        }
      >
        <div className="flex flex-col gap-3">
          <p className="text-sm text-slate-600">
            Remove{" "}
            <span className="font-semibold text-slate-800">
              {removeTarget ? (itemMap[removeTarget]?.name ?? removeTarget) : ""}
            </span>{" "}
            from this lot?
          </p>
          {removeError && (
            <p className="text-sm text-red-600 bg-red-50 rounded-lg px-3 py-2">{removeError}</p>
          )}
        </div>
      </Modal>
    </>
  );
}
