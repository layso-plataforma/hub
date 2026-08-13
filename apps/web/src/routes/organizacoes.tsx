import { useState, useTransition } from 'react';
import { Navigate, useNavigate } from 'react-router';
import { useQuery } from '@tanstack/react-query';
import { Building2, ChevronRight, Info, LogOut, ShieldCheck } from 'lucide-react';
import { useTrocarOrganizacao } from '@layso/core-auth/org';
import { createClient } from '@layso/core-auth/client';
import { cn } from '@layso/core-ui/utils';
import { Badge } from '@layso/core-ui/badge';
import {
  orgAtivaQueryOptions,
  orgsQueryOptions,
  papeisQueryOptions,
  type PapelInfo,
} from '../lib/queries';
import { Logo } from '../components/logo';
import { ImagemPredio } from '../components/imagem-predio';

type Variante = 'info' | 'success' | 'warning' | 'neutral';

// Papel real por codigo. O mockup usa nomes ficticios (Administrador, Gerente, Consultor);
// mostramos o papel real da query e mapeamos a cor por codigo.
function variantePapel(codigo?: string): Variante {
  if (codigo === 'proprietario_conta' || codigo === 'administrador') return 'info';
  if (codigo === 'gestor') return 'success';
  if (codigo === 'corretor') return 'warning';
  return 'neutral';
}

const tileClasses: Record<Variante, string> = {
  info: 'bg-info-bg text-info',
  success: 'bg-success-bg text-success',
  warning: 'bg-warning-bg text-warning',
  neutral: 'bg-neutral-bg text-neutral',
};

function apenasDigitos(v: string): string {
  return v.replace(/\D/g, '');
}

function formatarCnpj(doc: string): string {
  const d = apenasDigitos(doc);
  if (d.length !== 14) return doc;
  return `${d.slice(0, 2)}.${d.slice(2, 5)}.${d.slice(5, 8)}/${d.slice(8, 12)}-${d.slice(12)}`;
}

type OrgLite = {
  tipo: string;
  documento: string;
  creci: string | null;
};

function documentoDaOrg(org: OrgLite): { rotulo: string; valor: string } {
  if (org.tipo === 'corretor_autonomo') {
    return { rotulo: 'CRECI', valor: org.creci ?? '—' };
  }
  return { rotulo: 'CNPJ', valor: formatarCnpj(org.documento) };
}

const CHAVE_LEMBRAR = 'layso:lembrar-org';

