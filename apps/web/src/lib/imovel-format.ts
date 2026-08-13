// Traducao dos enums reais de imovel para rotulo e semantica visual.
// Fonte: enums em supabase/migrations/0001_fundacao.sql.

type Variante = 'info' | 'success' | 'warning' | 'neutral';

export const TIPOS_IMOVEL = [
  'apartamento',
  'casa',
  'terreno',
  'sala_comercial',
  'loja',
  'galpao',
  'sitio',
  'fazenda',
  'chacara',
  'predio',
  'garagem',
  'outro',
] as const;

export const SITUACOES_IMOVEL = [
  'rascunho',
  'disponivel',
  'reservado',
  'em_negociacao',
  'alugado',
  'vendido',
  'inativo',
] as const;

export const FINALIDADES_IMOVEL = ['venda', 'locacao', 'venda_e_locacao', 'nenhuma'] as const;

export const UF_ESTADOS = [
  'AC', 'AL', 'AP', 'AM', 'BA', 'CE', 'DF', 'ES', 'GO', 'MA', 'MT', 'MS', 'MG',
  'PA', 'PB', 'PR', 'PE', 'PI', 'RJ', 'RN', 'RS', 'RO', 'RR', 'SC', 'SP', 'SE', 'TO',
] as const;

const ROTULO_TIPO: Record<string, string> = {
  apartamento: 'Apartamento',
  casa: 'Casa',
  terreno: 'Terreno',
  sala_comercial: 'Sala comercial',
  loja: 'Loja',
  galpao: 'Galpão',
  sitio: 'Sítio',
  fazenda: 'Fazenda',
  chacara: 'Chácara',
  predio: 'Prédio',
  garagem: 'Garagem',
  outro: 'Outro',
};

const ROTULO_SITUACAO: Record<string, string> = {
  rascunho: 'Rascunho',
  disponivel: 'Disponível',
  reservado: 'Reservado',
  em_negociacao: 'Em negociação',
  alugado: 'Alugado',
  vendido: 'Vendido',
  inativo: 'Inativo',
};

const VARIANTE_SITUACAO: Record<string, Variante> = {
  rascunho: 'neutral',
  disponivel: 'success',
  reservado: 'info',
  em_negociacao: 'warning',
  alugado: 'neutral',
  vendido: 'neutral',
  inativo: 'neutral',
};

const ROTULO_FINALIDADE: Record<string, string> = {
  venda: 'Venda',
  locacao: 'Locação',
  venda_e_locacao: 'Venda e locação',
  nenhuma: '—',
};

export function rotuloTipo(tipo: string): string {
  return ROTULO_TIPO[tipo] ?? tipo;
}

export function rotuloSituacao(situacao: string): string {
  return ROTULO_SITUACAO[situacao] ?? situacao;
}

export function varianteSituacao(situacao: string): Variante {
  return VARIANTE_SITUACAO[situacao] ?? 'neutral';
}

export function rotuloFinalidade(finalidade: string): string {
  return ROTULO_FINALIDADE[finalidade] ?? finalidade;
}

const MOEDA = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' });

function formatarMoeda(valor: number): string {
  return MOEDA.format(valor);
}

// Valor exibido conforme a finalidade. Venda usa valor_venda; locacao usa valor_locacao/mes;
// venda_e_locacao prioriza o valor de venda. Sem valor aplicavel, traco.
export function valorDoImovel(im: {
  finalidade: string;
  valor_venda: number | null;
  valor_locacao: number | null;
}): string {
  if (im.finalidade === 'locacao') {
    return im.valor_locacao != null ? `${formatarMoeda(im.valor_locacao)}/mês` : '—';
  }
  if (im.finalidade === 'venda' || im.finalidade === 'venda_e_locacao') {
    return im.valor_venda != null ? formatarMoeda(im.valor_venda) : '—';
  }
  return '—';
}

const DATA = new Intl.DateTimeFormat('pt-BR', { day: '2-digit', month: '2-digit', year: 'numeric' });

export function formatarData(iso: string | null): string {
  if (!iso) return '—';
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? '—' : DATA.format(d);
}

export function area(im: { area_privativa: number | null; area_total: number | null }): string | null {
  const a = im.area_privativa ?? im.area_total;
  if (a == null) return null;
  // Remove zeros a direita: 120,00 -> 120 m². Mantem decimais significativos.
  const n = Number(a);
  const txt = Number.isInteger(n) ? String(n) : String(n).replace('.', ',');
  return `${txt} m²`;
}
