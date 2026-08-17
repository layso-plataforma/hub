// Peças puras da geração de documento (Lote 3.3b). Ficam fora do handler HTTP para o teste sem
// sessão cobrir a versão e o mapeamento sem precisar de banco. O endpoint (app.ts) fia isto ao
// core-docs (montar + renderizar) e à sessão (Storage + anexos + hash).

import type { DadosAvaliacao, Marca } from '@layso/core-docs';

// Proxima versao do documento (Opcao 2): maior metadados.versao existente + 1, ou 1 se nao ha.
export function proximaVersaoDocumento(anexos: Array<{ metadados: unknown }>): number {
  const versoes = anexos
    .map((a) =>
      a.metadados && typeof a.metadados === 'object'
        ? (a.metadados as Record<string, unknown>).versao
        : undefined,
    )
    .filter((v): v is number => typeof v === 'number' && Number.isFinite(v));
  return versoes.length === 0 ? 1 : Math.max(...versoes) + 1;
}

// Caminho do documento no bucket avaliacoes: {org}/{aval}/documento-v{n}.{ext}. Primeiro segmento
// e a org (a RLS do Storage extrai dali), como as fotos. PDF e DOCX da mesma versao coexistem.
export function caminhoDocumento(
  organizacaoId: string,
  avaliacaoId: string,
  versao: number,
  ext: 'pdf' | 'docx',
): string {
  return `${organizacaoId}/${avaliacaoId}/documento-v${versao}.${ext}`;
}

export type ColunasAvaliacao = {
  numero: string;
  finalidade: string | null;
  metodologia: string | null;
  data_vistoria: string | null;
  data_referencia: string | null;
  data_conclusao: string | null;
  valor_total: number | null;
  valor_terreno: number | null;
  valor_benfeitorias: number | null;
  valor_locacao_sugerido: number | null;
  valor_liquidacao_forcada: number | null;
  campo_arbitrio_pct: number | null;
  grau_fundamentacao: number | null;
};

export type LinhaSecao = { codigo_secao: string; conteudo: Record<string, unknown> | null };
export type FotoBytes = { dados: Buffer; legenda: string | null };

// Mapeia as linhas do banco para a entrada do core-docs. As secoes viram um mapa por codigo.
export function montarDadosAvaliacao(
  avaliacao: ColunasAvaliacao,
  secoes: LinhaSecao[],
  fotos: FotoBytes[],
  marca: Marca,
): DadosAvaliacao {
  const mapa: Record<string, Record<string, unknown>> = {};
  for (const s of secoes) mapa[s.codigo_secao] = s.conteudo ?? {};
  return { ...avaliacao, secoes: mapa, fotos, marca };
}
