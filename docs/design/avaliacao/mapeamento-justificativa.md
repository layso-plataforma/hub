# Mapeamento — Avaliação Técnica — Seção Justificativa

Seção 13 de 15. Critérios em [CRITERIOS.md](CRITERIOS.md). Não implementa componente.

## Fonte

- Componente: `_referencia/sis-avaliego/src/components/form-sections/Justificativa.tsx` (60 linhas)
- Tipo: `laudo.ts`, bloco "13. Justificativa"
- Validação: `useFormValidation` step 13, required `['justificativaDetalhada']`
- Código da seção: `justificativa`

## Campos

| # | Campo | Tipo | Obrigatório | Máscara | Destino |
|---|---|---|---|---|---|
| 1 | `grauFundamentacao` | taxonomia fechada | UI marca `*`, **validação não exige** | `select` (Fraco, Médio, Forte); default `"Forte"` | **coluna** `avaliacoes.grau_fundamentacao` |
| 2 | `justificativaDetalhada` | `string` | **Sim** (step 13) | `Textarea` rows 8 | jsonb (narrativa) |

## Destino no schema

| Campo origem | Coluna `avaliacoes` | Tipo | Conversão |
|---|---|---|---|
| `grauFundamentacao` | `grau_fundamentacao` | `smallint` (check 1–3) | `Fraco→1`, `Médio→2`, `Forte→3` |

Taxonomia fechada e valor de BI (critério a/c) → coluna promovida existente. A origem guarda texto (`Fraco`/`Médio`/`Forte`); a coluna é `smallint` com check `between 1 and 3`. Mapa texto→inteiro no salvamento; o rótulo textual fica na UI.

`justificativaDetalhada` → **jsonb** (`codigo_secao='justificativa'`, chave `detalhada`): narrativa.

### SINAL — `avaliacoes.grau_precisao` sem fonte

A coluna `avaliacoes.grau_precisao` (`smallint`, check 1–3) **não tem campo correspondente** no formulário de origem: só existe `grauFundamentacao`. Duas leituras: (a) reservada, a ser preenchida quando o produto medir grau de precisão (NBR 14.653 distingue fundamentação de precisão); (b) computada a partir dos métodos/amostragem nas calculadoras. Registrado para não deixar a coluna órfã silenciosamente. Não decidir agora; reavaliar com as calculadoras.

## Cálculos no frontend

Nenhum.

## Valor inicial (origem)

`grauFundamentacao: "Forte"` (default em `laudo.ts`).

## Termo proibido

Sem ocorrência. Convenção mantida.
