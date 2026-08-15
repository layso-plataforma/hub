import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useParams } from 'react-router';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { ArrowLeft, Check } from 'lucide-react';
import { Button } from '@layso/core-ui/button';
import { Badge } from '@layso/core-ui/badge';
import { cn } from '@layso/core-ui/utils';
import {
  atualizarAvaliacao,
  fetchAvaliacao,
  queryKeys,
  salvarSecao,
  type AvaliacaoDetalhe,
} from '../lib/queries';
import { COMPONENTES_SECAO } from '../lib/secoes-registry';
import { situacaoAvaliacao, tituloSecao } from '../lib/secoes-avaliacao';

const DEBOUNCE_MS = 1000;

type Draft = { conteudo: Record<string, unknown>; concluida: boolean };
type Status = 'idle' | 'salvando' | 'salvo' | 'erro';

// concluida da secao: derivada da validacao nas secoes reais (verde = tem conteudo),
// manual (draft/banco) nas cascas ainda nao implementadas.
function ehConcluida(codigo: string, draft: Draft | undefined, fallback: boolean): boolean {
  const def = COMPONENTES_SECAO[codigo];
  if (def) return def.validar(draft?.conteudo ?? {});
  return draft?.concluida ?? fallback;
}

export function AvaliacaoEditor() {
  const { id } = useParams();
  const { data: aval, isPending } = useQuery({
    queryKey: queryKeys.avaliacao(id),
    queryFn: () => fetchAvaliacao(id as string),
    enabled: !!id,
    // Nao refazer o fetch durante a edicao: o autosave remenda o cache. Refetch atropelaria o rascunho.
    staleTime: Infinity,
    refetchOnWindowFocus: false,
  });

  if (isPending || !aval) {
    return <p className="text-sm text-muted-foreground">Carregando avaliação...</p>;
  }
  if (aval.avaliacao_secoes.length === 0) {
    return <p className="text-sm text-muted-foreground">Avaliação sem seções.</p>;
  }
  return <EditorCarregado aval={aval} avaliacaoId={aval.id} />;
}

