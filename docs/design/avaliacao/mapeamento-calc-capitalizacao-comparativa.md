# Mapeamento — Calculadora Capitalização Comparativa (Aluguel Médio)

Uma das 4 calculadoras. Alimenta `aluguelCapitalizacao` da seção Valores. Critérios em [CRITERIOS.md](CRITERIOS.md). Não implementa componente.

## Fonte

- Componente: `_referencia/sis-avaliego/src/components/form-sections/calculators/CapitalizationComparativeCalculator.tsx` (146 linhas)
- Lib: `lib/utils.ts` (`applyCurrencyMask`, `currencyToNumber`, `formatCurrency`)

## Inputs

| Input | Tipo | Regra |
|---|---|---|
| lista de comparáveis de aluguel | array de `{ price: R$ (aluguel), sqm: m² }` | mínimo **3**, máximo **10** |
| `areaConstruida` | m² | pré-preenchido de Do Imóvel |

## Output

- `finalValue` (aluguel médio estimado do imóvel) importado para `aluguelCapitalizacao` (seção Valores) via `onImport`.

## Fórmula exata (do código real)

```
validValues = comparáveis com price e sqm preenchidos   // exige length >= 3
totalRent   = Σ currencyToNumber(price)
totalSqm    = Σ parseFloat(sqm sem não-dígitos)

avgRentPerSqm = totalRent / totalSqm
finalValue    = avgRentPerSqm * areaConstruida
```

Mesma estrutura da [Calculadora Comparativa](mapeamento-calc-comparativo.md), mas sobre aluguéis: aluguel médio por m² × área construída = aluguel estimado do imóvel.

## Encadeamento

O `finalValue` alimenta `aluguelCapitalizacao`, que é a entrada de aluguel da [Capitalização da Renda](mapeamento-calc-capitalizacao-renda.md). É o primeiro elo do método de renda: estima o aluguel de mercado antes de capitalizá-lo em valor.

## Fontes de dado externas

Nenhuma. Comparáveis de aluguel digitados manualmente.

## Destino

Resultado em `aluguelCapitalizacao` (jsonb da seção Valores). Contribui para `aluguelMedio` → coluna `valor_locacao_sugerido` (ver [mapeamento-valores.md](mapeamento-valores.md), D3).

## Termo proibido

Sem ocorrência. Convenção mantida.
