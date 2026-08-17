// Engine de calculo da avaliacao (Lote 3b). Funcoes puras, provadas por teste diferencial
// contra copia literal da origem (sis-avaliego). Erro de formula vira numero plausivel e
// errado; so o diferencial numero-a-numero pega antes de virar producao.

import { currencyToNumber, formatarValor, numericToNumber } from './moeda';

// Area em m2. Robusto a decimais: a origem fazia replace(/[^\d]/g,'') e quebrava "400,00"
// em 40000. Aqui virgula e decimal BR (pontos sao milhar); sem virgula, parseFloat trata
// ponto como decimal (ex "400.00" vindo do banco). Inteiro ou decimal, parseia certo.
export function areaParaNumero(v: string): number {
  const s = (v ?? '').trim();
  if (!s) return 0;
  const norm = s.includes(',') ? s.replace(/\./g, '').replace(',', '.') : s;
  const n = parseFloat(norm);
  return Number.isNaN(n) ? 0 : n;
}

export type ComparavelItem = { price: string; sqm: string };

export type ResultadoComparativo = {
  validos: number;
  avgPricePerSqm: number;
  valorFinal: number;
  resultado: string;
};

// Metodo Comparativo Direto: preco medio por m2 (Sum precos / Sum m2) x area construida.
// Origem: ComparativeCalculator.tsx:41-52.
export function calcularComparativo(
  itens: ComparavelItem[],
  areaConstruida: string,
): ResultadoComparativo {
  const validos = itens.filter((v) => v.price && v.sqm);
  const totalPrice = validos.reduce((s, v) => s + currencyToNumber(v.price), 0);
  const totalSqm = validos.reduce((s, v) => s + areaParaNumero(v.sqm), 0);
  const avgPricePerSqm = totalSqm > 0 ? totalPrice / totalSqm : 0;
  const valorFinal = avgPricePerSqm * areaParaNumero(areaConstruida);
  return { validos: validos.length, avgPricePerSqm, valorFinal, resultado: formatarValor(valorFinal) };
}

export type ResultadoCub = {
  cubValue: number;
  areaValue: number;
  valorTerreno: number;
  valorBenfeitorias: number;
  total: number;
  resultado: string;
};

// Metodo Evolutivo (CUB): total = (CUB x m2) + preco do terreno. Origem: CUBCalculator.tsx:39-44.
// Decomposicao (que a origem calcula e descarta): terreno = landValue; benfeitorias = CUB x m2.
// Sao as duas parcelas do total, entao terreno + benfeitorias === total sempre.
// A origem exibe via applyCurrencyMask(String(total*100)); aqui o total e a decomposicao sao
// numericos e limpos, e a exibicao usa formatarValor (o diferencial confere as duas rotas).
export function calcularCub(cub: string, area: string, landPrice: string): ResultadoCub {
  const cubValue = currencyToNumber(cub);
  const areaValue = areaParaNumero(area);
  const valorTerreno = currencyToNumber(landPrice);
  const valorBenfeitorias = cubValue * areaValue;
  const total = valorBenfeitorias + valorTerreno;
  return { cubValue, areaValue, valorTerreno, valorBenfeitorias, total, resultado: formatarValor(total) };
}

export type ResultadoCapRenda = {
  rent: number;
  rate: number;
  valor: number;
  resultado: string;
};

// Metodo Capitalizacao da Renda: valor = aluguel mensal / (taxa% / 100).
// Origem: CapitalizationCalculator.tsx:38-45. rent via currencyToNumber, rate via numericToNumber
// (taxa em % ao mes, ex "0,6"). Taxa <= 0 nao divide, retorna 0.
export function calcularCapRenda(monthlyRent: string, monthlyRate: string): ResultadoCapRenda {
  const rent = currencyToNumber(monthlyRent);
  const rate = numericToNumber(monthlyRate);
  const valor = rate > 0 ? rent / (rate / 100) : 0;
  return { rent, rate, valor, resultado: formatarValor(valor) };
}

export type ResultadoLiquidacao = {
  base: number;
  pct: number;
  valor: number;
  resultado: string;
};

// Valor de liquidacao forcada: valorFinal x (percentual / 100). Origem: Liquidacao.tsx:16-24,
// com fallback do percentual em 80 quando vazio (default fechado do Layso). O valorFinal vem da
// Conclusao (cross-section). A origem formata com toFixed(2).replace(".",","), sem milhar; aqui
// uso formatarValor (com milhar), por consistencia de exibicao. A coluna numerica nao muda.
export function calcularLiquidacao(valorFinal: string, percentual: string): ResultadoLiquidacao {
  const base = currencyToNumber(valorFinal);
  const pctNum = parseFloat(percentual || '80');
  const pct = Number.isNaN(pctNum) ? 0 : pctNum;
  const valor = base * (pct / 100);
  return { base, pct, valor, resultado: formatarValor(valor) };
}

// Media dos valores > 0 (venda ou aluguel). Entrada e saida em strings de moeda.
// Origem: Valores.tsx:84-96.
export function calcularMedia(valores: string[]): string {
  const nums = valores.map((v) => currencyToNumber(v || '0')).filter((n) => n > 0);
  if (nums.length === 0) return '';
  const media = nums.reduce((a, b) => a + b, 0) / nums.length;
  return formatarValor(media);
}
