import { Sidebar } from "@/components/templates/Sidebar";
import { AuthGuard } from "@/components/templates/AuthGuard";

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  return (
    <AuthGuard>
      <div className="flex h-full min-h-screen">
        <Sidebar />
        <main className="flex-1 px-8 py-8 overflow-y-auto">
          {children}
        </main>
      </div>
    </AuthGuard>
  );
}
