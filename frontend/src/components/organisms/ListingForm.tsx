"use client";

import { useState } from "react";
import { Input } from "@/components/atoms";
import type { ListingItemInput } from "@/types";

export interface ItemRow {
  item_id: string;
  units_offered: string;
  price_ingame: string;
  price_real: string;
}

interface AvailableItem {
  item_id: string;
  name: string;
  units_remaining: number;
}

interface ListingFormProps {
  initialTitle?: string;
  initialRows?: ItemRow[];
  availableItems: AvailableItem[];
  onSubmit: (title: string, items: ListingItemInput[]) => void;
  onCancel: () => void;
}

export function ListingForm({
  initialTitle = "",
  initialRows,
  availableItems,
  onSubmit,
  onCancel,
}: ListingFormProps) {
  const [title, setTitle] = useState(initialTitle);
  const [rows, setRows] = useState<ItemRow[]>(
    initialRows ?? [{ item_id: "", units_offered: "", price_ingame: "", price_real: "" }]
  );
  const [error, setError] = useState<string | null>(null);

  const addRow = () =>
    setRows((r) => [...r, { item_id: "", units_offered: "", price_ingame: "", price_real: "" }]);

  const removeRow = (idx: number) =>
    setRows((r) => r.filter((_, i) => i !== idx));

  const updateRow = (idx: number, field: keyof ItemRow, value: string) =>
    setRows((r) => r.map((row, i) => (i === idx ? { ...row, [field]: value } : row)));

  // Exposed so parent can call via submit button in Modal footer
  const validate = (): { title: string; items: ListingItemInput[] } | null => {
    setError(null);
    if (!title.trim()) { setError("Title is required."); return null; }
    const valid = rows.filter((r) => r.item_id);
    if (valid.length === 0) { setError("Add at least one item."); return null; }
    for (const r of valid) {
      if (!r.units_offered || Number(r.units_offered) <= 0) {
        setError("All items need a valid unit count."); return null;
      }
      if (!r.price_ingame && !r.price_real) {
        setError("Each item needs at least one price (in-game or real)."); return null;
      }
    }
    return {
      title: title.trim(),
      items: valid.map((r) => ({
        item_id: r.item_id,
        units_offered: Number(r.units_offered),
        price_ingame: r.price_ingame ? Number(r.price_ingame) : null,
        price_real: r.price_real ? Number(r.price_real) : null,
      })),
    };
  };

  const handleSubmit = () => {
    const result = validate();
    if (result) onSubmit(result.title, result.items);
  };

  // Expose handleSubmit so Modal footer button can trigger it
  // We use a form element so Enter key also works
  return (
    <form
      id="listing-form"
      onSubmit={(e) => { e.preventDefault(); handleSubmit(); }}
      className="flex flex-col gap-5"
    >
      <Input
        label="Title"
        placeholder="e.g. January Sale Batch 1"
        value={title}
        onChange={(e) => setTitle(e.target.value)}
        autoFocus
      />

      <div className="flex flex-col gap-2">
        <div className="flex items-center justify-between">
          <label className="text-sm font-medium text-slate-700">Items</label>
          <button
            type="button"
            onClick={addRow}
            className="text-xs text-sky-600 hover:text-sky-700 font-medium"
          >
            + Add row
          </button>
        </div>

        {availableItems.length === 0 ? (
          <p className="text-sm text-slate-400 py-2">
            No items in inventory yet. Add items to a lot first.
          </p>
        ) : (
          <div className="flex flex-col gap-2">
            {/* Column headers */}
            <div className="grid grid-cols-[minmax(0,1fr)_72px_88px_88px_28px] gap-2 text-xs text-slate-400 font-medium">
              <span>Item</span>
              <span>Units</span>
              <span>In-game ¥</span>
              <span>Real ฿</span>
              <span />
            </div>
            {rows.map((row, idx) => (
              <div key={idx} className="grid grid-cols-[minmax(0,1fr)_72px_88px_88px_28px] gap-2 items-center">
                <select
                  className="rounded-lg border border-slate-300 px-2 py-2 text-sm text-slate-900 outline-none focus:border-sky-500 focus:ring-2 focus:ring-sky-100 w-full min-w-0"
                  value={row.item_id}
                  onChange={(e) => updateRow(idx, "item_id", e.target.value)}
                >
                  <option value="">Select...</option>
                  {availableItems.map((i) => (
                    <option key={i.item_id} value={i.item_id}>
                      {i.name} ({i.units_remaining})
                    </option>
                  ))}
                </select>
                <input
                  type="number" min={1} placeholder="0"
                  className="rounded-lg border border-slate-300 px-2 py-2 text-sm outline-none focus:border-sky-500 focus:ring-2 focus:ring-sky-100 w-full text-right"
                  value={row.units_offered}
                  onChange={(e) => updateRow(idx, "units_offered", e.target.value)}
                />
                <input
                  type="number" min={0} placeholder="—"
                  className="rounded-lg border border-slate-300 px-2 py-2 text-sm outline-none focus:border-sky-500 focus:ring-2 focus:ring-sky-100 w-full text-right"
                  value={row.price_ingame}
                  onChange={(e) => updateRow(idx, "price_ingame", e.target.value)}
                />
                <input
                  type="number" min={0} placeholder="—"
                  className="rounded-lg border border-slate-300 px-2 py-2 text-sm outline-none focus:border-sky-500 focus:ring-2 focus:ring-sky-100 w-full text-right"
                  value={row.price_real}
                  onChange={(e) => updateRow(idx, "price_real", e.target.value)}
                />
                <button
                  type="button"
                  onClick={() => removeRow(idx)}
                  disabled={rows.length === 1}
                  className="flex items-center justify-center text-slate-300 hover:text-red-400 disabled:opacity-30 transition-colors text-xl leading-none"
                >
                  ×
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      {error && (
        <p className="text-sm text-red-600 bg-red-50 rounded-lg px-3 py-2">{error}</p>
      )}
    </form>
  );
}
