import { Link, Outlet, useNavigate } from 'react-router';
import { useQuery } from '@tanstack/react-query';
import { createClient } from '@layso/core-auth/client';
import { fetchOrgAtiva, fetchOrgs, queryKeys } from '../lib/queries';
import { Button } from '@layso/core-ui/button';

export function AppLayout() {
  const navigate = useNavigate();
  const { data: orgs } = useQuery({ queryKey: queryKeys.orgs, queryFn: fetchOrgs });
  const { data: orgAtivaId } = useQuery({ queryKey: queryKeys.orgAtiva, queryFn: fetchOrgAtiva });
  const ativa = orgs?.find((o) => o.id === orgAtivaId) ?? orgs?.[0] ?? null;

  async function sair() {
    await createClient().auth.signOut();
    navigate('/login', { replace: true });
  }

  return (
    <div className="min-h-screen">
      <header className="flex items-center justify-between border-b px-6 py-3">
        <div className="flex items-center gap-3">
          <span className="font-semibold">Layso</span>
          {ativa && (
            <span className="text-sm text-muted-foreground">
              {ativa.nome_fantasia ?? ativa.razao_social}
            </span>
          )}
          {orgs && orgs.length > 1 && (
            <Link to="/organizacoes" className="text-sm underline underline-offset-4">
              Trocar
            </Link>
          )}
        </div>
        <Button variant="ghost" size="sm" onClick={sair}>
          Sair
        </Button>
      </header>
      <main className="mx-auto max-w-4xl p-6">
        <Outlet />
      </main>
    </div>
  );
}
