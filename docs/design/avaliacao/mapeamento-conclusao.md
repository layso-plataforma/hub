# Mapeamento — Avaliação Técnica — Seção Conclusão

Seção 11 de 15. Critérios em [CRITERIOS.md](CRITERIOS.md). Não implementa componente.

## Fonte

- Componente: `_referencia/sis-avaliego/src/components/form-sections/Conclusao.tsx` (105 linhas)
- Tipo: `laudo.ts`, bloco "11. Conclusão"
- Validação: `useFormValidation` step 11, required `['valorFinal', 'valorFinalExtenso', 'percentualVariacao']`
- Lib: `lib/numberToWords.ts`
- Código da seção: `conclusao`

## Campos

| # | Campo | Tipo | Obrigatório | Máscara/validação | Destino |
|---|---|---|---|---|---|
| 1 | `valorFinal` | `string` (moeda) | **Sim** | pré-preenchido com `valorMedio` | **coluna** `avaliacoes.valor_total` |
| 2 | `percentualVariacao` | `string` (number) | **Sim** | default `"10"` | **coluna** `avaliacoes.campo_arbitrio_pct` |
| 3 | `valorFinalExtenso` | `string` | **Sim** | `numberToWords(valorFinal)` | jsonb (texto derivado) |

## Destino no schema (colunas promovidas — nomes e tipos exatos)

| Campo origem | Coluna `avaliacoes` | Tipo da coluna | Conversão |
|---|---|---|---|
| `valorFinal` | `valor_total` | `numeric(14,2)` | string BR `"523.000,00"` → numeric |
| `percentualVariacao` | `campo_arbitrio_pct` | `numeric(5,2)` | string `"10"` → numeric (campo de arbítrio / variação admitida) |

`valorFinalExtenso` fica em **jsonb** (`codigo_secao='conclusao'`, chave `valor_total_extenso`): é texto derivado de `valorFinal`. Alternativa: regenerar por `numberToWords` no render em vez de armazenar. Como é documento probatório e o extenso é assinado, gravar o texto congelado é mais seguro; registro como preferência, não decisão bloqueante.

`campo_arbitrio_pct` é `numeric(5,2)`: comporta 10,00 a 15,00 sem estouro. `valor_total` `numeric(14,2)` comporta o valor. Nenhuma coluna fica sem espaço.

### DECISÃO FECHADA — `data_referencia` = `dataVistoria`

A tabela `avaliacoes` tem três datas: `data_vistoria`, `data_referencia`, `data_conclusao`. A origem só tem dois campos de data (`dataVistoria` e `dataParecer`), sem nenhum campo de "data de referência" distinto.

Decisão fechada: **`data_referencia` = `dataVistoria`** (fonte: seção Vistoria, mesma conversão DD/MM/YYYY → date de `data_vistoria`). Não há motivo para divergir: a data de referência da avaliação (data a que os valores se referem, NBR 14.653) coincide com a data da vistoria no escopo atual. Só divergiriam numa avaliação retrospectiva ou prospectiva, que a origem não suporta (não há campo para isso). Se esse recurso existir no futuro, aí sim `data_referencia` ganha campo próprio; por ora, igual à vistoria.

Resumo das três datas:

| Coluna `avaliacoes` | Fonte | Seção |
|---|---|---|
| `data_vistoria` | `dataVistoria` | Vistoria |
| `data_referencia` | `dataVistoria` (mesma) | Vistoria |
| `data_conclusao` | `dataParecer` | Considerações Finais |

## Cálculos no frontend (fórmulas exatas)

- `valorFinal`: `useEffect` pré-preenche com `data.valorMedio` se `valorFinal` estiver vazio (o avaliador pode sobrescrever).
- `valorFinalExtenso`: botão "Preencher Automaticamente" chama `numberToWords(data.valorFinal)`. `numberToWords` (`lib/numberToWords.ts`) recebe string de moeda BR, limpa para número e devolve o valor por extenso em reais/centavos (ex: "quinhentos e vinte e três mil reais"). É helper de conversão, não uma das 4 calculadoras.

## Valor inicial (origem)

`percentualVariacao: "10"` (default em `laudo.ts`).

## Termo proibido

Texto de origem usa "parecer" no genérico; sem o termo proibido. Convenção "avaliação técnica de imóveis" mantida.
