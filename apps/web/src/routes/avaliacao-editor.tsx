import { useState } from 'react';
import { Link, useParams } from 'react-router';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ArrowLeft, Check } from 'lucide-react';
import { Button } from '@layso/core-ui/button';
import { Badge } from '@layso/core-ui/badge';
import { cn } from '@layso/core-ui/utils';
import {
  fetchAvaliacao,
  queryKeys,
  salvarSecao,
  type SecaoAvaliacao,
} from '../lib/queries';
import { situacaoAvaliacao, tituloSecao } from '../lib/secoes-avaliacao';

export function AvaliacaoEditor() {
  const { id } = useParams();
  const [secaoAtiva, setSecaoAtiva] = useState<string | null>(null);

  const { data: aval, isPending } = useQuery({
    queryKey: queryKeys.avaliacao(id),
    queryFn: () => fetchAvaliacao(id as string),
    enabled: !!id,
  });

  if (isPending || !aval) {
    return <p className="text-sm text-muted-foreground">Carregando avaliação...</p>;
  }

  const secoes = [...aval.avaliacao_secoes].sort((a, b) => a.ordem - b.ordem);
  const ativa = secoes.find((s) => s.codigo_secao === secaoAtiva) ?? secoes[0];
  const sit = situacaoAvaliacao(aval.situacao);

  if (!ativa) {
    return <p className="text-sm text-muted-foreground">Avaliação sem seções.</p>;
  }

  return (
    <div className="flex flex-col gap-6">
      {/* Cabecalho */}
      <div className="flex items-start gap-3">
        <Button asChild variant="outline" size="icon" className="size-9 shrink-0">
          <Link to="/avaliacoes" aria-label="Voltar">
            <ArrowLeft className="size-4" />
          </Link>
        </Button>
        <div>
          <div className="flex items-center gap-3">
            <h1 className="text-2xl font-semibold tracking-tight text-foreground">{aval.numero}</h1>
            <Badge variant={sit.variante}>{sit.rotulo}</Badge>
          </div>
          <p className="mt-1 text-sm text-muted-foreground">
            Imóvel {aval.imoveis?.codigo_interno ?? '—'}
            {aval.imoveis?.titulo ? ` — ${aval.imoveis.titulo}` : ''}
          </p>
        </div>
      </div>

      <div className="flex flex-col gap-6 lg:flex-row lg:items-start">
        {/* Navegacao das secoes */}
        <nav className="rounded-lg border border-border bg-card p-2 lg:w-72 lg:shrink-0">
          <ol className="flex flex-col">
            {secoes.map((s) => {
              const ativaAqui = s.codigo_secao === ativa.codigo_secao;
              return (
                <li key={s.codigo_secao}>
                  <button
                    type="button"
                    onClick={() => setSecaoAtiva(s.codigo_secao)}
                    className={cn(
                      'flex w-full items-center gap-3 rounded-md px-3 py-2 text-left text-sm transition-colors',
                      ativaAqui
                        ? 'bg-primary-soft font-medium text-foreground'
                        : 'text-muted-foreground hover:bg-muted hover:text-foreground',
                    )}
                  >
                    <span
                      className={cn(
                        'flex size-5 shrink-0 items-center justify-center rounded-full text-xs',
                        s.concluida
                          ? 'bg-success-bg text-success'
                          : 'border border-border text-muted-foreground',
                      )}
                    >
                      {s.concluida ? <Check className="size-3" /> : s.ordem}
                    </span>
                    <span className="truncate">{tituloSecao(s.codigo_secao)}</span>
                  </button>
                </li>
              );
            })}
          </ol>
        </nav>

        {/* Conteudo da secao ativa */}
        <SecaoShell key={ativa.codigo_secao} avaliacaoId={aval.id} secao={ativa} />
      </div>
    </div>
  );
}

function SecaoShell({ avaliacaoId, secao }: { avaliacaoId: string; secao: SecaoAvaliacao }) {
  const queryClient = useQueryClient();
  const [anotacoes, setAnotacoes] = useState(
    typeof secao.conteudo?.anotacoes === 'string' ? (secao.conteudo.anotacoes as string) : '',
  );
  const [concluida, setConcluida] = useState(secao.concluida);

  const salvar = useMutation({
    // Merge: preserva o conteudo existente (ex: defaults do template) e adiciona a anotacao.
    mutationFn: () =>
      salvarSecao(avaliacaoId, secao.codigo_secao, { ...secao.conteudo, anotacoes }, concluida),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: queryKeys.avaliacao(avaliacaoId) }),
  });

  return (
    <section className="flex flex-1 flex-col gap-4 rounded-lg border border-border bg-card p-5">
      <div>
        <h2 className="text-base font-semibold text-foreground">{tituloSecao(secao.codigo_secao)}</h2>
        <p className="mt-1 text-sm text-muted-foreground">
          Casca da seção. O componente real com os campos mapeados entra na Etapa 2. Por ora, o
          conteúdo é salvo em <code>avaliacao_secoes.conteudo</code> (jsonb).
        </p>
      </div>

      <div className="flex flex-col gap-1.5">
        <label htmlFor="anotacoes" className="text-sm font-medium text-foreground">
          Anotações (rascunho)
        </label>
        <textarea
          id="anotacoes"
          value={anotacoes}
          onChange={(e) => setAnotacoes(e.target.value)}
          rows={6}
          placeholder="Anotações temporárias desta seção, salvas no jsonb."
          className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
        />
      </div>

      <label className="flex items-center gap-2 text-sm text-foreground">
        <input
          type="checkbox"
          checked={concluida}
          onChange={(e) => setConcluida(e.target.checked)}
          className="size-4 rounded border-input accent-primary"
        />
        Marcar seção como concluída
      </label>

      <div className="flex items-center gap-3">
        <Button onClick={() => salvar.mutate()} disabled={salvar.isPending} className="h-10">
          {salvar.isPending ? 'Salvando...' : 'Salvar seção'}
        </Button>
        {salvar.isSuccess && !salvar.isPending && (
          <span className="text-sm text-success">Salvo.</span>
        )}
        {salvar.isError && <span className="text-sm text-destructive">Falha ao salvar.</span>}
      </div>
    </section>
  );
}
