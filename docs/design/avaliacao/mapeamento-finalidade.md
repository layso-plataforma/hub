# Mapeamento — Avaliação Técnica — Seção Finalidade

Seção 3 de 15 do formulário de avaliação técnica de imóveis. Mapeia os campos da fonte real para o schema do Layso. Não implementa componente.

## Fonte

- Componente: `_referencia/sis-avaliego/src/components/form-sections/Finalidade.tsx` (65 linhas)
- Estado/tipo: `_referencia/sis-avaliego/src/types/laudo.ts`, campos `finalidade`, `finalidadeOutro`
- Validação: `_referencia/sis-avaliego/src/hooks/useFormValidation.tsx`, step 2
- Montagem: `_referencia/sis-avaliego/src/components/LaudoForm.tsx`
- Código da seção no schema Layso: `finalidade` (migration 0008)

## Campos

| # | Campo (origem) | Tipo | Obrigatório | Validação (origem real) | Máscara | Controle UI |
|---|---|---|---|---|---|---|
| 1 | `finalidade` | `string` (taxonomia fechada) | Sim | Não-vazio (step 2). Além disso, `useEffect` sanitiza: se o valor não estiver na lista de opções válidas, reseta para `''`. | Nenhuma | `Select`, 9 opções |
| 2 | `finalidadeOutro` | `string` | Não | Nenhuma | Nenhuma | `Input`, condicional: só aparece quando `finalidade === 'outro'` |

Opções de `finalidade` (origem, exatas): `venda`, `compra`, `partilha`, `financiamento`, `regularização`, `inventário`, `locação`, `investimento`, `outro`.

## Destino no schema

| Campo (origem) | Destino | Chave / coluna | Justificativa |
|---|---|---|---|
| `finalidade` | **Coluna promovida** `avaliacoes.finalidade` (`text`) | coluna `finalidade` | Taxonomia curta e fechada (critério c) e valor de filtro/BI (critério a/b): dá para listar e agregar avaliações por finalidade. A coluna homônima já existe no schema. |
| `finalidadeOutro` | `avaliacao_secoes.conteudo` (jsonb) | `{ "finalidade_outro": "<texto>" }`, sob `codigo_secao = 'finalidade'` | Texto livre de detalhamento quando a finalidade é "outro". Não é taxonomia nem filtro. A coluna guarda `'outro'`; o detalhe fica no jsonb. |

### Normalização de valores (recomendação, não bloqueia)

A origem mistura sem acento e com acento (`regularização`, `inventário`, `locação`). Para uma taxonomia limpa e consultável, normalizar os valores da coluna para `snake_case` ASCII:

| Origem | Coluna Layso |
|---|---|
| venda | `venda` |
| compra | `compra` |
| partilha | `partilha` |
| financiamento | `financiamento` |
| regularização | `regularizacao` |
| inventário | `inventario` |
| locação | `locacao` |
| investimento | `investimento` |
| outro | `outro` |

A coluna é `text` no schema. Promover a `enum` no schema `app` (como outros enums do Layso) é opção futura; por ora `text` com valores normalizados. O rótulo exibido (com acento e maiúscula) fica na camada de UI.

## Dependências de lib (origem)

Nenhuma. Sem máscara e sem validator específico.

## Cálculos no frontend (origem)

Nenhum. Há apenas o `useEffect` de sanitização do valor do select (não é cálculo, é guarda de valor válido).

## Valor inicial (origem)

Sem default explícito em `types/laudo.ts` para `finalidade` (inicia vazio) nem `finalidadeOutro`.

## Notas de UI (origem)

- Caixa de informação: "Especifique qual é o objetivo da avaliação do imóvel."
- Select com placeholder "Selecione a finalidade".
- Campo `finalidadeOutro` aparece condicionalmente ("Especifique a Finalidade") quando finalidade = "outro".

## Termo proibido

Sem ocorrência do termo proibido nesta seção. Convenção "avaliação técnica de imóveis" mantida.
