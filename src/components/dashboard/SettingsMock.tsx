export function SettingsMock() {
  return (
    <div className="space-y-4 max-w-2xl">
      <div className="glass rounded-3xl p-5 space-y-4">
        <div className="text-sm font-medium text-p-fg">Perfil</div>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="text-xs text-p-muted block mb-1">Nome de exibição</label>
            <input
              disabled
              defaultValue="Treys Company"
              className="w-full rounded-lg border border-p-line px-3 py-2 text-sm text-p-subtle bg-p-surface2"
            />
          </div>
          <div>
            <label className="text-xs text-p-muted block mb-1">E-mail de notificações</label>
            <input
              disabled
              defaultValue="contato@treyscompany.com"
              className="w-full rounded-lg border border-p-line px-3 py-2 text-sm text-p-subtle bg-p-surface2"
            />
          </div>
        </div>
      </div>

      <div className="glass rounded-3xl p-5 space-y-3">
        <div className="text-sm font-medium text-p-fg">Integrações conectadas</div>
        {[
          { name: "Meta Ads", status: "Conectado", ok: true },
          { name: "Imobilead (CRM de leads)", status: "Pendente", ok: false },
          { name: "WhatsApp Business", status: "Em breve", ok: false },
        ].map((i) => (
          <div key={i.name} className="flex items-center justify-between border-t border-p-accent-soft pt-3 first:border-0 first:pt-0">
            <span className="text-sm text-p-fg">{i.name}</span>
            <span
              className={`text-xs rounded-full px-2.5 py-1 font-medium ${
                i.ok ? "bg-emerald-500/15 text-emerald-300" : "bg-p-accent-soft text-p-muted"
              }`}
            >
              {i.status}
            </span>
          </div>
        ))}
      </div>

      <div className="glass rounded-3xl p-5 space-y-3">
        <div className="text-sm font-medium text-p-fg">Notificações</div>
        {["Novo lead recebido", "Resumo semanal por e-mail", "Alerta de queda de performance"].map(
          (label) => (
            <label key={label} className="flex items-center justify-between text-sm text-p-fg2">
              {label}
              <input type="checkbox" disabled defaultChecked className="opacity-50" />
            </label>
          )
        )}
      </div>

      <p className="text-xs text-p-subtle">
        Prévia visual — essas configurações ainda não têm efeito real. Em breve você poderá
        ajustar tudo isso por aqui.
      </p>
    </div>
  );
}
