import { type ReactNode } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useSession } from '@layso/core-auth/session';
import { ThemeProvider } from '@layso/core-ui/theme-provider';
import { orgAtivaQueryOptions, orgsQueryOptions } from './lib/queries';

// Le a cor da organizacao ativa e passa ao ThemeProvider. Aqui e o unico ponto que
// liga a cor do banco ao tema. Sem sessao, cor nula, cai no default do sistema.
export function TemaDoTenant({ children }: { children: ReactNode }) {
  const { session } = useSession();
  const { data: orgs } = useQuery({ ...orgsQueryOptions, enabled: !!session });
  const { data: ativaId } = useQuery({ ...orgAtivaQueryOptions, enabled: !!session });
  const ativa = orgs?.find((o) => o.id === ativaId) ?? orgs?.[0] ?? null;

  return <ThemeProvider corPrimaria={ativa?.cor_primaria ?? null}>{children}</ThemeProvider>;
}
