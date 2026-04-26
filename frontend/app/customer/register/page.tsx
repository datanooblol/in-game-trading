"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { useCustomersStore } from "@/lib/store/customers.store";
import { useCustomerAuthStore } from "@/lib/store/customer-auth.store";
import { Input, Button } from "@/components/atoms";

export default function CustomerRegisterPage() {
  const router = useRouter();
  const register = useCustomersStore((s) => s.register);
  const login = useCustomerAuthStore((s) => s.login);

  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [errors, setErrors] = useState<{ username?: string; password?: string; confirm?: string }>({});
  const [loading, setLoading] = useState(false);

  const validate = () => {
    const e: typeof errors = {};
    if (!username.trim()) e.username = "Username is required.";
    if (username.trim().length < 3) e.username = "Username must be at least 3 characters.";
    if (!password) e.password = "Password is required.";
    if (password.length < 6) e.password = "Password must be at least 6 characters.";
    if (password !== confirm) e.confirm = "Passwords do not match.";
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validate()) return;
    setLoading(true);
    await new Promise((r) => setTimeout(r, 400));
    const result = register(username.trim(), password);
    if (result.ok && result.customer) {
      login(result.customer.customer_id, result.customer.username);
      router.replace("/store");
    } else {
      setErrors({ username: "This username is already taken." });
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
            <h1 className="text-lg font-semibold text-slate-800">Create account</h1>
            <p className="text-sm text-slate-500 mt-0.5">
              Already have one?{" "}
              <Link href="/customer/login" className="text-sky-600 hover:underline">
                Sign in
              </Link>
            </p>
          </div>

          <Input
            label="Username"
            placeholder="e.g. bonk"
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            error={errors.username}
            autoFocus
          />
          <Input
            label="Password"
            type="password"
            placeholder="••••••••"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            error={errors.password}
          />
          <Input
            label="Confirm password"
            type="password"
            placeholder="••••••••"
            value={confirm}
            onChange={(e) => setConfirm(e.target.value)}
            error={errors.confirm}
          />

          <Button type="submit" loading={loading} className="w-full justify-center">
            Create account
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
