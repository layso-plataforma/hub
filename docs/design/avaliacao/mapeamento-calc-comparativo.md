# Mapeamento — Calculadora Comparativa (Método Comparativo Direto)

Uma das 4 calculadoras. Alimenta `valorComparativo` da seção Valores. Critérios em [CRITERIOS.md](CRITERIOS.md). Não implementa componente.

## Fonte

- Componente: `_referencia/sis-avaliego/src/components/form-sections/calculators/ComparativeCalculator.tsx` (152 linhas)
- Lib: `lib/utils.ts` (`applyCurrencyMask`, `currencyToNumber`, `formatCurrency`)

## Inputs

| Input | Tipo | Regra |
|---|---|---|
| lista de comparáveis | array de `{ price: R$, sqm: m² }` | mínimo **3**, máximo **10** |
| `areaConstruida` | m² | pré-preenchido de Do Imóvel |
| `transactionType` | `'venda' | 'locacao'` | prop; no uso atual, sempre `'venda'` (import → `valorComparativo`) |

## Output

- `finalValue` importado para `valorComparativo` (seção Valores) via `onImport`.

## Fórmula exata (do código real)

```
validValues = comparáveis com price e sqm preenchidos   // exige length >= 3
totalPrice  = Σ currencyToNumber(price)
totalSqm    = Σ parseFloat(sqm sem não-dígitos)

avgPricePerSqm = totalPrice / totalSqm
finalValue     = avgPricePerSqm * areaConstruida
```

Ou seja: preço médio por m² (ponderado pela soma total de preços sobre soma total de áreas) multiplicado pela área construída do imóvel avaliado.

## Nota — "homogeneização por fatores" no nome, não na matemática

O título da seção na origem é "Método Comparativo Direto por Homogeneização por Fatores", mas o cálculo **não aplica fatores de homogeneização** (localização, idade, conservação, etc.). É uma média direta de preço por m². Registrado para não prometer homogeneização que a origem não faz; se o cliente exigir homogeneização por fatores conforme NBR 14.653, é evolução da calculadora, não migração.

## Fontes de dado externas

Nenhuma. Todos os comparáveis são digitados manualmente pelo avaliador.

## Destino

O resultado entra em `valorComparativo` (jsonb da seção Valores). Não gera coluna promovida própria; contribui para `valorMedio` → `valor_total` na Conclusão.

## Termo proibido

Sem ocorrência. Convenção mantida.
