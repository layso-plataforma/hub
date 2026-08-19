# Mapeamento — Avaliação Técnica — Seção Avaliador

Seção 2 de 15. Critérios em [CRITERIOS.md](CRITERIOS.md). Não implementa componente.

## Fonte

- Componente: `_referencia/sis-avaliego/src/components/form-sections/Avaliador.tsx` (316 linhas)
- Tipo: `laudo.ts`, bloco "2. Avaliador"
- Validação: `useFormValidation` step 1, required `['avaliadorNome', 'avaliadorEmail', 'avaliadorTelefone']`
- Lib: `lib/maskUtils.ts` (`normalizeCRECI`, `normalizeCAU`, `normalizeCREA`, `normalizeCNAI`); hook `useAuth` (perfil do usuário logado)
- Código da seção: `avaliador`. FK relacionada: `avaliacoes.responsavel_membro_id` → `membros` → `perfis`

## Campos

| Grupo | Campo | Tipo | Obrigatório | Máscara | UI |
|---|---|---|---|---|---|
| Identidade | `avaliadorNome` | `string` | **Sim** (step 1) | — | Input **disabled**, pré-preenchido do perfil |
| Identidade | `avaliadorEmail` | `string` | **Sim** (step 1) | — | Input disabled |
| Identidade | `avaliadorTelefone` | `string` | **Sim** (step 1) | — | Input disabled |
| Identidade | `avaliadorCPF` | `string` | UI `*` | — | Input disabled |
| Identidade | `avaliadorCNPJ` | `string` | Não | — | Input disabled |
| Credenciais | `avaliadorCNAI` | `string` | Não | `normalizeCNAI`, maxLen 6 | checkbox + Input disabled |
| Credenciais | `avaliadorCRECI` | `string` | Não | `normalizeCRECI`, maxLen 12 | checkbox + Input disabled |
| Credenciais | `avaliadorCAU` | `string` | Não | `normalizeCAU`, maxLen 8 | checkbox + Input disabled |
| Credenciais | `avaliadorCREA` | `string` | Não | `normalizeCREA`, maxLen 11 | checkbox + Input disabled |
| Apresentação | `avaliadorEmpresa` | `string` | Não | — | Input **editável** |
| Apresentação | `avaliadorSite` | `string` | Não | — | Input editável |
| Apresentação | `avaliadorEndereco` | `string` | Não | — | Input editável |
| Apresentação | `avaliadorBio` | `string` | Não | — | Input editável |
| Apresentação | `avaliadorComissao` | `string` | Não | — | Input editável (R$ ou %) |

Identidade e credenciais são **disabled** e pré-preenchidas do perfil do usuário logado (`useAuth().profile`). Apresentação é editável por avaliação. Campos legados no tipo, não usados no componente: `avaliadorDataCadastro`, `avaliadorBloqueadoAte`.

## Destino no schema

O avaliador é o responsável pela avaliação: `avaliacoes.responsavel_membro_id` → `membros` → `perfis`. Aplica o **Critério 2 (snapshot)**: identidade + credenciais vão para o **jsonb da seção**, snapshot na criação a partir do perfil, congelado. Motivo forte: a avaliação técnica é **assinada** por um profissional com nome e registro válidos no momento da emissão; o documento não pode mudar se o profissional atualizar o cadastro depois. Os campos de apresentação (empresa, site, endereço, bio, comissão) são específicos da avaliação → jsonb editável.

Nenhum campo do avaliador vira coluna promovida em `avaliacoes` (o vínculo é o FK `responsavel_membro_id`; o resto é snapshot).

### DECISÃO APROVADA — credenciais vs `perfis`

O perfil do Layso (`perfis`, migration 0003) tem `creci` e `cau_crea` (combinado). A origem trata **quatro** registros separados: CNAI, CRECI, CAU, CREA. `perfis` não tem colunas para CNAI nem para CAU/CREA separados.

Como o destino é snapshot no jsonb, o armazenamento fica limpo (a seção guarda as quatro credenciais no jsonb). O problema é só o **pré-preenchimento**: `perfis` não tem de onde puxar CNAI, e `cau_crea` é ambíguo entre CAU e CREA.

**Aprovado: pré-preenchimento parcial agora.** Puxa do perfil o que existir (`creci`; `cau_crea` mapeia para CAU ou CREA conforme o registro), o resto fica manual. Estender `perfis` com `cnai`/`cau`/`crea` separados fica para quando houver tela de perfil profissional.

**Requisito de UI (fase de componente, não implementar agora):** todo campo de credencial que o prefill não conseguir preencher (ex: CNAI ausente no perfil) aparece **vazio para preenchimento manual, nunca como se tivesse sido verificado**. Mesma lógica de "sugerido/pendente" registrada em [mapeamento-do-imovel.md](mapeamento-do-imovel.md) para `tipoImovel`: documento probatório, o avaliador não pode assinar um registro profissional que o sistema não confirmou. O que veio do perfil pode aparecer normal; o que faltou fica claramente pendente.

**Prioridade na Etapa 2 (reforço do usuário):** o prefill do perfil do logado (nome, documento, credenciais) é **parte central** da seção Avaliador, não nice-to-have. Toda avaliação é assinada por quem está logado; a seção nasce dos dados do perfil. Tratar como core no Lote 2 da Etapa 2, não como refinamento opcional. Decisão inalterada, só reforço de prioridade.

## Dependências de lib

`normalizeCNAI`, `normalizeCRECI`, `normalizeCAU`, `normalizeCREA` (`lib/maskUtils.ts`) — normalizações dos registros profissionais. `useAuth` (perfil) → no Layso, o perfil vem de `perfis` via `membros`.

## Cálculos no frontend

Nenhum. Só pré-preenchimento a partir do perfil.

## Termo proibido

Sem ocorrência. Convenção mantida.
