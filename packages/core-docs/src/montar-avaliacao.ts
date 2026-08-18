// Montagem do modelo de documento a partir dos dados da avaliacao (Lote 3.3a, reordenado no 4.1).
// Funcao pura: dados -> DocumentoModelo. Sem pdfkit, sem banco. As 14 secoes na ordem do laudo da
// referencia (1..14, com o Quadro Resumo como 10.1 sob Metodologia), cada uma puxando os campos do
// jsonb e as colunas promovidas. O titulo e sempre "Avaliacao Tecnica de Imoveis"; o termo antigo
// proibido nunca aparece.

import type { Bloco, DadosAvaliacao, DocumentoModelo, SecaoDocumento } from './modelo';

const TRACO = '—';

const SUBTITULO_ABNT = 'Conforme a ABNT NBR 14.653\n(Avaliação de Bens Imóveis)';

const MESES = [
  'janeiro',
  'fevereiro',
  'março',
  'abril',
  'maio',
  'junho',
  'julho',
  'agosto',
  'setembro',
  'outubro',
  'novembro',
  'dezembro',
];

function texto(v: unknown): string {
  return typeof v === 'string' ? v.trim() : '';
}

function moedaNum(n: number | null | undefined): string {
  if (n === null || n === undefined || Number.isNaN(n)) return TRACO;
  return n.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
}

