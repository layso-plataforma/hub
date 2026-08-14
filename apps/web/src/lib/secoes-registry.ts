import { type ComponentType } from 'react';
import {
  AvaliadorSecao,
  DoImovelSecao,
  FinalidadeSecao,
  LocalizacaoSecao,
  MetodologiaSecao,
  ObjetoSecao,
  SituacaoDocumentalSecao,
  SolicitanteSecao,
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
  validarSolicitante,
} from './secoes-validacao';
import { salvarSolicitante } from './queries';

// Registro das secoes reais. So dados/funcoes, nenhum componente definido aqui:
// mantem o Fast Refresh limpo (os componentes vivem em components/avaliacao-secoes.tsx).
// As regras de concluida vivem em secoes-validacao.ts, compartilhadas com o prefill.

export type SecaoDef = {
  Componente: ComponentType<SecaoProps>;
  // concluida = a secao tem conteudo relevante. Nunca "foi visitada" nem "prefill aconteceu".
  validar: (conteudo: Record<string, unknown>) => boolean;
  // Colunas promovidas em avaliacoes que esta secao alimenta, alem do jsonb.
  colunaPromovida?: (conteudo: Record<string, unknown>) => Record<string, unknown>;
  // Efeito depois de gravar o jsonb: escrita relacional que nao cabe num update simples
  // (ex: Solicitante grava pessoa + FK via endpoint). Roda no salvar, depois do salvarSecao.
  efeitoPosSave?: (avaliacaoId: string, conteudo: Record<string, unknown>) => Promise<void>;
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
  // Lote 2b (snapshot + pessoa/FK)
  solicitante: {
    Componente: SolicitanteSecao,
    validar: validarSolicitante,
    // So vincula a pessoa quando nome e CPF estao validos. Salvar parcial grava so o jsonb.
    efeitoPosSave: async (avaliacaoId, c) => {
      if (!validarSolicitante(c)) return;
      await salvarSolicitante(avaliacaoId, {
        nome: typeof c.nome === 'string' ? c.nome : '',
        cpf: typeof c.cpf === 'string' ? c.cpf : '',
        rg: typeof c.rg === 'string' ? c.rg : undefined,
        estado_civil: typeof c.estado_civil === 'string' ? c.estado_civil : undefined,
        nacionalidade: typeof c.nacionalidade === 'string' ? c.nacionalidade : undefined,
        profissao: typeof c.profissao === 'string' ? c.profissao : undefined,
      });
    },
  },
};
