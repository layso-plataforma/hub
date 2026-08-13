# Mapeamento — Avaliação Técnica — Seção Objeto

Seção 4 de 15 do formulário de avaliação técnica de imóveis. Mapeia os campos da fonte real para o schema do Layso. Não implementa componente.

## Fonte

- Componente: `_referencia/sis-avaliego/src/components/form-sections/Objeto.tsx` (51 linhas)
- Estado/tipo: `_referencia/sis-avaliego/src/types/laudo.ts`, campos `matricula`, `iptuInscricao`, `iptuNumero`
- Validação: `_referencia/sis-avaliego/src/hooks/useFormValidation.tsx`, step 3 (sem campos obrigatórios)
- Montagem: `_referencia/sis-avaliego/src/components/LaudoForm.tsx`
- Código da seção no schema Layso: `objeto` (migration 0008)

## Campos

| # | Campo (origem) | Tipo | Obrigatório | Validação (origem real) | Máscara | Controle UI |
|---|---|---|---|---|---|---|
| 1 | `matricula` | `string` | Não | Nenhuma (step 3 não tem obrigatórios) | Nenhuma | `Input`, placeholder "Ex: 12345 / R-1" |
| 2 | `iptuInscricao` | `string` | Não | Nenhuma | **Nenhuma** (o placeholder "Ex: 987.654.321-0" sugere máscara, mas o componente usa `Input` puro, sem máscara aplicada) | `Input`, rótulo "IPTU / ITR" |

Campo legado: `iptuNumero` existe em `types/laudo.ts` e é lido num `useState` (`useIPTU`) que não tem efeito no restante do componente. O binding ativo do campo de IPTU é `iptuInscricao`. Tratar `iptuNumero` como legado/morto; não migrar.

## Destino no schema

| Campo (origem) | Destino | Chave / coluna | Justificativa |
|---|---|---|---|
| `matricula` | `avaliacao_secoes.conteudo` (jsonb) | `{ "matricula": "<texto>" }`, sob `codigo_secao = 'objeto'` | Texto curto de identificação. `avaliacoes` não tem coluna própria. Ver decisão a confirmar abaixo (overlap com `imoveis`). |
| `iptuInscricao` | `avaliacao_secoes.conteudo` (jsonb) | `{ "iptu_inscricao": "<texto>" }`, sob `codigo_secao = 'objeto'` | Idem. Ver decisão a confirmar. |

### DECISÃO CONFIRMADA — snapshot (overlap com `imoveis`)

Os dois campos duplicam colunas do imóvel: `imoveis.matricula` (migration 0006, linha 42) e `imoveis.inscricao_iptu` (linha 44). A avaliação aponta para o imóvel por `avaliacoes.imovel_id`.

Decisão confirmada: **snapshot no jsonb da seção**, pré-preenchido na criação a partir do imóvel, congelado depois. Não é leitura ao vivo. Motivo: a avaliação técnica tem valor probatório documental e precisa refletir o estado do imóvel no momento em que foi produzida; uma atualização posterior do imóvel (nova matrícula, IPTU recadastrado) não pode alterar um documento já emitido. Ver [CRITERIOS.md](CRITERIOS.md), Critério 2. Este é o padrão para todo campo que espelha o imóvel dentro de uma seção.

## Dependências de lib (origem)

Nenhuma. Nenhum dos campos usa `masks.ts`, `maskUtils.ts`, `validators.ts` ou `numberToWords.ts`. O formato de IPTU aparece só como placeholder textual, sem máscara real.

## Cálculos no frontend (origem)

Nenhum.

## Valor inicial (origem)

Sem defaults em `types/laudo.ts` para `matricula`, `iptuInscricao` e `iptuNumero`.

## Notas de UI (origem)

- Caixa de informação: "Informe o número da matrícula do imóvel no Cartório de Registro de Imóveis ou a Inscrição Municipal."
- Texto de apoio sob matrícula: "A matrícula é o número de registro do imóvel no cartório".

## Termo proibido

Sem ocorrência do termo proibido nesta seção. Convenção "avaliação técnica de imóveis" mantida.
