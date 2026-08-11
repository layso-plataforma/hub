import { useState, useTransition } from 'react';
import { Navigate, useNavigate } from 'react-router';
import { useQuery } from '@tanstack/react-query';
import { useTrocarOrganizacao } from '@layso/core-auth/org';
import { fetchOrgAtiva, fetchOrgs, queryKeys } from '../lib/queries';
import { Button } from '@layso/core-ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@layso/core-ui/card';

export function Organizacoes() {
  const navigate = useNavigate();
  const trocar = useTrocarOrganizacao();
  const [pending, start] = useTransition();
  const [erro, setErro] = useState<string | null>(null);

  const { data: orgs, isPending } = useQuery({ queryKey: queryKeys.orgs, queryFn: fetchOrgs });
  const { data: ativaId } = useQuery({ queryKey: queryKeys.orgAtiva, queryFn: fetchOrgAtiva });

  if (isPending) return <p className="text-sm text-muted-foreground">Carregando organizações...</p>;
  // Vinculo unico nao escolhe.
  if (!orgs || orgs.length <= 1) return <Navigate to="/imoveis" replace />;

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

  return (
    <div className="mx-auto flex max-w-md flex-col gap-4">
      <h1 className="text-2xl font-semibold tracking-tight">Escolha a organização</h1>
      {erro && <p className="text-sm text-destructive">{erro}</p>}
      <div className="grid gap-3">
        {orgs.map((org) => (
          <Card key={org.id}>
            <CardHeader>
              <CardTitle className="text-base">{org.nome_fantasia ?? org.razao_social}</CardTitle>
            </CardHeader>
            <CardContent>
              <Button
                onClick={() => selecionar(org.id)}
                disabled={pending}
                variant={org.id === ativaId ? 'secondary' : 'default'}
              >
                {org.id === ativaId ? 'Ativa' : 'Selecionar'}
              </Button>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}
