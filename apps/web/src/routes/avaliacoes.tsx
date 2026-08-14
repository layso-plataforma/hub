import { useState } from 'react';
import { Link, useNavigate } from 'react-router';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ClipboardList, Plus } from 'lucide-react';
import { Button } from '@layso/core-ui/button';
import { Badge } from '@layso/core-ui/badge';
import { avaliacoesQueryOptions, criarAvaliacao, fetchImoveis, queryKeys } from '../lib/queries';
import { aplicarPrefill } from '../lib/prefill-avaliacao';
import { situacaoAvaliacao } from '../lib/secoes-avaliacao';
import { formatarData } from '../lib/imovel-format';

const CLASSE_SELECT =
  'h-10 w-full rounded-md border border-input bg-background px-3 text-sm text-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring';

export function Avaliacoes() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [imovelId, setImovelId] = useState('');
  const [erro, setErro] = useState<string | null>(null);

  const { data: avaliacoes, isPending } = useQuery(avaliacoesQueryOptions);
  const { data: imoveisData } = useQuery({
    queryKey: queryKeys.imoveis(0),
    queryFn: () => fetchImoveis(0),
  });
  const imoveis = imoveisData?.imoveis ?? [];

  const criar = useMutation({
    mutationFn: async (id: string) => {
      const novoId = await criarAvaliacao(id);
      // Prefill de snapshot (Criterio 2). Best-effort: nunca lanca, nao derruba a criacao.
      await aplicarPrefill(novoId, id);
      return novoId;
    },
    onSuccess: async (novoId) => {
      await queryClient.invalidateQueries({ queryKey: queryKeys.avaliacoes });
      navigate(`/avaliacoes/${novoId}`);
    },
    onError: () => setErro('Não foi possível criar a avaliação.'),
  });

  function onCriar() {
    setErro(null);
    if (!imovelId) {
      setErro('Selecione um imóvel.');
      return;
    }
    criar.mutate(imovelId);
  }

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-foreground">Avaliações</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Avaliações técnicas de imóveis conforme ABNT NBR 14.653.
        </p>
      </div>

      {/* Nova avaliação */}
      <div className="rounded-lg border border-border bg-card p-5">
        <h2 className="text-base font-semibold text-foreground">Nova avaliação</h2>
        {imoveis.length === 0 ? (
          <p className="mt-2 text-sm text-muted-foreground">
            Cadastre um imóvel antes de criar uma avaliação.{' '}
            <Link to="/imoveis/novo" className="font-medium text-primary hover:underline">
              Novo imóvel
            </Link>
            .
          </p>
        ) : (
          <div className="mt-3 flex flex-col gap-3 sm:flex-row sm:items-end">
            <div className="flex flex-1 flex-col gap-1.5">
              <label htmlFor="imovel" className="text-sm font-medium text-foreground">
                Imóvel
              </label>
              <select
                id="imovel"
                value={imovelId}
                onChange={(e) => setImovelId(e.target.value)}
                className={CLASSE_SELECT}
              >
                <option value="">Selecione o imóvel</option>
                {imoveis.map((im) => (
                  <option key={im.id} value={im.id}>
                    {im.codigo_interno}
                    {im.titulo ? ` — ${im.titulo}` : ''}
                  </option>
                ))}
              </select>
            </div>
            <Button onClick={onCriar} disabled={criar.isPending} className="h-10 shrink-0">
              <Plus className="size-4" />
              {criar.isPending ? 'Criando...' : 'Criar avaliação'}
            </Button>
          </div>
        )}
        {erro && <p className="mt-2 text-sm text-destructive">{erro}</p>}
      </div>

      {/* Lista */}
      <div className="rounded-lg border border-border bg-card">
        {isPending ? (
          <p className="p-8 text-center text-sm text-muted-foreground">Carregando avaliações...</p>
        ) : (avaliacoes?.length ?? 0) === 0 ? (
          <div className="flex flex-col items-center justify-center gap-3 px-6 py-16 text-center">
            <ClipboardList className="size-12 text-neutral" />
            <p className="font-semibold text-foreground">Nenhuma avaliação ainda</p>
            <p className="text-sm text-muted-foreground">
              Crie a primeira avaliação selecionando um imóvel acima.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[640px] border-collapse text-sm">
              <thead>
                <tr className="border-b border-border bg-canvas text-left text-xs text-muted-foreground">
                  <th className="px-4 py-3 font-semibold">Número</th>
                  <th className="px-4 py-3 font-semibold">Imóvel</th>
                  <th className="px-4 py-3 font-semibold">Situação</th>
                  <th className="px-4 py-3 font-semibold">Criada em</th>
                </tr>
              </thead>
              <tbody>
                {avaliacoes?.map((a) => {
                  const sit = situacaoAvaliacao(a.situacao);
                  return (
                    <tr
                      key={a.id}
                      onClick={() => navigate(`/avaliacoes/${a.id}`)}
                      className="cursor-pointer border-b border-border last:border-0 hover:bg-canvas"
                    >
                      <td className="px-4 py-3 font-medium text-primary">{a.numero}</td>
                      <td className="px-4 py-3 text-foreground">{a.imoveis?.codigo_interno ?? '—'}</td>
                      <td className="px-4 py-3">
                        <Badge variant={sit.variante}>{sit.rotulo}</Badge>
                      </td>
                      <td className="px-4 py-3 text-muted-foreground">{formatarData(a.criado_em)}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
