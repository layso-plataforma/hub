# Mapeamento — Calculadora Capitalização da Renda

Uma das 4 calculadoras. Alimenta `valorCapitalizacao` da seção Valores. Critérios em [CRITERIOS.md](CRITERIOS.md). Não implementa componente.

## Fonte

- Componente: `_referencia/sis-avaliego/src/components/form-sections/calculators/CapitalizationCalculator.tsx` (120 linhas)
- Lib: `lib/utils.ts` (`applyCurrencyMask`, `currencyToNumber`, `formatCurrency`, `applyNumericMask`, `numericToNumber`)

## Inputs

| Input | Tipo | Origem | Máscara |
|---|---|---|---|
| `monthlyRent` (aluguel mensal) | R$ | pré-preenchido de `aluguelCapitalizacao` (Valores), editável | `applyCurrencyMask` |
| `monthlyRate` (taxa de capitalização mensal) | % | manual | `applyNumericMask` |

## Output

- `propertyValue` importado para `valorCapitalizacao` (seção Valores) via `onImport`.

## Fórmula exata (do código real)

```
rent = currencyToNumber(monthlyRent)
rate = numericToNumber(monthlyRate)   // ex: "0,6" -> 0.6

propertyValue = rent / (rate / 100)
```

Rótulo na UI: "Fórmula: Aluguel Mensal / Taxa Mensal". Exemplo do próprio código: `6.000 / (0,6 / 100) = 6.000 / 0,006 = 1.000.000`. É o valor presente por capitalização direta da renda mensal.

## Encadeamento com a Capitalização Comparativa

`monthlyRent` costuma vir de `aluguelCapitalizacao`, que por sua vez é produzido pela [Calculadora Capitalização Comparativa](mapeamento-calc-capitalizacao-comparativa.md) (aluguel médio de mercado). Fluxo: comparativa estima o aluguel → esta calculadora converte aluguel em valor do imóvel pela taxa.

## Fontes de dado externas

Nenhuma. Aluguel e taxa são digitados (aluguel pode vir da calculadora comparativa de aluguel).

## Destino

Resultado em `valorCapitalizacao` (jsonb da seção Valores). Sem coluna promovida própria; contribui para `valorMedio` → `valor_total`.

## Termo proibido

Sem ocorrência. Convenção mantida.
