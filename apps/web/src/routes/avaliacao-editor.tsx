import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useParams } from 'react-router';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { ArrowLeft, Check, FileText, Lock } from 'lucide-react';
import { Button } from '@layso/core-ui/button';
import { Badge } from '@layso/core-ui/badge';
import { cn } from '@layso/core-ui/utils';
import {
  atualizarAvaliacao,
  concluirAvaliacao,
  fetchAvaliacao,
  gerarDocumento,
  listarDocumentos,
  queryKeys,
  reabrirAvaliacao,
  salvarSecao,
  type AvaliacaoDetalhe,
  type DocumentoAvaliacao,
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
  const [acaoStatus, setAcaoStatus] = useState<'idle' | 'processando' | 'erro'>('idle');
  const [acaoErro, setAcaoErro] = useState('');
  const [confirmandoReabrir, setConfirmandoReabrir] = useState(false);

  // Documento concluido e bloqueado: editor em modo leitura. A trava real e o trigger no banco
  // (0008); aqui e UX, para nao disparar autosave que bateria no trigger.
  const bloqueada = aval.bloqueada_em != null;

  const draftsRef = useRef(drafts);
  draftsRef.current = drafts;
  const secaoAtivaRef = useRef(secaoAtiva);
  secaoAtivaRef.current = secaoAtiva;
  const bloqueadaRef = useRef(bloqueada);
  bloqueadaRef.current = bloqueada;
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
      if (bloqueadaRef.current) return; // documento bloqueado: sem edicao nem autosave.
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

  // Finalizar: flush das pendencias (a coluna concluida persistida e o gate no banco), chama a
  // RPC, e recarrega para o cache pegar situacao/bloqueada_em novos (entra em modo leitura).
  const finalizar = async () => {
    setAcaoStatus('processando');
    setAcaoErro('');
    try {
      clearTimeout(timer.current);
      // Re-sincroniza a coluna concluida com a validacao atual antes do gate da RPC. O gate le a
      // coluna persistida (SQL nao roda o validar, que e JS), entao uma linha antiga salva por um
      // caminho que nao derivava concluida ficaria stale=false e travaria o Finalizar. Aqui
      // marcamos para re-salvar toda secao cuja UI-concluida discorda do que esta no banco, mais
      // as secoes sujas desta sessao. O salvarSecao grava concluida=validar(conteudo), curando.
      const paraSalvar = new Set(sujas.current);
      for (const s of secoes) {
        const uiConcluida = ehConcluida(s.codigo_secao, draftsRef.current[s.codigo_secao], s.concluida);
        if (uiConcluida !== s.concluida) paraSalvar.add(s.codigo_secao);
      }
      await Promise.all([...paraSalvar].map((c) => salvar(c)));
      await concluirAvaliacao(avaliacaoId);
      await queryClient.invalidateQueries({ queryKey: queryKeys.avaliacao(avaliacaoId) });
      setAcaoStatus('idle');
    } catch (e) {
      setAcaoErro(e instanceof Error ? e.message : 'Falha ao finalizar.');
      setAcaoStatus('erro');
    }
  };

  const reabrir = async () => {
    setAcaoStatus('processando');
    setAcaoErro('');
    try {
      await reabrirAvaliacao(avaliacaoId);
      await queryClient.invalidateQueries({ queryKey: queryKeys.avaliacao(avaliacaoId) });
      setConfirmandoReabrir(false);
      setAcaoStatus('idle');
    } catch (e) {
      setAcaoErro(e instanceof Error ? e.message : 'Falha ao reabrir.');
      setAcaoStatus('erro');
    }
  };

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

  // Gate do Finalizar: seções ainda não concluídas (mesma regra derivada de validar).
  const pendentes = secoes.filter(
    (s) => !ehConcluida(s.codigo_secao, drafts[s.codigo_secao], s.concluida),
  );

  return (
    <div className="flex flex-col gap-6">
      {/* Cabecalho */}
      <div className="flex items-start justify-between gap-3">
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

        {/* Acao de documento: Finalizar (editavel) ou Reabrir (bloqueada). */}
        <div className="flex shrink-0 flex-col items-end gap-1">
          {bloqueada ? (
            confirmandoReabrir ? (
              <div className="flex items-center gap-2">
                <span className="text-xs text-muted-foreground">Reabrir documento concluído?</span>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setConfirmandoReabrir(false)}
                  className="h-8"
                >
                  Cancelar
                </Button>
                <Button
                  size="sm"
                  onClick={() => void reabrir()}
                  disabled={acaoStatus === 'processando'}
                  className="h-8"
                >
                  {acaoStatus === 'processando' ? 'Reabrindo…' : 'Confirmar'}
                </Button>
              </div>
            ) : (
              <Button variant="outline" onClick={() => setConfirmandoReabrir(true)} className="h-10">
                Reabrir
              </Button>
            )
          ) : (
            <>
              <Button
                onClick={() => void finalizar()}
                disabled={pendentes.length > 0 || acaoStatus === 'processando'}
                className="h-10"
              >
                {acaoStatus === 'processando' ? 'Finalizando…' : 'Finalizar avaliação'}
              </Button>
              {pendentes.length > 0 ? (
                <p className="max-w-[300px] text-right text-xs text-muted-foreground">
                  Faltam {pendentes.length}:{' '}
                  {pendentes.map((s) => tituloSecao(s.codigo_secao)).join(', ')}
                </p>
              ) : null}
            </>
          )}
        </div>
      </div>

      {acaoStatus === 'erro' ? (
        <div className="rounded-lg border border-destructive/40 bg-destructive/10 px-4 py-3 text-sm font-medium text-destructive">
          {acaoErro}
        </div>
      ) : null}

      {bloqueada ? (
        <div className="flex items-center gap-2 rounded-lg border border-border bg-muted px-4 py-3 text-sm text-muted-foreground">
          <Lock className="size-4 shrink-0" />
          Avaliação concluída e bloqueada, em modo leitura. Reabra para editar.
        </div>
      ) : null}

      {bloqueada ? <PainelDocumentos avaliacaoId={avaliacaoId} /> : null}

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

          <fieldset
            disabled={bloqueada}
            className={cn('flex min-w-0 flex-col gap-4 border-0 p-0', bloqueada && 'opacity-75')}
          >
            {def ? (
              <def.Componente
                conteudo={draftAtivo.conteudo}
                onChange={(novo) => editar(secaoAtiva, { conteudo: novo })}
                lerSecao={(codigo) => drafts[codigo]?.conteudo}
                avaliacaoId={avaliacaoId}
                organizacaoId={aval.organizacao_id}
                somenteLeitura={bloqueada}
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
          </fieldset>

          {!bloqueada ? (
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
          ) : null}
        </section>
      </div>
    </div>
  );
}

// Painel de documento (Lote 3.3b), visivel so quando a avaliacao esta bloqueada (concluida). Gera
// pelo apps/api e lista as versoes; a de maior versao e a oficial. Download por signed URL.
function PainelDocumentos({ avaliacaoId }: { avaliacaoId: string }) {
  const [docs, setDocs] = useState<DocumentoAvaliacao[]>([]);
  const [carregando, setCarregando] = useState(true);
  const [gerando, setGerando] = useState(false);
  const [erro, setErro] = useState('');

  const carregar = useCallback(() => {
    setCarregando(true);
    listarDocumentos(avaliacaoId)
      .then((d) => setDocs(d))
      .catch((e: unknown) => setErro(e instanceof Error ? e.message : 'Falha ao listar documentos.'))
      .finally(() => setCarregando(false));
  }, [avaliacaoId]);

  useEffect(() => {
    carregar();
  }, [carregar]);

  const gerar = async () => {
    setGerando(true);
    setErro('');
    try {
      await gerarDocumento(avaliacaoId);
      carregar();
    } catch (e) {
      setErro(e instanceof Error ? e.message : 'Falha ao gerar o documento.');
    } finally {
      setGerando(false);
    }
  };

  const oficial = docs.length > 0 ? Math.max(...docs.map((d) => d.versao)) : 0;

  return (
    <div className="flex flex-col gap-3 rounded-lg border border-border bg-card p-5">
      <div className="flex items-center justify-between">
        <h2 className="text-base font-semibold text-foreground">Documento</h2>
        <Button onClick={() => void gerar()} disabled={gerando} className="h-9">
          {gerando ? 'Gerando…' : 'Gerar documento'}
        </Button>
      </div>
      {erro ? <p className="text-sm font-medium text-destructive">{erro}</p> : null}
      {carregando ? (
        <p className="text-sm text-muted-foreground">Carregando…</p>
      ) : docs.length === 0 ? (
        <p className="text-sm text-muted-foreground">Nenhum documento gerado ainda.</p>
      ) : (
        <ul className="flex flex-col gap-2">
          {[...new Set(docs.map((d) => d.versao))]
            .sort((a, b) => b - a)
            .map((v) => {
              const arquivos = docs
                .filter((d) => d.versao === v)
                .sort((a, b) => a.formato.localeCompare(b.formato));
              return (
                <li
                  key={v}
                  className="flex items-center justify-between rounded-md border border-border px-3 py-2 text-sm"
                >
                  <span className="flex items-center gap-2 text-foreground">
                    <FileText className="size-4 text-muted-foreground" />
                    Versão {v}
                    {v === oficial ? <Badge variant="success">Oficial</Badge> : null}
                  </span>
                  <span className="flex items-center gap-3">
                    {arquivos.map((a) => (
                      <a
                        key={a.id}
                        href={a.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="font-medium text-primary hover:underline"
                      >
                        {a.formato.toUpperCase()}
                      </a>
                    ))}
                  </span>
                </li>
              );
            })}
        </ul>
      )}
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
