import { type ComponentType } from 'react';
import {
  AvaliadorSecao,
  DoImovelSecao,
  FinalidadeSecao,
  LocalizacaoSecao,
  MetodologiaSecao,
  ObjetoSecao,
  SituacaoDocumentalSecao,
  type SecaoProps,
} from '../components/avaliacao-secoes';
import {
  preenchido,
  validarAvaliador,
  validarDoImovel,
  validarFinalidade,
  validarLocalizacao,
  validarMetodologia,
  validarObjeto,
  validarSituacaoDocumental,
} from './secoes-validacao';

// Registro das secoes reais. So dados/funcoes, nenhum componente definido aqui:
// mantem o Fast Refresh limpo (os componentes vivem em components/avaliacao-secoes.tsx).
// As regras de concluida vivem em secoes-validacao.ts, compartilhadas com o prefill.

export type SecaoDef = {
  Componente: ComponentType<SecaoProps>;
  // concluida = a secao tem conteudo relevante. Nunca "foi visitada" nem "prefill aconteceu".
  validar: (conteudo: Record<string, unknown>) => boolean;
  // Colunas promovidas em avaliacoes que esta secao alimenta, alem do jsonb.
  colunaPromovida?: (conteudo: Record<string, unknown>) => Record<string, unknown>;
};

export const COMPONENTES_SECAO: Record<string, SecaoDef> = {
  // Lote 1
  metodologia: { Componente: MetodologiaSecao, validar: validarMetodologia },
  situacao_documental: { Componente: SituacaoDocumentalSecao, validar: validarSituacaoDocumental },
  finalidade: {
    Componente: FinalidadeSecao,
    validar: validarFinalidade,
    // Coluna promovida avaliacoes.finalidade (Mudanca B). Vazio grava null.
    colunaPromovida: (c) => ({ finalidade: preenchido(c.finalidade) ? c.finalidade : null }),
  },
  objeto: { Componente: ObjetoSecao, validar: validarObjeto },
  // Lote 2a (snapshot, pre-preenchidas na criacao)
  avaliador: { Componente: AvaliadorSecao, validar: validarAvaliador },
  localizacao: { Componente: LocalizacaoSecao, validar: validarLocalizacao },
  do_imovel: { Componente: DoImovelSecao, validar: validarDoImovel },
};
