"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useCustomerAuthStore } from "@/lib/store/customer-auth.store";

const PUBLIC_PATHS = ["/customer/login", "/customer/register"];

export default function CustomerLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const session = useCustomerAuthStore((s) => s.session);
  const logout = useCustomerAuthStore((s) => s.logout);
  const isPublic = PUBLIC_PATHS.includes(pathname);

  const handleLogout = () => {
    logout();
    router.replace("/customer/login");
  };

  return (
    <div className="min-h-screen bg-slate-50">
      <header className="bg-slate-900 px-6 py-4 sticky top-0 z-40">
        <div className="max-w-5xl mx-auto flex items-center justify-between">
          <Link href="/store" className="flex items-center gap-2">
            <span className="text-white font-bold text-base tracking-tight">IGT</span>
            <span className="text-slate-400 text-xs">marketplace</span>
          </Link>
          <div className="flex items-center gap-4">
            {session && !isPublic ? (
              <>
                <Link href="/customer/orders" className="text-slate-300 hover:text-white text-sm transition-colors">
                  My orders
                </Link>
                <Link href="/store" className="text-slate-300 hover:text-white text-sm transition-colors">
                  Store
                </Link>
                <button
                  onClick={handleLogout}
                  className="text-slate-400 hover:text-white text-sm transition-colors"
                >
                  Sign out
                </button>
              </>
            ) : !isPublic ? (
              <Link href="/customer/login" className="text-slate-300 hover:text-white text-sm transition-colors">
                Sign in
              </Link>
            ) : null}
          </div>
        </div>
      </header>
      <main className="max-w-5xl mx-auto px-4 py-8">{children}</main>
    </div>
  );
}
