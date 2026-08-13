# Mapeamento — Avaliação Técnica — Seção Considerações Finais

Seção 14 de 15. Critérios em [CRITERIOS.md](CRITERIOS.md). Não implementa componente.

## Fonte

- Componente: `_referencia/sis-avaliego/src/components/form-sections/ConsideracoesFinais.tsx` (89 linhas)
- Tipo: `laudo.ts`, bloco "14. Considerações Finais"
- Validação: `useFormValidation` step 14, required `['cidadeParecer', 'dataParecer']`
- Lib: `lib/utils.ts` (`formatDateToExtended`)
- Código da seção: `consideracoes_finais`

## Campos

| # | Campo | Tipo | Obrigatório | Comportamento | Destino |
|---|---|---|---|---|---|
| 1 | `consideracoesFinais` | `string` | UI marca `*`, **validação não exige** | `Textarea` rows 4; default auto | jsonb (narrativa) |
| 2 | `cidadeParecer` | `string` | **Sim** (step 14) | auto: `"{cidade}, {estado}"` da Localização | jsonb |
| 3 | `dataParecer` | `string` | **Sim** (step 14) | auto: `formatDateToExtended(hoje)` = texto por extenso | **coluna** `avaliacoes.data_conclusao` — ver conversão |

## Destino no schema

- `consideracoesFinais`, `cidadeParecer` → **jsonb** (`codigo_secao='consideracoes_finais'`, chaves `descricao`, `cidade_parecer`). Narrativa e local do parecer, sem uso de filtro.
- `dataParecer` → **coluna promovida** `avaliacoes.data_conclusao` (`date`). É a data de emissão/assinatura do documento, valor de BI/ordenação (critério a/b).

### Conversão — `dataParecer` (texto por extenso) → `data_conclusao` (date)

A origem guarda `dataParecer` como texto por extenso em pt-BR (ex: "15 de janeiro de 2025"), gerado por `formatDateToExtended`. A coluna é `date`. Recomendação: a coluna guarda a **data ISO**; o texto por extenso é apresentação, gerado no render. Ou seja, o campo de data na avaliação passa a ser um date real, e o "por extenso" vira derivação. Registrado como ajuste da fase de componente (não guardar data como texto solto).

## Cálculos e auto-preenchimento (origem)

- `consideracoesFinais`: default se vazio ("Esse parecer reflete os valores praticados atualmente, sem qualquer projeção futura...").
- `cidadeParecer`: se vazio e houver `cidade`+`estado` (Localização), preenche `"{cidade}, {estado}"`.
- `dataParecer`: se vazio, `formatDateToExtended(new Date())`.
- Rodapé informa que os dados do avaliador para assinatura vêm da Seção 2 (Avaliador). Dependência entre seções, sem novo campo.

## Termo proibido

Texto de origem usa "parecer"; sem o termo proibido. Convenção mantida.
