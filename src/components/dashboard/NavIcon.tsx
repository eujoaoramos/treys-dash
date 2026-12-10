import {
  Bot,
  CalendarCheck,
  Columns3,
  Ellipsis,
  LayoutGrid,
  LogOut,
  MessagesSquare,
  PlugZap,
  Settings,
  SlidersHorizontal,
  Target,
  UserRound,
  Users,
  Workflow,
} from "lucide-react";

const ICONS = {
  painel: LayoutGrid,
  leads: Users,
  inbox: MessagesSquare,
  crm: Columns3,
  kanban: Columns3,
  metas: Target,
  perfil: UserRound,
  agenda: CalendarCheck,
  relatorios: Target,
  automacoes: Workflow,
  assistente: Bot,
  integracoes: PlugZap,
  configuracoes: Settings,
  sair: LogOut,
  filtros: SlidersHorizontal,
  mais: Ellipsis,
} as const;

/** Ícones do menu do portal (lucide, traço fino no estilo SF Symbols). */
export function NavIcon({ name, className = "h-5 w-5" }: { name: string; className?: string }) {
  const Icon = ICONS[name as keyof typeof ICONS];
  return Icon ? <Icon className={className} strokeWidth={1.8} aria-hidden /> : null;
}
