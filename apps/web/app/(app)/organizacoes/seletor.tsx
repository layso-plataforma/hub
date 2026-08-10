'use client';

import { useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { useTrocarOrganizacao } from '@layso/core-auth/org';
import { Button } from '@layso/core-ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@layso/core-ui/card';

type Org = { id: string; razao_social: string; nome_fantasia: string | null };

export function SeletorOrganizacao({ orgs, ativaId }: { orgs: Org[]; ativaId: string | null }) {
  const trocar = useTrocarOrganizacao();
  const router = useRouter();
  const [pending, start] = useTransition();
  const [erro, setErro] = useState<string | null>(null);

  function selecionar(id: string) {
    setErro(null);
    start(async () => {
      try {
        await trocar(id);
        router.push('/imoveis');
      } catch {
        setErro('Não foi possível trocar de organização.');
      }
    });
  }

  return (
    <div className="mx-auto flex max-w-md flex-col gap-4 py-8">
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
