# Mapeamento — Calculadora CUB (Método Evolutivo)

Uma das 4 calculadoras. Alimenta o campo `valorEvolutivo` da seção Valores. Critérios em [CRITERIOS.md](CRITERIOS.md). Não implementa componente.

## Fonte

- Componente: `_referencia/sis-avaliego/src/components/form-sections/calculators/CUBCalculator.tsx` (129 linhas)
- Apoio: `StateSelector.tsx` (77) e `CUBSearchButton.tsx` (25)
- Lib: `lib/utils.ts` (`applyCurrencyMask`, `currencyToNumber`)

## Inputs

| Input | Tipo | Origem | Máscara |
|---|---|---|---|
| `cub` | R$ | manual (ver fonte de dado) | `applyCurrencyMask` |
| `area` | m² | pré-preenchido de `areaConstruida` (Do Imóvel), editável; só dígitos | — |
| `landPrice` (preço do terreno) | R$ | manual | `applyCurrencyMask` |

## Output

- `total` importado para `valorEvolutivo` (seção Valores) via `onImport`.

## Fórmula exata (do código real)

```
cubValue  = currencyToNumber(cub)
areaValue = parseFloat(area sem não-dígitos)
landValue = currencyToNumber(landPrice)

total = (cubValue * areaValue) + landValue
```

Rótulo na UI: "Fórmula: (CUB × m²) + Preço do Terreno". Detalhe de implementação: `setResult(applyCurrencyMask(String(total * 100)))` — o `* 100` compensa a divisão por 100 interna do `applyCurrencyMask` (que trata a entrada como centavos).

## Fonte do dado CUB "por estado" — DESCOBERTO, NÃO É O QUE PARECIA

**Não há tabela estática, nem API, nem valor hardcoded.** O CUB é **digitado manualmente** pelo avaliador. O "por estado" é só um atalho de busca:

- `StateSelector.tsx`: tem a lista dos 27 estados (uf + nome) hardcoded, mas ao escolher um estado apenas abre `https://www.google.com/search?q=Sinduscon CUB {UF}` numa nova aba. Não retorna valor.
- `CUBSearchButton.tsx`: mesma coisa, abre a busca "Sinduscon CUB {estado}" no Google.

Ou seja: o sistema não conhece nenhum valor de CUB. O avaliador pesquisa o CUB do Sinduscon do estado no Google e digita no campo. Não há dado de CUB para migrar.

### DECISÃO APROVADA — CUB manual (opção A)

- Opção A (fiel à origem): manter o CUB como entrada manual, com atalho de busca. Zero dependência de dado, zero manutenção. O `StateSelector`/`CUBSearchButton` viram um link de conveniência.
- Opção B (produto): construir uma base de CUB por estado e padrão construtivo, alimentada mensalmente do Sinduscon (ingestão + atualização + versionamento por mês). É funcionalidade nova, não migração, com custo de manutenção recorrente.

**Aprovado: opção A.** Entrada manual + atalho de busca, fiel à origem. A base de CUB automatizada (opção B) é feature nova com manutenção mensal recorrente por estado, fora do escopo de migração da Fase 1. Se virar prioridade de produto, decide-se como iniciativa própria, com avaliação de custo/manutenção, não encaixada aqui.

## D4 RESOLVIDO — `valor_terreno` e `valor_benfeitorias`

A fórmula já decompõe o valor pelo método Evolutivo:

- `valor_terreno` = `landPrice` (input "Preço do Terreno").
- `valor_benfeitorias` = `cubValue × areaValue` (o "CUB × m²").
- `valorEvolutivo` (total) = `valor_benfeitorias + valor_terreno`.

Ou seja, as duas colunas promovidas `avaliacoes.valor_terreno` e `avaliacoes.valor_benfeitorias` **existem como componentes desta calculadora**. Porém a origem **só importa a soma** (`total → valorEvolutivo`); a decomposição é calculada e descartada.

### DECISÃO APROVADA — capturar a decomposição

Para preencher `valor_terreno` e `valor_benfeitorias`, a calculadora do Layso precisa **exportar os dois componentes**, não só o total. Opções:
- Capturar terreno e benfeitorias quando o Evolutivo/CUB for usado; se o avaliador digitou `valorEvolutivo` à mão (sem a calculadora), as duas colunas ficam nulas.
- **Aprovado: capturar a decomposição.** A calculadora exporta `valor_terreno` e `valor_benfeitorias` além do total, preenchendo as colunas que já existem. Baixo custo: a origem já calcula os dois internamente e descarta; basta não jogar fora.

## Termo proibido

Sem ocorrência. Convenção "avaliação técnica de imóveis" mantida.