// Data por extenso: aceita ISO (2026-05-14) ou BR (14/05/2026) e devolve "14 de maio de 2026".
// Nao parseia: apenas reformata a string, sem depender de Date (proibido no runtime de workflow e
// desnecessario aqui). Se nao reconhece o formato, devolve o texto original.
function dataPorExtenso(s: string): string {
  const t = s.trim();
  if (!t) return '';
  const iso = /^(\d{4})-(\d{2})-(\d{2})/.exec(t);
  const br = /^(\d{2})\/(\d{2})\/(\d{4})/.exec(t);
  let dia = 0;
  let mes = 0;
  let ano = 0;
  if (iso) {
    ano = Number(iso[1]);
    mes = Number(iso[2]);
    dia = Number(iso[3]);
  } else if (br) {
    dia = Number(br[1]);
    mes = Number(br[2]);
    ano = Number(br[3]);
  } else {
    return t;
  }
  const nomeMes = MESES[mes - 1];
  if (!nomeMes || dia < 1 || dia > 31) return t;
  return `${dia} de ${nomeMes} de ${ano}`;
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

function secao(numero: string, titulo: string, blocos: Array<Bloco | null>): SecaoDocumento {
  return { numero, titulo, blocos: blocos.filter((b): b is Bloco => b !== null) };
}

// Box do Do Imovel: titulo com as areas + texto descritivo. Nulo se nao ha area nem descricao.
function caixaImovel(areaTerreno: string, areaConstruida: string, descricao: string): Bloco | null {
  const partes = [
    areaTerreno.trim() ? `Área total: ${areaTerreno.trim()} m²` : '',
    areaConstruida.trim() ? `Área construída: ${areaConstruida.trim()} m²` : '',
  ].filter(Boolean);
  const texto = descricao.trim();
  if (partes.length === 0 && !texto) return null;
  return { tipo: 'caixaImovel', titulo: partes.join('   |   '), texto };
}

export function montarDocumentoAvaliacao(dados: DadosAvaliacao): DocumentoModelo {
  const s = (codigo: string) => dados.secoes[codigo] ?? {};
  const val = (codigo: string, chave: string) => texto(s(codigo)[chave]);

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

  const valorizacao = Array.isArray(s('fatores').valorizacao)
    ? (s('fatores').valorizacao as unknown[])
    : [];
  const depreciacao = Array.isArray(s('fatores').depreciacao)
    ? (s('fatores').depreciacao as unknown[])
    : [];

  const grau = dados.grau_fundamentacao;
  const grauRotulo = grau === 1 ? 'Fraco' : grau === 2 ? 'Médio' : grau === 3 ? 'Forte' : TRACO;

  const secoes: SecaoDocumento[] = [
    // 1. Solicitante
    secao('1', 'Solicitante', [
      pares([
        ['Nome', val('solicitante', 'nome')],
        ['CPF', val('solicitante', 'cpf')],
        ['RG', val('solicitante', 'rg')],
        ['Estado civil', val('solicitante', 'estado_civil')],
        ['Nacionalidade', val('solicitante', 'nacionalidade')],
        ['Profissão', val('solicitante', 'profissao')],
      ]),
    ]),
    // 2. Avaliador
    secao('2', 'Avaliador', [
      pares([
        ['Nome', val('avaliador', 'nome')],
        ['E-mail', val('avaliador', 'email')],
        ['Telefone', val('avaliador', 'telefone')],
        ['CRECI', val('avaliador', 'creci')],
        ['CAU/CREA', val('avaliador', 'cau_crea')],
      ]),
    ]),
    // 3. Finalidade
    secao('3', 'Finalidade', [paragrafo(dados.finalidade ?? val('finalidade', 'finalidade'))]),
    // 4. Objeto
    secao('4', 'Objeto', [
      pares([
        ['Matrícula', val('objeto', 'matricula')],
        ['Cartório', val('objeto', 'cartorio')],
        ['Inscrição de IPTU', val('objeto', 'iptu_inscricao')],
      ]),
    ]),
    // 5. Vistoria
    secao('5', 'Vistoria', [
      pares([
        ['Data da vistoria', dataPorExtenso(dados.data_vistoria ?? val('vistoria', 'data_vistoria'))],
        ['Situação de ocupação', val('vistoria', 'situacao_ocupacao')],
      ]),
      paragrafo(val('vistoria', 'observacoes')),
    ]),
    // 6. Localizacao e Infraestrutura
    secao('6', 'Localização e Infraestrutura', [paragrafo(enderecoLinha)]),
    // 7. Do Imovel: pares dos atributos + box de areas com descricao.
    secao('7', 'Do Imóvel', [
      pares([
        ['Tipo', val('do_imovel', 'tipo')],
        ['Quartos', val('do_imovel', 'quartos')],
        ['Banheiros', val('do_imovel', 'banheiros')],
        ['Vagas', val('do_imovel', 'vagas')],
        ['Ano de construção', val('do_imovel', 'ano_construcao')],
      ]),
      caixaImovel(
        val('do_imovel', 'area_terreno'),
        val('do_imovel', 'area_construida'),
        val('do_imovel', 'descricao'),
      ),
      dados.fotos.length > 0 ? { tipo: 'imagens', itens: dados.fotos } : null,
    ]),
    // 8. Situacao Documental
    secao('8', 'Situação Documental', [paragrafo(val('situacao_documental', 'descricao'))]),
    // 9. Fatores Influenciantes: dois boxes (verde valorizantes, vermelho depreciantes).
    secao('9', 'Fatores Influenciantes', [
      valorizacao.length > 0 || depreciacao.length > 0
        ? {
            tipo: 'fatores',
            valorizantes: valorizacao.map(texto).filter(Boolean),
            depreciantes: depreciacao.map(texto).filter(Boolean),
          }
        : null,
    ]),
    // 10. Metodologia
    secao('10', 'Metodologia', [paragrafo(dados.metodologia ?? val('metodologia', 'descricao'))]),
    // 10.1 Quadro Resumo de Valores: tabela com linha final "Valor medio considerado".
    secao('10.1', 'Quadro Resumo de Valores', [
      {
        tipo: 'tabela',
        cabecalho: ['Métodos utilizados', 'R$ Venda', 'R$ Aluguel'],
        alinhamento: ['esquerda', 'direita', 'direita'],
        linhas: [
          [
            'Método Comparativo Direto',
            valorExib(val('valores', 'valor_comparativo'), null),
            valorExib(val('valores', 'aluguel_comparativo'), null),
          ],
          [
            'Método Evolutivo',
            valorExib(val('valores', 'valor_evolutivo'), null),
            valorExib(val('valores', 'aluguel_evolutivo'), null),
          ],
          [
            'Método Capitalização da Renda',
            valorExib(val('valores', 'valor_capitalizacao'), null),
            valorExib(val('valores', 'aluguel_capitalizacao'), null),
          ],
        ],
        total: [
          'Valor médio considerado',
          valorExib(val('valores', 'valor_medio'), null),
          valorExib(val('valores', 'aluguel_medio'), dados.valor_locacao_sugerido),
        ],
      },
    ]),
    // 11. Conclusao de Valor: box de destaque + data de referencia (ABNT).
    secao('11', 'Conclusão de Valor', [
      {
        tipo: 'destaqueValor',
        rotulo: 'Valor de mercado estimado',
        valor: valorExib(val('conclusao', 'valor_final'), dados.valor_total),
        extenso: val('conclusao', 'valor_total_extenso'),
        nota: val('conclusao', 'percentual_variacao')
          ? `Admitindo-se variação de ±${val('conclusao', 'percentual_variacao')}%`
          : '',
      },
      dados.data_referencia
        ? pares([['Data de referência', dataPorExtenso(dados.data_referencia)]])
        : null,
    ]),
    // 12. Valor de Liquidacao Imediata: box compacto.
    secao('12', 'Valor de Liquidação Imediata', [
      {
        tipo: 'liquidacao',
        texto: val('liquidacao', 'percentual_liquidacao')
          ? `Considerando ${val('liquidacao', 'percentual_liquidacao')}% do valor de mercado para venda forçada ou acelerada, o valor estimado para liquidação imediata é de:`
          : 'Valor estimado para liquidação imediata, em venda forçada ou acelerada:',
        valor: valorExib(val('liquidacao', 'valor_liquidacao'), dados.valor_liquidacao_forcada),
        extenso: val('liquidacao', 'valor_liquidacao_extenso'),
      },
    ]),
    // 13. Fundamentacao Tecnica: badge de grau com cor dinamica + justificativa.
    secao('13', 'Fundamentação Técnica', [
      { tipo: 'badgeGrau', rotulo: grauRotulo, nivel: grau ?? null, texto: val('justificativa', 'detalhada') },
    ]),
    // 14. Consideracoes Finais
    secao('14', 'Considerações Finais', [paragrafo(val('consideracoes_finais', 'descricao'))]),
  ];

  const localFecho =
    val('consideracoes_finais', 'cidade_parecer') ||
    [texto(loc.cidade), texto(loc.uf)].filter(Boolean).join(', ');
  const dataFecho = dataPorExtenso(
    val('consideracoes_finais', 'data_parecer') || dados.data_conclusao || dados.data_referencia || '',
  );
  const registro = [
    val('avaliador', 'creci') && `CRECI nº ${val('avaliador', 'creci')}`,
    val('avaliador', 'cau_crea') && `CAU/CREA nº ${val('avaliador', 'cau_crea')}`,
  ]
    .filter(Boolean)
    .join('   ·   ');

  return {
    titulo: 'Avaliação Técnica de Imóveis',
    numero: dados.numero,
    marca: dados.marca,
    capa: { subtitulo: SUBTITULO_ABNT, local: localFecho, data: dataFecho },
    secoes,
    fecho: {
      local: localFecho,
      data: dataFecho,
      avaliador: val('avaliador', 'nome'),
      registro,
    },
  };
}
