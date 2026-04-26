import { create } from "zustand";
import { persist } from "zustand/middleware";
import type { CustomerSession } from "@/types";

interface CustomerAuthStore {
  session: CustomerSession | null;
  login: (customer_id: string, username: string) => void;
  logout: () => void;
  isAuthenticated: () => boolean;
}

export const useCustomerAuthStore = create<CustomerAuthStore>()(
  persist(
    (set, get) => ({
      session: null,
      login: (customer_id, username) => set({ session: { customer_id, username } }),
      logout: () => set({ session: null }),
      isAuthenticated: () => get().session !== null,
    }),
    { name: "igt-customer-auth" }
  )
);
