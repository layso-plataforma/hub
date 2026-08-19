import { type ComponentType } from 'react';
import {
  AvaliadorSecao,
  ConclusaoSecao,
  ConsideracoesFinaisSecao,
  DoImovelSecao,
  FatoresSecao,
  FinalidadeSecao,
  JustificativaSecao,
  LiquidacaoSecao,
  LocalizacaoSecao,
  MetodologiaSecao,
  ObjetoSecao,
  SituacaoDocumentalSecao,
  SolicitanteSecao,
  ValoresSecao,
  VistoriaSecao,
  type SecaoProps,
} from '../components/avaliacao-secoes';
import {
  preenchido,
  validarAvaliador,
  validarConclusao,
  validarConsideracoesFinais,
  validarDoImovel,
  validarFatores,
  validarFinalidade,
  validarJustificativa,
  validarLiquidacao,
  validarLocalizacao,
  validarMetodologia,
  validarObjeto,
  validarSituacaoDocumental,
  validarSolicitante,
  validarValores,
  validarVistoria,
} from './secoes-validacao';
import { dataParaIso } from './mascaras';
import { grauFundamentacaoNumero } from './secoes-opcoes';
import { currencyToNumber } from './moeda';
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
  // Lote 3a (jsonb + coluna promovida, sem calculo, sem cross-section)
  vistoria: {
    Componente: VistoriaSecao,
    validar: validarVistoria,
    // A mesma data vai para data_vistoria e data_referencia (decisao fechada). Invalida -> null.
    colunaPromovida: (c) => {
      const iso = dataParaIso(typeof c.data_vistoria === 'string' ? c.data_vistoria : '');
      return { data_vistoria: iso, data_referencia: iso };
    },
  },
  fatores: { Componente: FatoresSecao, validar: validarFatores },
  justificativa: {
    Componente: JustificativaSecao,
    validar: validarJustificativa,
    // Rotulo do grau -> smallint 1/2/3. Vazio/invalido grava null.
    colunaPromovida: (c) => ({ grau_fundamentacao: grauFundamentacaoNumero(c.grau_fundamentacao) }),
  },
  // Lote 3b (engine numerica: Valores + calculadoras). Decomposicao do CUB (3b.1) e
  // valor_locacao_sugerido = aluguel medio dos metodos de renda (3b.2). O valor_total (venda)
  // fica para a Conclusao (3c), onde o avaliador decide o valor final.
  valores: {
    Componente: ValoresSecao,
    validar: validarValores,
    colunaPromovida: (c) => {
      const aluguelMedio = typeof c.aluguel_medio === 'string' ? c.aluguel_medio : '';
      return {
        valor_terreno: typeof c.valor_terreno === 'number' ? c.valor_terreno : null,
        valor_benfeitorias: typeof c.valor_benfeitorias === 'number' ? c.valor_benfeitorias : null,
        valor_locacao_sugerido: currencyToNumber(aluguelMedio) > 0 ? currencyToNumber(aluguelMedio) : null,
      };
    },
  },
  // Lote 3c (Conclusao, Liquidacao, Consideracoes Finais)
  conclusao: {
    Componente: ConclusaoSecao,
    validar: validarConclusao,
    // valorFinal -> valor_total; percentualVariacao (campo de arbitrio) -> campo_arbitrio_pct.
    colunaPromovida: (c) => {
      const vf = typeof c.valor_final === 'string' ? c.valor_final : '';
      const pv = typeof c.percentual_variacao === 'string' ? c.percentual_variacao : '';
      const pvNum = parseFloat(pv.replace(',', '.'));
      return {
        valor_total: currencyToNumber(vf) > 0 ? currencyToNumber(vf) : null,
        campo_arbitrio_pct: Number.isNaN(pvNum) ? null : pvNum,
      };
    },
  },
  liquidacao: {
    Componente: LiquidacaoSecao,
    validar: validarLiquidacao,
    // valorLiquidacao (derivado de valorFinal x pct) -> valor_liquidacao_forcada.
    colunaPromovida: (c) => {
      const vl = typeof c.valor_liquidacao === 'string' ? c.valor_liquidacao : '';
      return { valor_liquidacao_forcada: currencyToNumber(vl) > 0 ? currencyToNumber(vl) : null };
    },
  },
  consideracoes_finais: {
    Componente: ConsideracoesFinaisSecao,
    validar: validarConsideracoesFinais,
    // dataParecer (dd/mm/aaaa) -> data_conclusao (date ISO); o extenso e a cidade ficam no jsonb.
    colunaPromovida: (c) => ({
      data_conclusao: dataParaIso(typeof c.data_parecer === 'string' ? c.data_parecer : ''),
    }),
  },
};
