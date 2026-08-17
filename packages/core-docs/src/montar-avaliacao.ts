// Montagem do modelo de documento a partir dos dados da avaliacao (Lote 3.3a). Funcao pura: dados
// -> DocumentoModelo. Sem pdfkit, sem banco. As 15 secoes na ordem do laudo, cada uma puxando os
// campos do jsonb e as colunas promovidas. O titulo e sempre "Avaliacao Tecnica de Imoveis"; o
// termo antigo proibido nunca aparece.

import type { Bloco, DadosAvaliacao, DocumentoModelo, SecaoDocumento } from './modelo';

const TRACO = '—';

function texto(v: unknown): string {
  return typeof v === 'string' ? v.trim() : '';
}

function moedaNum(n: number | null | undefined): string {
  if (n === null || n === undefined || Number.isNaN(n)) return TRACO;
  return n.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
}

// Valor de exibicao: prefere a string ja formatada do jsonb (ex "1.234,56"); senao a coluna numerica.
function valorExib(jsonb: string, coluna: number | null): string {
  if (jsonb.trim() !== '') return `R$ ${jsonb.trim()}`;
  return moedaNum(coluna);
}

function pares(itens: Array<[string, string]>): Bloco {
  return {
    tipo: 'pares',
    itens: itens.filter(([, v]) => v && v !== TRACO).map(([chave, valor]) => ({ chave, valor })),
  };
}

function paragrafo(texto: string): Bloco | null {
  const t = texto.trim();
  return t ? { tipo: 'paragrafo', texto: t } : null;
}

function secao(titulo: string, blocos: Array<Bloco | null>): SecaoDocumento {
  return { titulo, blocos: blocos.filter((b): b is Bloco => b !== null) };
}

