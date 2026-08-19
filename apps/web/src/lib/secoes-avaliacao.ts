// Titulos das 15 secoes por codigo (o banco guarda so o codigo_secao).
// Ordem canonica vem de avaliacao_secoes.ordem, semeada pelo template.
export const TITULO_SECAO: Record<string, string> = {
  solicitante: 'Solicitante',
  avaliador: 'Avaliador',
  finalidade: 'Finalidade',
  objeto: 'Objeto',
  vistoria: 'Vistoria',
  localizacao: 'Localização',
  do_imovel: 'Do Imóvel',
  situacao_documental: 'Situação Documental',
  fatores: 'Fatores',
  metodologia: 'Metodologia',
  valores: 'Valores',
  conclusao: 'Conclusão',
  liquidacao: 'Liquidação',
  justificativa: 'Justificativa',
  consideracoes_finais: 'Considerações Finais',
};

type Variante = 'neutral' | 'info' | 'success' | 'warning' | 'danger';

// enum app.situacao_avaliacao: rascunho, em_revisao, concluida, cancelada
export const SITUACAO_AVALIACAO: Record<string, { rotulo: string; variante: Variante }> = {
  rascunho: { rotulo: 'Rascunho', variante: 'neutral' },
  em_revisao: { rotulo: 'Em revisão', variante: 'warning' },
  concluida: { rotulo: 'Concluída', variante: 'success' },
  cancelada: { rotulo: 'Cancelada', variante: 'danger' },
};

export function tituloSecao(codigo: string): string {
  return TITULO_SECAO[codigo] ?? codigo;
}

export function situacaoAvaliacao(situacao: string): { rotulo: string; variante: Variante } {
  return SITUACAO_AVALIACAO[situacao] ?? { rotulo: situacao, variante: 'neutral' };
}
