// Regras de "concluida" por secao, num so lugar. concluida = a secao tem conteudo
// relevante, nunca "foi visitada" nem "prefill aconteceu". Centralizado para que o
// registro (check da sidebar) e o prefill de criacao usem a MESMA regra, sem divergir.

import { isValidCPF, isValidFullName } from './mascaras';
import { currencyToNumber } from './moeda';

type Conteudo = Record<string, unknown>;

export function preenchido(v: unknown): boolean {
  return typeof v === 'string' && v.trim() !== '';
}

// Lote 1
export const validarMetodologia = (c: Conteudo): boolean => preenchido(c.descricao);
export const validarSituacaoDocumental = (c: Conteudo): boolean => preenchido(c.descricao);
export const validarFinalidade = (c: Conteudo): boolean => preenchido(c.finalidade);
// Objeto: tem conteudo = ao menos matricula ou IPTU. Nunca por visita.
export const validarObjeto = (c: Conteudo): boolean =>
  preenchido(c.matricula) || preenchido(c.iptu_inscricao);

// Lote 2a
export const validarAvaliador = (c: Conteudo): boolean =>
  preenchido(c.nome) && preenchido(c.email) && preenchido(c.telefone);
export const validarLocalizacao = (c: Conteudo): boolean =>
  preenchido(c.cep) && preenchido(c.logradouro) && preenchido(c.cidade) && preenchido(c.uf);
export const validarDoImovel = (c: Conteudo): boolean =>
  preenchido(c.tipo) &&
  preenchido(c.descricao) &&
  preenchido(c.area_terreno) &&
  preenchido(c.area_construida);

// Lote 2b. Fiel a origem: nome valido e CPF sempre exigidos; digito verificador do CPF
// so no ramo nacional (estrangeiro pode ter CPF sem passar pelo verificador brasileiro).
export const validarSolicitante = (c: Conteudo): boolean => {
  const nomeOk = typeof c.nome === 'string' && isValidFullName(c.nome);
  if (!nomeOk || !preenchido(c.cpf)) return false;
  if (c.estrangeiro === true) return true;
  return typeof c.cpf === 'string' && isValidCPF(c.cpf);
};

// Lote 3a
function temFator(v: unknown): boolean {
  return Array.isArray(v) && v.some((x) => typeof x === 'string' && x.trim() !== '');
}

export const validarVistoria = (c: Conteudo): boolean =>
  preenchido(c.data_vistoria) && preenchido(c.situacao_ocupacao);
export const validarFatores = (c: Conteudo): boolean =>
  temFator(c.valorizacao) || temFator(c.depreciacao);
export const validarJustificativa = (c: Conteudo): boolean => preenchido(c.grau_fundamentacao);

// Lote 3b. concluida = tem ao menos um valor de metodo (valorMedio > 0).
export const validarValores = (c: Conteudo): boolean =>
  currencyToNumber(typeof c.valor_medio === 'string' ? c.valor_medio : '') > 0;

// Lote 3c. concluida = tem o valor final (Conclusao), o valor de liquidacao (Liquidacao, derivado
// do final), e cidade + data do documento (Consideracoes Finais). Nunca por visita.
export const validarConclusao = (c: Conteudo): boolean =>
  currencyToNumber(typeof c.valor_final === 'string' ? c.valor_final : '') > 0;
export const validarLiquidacao = (c: Conteudo): boolean =>
  currencyToNumber(typeof c.valor_liquidacao === 'string' ? c.valor_liquidacao : '') > 0;
export const validarConsideracoesFinais = (c: Conteudo): boolean =>
  preenchido(c.cidade_parecer) && preenchido(c.data_parecer);
