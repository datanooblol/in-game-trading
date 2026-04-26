"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { useCustomersStore } from "@/lib/store/customers.store";
import { useCustomerAuthStore } from "@/lib/store/customer-auth.store";
import { Input, Button } from "@/components/atoms";

export default function CustomerLoginPage() {
  const router = useRouter();
  const findByCredentials = useCustomersStore((s) => s.findByCredentials);
  const login = useCustomerAuthStore((s) => s.login);

  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    await new Promise((r) => setTimeout(r, 400));
    const customer = findByCredentials(username, password);
    if (customer) {
      login(customer.customer_id, customer.username);
      router.replace("/store");
    } else {
      setError("Invalid username or password.");
      setLoading(false);
    }
  };

  return (
    <div className="min-h-[80vh] flex items-center justify-center px-4">
      <div className="w-full max-w-sm">
        <form
          onSubmit={handleSubmit}
          className="bg-white rounded-2xl shadow-xl px-8 py-8 flex flex-col gap-5"
        >
          <div>
            <h1 className="text-lg font-semibold text-slate-800">Customer sign in</h1>
            <p className="text-sm text-slate-500 mt-0.5">
              New here?{" "}
              <Link href="/customer/register" className="text-sky-600 hover:underline">
                Create an account
              </Link>
            </p>
          </div>

          <Input
            label="Username"
            placeholder="username"
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            autoFocus
          />
          <Input
            label="Password"
            type="password"
            placeholder="••••••••"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />

          {error && (
            <p className="text-sm text-red-600 bg-red-50 rounded-lg px-3 py-2">{error}</p>
          )}

          <Button type="submit" loading={loading} className="w-full justify-center">
            Sign in
          </Button>

          <div className="text-center">
            <Link href="/login" className="text-xs text-slate-400 hover:text-slate-600 transition-colors">
              Are you a merchant? Sign in here
            </Link>
          </div>
        </form>
      </div>
    </div>
  );
}
