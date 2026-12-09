import Link from "next/link";

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="admin-theme min-h-screen">
      <header className="border-b border-border px-6 py-4 flex items-center justify-between">
        <Link href="/admin/clients" className="font-medium">
          Painel admin
        </Link>
        <nav className="flex gap-4 text-sm kpi-label">
          <Link href="/admin/clients">Clientes</Link>
        </nav>
      </header>
      <main className="p-6">{children}</main>
    </div>
  );
}
