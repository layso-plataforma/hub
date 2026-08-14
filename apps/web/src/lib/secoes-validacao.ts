// Regras de "concluida" por secao, num so lugar. concluida = a secao tem conteudo
// relevante, nunca "foi visitada" nem "prefill aconteceu". Centralizado para que o
// registro (check da sidebar) e o prefill de criacao usem a MESMA regra, sem divergir.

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