function EditorCarregado({ aval, avaliacaoId }: { aval: AvaliacaoDetalhe; avaliacaoId: string }) {
  const queryClient = useQueryClient();
  const secoes = [...aval.avaliacao_secoes].sort((a, b) => a.ordem - b.ordem);
  const sit = situacaoAvaliacao(aval.situacao);

  const [drafts, setDrafts] = useState<Record<string, Draft>>(() =>
    Object.fromEntries(
      aval.avaliacao_secoes.map((s) => [s.codigo_secao, { conteudo: s.conteudo, concluida: s.concluida }]),
    ),
  );
  const [secaoAtiva, setSecaoAtiva] = useState(secoes[0]!.codigo_secao);
  const [status, setStatus] = useState<Status>('idle');

  const draftsRef = useRef(drafts);
  draftsRef.current = drafts;
  const secaoAtivaRef = useRef(secaoAtiva);
  secaoAtivaRef.current = secaoAtiva;
  const sujas = useRef<Set<string>>(new Set());
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  const salvar = useCallback(
    async (codigo: string) => {
      const d = draftsRef.current[codigo];
      if (!d) return;
      const def = COMPONENTES_SECAO[codigo];
      const concluida = def ? def.validar(d.conteudo) : d.concluida;
      setStatus('salvando');
      try {
        await salvarSecao(avaliacaoId, codigo, d.conteudo, concluida);
        // Colunas promovidas em avaliacoes (ex: finalidade), alem do jsonb.
        if (def?.colunaPromovida) {
          await atualizarAvaliacao(avaliacaoId, def.colunaPromovida(d.conteudo));
        }
        // Efeito relacional pos-save (ex: Solicitante grava pessoa + FK via endpoint).
        if (def?.efeitoPosSave) {
          await def.efeitoPosSave(avaliacaoId, d.conteudo);
        }
        sujas.current.delete(codigo);
        // Remenda so a secao salva no cache. Sem invalidar, sem refetch.
        queryClient.setQueryData<AvaliacaoDetalhe>(queryKeys.avaliacao(avaliacaoId), (old) =>
          old
            ? {
                ...old,
                avaliacao_secoes: old.avaliacao_secoes.map((s) =>
                  s.codigo_secao === codigo ? { ...s, conteudo: d.conteudo, concluida } : s,
                ),
              }
            : old,
        );
        setStatus('salvo');
      } catch (e) {
        // Nao engolir o erro em silencio: logar a causa real (status, mensagem, hint do PostgREST).
        // Falha nao descarta o rascunho: fica em drafts, e reenvia na proxima edicao ou no botao.
        console.error(`Falha ao salvar a secao "${codigo}":`, e);
        setStatus('erro');
      }
    },
    [avaliacaoId, queryClient],
  );

  const editar = useCallback(
    (codigo: string, patch: Partial<Draft>) => {
      setDrafts((prev) => ({ ...prev, [codigo]: { ...prev[codigo]!, ...patch } }));
      sujas.current.add(codigo);
      setStatus('idle');
      clearTimeout(timer.current);
      timer.current = setTimeout(() => void salvar(codigo), DEBOUNCE_MS);
    },
    [salvar],
  );

  const trocarSecao = useCallback(
    (codigo: string) => {
      clearTimeout(timer.current);
      const atual = secaoAtivaRef.current;
      if (sujas.current.has(atual)) void salvar(atual);
      setSecaoAtiva(codigo);
      setStatus('idle');
    },
    [salvar],
  );

  useEffect(() => {
    const pendentes = sujas.current;
    const t = timer;
    return () => {
      clearTimeout(t.current);
      pendentes.forEach((codigo) => void salvar(codigo));
    };
  }, [salvar]);

  useEffect(() => {
    const handler = (e: BeforeUnloadEvent) => {
      if (sujas.current.size > 0) {
        e.preventDefault();
        e.returnValue = '';
      }
    };
    window.addEventListener('beforeunload', handler);
    return () => window.removeEventListener('beforeunload', handler);
  }, []);

  const draftAtivo = drafts[secaoAtiva] ?? { conteudo: {}, concluida: false };
  const def = COMPONENTES_SECAO[secaoAtiva];
  const anotacoes =
    typeof draftAtivo.conteudo.anotacoes === 'string' ? (draftAtivo.conteudo.anotacoes as string) : '';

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
              const ativaAqui = s.codigo_secao === secaoAtiva;
              const concluida = ehConcluida(s.codigo_secao, drafts[s.codigo_secao], s.concluida);
              return (
                <li key={s.codigo_secao}>
                  <button
                    type="button"
                    onClick={() => trocarSecao(s.codigo_secao)}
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
                        concluida
                          ? 'bg-success-bg text-success'
                          : 'border border-border text-muted-foreground',
                      )}
                    >
                      {concluida ? <Check className="size-3" /> : s.ordem}
                    </span>
                    <span className="truncate">{tituloSecao(s.codigo_secao)}</span>
                  </button>
                </li>
              );
            })}
          </ol>
        </nav>

        {/* Conteudo da secao ativa */}
        <section className="flex flex-1 flex-col gap-4 rounded-lg border border-border bg-card p-5">
          <div>
            <h2 className="text-base font-semibold text-foreground">{tituloSecao(secaoAtiva)}</h2>
            {!def && (
              <p className="mt-1 text-sm text-muted-foreground">
                Casca da seção. O componente real com os campos mapeados entra depois. Por ora, o
                conteúdo é salvo automaticamente em <code>avaliacao_secoes.conteudo</code> (jsonb).
              </p>
            )}
          </div>

          {def ? (
            <def.Componente
              conteudo={draftAtivo.conteudo}
              onChange={(novo) => editar(secaoAtiva, { conteudo: novo })}
              lerSecao={(codigo) => drafts[codigo]?.conteudo}
            />
          ) : (
            <>
              <div className="flex flex-col gap-1.5">
                <label htmlFor="anotacoes" className="text-sm font-medium text-foreground">
                  Anotações (rascunho)
                </label>
                <textarea
                  id="anotacoes"
                  value={anotacoes}
                  onChange={(e) =>
                    editar(secaoAtiva, { conteudo: { ...draftAtivo.conteudo, anotacoes: e.target.value } })
                  }
                  rows={6}
                  placeholder="Digite e o texto é salvo sozinho após 1 segundo. Nada se perde ao trocar de seção."
                  className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
                />
              </div>
              <label className="flex items-center gap-2 text-sm text-foreground">
                <input
                  type="checkbox"
                  checked={draftAtivo.concluida}
                  onChange={(e) => editar(secaoAtiva, { concluida: e.target.checked })}
                  className="size-4 rounded border-input accent-primary"
                />
                Marcar como concluída
                <span className="text-xs text-muted-foreground">(manual, provisório)</span>
              </label>
              <p className="-mt-2 text-xs text-muted-foreground">
                Provisório: na versão final, a conclusão vem da validação dos campos obrigatórios da
                seção, não deste checkbox.
              </p>
            </>
          )}

          <div className="flex items-center gap-3">
            <Button
              variant="outline"
              onClick={() => void salvar(secaoAtiva)}
              disabled={status === 'salvando'}
              className="h-10"
            >
              Salvar agora
            </Button>
            <StatusAutosave status={status} />
          </div>
        </section>
      </div>
    </div>
  );
}

function StatusAutosave({ status }: { status: Status }) {
  if (status === 'salvando') return <span className="text-sm text-muted-foreground">Salvando…</span>;
  if (status === 'salvo') return <span className="text-sm text-success">Salvo</span>;
  if (status === 'erro')
    return (
      <span className="text-sm text-destructive">
        Falha ao salvar. Alterações preservadas; tentando de novo ao editar ou em "Salvar agora".
      </span>
    );
  return null;
}
