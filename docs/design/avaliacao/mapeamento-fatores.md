# Mapeamento — Avaliação Técnica — Seção Fatores

Seção 9 do fluxo (step 8 da validação; "Fatores que influenciam no preço"). Critérios em [CRITERIOS.md](CRITERIOS.md). Não implementa componente.

## Fonte

- Componente: `_referencia/sis-avaliego/src/components/form-sections/Fatores.tsx` (124 linhas)
- Tipo: `laudo.ts`, bloco "9. Fatores que influenciam no preço"
- Validação: `useFormValidation` step 8, required `[]` (arrays podem estar vazios)
- Código da seção: `fatores`

## Campos

| # | Campo | Tipo | Obrigatório | Máscara | Controle UI | Destino |
|---|---|---|---|---|---|---|
| 1 | `fatoresValorizacao` | `string[]` | Não | Nenhuma | lista com adicionar/remover (Input + botão, Enter adiciona) | jsonb (array) |
| 2 | `fatoresDepreciacao` | `string[]` | Não | Nenhuma | idem | jsonb (array) |

## Destino no schema

Ambos → **jsonb** (`codigo_secao='fatores'`, chaves `valorizacao` e `depreciacao`, arrays de string). Listas de texto livre; não são filtro nem taxonomia fechada → jsonb. Nenhuma coluna promovida.

## Dependências de lib

Nenhuma.

## Cálculos no frontend

Nenhum. Só manipulação dos arrays (`adicionar*`, `remover*` por índice).

## Valor inicial (origem)

Sem default; arrays vazios.

## Termo proibido

Sem ocorrência. Convenção mantida.