export function Organizacoes() {
  const navigate = useNavigate();
  const trocar = useTrocarOrganizacao();
  const [pending, start] = useTransition();
  const [erro, setErro] = useState<string | null>(null);
  const [lembrar, setLembrar] = useState(() => localStorage.getItem(CHAVE_LEMBRAR) === '1');

  const { data: orgs, isPending } = useQuery(orgsQueryOptions);
  const { data: ativaId } = useQuery(orgAtivaQueryOptions);
  const { data: papeis } = useQuery(papeisQueryOptions);

  function selecionar(id: string) {
    setErro(null);
    start(async () => {
      try {
        await trocar(id);
        navigate('/imoveis');
      } catch {
        setErro('Não foi possível trocar de organização.');
      }
    });
  }

  function alternarLembrar(valor: boolean) {
    setLembrar(valor);
    localStorage.setItem(CHAVE_LEMBRAR, valor ? '1' : '0');
  }

  async function sair() {
    await createClient().auth.signOut();
    navigate('/login', { replace: true });
  }

  if (isPending) {
    return (
      <main className="grid min-h-screen place-items-center bg-canvas">
        <p className="text-sm text-muted-foreground">Carregando organizações...</p>
      </main>
    );
  }
  // Vinculo unico nao escolhe.
  if (!orgs || orgs.length <= 1) return <Navigate to="/imoveis" replace />;

  return (
    <main className="min-h-screen bg-canvas lg:grid lg:min-h-screen lg:place-items-center lg:p-6">
      <div className="flex min-h-screen w-full flex-col bg-card lg:min-h-0 lg:max-w-6xl lg:flex-row lg:overflow-hidden lg:rounded-2xl lg:shadow-[0_8px_24px_rgba(7,23,53,0.08)]">
        {/* Coluna de conteudo */}
        <div className="flex flex-1 flex-col px-6 py-10 lg:w-1/2 lg:px-16 lg:py-14">
          {/* Header: mobile logo + Sair, desktop logo | tagline */}
          <div className="mb-8 flex items-center justify-between lg:mb-12 lg:justify-start lg:gap-3">
            <Logo />
            <span className="hidden h-9 w-px bg-border lg:block" />
            <p className="hidden text-sm leading-tight text-muted-foreground lg:block lg:max-w-[7.5rem]">
              Gestão imobiliária inteligente
            </p>
            <button
              type="button"
              onClick={sair}
              className="flex items-center gap-1.5 text-sm font-medium text-primary hover:underline lg:hidden"
            >
              <LogOut className="size-4" />
              Sair
            </button>
          </div>

          <h1 className="text-2xl font-semibold tracking-tight text-foreground">
            Selecione a organização
          </h1>
          <p className="mt-2 text-sm text-muted-foreground">
            Você possui acesso a mais de uma organização. Escolha abaixo para continuar.
          </p>

          {erro && <p className="mt-4 text-sm text-destructive">{erro}</p>}

          <div className="mt-8 flex flex-col gap-3">
            {orgs.map((org) => {
              const papel: PapelInfo | undefined = papeis?.[org.id];
              const variante = variantePapel(papel?.codigo);
              const doc = documentoDaOrg(org);
              const nome = org.nome_fantasia ?? org.razao_social;
              return (
                <button
                  key={org.id}
                  type="button"
                  onClick={() => selecionar(org.id)}
                  disabled={pending}
                  aria-current={org.id === ativaId ? 'true' : undefined}
                  className="flex w-full items-center gap-4 rounded-xl border border-border bg-card p-4 text-left transition-colors hover:border-primary-border hover:bg-primary-soft disabled:pointer-events-none disabled:opacity-60"
                >
                  <span
                    className={cn(
                      'flex size-12 shrink-0 items-center justify-center rounded-lg',
                      tileClasses[variante],
                    )}
                  >
                    <Building2 className="size-6" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-semibold text-foreground">{nome}</p>
                    <p className="mt-0.5 text-sm text-muted-foreground">
                      {doc.rotulo} {doc.valor}
                    </p>
                    {papel && (
                      <Badge variant={variante} className="mt-2">
                        {papel.nome}
                      </Badge>
                    )}
                  </div>
                  <ChevronRight className="size-5 shrink-0 text-muted-foreground" />
                </button>
              );
            })}
          </div>

          <label className="mt-6 flex items-center gap-2 text-sm text-muted-foreground">
            <input
              type="checkbox"
              checked={lembrar}
              onChange={(e) => alternarLembrar(e.target.checked)}
              className="size-4 rounded border-input accent-primary"
            />
            Lembrar minha escolha neste dispositivo
            <Info className="size-4 text-muted-foreground" />
          </label>

          <p className="mt-6 text-sm text-muted-foreground">
            Não encontrou sua organização?{' '}
            <button type="button" className="font-medium text-primary hover:underline">
              Fale com o administrador.
            </button>
          </p>

          {/* Nota de seguranca, so no mobile (o desktop tem o painel visual) */}
          <div className="mt-auto flex items-center gap-3 pt-10 text-muted-foreground lg:hidden">
            <ShieldCheck className="size-8 shrink-0 text-muted-foreground" />
            <div className="text-sm">
              <p className="font-medium text-foreground">Sua segurança é nossa prioridade.</p>
              <p>Seus dados estão protegidos com criptografia.</p>
            </div>
          </div>
        </div>

        {/* Painel visual, metade direita no desktop */}
        <ImagemPredio className="hidden lg:block lg:w-1/2" />
      </div>
    </main>
  );
}
