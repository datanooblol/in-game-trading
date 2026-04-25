export interface Category {
  category_id: string;
  name: string;
  parent_id: string | null;
  created_at: string;
}

export interface CreateCategoryInput {
  name: string;
  parent_id?: string | null;
}
