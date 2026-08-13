# Mapeamento — Avaliação Técnica — Seção Situação Documental

Seção 7 de 15 do formulário de avaliação técnica de imóveis. Mapeia os campos da fonte real para o schema do Layso. Não implementa componente.

## Fonte

- Componente: `_referencia/sis-avaliego/src/components/form-sections/SituacaoDocumental.tsx` (38 linhas)
- Estado/tipo: `_referencia/sis-avaliego/src/types/laudo.ts`, campo `situacaoDocumental`
- Validação: `_referencia/sis-avaliego/src/hooks/useFormValidation.tsx`, step 7
- Montagem: `_referencia/sis-avaliego/src/components/LaudoForm.tsx`
- Código da seção no schema Layso: `situacao_documental` (migration 0008)

## Campos

| # | Campo (origem) | Tipo | Obrigatório | Validação (origem real) | Máscara | Controle UI |
|---|---|---|---|---|---|---|
| 1 | `situacaoDocumental` | `string` | Sim | Não-vazio após `trim()`. `useFormValidation` step 7. Sem validação estrita adicional. | Nenhuma | `Textarea`, `rows={4}` |

Total: 1 campo. Seção narrativa simples.

## Destino no schema

| Campo (origem) | Destino | Chave / coluna | Justificativa |
|---|---|---|---|
| `situacaoDocumental` | `avaliacao_secoes.conteudo` (jsonb) | `{ "descricao": "<texto>" }`, sob `codigo_secao = 'situacao_documental'` | Narrativa livre sobre situação jurídica/documental. Não é filtro, BI nem taxonomia. `avaliacoes` não tem coluna homônima. Critério: narrativa → jsonb. |

## Dependências de lib (origem)

Nenhuma. Não usa `validators.ts`, `masks.ts`, `maskUtils.ts` nem `numberToWords.ts`.

## Cálculos no frontend (origem)

Nenhum.

## Valor inicial (origem)

`types/laudo.ts`:

```
situacaoDocumental: "O imóvel está devidamente registrado em nome do solicitante."
```

Sugestão: preservar como valor inicial da seção.

## Notas de UI (origem)

- Caixa de informação: "Informações sobre a situação jurídica e documental do imóvel."
- Placeholder: "Descreva a situação documental do imóvel, registro em nome do proprietário, eventuais ônus ou restrições..."
- Texto de apoio com exemplo de redação.

## Termo proibido

Origem usa "Laudo"/"parecer" no texto de apoio. No Layso o conceito é "avaliação técnica de imóveis". O termo antigo de quatro letras iniciado por P não entra em artefato, código ou rótulo novo.