export function montarDocumentoAvaliacao(dados: DadosAvaliacao): DocumentoModelo {
  const s = (codigo: string) => dados.secoes[codigo] ?? {};
  const val = (codigo: string, chave: string) => texto(s(codigo)[chave]);

  const secoes: SecaoDocumento[] = [];

  // 1. Finalidade e objeto
  secoes.push(
    secao('Finalidade', [paragrafo(dados.finalidade ?? val('finalidade', 'finalidade'))]),
  );
  secoes.push(
    secao('Objeto', [
      pares([
        ['Matrícula', val('objeto', 'matricula')],
        ['Cartório', val('objeto', 'cartorio')],
        ['Inscrição de IPTU', val('objeto', 'iptu_inscricao')],
      ]),
    ]),
  );

  // 2. Solicitante e avaliador
  secoes.push(
    secao('Solicitante', [
      pares([
        ['Nome', val('solicitante', 'nome')],
        ['CPF', val('solicitante', 'cpf')],
        ['RG', val('solicitante', 'rg')],
        ['Estado civil', val('solicitante', 'estado_civil')],
        ['Nacionalidade', val('solicitante', 'nacionalidade')],
        ['Profissão', val('solicitante', 'profissao')],
      ]),
    ]),
  );
  secoes.push(
    secao('Avaliador', [
      pares([
        ['Nome', val('avaliador', 'nome')],
        ['E-mail', val('avaliador', 'email')],
        ['Telefone', val('avaliador', 'telefone')],
        ['CRECI', val('avaliador', 'creci')],
        ['CAU/CREA', val('avaliador', 'cau_crea')],
      ]),
    ]),
  );

  // 3. Localizacao e imovel
  const loc = s('localizacao');
  const enderecoLinha = [
    texto(loc.logradouro),
    texto(loc.numero),
    texto(loc.bairro),
    [texto(loc.cidade), texto(loc.uf)].filter(Boolean).join('/'),
    texto(loc.cep),
  ]
    .filter(Boolean)
    .join(', ');
  secoes.push(secao('Localização', [paragrafo(enderecoLinha)]));

  secoes.push(
    secao('Do Imóvel', [
      pares([
        ['Tipo', val('do_imovel', 'tipo')],
        ['Área do terreno', val('do_imovel', 'area_terreno') && `${val('do_imovel', 'area_terreno')} m²`],
        ['Área construída', val('do_imovel', 'area_construida') && `${val('do_imovel', 'area_construida')} m²`],
        ['Quartos', val('do_imovel', 'quartos')],
        ['Banheiros', val('do_imovel', 'banheiros')],
        ['Vagas', val('do_imovel', 'vagas')],
        ['Ano de construção', val('do_imovel', 'ano_construcao')],
      ]),
      paragrafo(val('do_imovel', 'descricao')),
      dados.fotos.length > 0 ? { tipo: 'imagens', itens: dados.fotos } : null,
    ]),
  );

  // 4. Vistoria, situacao documental, fatores, metodologia
  secoes.push(
    secao('Vistoria', [
      pares([
        ['Data da vistoria', dados.data_vistoria ?? val('vistoria', 'data_vistoria')],
        ['Situação de ocupação', val('vistoria', 'situacao_ocupacao')],
      ]),
      paragrafo(val('vistoria', 'observacoes')),
    ]),
  );
  secoes.push(secao('Situação Documental', [paragrafo(val('situacao_documental', 'descricao'))]));

  const valorizacao = Array.isArray(s('fatores').valorizacao) ? (s('fatores').valorizacao as unknown[]) : [];
  const depreciacao = Array.isArray(s('fatores').depreciacao) ? (s('fatores').depreciacao as unknown[]) : [];
  secoes.push(
    secao('Fatores', [
      valorizacao.length > 0 ? paragrafo(`Valorização: ${valorizacao.map(texto).filter(Boolean).join('; ')}`) : null,
      depreciacao.length > 0 ? paragrafo(`Depreciação: ${depreciacao.map(texto).filter(Boolean).join('; ')}`) : null,
    ]),
  );
  secoes.push(
    secao('Metodologia', [paragrafo(dados.metodologia ?? val('metodologia', 'descricao'))]),
  );

  // 5. Valores
  secoes.push(
    secao('Valores', [
      {
        tipo: 'tabela',
        cabecalho: ['Método', 'Venda', 'Aluguel'],
        linhas: [
          ['Comparativo Direto', valorExib(val('valores', 'valor_comparativo'), null), valorExib(val('valores', 'aluguel_comparativo'), null)],
          ['Evolutivo (CUB)', valorExib(val('valores', 'valor_evolutivo'), null), valorExib(val('valores', 'aluguel_evolutivo'), null)],
          ['Capitalização da Renda', valorExib(val('valores', 'valor_capitalizacao'), null), valorExib(val('valores', 'aluguel_capitalizacao'), null)],
        ],
      },
      pares([
        ['Valor médio de venda', valorExib(val('valores', 'valor_medio'), null)],
        ['Valor médio de aluguel', valorExib(val('valores', 'aluguel_medio'), dados.valor_locacao_sugerido)],
      ]),
    ]),
  );

  // 6. Conclusao, liquidacao, justificativa, consideracoes finais
  secoes.push(
    secao('Conclusão', [
      pares([
        ['Valor final de mercado', valorExib(val('conclusao', 'valor_final'), dados.valor_total)],
        ['Percentual de variação admitida', val('conclusao', 'percentual_variacao') && `${val('conclusao', 'percentual_variacao')}%`],
      ]),
      paragrafo(val('conclusao', 'valor_total_extenso')),
    ]),
  );
  secoes.push(
    secao('Liquidação', [
      pares([
        ['Percentual de liquidação', val('liquidacao', 'percentual_liquidacao') && `${val('liquidacao', 'percentual_liquidacao')}%`],
        ['Valor de liquidação forçada', valorExib(val('liquidacao', 'valor_liquidacao'), dados.valor_liquidacao_forcada)],
      ]),
      paragrafo(val('liquidacao', 'valor_liquidacao_extenso')),
    ]),
  );
  const grau = dados.grau_fundamentacao;
  const grauRotulo = grau === 1 ? 'Fraco' : grau === 2 ? 'Médio' : grau === 3 ? 'Forte' : TRACO;
  secoes.push(secao('Justificativa', [pares([['Grau de fundamentação', grauRotulo]])]));
  secoes.push(secao('Considerações Finais', [paragrafo(val('consideracoes_finais', 'descricao'))]));

  return {
    titulo: 'Avaliação Técnica de Imóveis',
    numero: dados.numero,
    marca: dados.marca,
    secoes,
    fecho: {
      local: val('consideracoes_finais', 'cidade_parecer'),
      data: val('consideracoes_finais', 'data_parecer') || dados.data_conclusao || '',
      avaliador: val('avaliador', 'nome'),
    },
  };
}
