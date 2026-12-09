import Link from "next/link";

export default function Home() {
  return (
    <main className="flex min-h-screen items-center justify-center">
      <div className="card text-center">
        <h1 className="text-xl mb-2">Dashboard de Performance</h1>
        <p className="kpi-label mb-6">Acesse pelo link do seu cliente, ou entre como admin.</p>
        <Link href="/admin/login" className="text-accent underline">
          Entrar como admin
        </Link>
      </div>
    </main>
  );
}
