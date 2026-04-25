import { create } from "zustand";
import { persist } from "zustand/middleware";
import { v4 as uuid } from "uuid";
import type { Category, CreateCategoryInput } from "@/types";

interface CategoryStore {
  categories: Category[];
  createCategory: (input: CreateCategoryInput) => Category;
  updateCategory: (category_id: string, name: string) => void;
  deleteCategory: (category_id: string) => { ok: boolean; error?: string };
}

function seed(): Category[] {
  const now = new Date().toISOString();
  const weapon      = { category_id: "cat-weapon",   name: "Weapon",  parent_id: null, created_at: now };
  const costume     = { category_id: "cat-costume",  name: "Costume", parent_id: null, created_at: now };
  return [
    weapon,
    costume,
    { category_id: "cat-1h",      name: "One-handed weapon", parent_id: weapon.category_id,  created_at: now },
    { category_id: "cat-upper",   name: "Upper",             parent_id: costume.category_id, created_at: now },
    { category_id: "cat-middle",  name: "Middle",            parent_id: costume.category_id, created_at: now },
    { category_id: "cat-lower",   name: "Lower",             parent_id: costume.category_id, created_at: now },
  ];
}

export const useCategoryStore = create<CategoryStore>()(
  persist(
    (set, get) => ({
      categories: seed(),

      createCategory: (input) => {
        const cat: Category = {
          category_id: uuid(),
          name: input.name.trim(),
          parent_id: input.parent_id ?? null,
          created_at: new Date().toISOString(),
        };
        set((s) => ({ categories: [...s.categories, cat] }));
        return cat;
      },

      updateCategory: (category_id, name) => {
        set((s) => ({
          categories: s.categories.map((c) =>
            c.category_id === category_id ? { ...c, name: name.trim() } : c
          ),
        }));
      },

      deleteCategory: (category_id) => {
        const hasChildren = get().categories.some((c) => c.parent_id === category_id);
        if (hasChildren) return { ok: false, error: "HAS_CHILDREN" };
        set((s) => ({ categories: s.categories.filter((c) => c.category_id !== category_id) }));
        return { ok: true };
      },
    }),
    { name: "igt-categories" }
  )
);
