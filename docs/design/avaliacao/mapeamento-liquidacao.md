# Mapeamento — Avaliação Técnica — Seção Liquidação

Seção 12 de 15 (Valor de Liquidação). Critérios em [CRITERIOS.md](CRITERIOS.md). Não implementa componente.

## Fonte

- Componente: `_referencia/sis-avaliego/src/components/form-sections/Liquidacao.tsx` (101 linhas)
- Tipo: `laudo.ts`, bloco "12. Valor de Liquidação"
- Validação: `useFormValidation` step 12, required `['percentualLiquidacao', 'valorLiquidacao', 'valorLiquidacaoExtenso']`
- Lib: `lib/numberToWords.ts`
- Código da seção: `liquidacao`

## Campos

| # | Campo | Tipo | Obrigatório | Máscara/validação | Destino |
|---|---|---|---|---|---|
| 1 | `percentualLiquidacao` | `string` (number) | **Sim** | default `"100"` (ver nota) | jsonb |
| 2 | `valorLiquidacao` | `string` (moeda) | **Sim** | calculado, read-only | **coluna** `avaliacoes.valor_liquidacao_forcada` |
| 3 | `valorLiquidacaoExtenso` | `string` | **Sim** | `numberToWords(valorLiquidacao)` | jsonb (texto derivado) |

## Destino no schema

| Campo origem | Coluna `avaliacoes` | Tipo | Conversão |
|---|---|---|---|
| `valorLiquidacao` | `valor_liquidacao_forcada` | `numeric(14,2)` | string BR → numeric |

`percentualLiquidacao` fica em **jsonb** (`codigo_secao='liquidacao'`, chave `percentual_liquidacao`): não há coluna para o percentual, e ele é parâmetro de cálculo, não valor de BI. `valorLiquidacaoExtenso` fica em jsonb (texto derivado). A coluna comporta o valor.

## Cálculos no frontend (fórmula exata)

- `valorLiquidacao` (`useEffect`):
  ```
  valorFinal = parseFloat(data.valorFinal.replace(/[^\d,]/g,"").replace(",",".") || "0")
  percentual = parseFloat(data.percentualLiquidacao || "80")
  valorLiquidacao = (valorFinal * (percentual / 100)).toFixed(2).replace(".", ",")
  ```
  Depende de `valorFinal` (Conclusão) e `percentualLiquidacao`. Note o fallback interno `"80"` no cálculo.
- `valorLiquidacaoExtenso`: botão chama `numberToWords(data.valorLiquidacao)`.

## Nota — default 100 vs texto 80%

A caixa de ajuda diz "geralmente 80% do valor de mercado" e o cálculo tem fallback `"80"`, mas o default de `percentualLiquidacao` em `laudo.ts` é `"100"`. Divergência da origem. Na fase de componente, alinhar: provável intenção é default 80. Registrado, confirmar o número na fase de componente.

## Termo proibido

Sem ocorrência. Convenção mantida.
