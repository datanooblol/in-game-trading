import { create } from "zustand";
import { persist } from "zustand/middleware";

const MOCK_USER = { username: "bank", password: "bankbank" };

interface AuthStore {
  isAuthenticated: boolean;
  username: string | null;
  login: (username: string, password: string) => { ok: boolean; error?: string };
  logout: () => void;
}

export const useAuthStore = create<AuthStore>()(
  persist(
    (set) => ({
      isAuthenticated: false,
      username: null,

      login: (username, password) => {
        if (username === MOCK_USER.username && password === MOCK_USER.password) {
          set({ isAuthenticated: true, username });
          return { ok: true };
        }
        return { ok: false, error: "Invalid username or password." };
      },

      logout: () => set({ isAuthenticated: false, username: null }),
    }),
    { name: "igt-auth" }
  )
);
