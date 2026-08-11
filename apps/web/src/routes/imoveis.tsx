import { useState } from 'react';
import { Link } from 'react-router';
import { keepPreviousData, useQuery, useQueryClient } from '@tanstack/react-query';
import { fetchImoveis, fetchMembros, fetchOrgAtiva, PAGE_SIZE, queryKeys } from '../lib/queries';
import { Button } from '@layso/core-ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@layso/core-ui/card';

export function Imoveis() {
  const [page, setPage] = useState(0);
  const queryClient = useQueryClient();

  const { data, isPending, isError } = useQuery({
    queryKey: queryKeys.imoveis(page),
    queryFn: () => fetchImoveis(page),
    placeholderData: keepPreviousData,
  });

  const total = data?.total ?? 0;
  const totalPaginas = Math.max(1, Math.ceil(total / PAGE_SIZE));

  function prefetchProxima() {
    if (page + 1 < totalPaginas) {
      void queryClient.prefetchQuery({
        queryKey: queryKeys.imoveis(page + 1),
        queryFn: () => fetchImoveis(page + 1),
      });
    }
  }

  async function prefetchNovo() {
    const org = await fetchOrgAtiva();
    if (org) {
      void queryClient.prefetchQuery({
        queryKey: queryKeys.membros(org),
        queryFn: () => fetchMembros(org),
      });
    }
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-semibold tracking-tight">Imóveis</h1>
        <Button asChild onMouseEnter={prefetchNovo}>
          <Link to="/imoveis/novo">Novo imóvel</Link>
        </Button>
      </div>

      {isPending && <p className="text-sm text-muted-foreground">Carregando imóveis...</p>}
      {isError && <p className="text-sm text-destructive">Não foi possível carregar os imóveis.</p>}

      {data && data.imoveis.length === 0 && (
        <Card>
          <CardContent className="p-6 text-sm text-muted-foreground">
            Nenhum imóvel cadastrado ainda.
          </CardContent>
        </Card>
      )}

      {data && data.imoveis.length > 0 && (
        <>
          <div className="grid gap-3">
            {data.imoveis.map((imovel) => (
              <Card key={imovel.id}>
                <CardHeader>
                  <CardTitle className="text-base">{imovel.titulo ?? imovel.codigo_interno}</CardTitle>
                </CardHeader>
                <CardContent className="flex gap-4 text-sm text-muted-foreground">
                  <span>{imovel.codigo_interno}</span>
                  <span>{imovel.tipo}</span>
                  <span>{imovel.situacao}</span>
                </CardContent>
              </Card>
            ))}
          </div>

          <div className="flex items-center justify-between">
            <Button
              variant="outline"
              size="sm"
              disabled={page === 0}
              onClick={() => setPage((p) => Math.max(0, p - 1))}
            >
              Anterior
            </Button>
            <span className="text-sm text-muted-foreground">
              Página {page + 1} de {totalPaginas}, {total} no total
            </span>
            <Button
              variant="outline"
              size="sm"
              disabled={page + 1 >= totalPaginas}
              onMouseEnter={prefetchProxima}
              onClick={() => setPage((p) => p + 1)}
            >
              Próxima
            </Button>
          </div>
        </>
      )}
    </div>
  );
}
