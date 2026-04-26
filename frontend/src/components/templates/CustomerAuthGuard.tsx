"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useCustomerAuthStore } from "@/lib/store/customer-auth.store";

export function CustomerAuthGuard({ children }: { children: React.ReactNode }) {
  const session = useCustomerAuthStore((s) => s.session);
  const router = useRouter();

  useEffect(() => {
    if (!session) router.replace("/customer/login");
  }, [session, router]);

  if (!session) return null;
  return <>{children}</>;
}
