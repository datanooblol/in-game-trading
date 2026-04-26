import { create } from "zustand";
import { persist } from "zustand/middleware";
import { v4 as uuid } from "uuid";
import type { CustomerAccount } from "@/types";

interface CustomersStore {
  customers: CustomerAccount[];
  register: (username: string, password: string) => { ok: boolean; error?: string; customer?: CustomerAccount };
  findByCredentials: (username: string, password: string) => CustomerAccount | null;
  findById: (customer_id: string) => CustomerAccount | null;
}

const SEED: CustomerAccount[] = [
  { customer_id: "customer-bonk", username: "bonk", password: "bonkbonk", created_at: new Date().toISOString() },
];

export const useCustomersStore = create<CustomersStore>()(
  persist(
    (set, get) => ({
      customers: SEED,

      register: (username, password) => {
        const exists = get().customers.find(
          (c) => c.username.toLowerCase() === username.toLowerCase()
        );
        if (exists) return { ok: false, error: "USERNAME_TAKEN" };
        const customer: CustomerAccount = {
          customer_id: uuid(),
          username: username.trim(),
          password,
          created_at: new Date().toISOString(),
        };
        set((s) => ({ customers: [...s.customers, customer] }));
        return { ok: true, customer };
      },

      findByCredentials: (username, password) => {
        return get().customers.find(
          (c) => c.username.toLowerCase() === username.toLowerCase() && c.password === password
        ) ?? null;
      },

      findById: (customer_id) => {
        return get().customers.find((c) => c.customer_id === customer_id) ?? null;
      },
    }),
    { name: "igt-customers" }
  )
);
