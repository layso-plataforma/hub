// Funcoes de moeda, portadas VERBATIM de sis-avaliego/src/lib/utils.ts, para o teste
// diferencial bater numero a numero com a origem. formatCurrency usa Intl (pt-BR, BRL, 2 casas).

export function formatCurrency(value: number): string {
  return value.toLocaleString('pt-BR', {
    style: 'currency',
    currency: 'BRL',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}

// Remove a formatacao monetaria: mantem digitos e virgula, virgula vira ponto.
export function parseCurrency(value: string): string {
  return value.replace(/[^\d,]/g, '').replace(',', '.');
}

// String monetaria -> numero.
export function currencyToNumber(value: string): number {
  return parseFloat(parseCurrency(value) || '0');
}

// Mascara monetaria em REAIS (nao centavos), estavel na digitacao incremental: os digitos
// formam a parte inteira (com separador de milhar); a virgula abre os centavos (max 2 casas).
// Digitar "3500" -> "3.500"; "270000" -> "270.000"; "3500,5" -> "3.500,5". Sem forcar ",00"
// durante a digitacao (isso quebraria digitar o inteiro). O ",00" entra no blur, via
// normalizarMoeda. A origem usava mascara de centavos ("3500" -> "35,00"), trocada por confundir.
export function applyCurrencyMask(value: string): string {
  const limpo = value.replace(/[^\d,]/g, '');
  if (!limpo) return '';
  const idx = limpo.indexOf(',');
  const inteiroDigits = (idx === -1 ? limpo : limpo.slice(0, idx))
    .replace(/\D/g, '')
    .replace(/^0+(?=\d)/, '');
  const inteiroFmt = (inteiroDigits || '0').replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  if (idx === -1) return inteiroFmt;
  const centDigits = limpo.slice(idx + 1).replace(/\D/g, '').slice(0, 2);
  return `${inteiroFmt},${centDigits}`;
}

// Normaliza para 2 casas (no blur do campo): "3.500" -> "3.500,00"; "3.500,5" -> "3.500,50".
export function normalizarMoeda(value: string): string {
  if (!value.trim()) return '';
  return formatarValor(currencyToNumber(value));
}

// Mascara numerica simples (digitos e uma virgula), para a taxa da Cap. da Renda. Verbatim da origem.
export function applyNumericMask(value: string): string {
  const cleaned = value.replace(/[^\d,]/g, '');
  const parts = cleaned.split(',');
  if (parts.length > 2) return `${parts[0]},${parts.slice(1).join('')}`;
  return cleaned;
}

// String numerica com virgula -> numero. Verbatim da origem.
export function numericToNumber(value: string): number {
  const n = parseFloat(value.replace(',', '.') || '0');
  return Number.isNaN(n) ? 0 : n;
}

// Numero -> string BRL sem o prefixo "R$". Usada para exibir e importar valores calculados.
export function formatarValor(n: number): string {
  return formatCurrency(n).replace(/^R\$\s*/, '').trim();
}
