import { createClient } from "@/app/admin/actions";

export default function NewClientPage() {
  return (
    <div className="max-w-lg">
      <h1 className="text-lg mb-6">Novo cliente</h1>
      <form action={createClient} className="card space-y-4">
        <div>
          <label className="kpi-label block mb-1">Nome do cliente</label>
          <input
            name="name"
            required
            placeholder="Localmar Imóveis"
            className="w-full rounded-md bg-bg border border-border px-3 py-2"
          />
        </div>
        <div>
          <label className="kpi-label block mb-1">Slug (vai na URL)</label>
          <input
            name="slug"
            required
            placeholder="localmar"
            className="w-full rounded-md bg-bg border border-border px-3 py-2"
          />
        </div>
        <div>
          <label className="kpi-label block mb-1">Prefixo do gestor</label>
          <input
            name="gestor_slug"
            defaultValue="eujoaoramos"
            className="w-full rounded-md bg-bg border border-border px-3 py-2"
          />
        </div>
        <div>
          <label className="kpi-label block mb-1">Nicho</label>
          <input
            name="niche"
            placeholder="imobiliário"
            className="w-full rounded-md bg-bg border border-border px-3 py-2"
          />
        </div>
        <div>
          <label className="kpi-label block mb-1">
            ID da conta de anúncio da Meta (opcional, dá pra adicionar depois)
          </label>
          <input
            name="meta_account_id"
            placeholder="123456789012345 ou act_123456789012345"
            className="w-full rounded-md bg-bg border border-border px-3 py-2"
          />
        </div>
        <button type="submit" className="w-full rounded-md bg-accent py-2 font-medium">
          Criar cliente
        </button>
      </form>
    </div>
  );
}
