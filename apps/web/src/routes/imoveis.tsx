import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router';
import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { Building2, ChevronLeft, ChevronRight, Plus, Search } from 'lucide-react';
import { Button } from '@layso/core-ui/button';
import { Input } from '@layso/core-ui/input';
import { Badge } from '@layso/core-ui/badge';
import { cn } from '@layso/core-ui/utils';
import { PAGE_SIZE, fetchImoveis, queryKeys, type FiltrosImoveis } from '../lib/queries';
import {
  FINALIDADES_IMOVEL,
  SITUACOES_IMOVEL,
  TIPOS_IMOVEL,
  area,
  formatarData,
  rotuloFinalidade,
  rotuloSituacao,
  rotuloTipo,
  valorDoImovel,
  varianteSituacao,
} from '../lib/imovel-format';

const CLASSE_SELECT =
  'h-10 rounded-md border border-input bg-background px-3 text-sm text-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring';

function rotuloFinalidadeFiltro(f: string): string {
  return f === 'nenhuma' ? 'Sem finalidade' : rotuloFinalidade(f);
}

export function Imoveis() {
  const [buscaInput, setBuscaInput] = useState('');
  const [busca, setBusca] = useState('');
  const [situacao, setSituacao] = useState('');
  const [finalidade, setFinalidade] = useState('');
  const [tipo, setTipo] = useState('');
  const [page, setPage] = useState(0);

  // Debounce da busca. Reseta a pagina a cada novo termo.
  useEffect(() => {
    const id = setTimeout(() => {
      setBusca(buscaInput);
      setPage(0);
    }, 300);
    return () => clearTimeout(id);
  }, [buscaInput]);

  const filtros: FiltrosImoveis = useMemo(() => {
    const f: FiltrosImoveis = {};
    if (busca) f.busca = busca;
    if (situacao) f.situacao = situacao;
    if (finalidade) f.finalidade = finalidade;
    if (tipo) f.tipo = tipo;
    return f;
  }, [busca, situacao, finalidade, tipo]);

  const { data, isPending } = useQuery({
    queryKey: queryKeys.imoveis(page, filtros),
    queryFn: () => fetchImoveis(page, filtros),
    placeholderData: keepPreviousData,
  });

  const imoveis = data?.imoveis ?? [];
  const total = data?.total ?? 0;
  const totalPaginas = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const inicio = total === 0 ? 0 : page * PAGE_SIZE + 1;
  const fim = Math.min(total, (page + 1) * PAGE_SIZE);
  const temFiltro = Boolean(busca || situacao || finalidade || tipo);

  function trocarFiltro(set: (v: string) => void, valor: string) {
    set(valor);
    setPage(0);
  }

  function limpar() {
    setBuscaInput('');
    setBusca('');
    setSituacao('');
    setFinalidade('');
    setTipo('');
    setPage(0);
  }

  return (
    <div className="flex flex-col gap-6">
      {/* Cabecalho */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-foreground">Imóveis</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Gerencie e acompanhe todos os imóveis cadastrados.
          </p>
        </div>
        <Button asChild className="h-10 shrink-0">
          <Link to="/imoveis/novo">
            <Plus className="size-4" />
            Novo imóvel
          </Link>
        </Button>
      </div>

      {/* Card com toolbar, tabela e paginacao */}
      <div className="rounded-lg border border-border bg-card">
        {/* Toolbar */}
        <div className="flex flex-col gap-3 border-b border-border p-4">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={buscaInput}
              onChange={(e) => setBuscaInput(e.target.value)}
              placeholder="Buscar por referência ou título..."
              className="h-10 pl-9"
            />
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <select
              value={situacao}
              onChange={(e) => trocarFiltro(setSituacao, e.target.value)}
              className={CLASSE_SELECT}
              aria-label="Filtrar por status"
            >
              <option value="">Todos os status</option>
              {SITUACOES_IMOVEL.map((s) => (
                <option key={s} value={s}>
                  {rotuloSituacao(s)}
                </option>
              ))}
            </select>
            <select
              value={tipo}
              onChange={(e) => trocarFiltro(setTipo, e.target.value)}
              className={CLASSE_SELECT}
              aria-label="Filtrar por tipo"
            >
              <option value="">Todos os tipos</option>
              {TIPOS_IMOVEL.map((t) => (
                <option key={t} value={t}>
                  {rotuloTipo(t)}
                </option>
              ))}
            </select>
            <select
              value={finalidade}
              onChange={(e) => trocarFiltro(setFinalidade, e.target.value)}
              className={CLASSE_SELECT}
              aria-label="Filtrar por finalidade"
            >
              <option value="">Todas as finalidades</option>
              {FINALIDADES_IMOVEL.map((f) => (
                <option key={f} value={f}>
                  {rotuloFinalidadeFiltro(f)}
                </option>
              ))}
            </select>
            {temFiltro && (
              <button
                type="button"
                onClick={limpar}
                className="text-sm font-medium text-primary hover:underline"
              >
                Limpar filtros
              </button>
            )}
          </div>
        </div>

        {/* Tabela ou estados */}
        {isPending ? (
          <p className="p-8 text-center text-sm text-muted-foreground">Carregando imóveis...</p>
        ) : total === 0 ? (
          <div className="flex flex-col items-center justify-center gap-3 px-6 py-16 text-center">
            <Building2 className="size-12 text-neutral" />
            <p className="font-semibold text-foreground">Nenhum imóvel encontrado</p>
            <p className="text-sm text-muted-foreground">
              {temFiltro
                ? 'Não encontramos imóveis com os filtros selecionados.'
                : 'Comece cadastrando o primeiro imóvel.'}
            </p>
            {temFiltro ? (
              <Button variant="outline" onClick={limpar} className="h-10">
                Limpar filtros
              </Button>
            ) : (
              <Button asChild className="h-10">
                <Link to="/imoveis/novo">
                  <Plus className="size-4" />
                  Novo imóvel
                </Link>
              </Button>
            )}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[880px] border-collapse text-sm">
              <thead>
                <tr className="border-b border-border bg-canvas text-left text-xs text-muted-foreground">
                  <th className="px-4 py-3 font-semibold">Referência</th>
                  <th className="px-4 py-3 font-semibold">Endereço</th>
                  <th className="px-4 py-3 font-semibold">Tipo</th>
                  <th className="px-4 py-3 font-semibold">Finalidade</th>
                  <th className="px-4 py-3 font-semibold">Status</th>
                  <th className="px-4 py-3 font-semibold">Valor</th>
                  <th className="px-4 py-3 font-semibold">Atualizado em</th>
                </tr>
              </thead>
              <tbody>
                {imoveis.map((im) => {
                  const end = im.enderecos;
                  const linha1 = end
                    ? [end.logradouro, end.numero].filter(Boolean).join(', ')
                    : '—';
                  const linha2 = end
                    ? [end.bairro, end.cidade && `${end.cidade} - ${end.uf}`]
                        .filter(Boolean)
                        .join(', ')
                    : '';
                  const m2 = area(im);
                  return (
                    <tr
                      key={im.id}
                      className="border-b border-border align-top last:border-0 hover:bg-canvas"
                    >
                      <td className="px-4 py-3">
                        <span className="font-medium text-primary">{im.codigo_interno}</span>
                      </td>
                      <td className="px-4 py-3">
                        <p className="text-foreground">{linha1}</p>
                        {linha2 && <p className="text-muted-foreground">{linha2}</p>}
                      </td>
                      <td className="px-4 py-3">
                        <p className="text-foreground">{rotuloTipo(im.tipo)}</p>
                        {m2 && <p className="text-muted-foreground">{m2}</p>}
                      </td>
                      <td className="px-4 py-3 text-foreground">{rotuloFinalidade(im.finalidade)}</td>
                      <td className="px-4 py-3">
                        <Badge variant={varianteSituacao(im.situacao)}>
                          {rotuloSituacao(im.situacao)}
                        </Badge>
                      </td>
                      <td className="px-4 py-3 font-medium text-foreground">{valorDoImovel(im)}</td>
                      <td className="px-4 py-3 text-muted-foreground">
                        {formatarData(im.atualizado_em)}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        {/* Paginacao */}
        {total > 0 && (
          <div className="flex flex-col gap-3 border-t border-border p-4 text-sm sm:flex-row sm:items-center sm:justify-between">
            <p className="text-muted-foreground">
              Mostrando {inicio} a {fim} de {total} imóveis
            </p>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setPage((p) => Math.max(0, p - 1))}
                disabled={page === 0}
                aria-label="Página anterior"
                className={cn(
                  'flex size-9 items-center justify-center rounded-md border border-border text-foreground transition-colors hover:bg-muted',
                  'disabled:pointer-events-none disabled:opacity-40',
                )}
              >
                <ChevronLeft className="size-4" />
              </button>
              <span className="text-muted-foreground">
                Página {page + 1} de {totalPaginas}
              </span>
              <button
                type="button"
                onClick={() => setPage((p) => (p + 1 < totalPaginas ? p + 1 : p))}
                disabled={page + 1 >= totalPaginas}
                aria-label="Próxima página"
                className={cn(
                  'flex size-9 items-center justify-center rounded-md border border-border text-foreground transition-colors hover:bg-muted',
                  'disabled:pointer-events-none disabled:opacity-40',
                )}
              >
                <ChevronRight className="size-4" />
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
