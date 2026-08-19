import { type ComponentType } from 'react';
import { NavLink, Outlet, useNavigate } from 'react-router';
import { useQuery } from '@tanstack/react-query';
import {
  Building2,
  ChevronDown,
  ClipboardCheck,
  ClipboardList,
  CircleDollarSign,
  FileText,
  HelpCircle,
  Home,
  KeyRound,
  LogOut,
  Settings,
  Users,
} from 'lucide-react';
import { createClient } from '@layso/core-auth/client';
import { cn } from '@layso/core-ui/utils';
import {
  orgAtivaQueryOptions,
  orgsQueryOptions,
  papeisQueryOptions,
  perfilQueryOptions,
} from '../lib/queries';
import { Logo } from '../components/logo';

type Icone = ComponentType<{ className?: string }>;
type Modulo = { rotulo: string; icon: Icone; to: string | null };

// Modulos do produto. So Imoveis existe como rota na Fase 0; os demais ficam inertes,
// presentes mas sem navegar para rota inexistente. Ativam quando a rota nascer.
const MODULOS: Modulo[] = [
  { rotulo: 'Início', icon: Home, to: null },
  { rotulo: 'Imóveis', icon: Building2, to: '/imoveis' },
  { rotulo: 'Avaliações', icon: ClipboardList, to: '/avaliacoes' },
  { rotulo: 'Vistorias', icon: ClipboardCheck, to: null },
  { rotulo: 'CRM', icon: Users, to: null },
  { rotulo: 'Locação', icon: KeyRound, to: null },
  { rotulo: 'Financeiro', icon: CircleDollarSign, to: null },
  { rotulo: 'Documentos', icon: FileText, to: null },
];

const SECUNDARIOS: Modulo[] = [
  { rotulo: 'Configurações', icon: Settings, to: null },
  { rotulo: 'Ajuda', icon: HelpCircle, to: null },
];

function iniciais(nome: string): string {
  const partes = nome.trim().split(/\s+/).filter(Boolean);
  const a = partes[0]?.[0] ?? '';
  const b = partes.length > 1 ? (partes[partes.length - 1]?.[0] ?? '') : '';
  return (a + b).toUpperCase() || '·';
}

function ItemNav({ rotulo, icon: Icon, to }: Modulo) {
  const conteudo = (
    <>
      <Icon className="size-5 shrink-0" />
      <span className="truncate">{rotulo}</span>
    </>
  );
  if (!to) {
    return (
      <span className="flex h-11 cursor-default items-center gap-3 rounded-md px-3 text-sm text-sidebar-muted">
        {conteudo}
      </span>
    );
  }
  return (
    <NavLink
      to={to}
      className={({ isActive }) =>
        cn(
          'flex h-11 items-center gap-3 rounded-md px-3 text-sm font-medium transition-colors',
          isActive
            ? 'bg-sidebar-active text-sidebar-foreground'
            : 'text-sidebar-muted hover:bg-sidebar-hover hover:text-sidebar-foreground',
        )
      }
    >
      {conteudo}
    </NavLink>
  );
}

export function AppLayout() {
  const navigate = useNavigate();
  const { data: orgs } = useQuery(orgsQueryOptions);
  const { data: orgAtivaId } = useQuery(orgAtivaQueryOptions);
  const { data: papeis } = useQuery(papeisQueryOptions);
  const { data: perfil } = useQuery(perfilQueryOptions);

  const ativa = orgs?.find((o) => o.id === orgAtivaId) ?? orgs?.[0] ?? null;
  const nomeAtiva = ativa ? (ativa.nome_fantasia ?? ativa.razao_social) : '';
  const nomeUsuario = perfil?.nome_completo ?? '';
  const papelUsuario = ativa && papeis ? (papeis[ativa.id]?.nome ?? '') : '';
  const podeTrocar = !!orgs && orgs.length > 1;

  async function sair() {
    await createClient().auth.signOut();
    navigate('/login', { replace: true });
  }

  return (
    <div className="min-h-screen bg-canvas">
      {/* Sidebar navy fixa, so desktop */}
      <aside className="fixed inset-y-0 left-0 z-20 hidden w-[212px] flex-col bg-sidebar lg:flex">
        <div className="px-5 py-5">
          <Logo nomeClassName="text-white" />
        </div>
        <nav className="flex flex-1 flex-col gap-1 px-3">
          {MODULOS.map((m) => (
            <ItemNav key={m.rotulo} {...m} />
          ))}
          <div className="mt-auto" />
          <div className="my-2 border-t border-sidebar-border" />
          {SECUNDARIOS.map((m) => (
            <ItemNav key={m.rotulo} {...m} />
          ))}
        </nav>
        <div className="flex items-center gap-3 border-t border-sidebar-border px-4 py-4">
          <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-sidebar-active text-xs font-semibold text-sidebar-foreground">
            {iniciais(nomeUsuario)}
          </span>
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-medium text-sidebar-foreground">
              {nomeUsuario || '—'}
            </p>
            <p className="truncate text-xs text-sidebar-muted">{papelUsuario || '—'}</p>
          </div>
          <button
            type="button"
            onClick={sair}
            aria-label="Sair"
            className="text-sidebar-muted transition-colors hover:text-sidebar-foreground"
          >
            <LogOut className="size-4" />
          </button>
        </div>
      </aside>

      {/* Conteudo */}
      <div className="lg:pl-[212px]">
        <header className="sticky top-0 z-10 flex h-16 items-center justify-between gap-4 border-b border-border bg-background px-4 lg:justify-end lg:px-8">
          <Logo className="lg:hidden" />
          <div className="flex items-center gap-2">
            {podeTrocar ? (
              <button
                type="button"
                onClick={() => navigate('/organizacoes')}
                className="flex items-center gap-2 rounded-md border border-border px-3 py-2 text-sm font-medium text-foreground transition-colors hover:bg-muted"
              >
                <Building2 className="size-4 text-muted-foreground" />
                <span className="max-w-[12rem] truncate">{nomeAtiva}</span>
                <ChevronDown className="size-4 text-muted-foreground" />
              </button>
            ) : (
              nomeAtiva && (
                <span className="flex items-center gap-2 text-sm font-medium text-foreground">
                  <Building2 className="size-4 text-muted-foreground" />
                  {nomeAtiva}
                </span>
              )
            )}
            <button
              type="button"
              onClick={sair}
              aria-label="Sair"
              className="text-muted-foreground transition-colors hover:text-foreground lg:hidden"
            >
              <LogOut className="size-5" />
            </button>
          </div>
        </header>
        <main className="px-4 py-6 lg:px-8">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
