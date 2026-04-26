"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { useAuthStore } from "@/lib/store/auth.store";
import { Input, Button } from "@/components/atoms";

export default function LoginPage() {
  const router = useRouter();
  const login = useAuthStore((s) => s.login);
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    await new Promise((r) => setTimeout(r, 400));
    const result = login(username, password);
    if (result.ok) {
      router.replace("/lots");
    } else {
      setError(result.error ?? "Login failed.");
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-slate-900 px-4">
      <div className="w-full max-w-sm">
        <div className="mb-8 text-center">
          <span className="text-white font-bold text-2xl tracking-tight">IGT</span>
          <p className="text-slate-400 text-sm mt-1">in-game trading</p>
        </div>

        <form
          onSubmit={handleSubmit}
          className="bg-white rounded-2xl shadow-xl px-8 py-8 flex flex-col gap-5"
        >
          <div>
            <h1 className="text-lg font-semibold text-slate-800">Sign in</h1>
            <p className="text-sm text-slate-500 mt-0.5">Enter your credentials to continue.</p>
          </div>

          <Input
            label="Username"
            placeholder="username"
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            autoComplete="username"
            autoFocus
          />

          <Input
            label="Password"
            type="password"
            placeholder="••••••••"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            autoComplete="current-password"
          />

          {error && (
            <p className="text-sm text-red-600 bg-red-50 rounded-lg px-3 py-2">{error}</p>
          )}

          <Button type="submit" loading={loading} className="w-full justify-center">
            Sign in
          </Button>

          <div className="border-t border-slate-100 pt-4 text-center">
            <p className="text-xs text-slate-400 mb-2">Not a merchant?</p>
            <Link
              href="/customer/login"
              className="text-sm text-sky-600 hover:text-sky-700 font-medium transition-colors"
            >
              Browse as customer →
            </Link>
          </div>
        </form>
      </div>
    </div>
  );
}
