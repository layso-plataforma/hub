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

### DECISÃO A CONFIRMAR — snapshot da pessoa e ausência de PJ

1. **Snapshot + FK**: confirmar o padrão pessoa (grava/atualiza `pessoas`, guarda `solicitante_pessoa_id`) **mais** snapshot no jsonb da seção. É o mesmo Critério 2 aplicado a uma entidade em vez do imóvel.
2. **Sem solicitante PJ**: o texto de origem diz "pessoa ou empresa", mas o formulário só tem CPF/RG (física) ou passaporte (estrangeiro). Não há campo de CNPJ para solicitante pessoa jurídica, embora `lib/validators.ts` tenha `validateCNPJ` (usado noutro lugar). `pessoas.tipo` suporta `juridica`. Decisão: aceitar só física/estrangeiro agora (fiel à origem), ou já habilitar PJ com CNPJ? Recomendo fiel à origem agora, PJ como melhoria.

## Dependências de lib

`applyCPFMask`, `applyRGMask`, `isValidCPF`, `isValidFullName` (`lib/utils.ts`), `useCEP` (ViaCEP → reusar `@layso/core-ui/use-cep-autofill`).

## Valor inicial (origem)

`solicitanteNacionalidade: "brasileiro"`.

## Termo proibido

Sem ocorrência. Convenção "avaliação técnica de imóveis" mantida.
