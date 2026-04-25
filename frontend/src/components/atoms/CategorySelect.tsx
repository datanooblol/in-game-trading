"use client";

import { useState, useMemo } from "react";
import { useCategoryStore } from "@/lib/store/categories.store";

interface CategorySelectProps {
  value: string | null;
  onChange: (category_id: string | null) => void;
}

export function CategorySelect({ value, onChange }: CategorySelectProps) {
  const categories = useCategoryStore((s) => s.categories);
  const createCategory = useCategoryStore((s) => s.createCategory);

  const [creating, setCreating] = useState(false);
  const [newName, setNewName] = useState("");
  const [newParentId, setNewParentId] = useState<string>("");
  const [error, setError] = useState<string | null>(null);

  const parents = useMemo(() => categories.filter((c) => c.parent_id === null), [categories]);
  const children = useMemo(() => categories.filter((c) => c.parent_id !== null), [categories]);

  const grouped = useMemo(() => {
    return parents.map((p) => ({
      parent: p,
      children: children.filter((c) => c.parent_id === p.category_id),
    }));
  }, [parents, children]);

  // orphan children whose parent was deleted
  const orphans = useMemo(
    () => children.filter((c) => !parents.find((p) => p.category_id === c.parent_id)),
    [children, parents]
  );

  const handleCreate = () => {
    setError(null);
    if (!newName.trim()) { setError("Name is required."); return; }
    const cat = createCategory({ name: newName.trim(), parent_id: newParentId || null });
    onChange(cat.category_id);
    setCreating(false);
    setNewName("");
    setNewParentId("");
  };

  if (creating) {
    return (
      <div className="flex flex-col gap-2">
        <label className="text-sm font-medium text-slate-700">New category</label>
        <input
          autoFocus
          placeholder="Category name"
          className="rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-sky-500 focus:ring-2 focus:ring-sky-100"
          value={newName}
          onChange={(e) => setNewName(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && handleCreate()}
        />
        <select
          className="rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-sky-500"
          value={newParentId}
          onChange={(e) => setNewParentId(e.target.value)}
        >
          <option value="">No parent (top-level)</option>
          {parents.map((p) => (
            <option key={p.category_id} value={p.category_id}>{p.name}</option>
          ))}
        </select>
        {error && <p className="text-xs text-red-600">{error}</p>}
        <div className="flex gap-2">
          <button
            onClick={handleCreate}
            className="text-sm text-sky-600 hover:text-sky-700 font-medium"
          >
            Create
          </button>
          <button
            onClick={() => { setCreating(false); setNewName(""); setNewParentId(""); setError(null); }}
            className="text-sm text-slate-400 hover:text-slate-600"
          >
            Cancel
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-1">
      <label className="text-sm font-medium text-slate-700">Category</label>
      <div className="flex gap-2">
        <select
          className="flex-1 rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 outline-none focus:border-sky-500 focus:ring-2 focus:ring-sky-100"
          value={value ?? ""}
          onChange={(e) => onChange(e.target.value || null)}
        >
          <option value="">No category</option>
          {grouped.map(({ parent, children }) => (
            <optgroup key={parent.category_id} label={parent.name}>
              <option value={parent.category_id}>{parent.name} (general)</option>
              {children.map((c) => (
                <option key={c.category_id} value={c.category_id}>{c.name}</option>
              ))}
            </optgroup>
          ))}
          {orphans.length > 0 && (
            <optgroup label="Other">
              {orphans.map((c) => (
                <option key={c.category_id} value={c.category_id}>{c.name}</option>
              ))}
            </optgroup>
          )}
        </select>
        <button
          type="button"
          onClick={() => setCreating(true)}
          className="text-sm text-sky-600 hover:text-sky-700 font-medium whitespace-nowrap"
        >
          + New
        </button>
      </div>
    </div>
  );
}
