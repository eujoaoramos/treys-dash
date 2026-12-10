/**
 * Seções do portal do cliente. `soon` = prévia "Em breve" (precisa de
 * integração externa). `primary` = aparece na barra de baixo do celular.
 * `hidden` = fora do menu principal (acessada pelo menu do usuário).
 */
export const SECTIONS = [
  { key: "painel", label: "Painel", short: "Painel", group: "Principal", soon: false, primary: true },
  { key: "leads", label: "Leads", short: "Leads", group: "Principal", soon: false, primary: true },
  { key: "kanban", label: "Kanban", short: "Kanban", group: "Principal", soon: false, primary: true },
  { key: "agenda", label: "Agenda", short: "Agenda", group: "Principal", soon: false, primary: true },
  { key: "metas", label: "Metas", short: "Metas", group: "Principal", soon: false, primary: true },
  { key: "integracoes", label: "Integrações", short: "Integrações", group: "Conta", soon: false, primary: false },
  { key: "perfil", label: "Perfil", short: "Perfil", group: "Conta", soon: false, primary: false, hidden: true },
  { key: "inbox", label: "Conversas", short: "Conversas", group: "Em breve", soon: true, primary: false },
  { key: "automacoes", label: "Automações", short: "Automações", group: "Em breve", soon: true, primary: false },
  { key: "assistente", label: "Assistente IA", short: "IA", group: "Em breve", soon: true, primary: false },
  { key: "configuracoes", label: "Equipe e permissões", short: "Equipe", group: "Em breve", soon: true, primary: false },
] as const;

export type SectionKey = (typeof SECTIONS)[number]["key"];

// nomes antigos de seção continuam funcionando em links salvos
const ALIASES: Record<string, SectionKey> = { crm: "kanban", relatorios: "metas" };

export function parseSection(value?: string): SectionKey {
  if (value && ALIASES[value]) return ALIASES[value];
  return (SECTIONS.find((s) => s.key === value)?.key || "painel") as SectionKey;
}
