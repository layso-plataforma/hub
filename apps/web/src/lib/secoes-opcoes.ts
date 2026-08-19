// Opcoes fechadas das secoes do Lote 3a, mais o mapa grau->numero da coluna promovida.
// Modulo sem componente: registro (colunaPromovida) e componentes compartilham o mesmo
// vocabulario sem duplicar. Rotulos transcritos da origem (sis-avaliego).

export const SITUACOES_OCUPACAO = [
  { valor: 'ocupado', rotulo: 'Ocupado pelo proprietário' },
  { valor: 'locado', rotulo: 'Locado' },
  { valor: 'vago', rotulo: 'Vago' },
  { valor: 'em_reforma', rotulo: 'Em reforma' },
  { valor: 'em_construcao', rotulo: 'Em construção' },
] as const;

export const GRAUS_FUNDAMENTACAO = [
  { valor: 'fraco', rotulo: 'Fraco', numero: 1 },
  { valor: 'medio', rotulo: 'Médio', numero: 2 },
  { valor: 'forte', rotulo: 'Forte (recomendado)', numero: 3 },
] as const;

// Codigo do grau -> smallint 1/2/3 para avaliacoes.grau_fundamentacao. Invalido/vazio -> null.
export function grauFundamentacaoNumero(codigo: unknown): number | null {
  const g = GRAUS_FUNDAMENTACAO.find((x) => x.valor === codigo);
  return g ? g.numero : null;
}
