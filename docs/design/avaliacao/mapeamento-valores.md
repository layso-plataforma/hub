# Mapeamento — Avaliação Técnica — Seção Valores

Seção 10.1 do formulário (Valores dos Métodos). Fonte para as 4 calculadoras. Critérios em [CRITERIOS.md](CRITERIOS.md). Não implementa componente.

## Fonte

- Componente: `_referencia/sis-avaliego/src/components/form-sections/Valores.tsx` (236 linhas)
- Tipo: `laudo.ts`, bloco "10.1 Valores dos Métodos"
- Validação: `useFormValidation` step 10, required `['valorMedio']`
- Lib: `lib/utils.ts` (`applyCurrencyMask`, `currencyToNumber`, `formatCurrency`)
- Código da seção: `valores`

## Campos

| # | Campo | Tipo | Obrigatório | Máscara | Destino |
|---|---|---|---|---|---|
| 1 | `valorComparativo` | `string` (moeda) | Não | `applyCurrencyMask` | jsonb (numeric) |
| 2 | `aluguelComparativo` | `string` (moeda) | Não | `applyCurrencyMask` | jsonb (numeric) |
| 3 | `valorEvolutivo` | `string` (moeda) | Não | `applyCurrencyMask` | jsonb (numeric) |
| 4 | `aluguelEvolutivo` | `string` (moeda) | Não | `applyCurrencyMask` | jsonb (numeric) |
| 5 | `valorCapitalizacao` | `string` (moeda) | Não | `applyCurrencyMask` | jsonb (numeric) |
| 6 | `aluguelCapitalizacao` | `string` (moeda) | Não | `applyCurrencyMask` | jsonb (numeric) |
| 7 | `valorMedio` | `string` (moeda) | **Sim** (step 10) | calculado, read-only | jsonb (numeric) |
| 8 | `aluguelMedio` | `string` (moeda) | Não | calculado, read-only | **coluna** `valor_locacao_sugerido` — ver decisão |

Os valores de método (1–6) são alimentados pelas 4 calculadoras via `onImport` (Comparativo → `valorComparativo`; CUB/Evolutivo → `valorEvolutivo`; Capitalização → `valorCapitalizacao`; Capitalização Comparativa → `aluguelCapitalizacao`). As calculadoras são mapeadas à parte (Regra 2).

## Destino no schema

- **jsonb** (`codigo_secao='valores'`): os 6 valores de método e `valorMedio`. São valores de trabalho, convertidos de string BR (`"550.000,00"`) para `numeric` no salvamento (`currencyToNumber`). Não viram coluna: o valor promovido de venda é o `valorFinal` da Conclusão (`avaliacoes.valor_total`), não a média.
- **coluna promovida** `avaliacoes.valor_locacao_sugerido` (`numeric(14,2)`): candidata natural para `aluguelMedio`, já que não há um "aluguel final" numa seção posterior (Conclusão só trata venda). Ver decisão.

### DECISÃO A CONFIRMAR — `aluguelMedio` → `valor_locacao_sugerido`

`aluguelMedio` é a média de aluguel calculada aqui e não há campo de "aluguel final" adiante. A coluna `avaliacoes.valor_locacao_sugerido` existe e casa semanticamente. Recomendo mapear `aluguelMedio` → `valor_locacao_sugerido`. Confirmar (é a única fonte plausível dessa coluna no formulário).

### RESOLVIDO — `valor_terreno` e `valor_benfeitorias` vêm do CUBCalculator

`avaliacoes.valor_terreno` e `avaliacoes.valor_benfeitorias` (`numeric(14,2)`) não têm campo direto nesta seção, mas são componentes do método Evolutivo dentro do CUBCalculator: `valor_terreno` = preço do terreno; `valor_benfeitorias` = CUB × área. A calculadora atual só importa a **soma** para `valorEvolutivo`; a decomposição existe mas é descartada. Detalhe e decisão de captura em [mapeamento-calc-cub.md](mapeamento-calc-cub.md).

## Cálculos no frontend (fórmulas exatas)

- `valorMedio` = média aritmética de `{valorComparativo, valorEvolutivo, valorCapitalizacao}` considerando **só os > 0**; se nenhum, vazio. `updateData({ valorMedio: formatCurrency(media).replace(/^R\$\s*/, "") })`.
- `aluguelMedio` = média de `{aluguelComparativo, aluguelEvolutivo, aluguelCapitalizacao}` > 0.
- `descricaoVenda` / `descricaoLocacao`: strings compostas de tipo + cômodos (para o `DescriptionPopup`), análogas à "Gerar Descrição" de Do Imóvel. Nota: o mapa de tipo aqui usa chaves `casaCondominio`/`sobradoCondominio`/`outro`, diferentes das de `DoImovel.tsx` (`casa_condominio`/`sobrado_condominio`/`outros`) — inconsistência da origem, unificar no vocabulário decidido em [mapeamento-do-imovel.md](mapeamento-do-imovel.md).

## Nota — colunas comportam os valores

Todas as conversões string BR → `numeric(14,2)` cabem nas colunas. Os intermediários (valores por método, médias) ficam no jsonb sem perda; nenhum cálculo precisa de espaço que a coluna não tenha.

## Termo proibido

Sem ocorrência. Convenção mantida.
