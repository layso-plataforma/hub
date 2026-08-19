# Mapeamento — Avaliação Técnica — Seção Metodologia

Seção 10 de 15 do formulário de avaliação técnica de imóveis. Este documento mapeia os campos da fonte real para o schema do Layso. Não implementa componente.

## Fonte

- Componente: `_referencia/sis-avaliego/src/components/form-sections/Metodologia.tsx` (38 linhas)
- Estado/tipo: `_referencia/sis-avaliego/src/types/laudo.ts`, campo `metodologiaDescricao`
- Validação: `_referencia/sis-avaliego/src/hooks/useFormValidation.tsx`, step 9
- Montagem: `_referencia/sis-avaliego/src/components/LaudoForm.tsx`, `{ id: 10, title: "Metodologia" }`
- Código da seção no schema Layso: `metodologia` (valor de `avaliacao_secoes.codigo_secao`, migration 0008)

## Campos

| # | Campo (origem) | Tipo | Obrigatório | Validação (origem real) | Máscara | Controle UI (origem) |
|---|---|---|---|---|---|---|
| 1 | `metodologiaDescricao` | `string` | Sim | Não-vazio após `trim()`. `useFormValidation` step 9 exige o campo; sem validação estrita adicional (as estritas, CPF e nome, são só da seção Solicitante). | Nenhuma | `Textarea`, `rows={8}` |

Total: 1 campo. É a seção mais simples do formulário (junto com Situação Documental).

## Destino no schema

| Campo (origem) | Destino recomendado | Chave / coluna | Justificativa |
|---|---|---|---|
| `metodologiaDescricao` | `avaliacao_secoes.conteudo` (jsonb) | `{ "descricao": "<texto>" }`, sob `codigo_secao = 'metodologia'` | Narrativa livre, sem uso de filtro ou BI. O jsonb versionado por seção é o padrão decidido para o conteúdo das 15 seções (migration 0008: "Conteudo em jsonb, versionado por secao. Evita 200 colunas"). |

Convenção da chave: `snake_case` no Layso. A origem usa `metodologiaDescricao` (camelCase); como o objeto jsonb já está sob `codigo_secao='metodologia'`, a chave fica só `descricao`.

### DECISÃO A CONFIRMAR — coluna `avaliacoes.metodologia`

A tabela `avaliacoes` (migration 0008) tem a coluna promovida `metodologia text`, ao lado de `finalidade text`, `valor_total`, `grau_fundamentacao` e outras. O formulário de origem, porém, tem **um único campo**, a descrição narrativa. Não há na origem um campo separado de "tipo/resumo da metodologia" que caiba naturalmente numa coluna de BI/filtro.

Opções:

1. **Coluna fica vazia por ora.** `metodologiaDescricao` vai só para o jsonb. A coluna `avaliacoes.metodologia` é reservada para um futuro classificador curto (ex: enum ou rótulo "Comparativo Direto", "Evolutivo", "Capitalização"), quando o produto tiver essa taxonomia. Recomendada: mantém a coluna com semântica limpa de BI, não polui com narrativa longa.
2. **Cópia denormalizada.** Gravar a mesma narrativa também em `avaliacoes.metodologia` no salvamento. Simples, mas coloca texto longo numa coluna pensada para filtro/listagem, com risco de divergência entre a coluna e o jsonb.

Recomendação: **opção 1**. Só o jsonb agora; a coluna promovida espera uma taxonomia de método. Confirmar antes de implementar, porque a escolha vale de padrão para outras seções com coluna promovida homônima (ex: `finalidade`).

## Dependências de lib (origem)

Nenhuma. O campo não usa `lib/validators.ts`, `lib/masks.ts`, `lib/maskUtils.ts` nem `lib/numberToWords.ts`.

## Cálculos no frontend (origem)

Nenhum. A seção não calcula totais nem deriva valores.

## Valor inicial (origem)

`types/laudo.ts` define default:

```
metodologiaDescricao: "Esse parecer é baseado nas Normas Brasileiras - ABNT NBR 14.653."
```

Sugestão: preservar como valor inicial da seção ao criar uma avaliação, para o avaliador partir do texto-base ABNT.

## Notas de UI (origem, para a fase de componente)

- Caixa de informação no topo: "Descreva os métodos de avaliação utilizados conforme ABNT NBR 14.653."
- Placeholder: "Descreva os métodos aplicados: Comparativo Direto, Evolutivo, Capitalização da Renda..."
- Texto de apoio abaixo do campo, listando: Método Comparativo Direto por Homogeneização, Método Evolutivo e Método de Capitalização da Renda (se aplicável).

## Termo proibido

A origem chama o documento de "Laudo" (arquivo `LaudoForm.tsx`, tipo `LaudoData`). No Layso, o conceito é "avaliação técnica de imóveis". O termo antigo de quatro letras iniciado por P não entra em nenhum artefato, código ou rótulo novo. Referências aos arquivos de origem preservam o nome real do arquivo apenas como citação de caminho.
