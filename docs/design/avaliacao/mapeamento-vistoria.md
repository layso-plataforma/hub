# Mapeamento — Avaliação Técnica — Seção Vistoria

Seção 7 do fluxo (step 4 da validação; "Vistoria"). Critérios em [CRITERIOS.md](CRITERIOS.md). Não implementa componente.

## Fonte

- Componente: `_referencia/sis-avaliego/src/components/form-sections/Vistoria.tsx` (76 linhas)
- Tipo: `laudo.ts`, bloco "5. Vistoria"
- Validação: `useFormValidation` step 4, required `['dataVistoria', 'situacaoImovel']`
- Lib: `lib/utils.ts` (`applyDateMask`)
- Código da seção: `vistoria`

## Campos

| # | Campo | Tipo | Obrigatório | Máscara/validação | Destino |
|---|---|---|---|---|---|
| 1 | `dataVistoria` | `string` | **Sim** (step 4) | `applyDateMask` (DD/MM/YYYY), maxLen 10; pré-preenche com a data de hoje se vazio | **coluna** `avaliacoes.data_vistoria` |
| 2 | `situacaoImovel` | taxonomia fechada | **Sim** (step 4); UI **não marca `*`** | `select` (ocupado, locado, vago, em reforma, em construção); `useEffect` sanitiza valor inválido → `''` | jsonb (snapshot) |

## Destino no schema

| Campo origem | Coluna `avaliacoes` | Tipo | Conversão |
|---|---|---|---|
| `dataVistoria` | `data_vistoria` | `date` | DD/MM/YYYY (string) → date (`formatDateToYYYYMMDD`) |
| `dataVistoria` | `data_referencia` | `date` | mesma conversão. `data_referencia = dataVistoria`, decisão fechada em [mapeamento-conclusao.md](mapeamento-conclusao.md) |

`situacaoImovel` → **jsonb** (`codigo_secao='vistoria'`, chave `situacao_ocupacao`). É a ocupação no momento da vistoria (ocupado/locado/vago/reforma/construção). **Não** confundir com:
- `avaliacoes.situacao` (`app.situacao_avaliacao`): o status do fluxo da avaliação (rascunho/…);
- `imoveis.situacao` (`app.situacao_imovel`): o status de listagem do imóvel (disponível/reservado/…).

São três "situações" distintas. A da vistoria é ocupação pontual → jsonb, não vira coluna.

## Cálculos no frontend

Nenhum. Há dois `useEffect`: pré-preenche `dataVistoria` com hoje e sanitiza `situacaoImovel`. Não são cálculos.

## Nota — UI sem `*` em campo obrigatório

`situacaoImovel` é exigido pela validação (step 4), mas a UI não mostra o asterisco. Inverso do descompasso visto em Localização. Registrado.

## Termo proibido

Sem ocorrência. Convenção mantida.
