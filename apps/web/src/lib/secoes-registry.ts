import { type ComponentType } from 'react';
import {
  FinalidadeSecao,
  MetodologiaSecao,
  ObjetoSecao,
  SituacaoDocumentalSecao,
  type SecaoProps,
} from '../components/avaliacao-secoes';

// Registro das secoes reais. So dados/funcoes, nenhum componente definido aqui:
// mantem o Fast Refresh limpo (os componentes vivem em components/avaliacao-secoes.tsx).

export type SecaoDef = {
  Componente: ComponentType<SecaoProps>;
  // concluida = a secao tem conteudo relevante. Nunca "foi visitada".
  validar: (conteudo: Record<string, unknown>) => boolean;
  // Colunas promovidas em avaliacoes que esta secao alimenta, alem do jsonb.
  colunaPromovida?: (conteudo: Record<string, unknown>) => Record<string, unknown>;
};

function preenchido(v: unknown): boolean {
  return typeof v === 'string' && v.trim() !== '';
}

export const COMPONENTES_SECAO: Record<string, SecaoDef> = {
  metodologia: {
    Componente: MetodologiaSecao,
    validar: (c) => preenchido(c.descricao),
  },
  situacao_documental: {
    Componente: SituacaoDocumentalSecao,
    validar: (c) => preenchido(c.descricao),
  },
  finalidade: {
    Componente: FinalidadeSecao,
    validar: (c) => preenchido(c.finalidade),
    // Coluna promovida avaliacoes.finalidade (Mudanca B). Vazio grava null.
    colunaPromovida: (c) => ({ finalidade: preenchido(c.finalidade) ? c.finalidade : null }),
  },
  objeto: {
    Componente: ObjetoSecao,
    // concluida = tem conteudo: pelo menos matricula ou IPTU preenchido. Nunca por visita.
    validar: (c) => preenchido(c.matricula) || preenchido(c.iptu_inscricao),
  },
};
