# Mapeamento — Avaliação Técnica — Seção Solicitante

Seção 1 de 15. Critérios em [CRITERIOS.md](CRITERIOS.md). Não implementa componente.

## Fonte

- Componente: `_referencia/sis-avaliego/src/components/form-sections/Solicitante.tsx` (260 linhas)
- Tipo: `laudo.ts`, bloco "1. Solicitante"
- Validação: `useFormValidation` step 0 (a única seção com validação estrita)
- Lib: `lib/utils.ts` (`applyCPFMask`, `applyRGMask`, `isValidCPF`, `isValidFullName`); hook `useCEP` (ViaCEP)
- Código da seção: `solicitante`. FK relacionada: `avaliacoes.solicitante_pessoa_id` → `pessoas`

## Campos

| # | Campo | Tipo | Obrigatório (validação real) | Máscara/validação | UI |
|---|---|---|---|---|---|
| 1 | `solicitanteEstrangeiro` | `boolean` | Não | — | Checkbox, controla os dois ramos |
| 2 | `solicitanteNome` | `string` | **Sim** (step 0) | `isValidFullName`: ≥ 2 palavras, cada uma ≥ 2 chars | Input |
| 3 | `solicitanteNacionalidade` | `string` | Não | default `"brasileiro"` | Input |
| 4 | `solicitanteEstadoCivil` | `string` | Não | — | Input |
| 5 | `solicitanteProfissao` | `string` | Não | — | Input |
| **Ramo nacional** (`!estrangeiro`) | | | | | |
| 6 | `solicitanteRG` | `string` | UI `*`, **não enforced** | `applyRGMask` (`00.000.000-0`), maxLen 13 | Input |
| 7 | `solicitanteCPF` | `string` | **Sim** (step 0) | `applyCPFMask` (`000.000.000-00`), maxLen 14; **`isValidCPF`** (dígito verificador completo) só quando `!estrangeiro` | Input |
| 8 | `solicitanteCEP` | `string` | Não | maxLen 9; `useCEP` (ViaCEP) | Input + busca |
| 9 | `solicitanteLogradouro` | `string` | Não | — | Input |
| 10 | `solicitanteNumero` | `string` | Não | — | Input |
| 11 | `solicitanteComplemento` | `string` | Não | — | Input |
| 12 | `solicitanteBairro` | `string` | Não | — | Input |
| 13 | `solicitanteCidade` | `string` | Não | — | Input |
| 14 | `solicitanteUF` | `string` | Não | maxLen 2 | Input |
| 15 | `solicitanteEndereco` | `string` | Não | composto legado (montado no `handleCEPSearch`) | — |
| **Ramo estrangeiro** (`estrangeiro`) | | | | | |
| 16 | `solicitantePassaporte` | `string` | UI `*`, **não enforced** | — | Input |
| 17 | `solicitantePaisOrigem` | `string` | UI `*`, **não enforced** | — | Input |
| 18 | `solicitanteEnderecoInternacional` | `string` | UI `*`, **não enforced** | — | Input |

Validação real (step 0): required `['solicitanteNome', 'solicitanteCPF']`; estrito `isValidFullName(nome)` e `isValidCPF(cpf)` (CPF só se `!estrangeiro`). Detalhes de máscara/validação vêm de `lib/utils.ts`, transcritos, não inventados.

## Destino no schema

O solicitante é uma **pessoa** (entidade), não texto solto: `avaliacoes.solicitante_pessoa_id` → `pessoas`. Aplica o **Critério 2 (snapshot)**: os dados vão para `pessoas` (entidade reutilizável, CRM) **e** o snapshot congelado vai para o jsonb da seção, pré-preenchido na criação. Motivo: valor probatório; nome/CPF/endereço do solicitante no documento são os do momento da emissão.

Mapa para `pessoas` (migration 0005):

| Origem | `pessoas` |
|---|---|
| `solicitanteNome` | `nome` |
| `solicitanteCPF` | `documento` (com `tipo='fisica'`) |
| `solicitanteRG` | `documento_secundario` |
| `solicitanteEstadoCivil` | `estado_civil` |
| `solicitanteNacionalidade` | `nacionalidade` |
| `solicitanteProfissao` | `profissao` |
| endereço (8–14) | `pessoas.endereco_id` → `enderecos` |
| passaporte / país / endereço internacional | `documento` + `dados_extras` (jsonb) para o ramo estrangeiro |

### DECISÃO APROVADA — snapshot da pessoa, sem PJ agora

1. **Snapshot + FK**: padrão pessoa, grava/atualiza `pessoas` e guarda `solicitante_pessoa_id`, **mais** snapshot no jsonb da seção. Critério 2 aplicado a uma entidade em vez do imóvel.
2. **Sem solicitante PJ agora**: fiel à origem, física via CPF/RG ou estrangeiro via passaporte. PJ com CNPJ (`pessoas.tipo='juridica'`, `validateCNPJ` já existe em `lib/validators.ts`) fica como melhoria futura, não nesta fase.

### Prefill opcional a partir do proprietário do imóvel (Etapa 2)

Fonte de pré-preenchimento **opcional** da seção Solicitante, além do snapshot. Não contradiz o item 1: continua snapshot de uma `pessoas`; só define de onde vêm os valores iniciais.

- O imóvel pode ter proprietário em `imovel_proprietarios` (migration 0006): `imovel_id`, `pessoa_id` → `pessoas`, `participacao_pct`, `principal`. Mesmo modelo de pessoa da D1.
- Duas peças:
  - (a) **Cadastro de imóvel** (`imovel-novo.tsx`): hoje não expõe proprietário. Adicionar um campo **opcional** de proprietário (nome, documento, física/estrangeiro, reaproveitando o padrão de pessoa). Se preenchido, grava a `pessoas` mais `imovel_proprietarios` (`principal=true`, `participacao_pct=100`).
  - (b) **Seção Solicitante** (Etapa 2): ao criar avaliação para o imóvel, pré-preenche a partir do proprietário **principal**, se existir. **Editável** e **não bloqueia**: sem proprietário cadastrado, a seção nasce vazia. A avaliação pode ter solicitante diferente do dono (ex: comprador interessado).

## Dependências de lib

`applyCPFMask`, `applyRGMask`, `isValidCPF`, `isValidFullName` (`lib/utils.ts`), `useCEP` (ViaCEP → reusar `@layso/core-ui/use-cep-autofill`).

## Valor inicial (origem)

`solicitanteNacionalidade: "brasileiro"`.

## Termo proibido

Sem ocorrência. Convenção "avaliação técnica de imóveis" mantida.
