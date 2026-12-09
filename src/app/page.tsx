import Link from "next/link";

export default function Home() {
  return (
    <main className="portal-theme flex min-h-[100dvh] items-center justify-center px-5">
      <div className="glass max-w-sm animate-[fade-up_.6s_ease-out_both] rounded-[28px] p-8 text-center">
        <div className="brand-mark mx-auto mb-5 h-10 w-10" />
        <h1 className="mb-2 text-xl font-semibold">Dashboard de Performance</h1>
        <p className="mb-6 text-sm text-p-muted">
          Acesse pelo link do seu cliente ou pelo portal com seu login.
        </p>
        <div className="flex flex-col gap-2">
          <Link
            href="/portal/login"
            className="btn-glow flex h-12 items-center justify-center rounded-full bg-p-fg text-sm font-medium text-p-bg"
          >
            Entrar no portal
          </Link>
          <Link href="/admin/login" className="py-2 text-sm text-p-subtle hover:text-p-muted">
            Acesso da agência
          </Link>
        </div>
      </div>
    </main>
  );
}
