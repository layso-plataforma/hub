# Mapeamento — Avaliação Técnica — Seção Localização

Seção 5 de 15 do formulário de avaliação técnica de imóveis. Mapeia os campos da fonte real para o schema do Layso. Não implementa componente. Critérios transversais em [CRITERIOS.md](CRITERIOS.md).

## Fonte

- Componente: `_referencia/sis-avaliego/src/components/form-sections/Localizacao.tsx` (184 linhas)
- Estado/tipo: `_referencia/sis-avaliego/src/types/laudo.ts`, bloco "Localização"
- Validação: `_referencia/sis-avaliego/src/hooks/useFormValidation.tsx`, step 5
- CEP: `_referencia/sis-avaliego/src/hooks/useCEP.tsx` (ViaCEP)
- Código da seção no schema Layso: `localizacao` (migration 0008)

## Campos

| # | Campo (origem) | Tipo | Obrigatório (validação real) | Máscara | Controle UI | Destino |
|---|---|---|---|---|---|---|
| 1 | `cep` | `string` | **Sim** (step 5) | `maxLength=9`; sem máscara aplicada | `Input` + botão de busca | jsonb (snapshot) |
| 2 | `enderecoImovel` | `string` | **Sim** (step 5) | Nenhuma | `Input`, rótulo "Logradouro" | jsonb (snapshot) |
| 3 | `numeroImovel` | `string` | UI marca `*`, **validação não exige** | Nenhuma | `Input` | jsonb (snapshot) |
| 4 | `complemento` | `string` | Não | Nenhuma | `Input` | jsonb (snapshot) |
| 5 | `bairro` | `string` | UI marca `*`, **validação não exige** | Nenhuma | `Input` | jsonb (snapshot) |
| 6 | `cidade` | `string` | **Sim** (step 5) | Nenhuma | `Input` | jsonb (snapshot) |
| 7 | `estado` | `string` | **Sim** (step 5) | `maxLength=2`, texto livre | `Input` | jsonb (snapshot) |
| 8 | `descricaoLocalizacao` | `string` | UI marca `*`, **validação não exige** | Nenhuma | `Textarea` rows 5 | jsonb (narrativa) |

Campos 1–7 espelham o endereço do imóvel (tabela `enderecos`, via `imoveis.endereco_id`: `cep`, `logradouro`, `numero`, `complemento`, `bairro`, `cidade`, `uf`). Aplica o Critério 2 (snapshot): pré-preenchidos do endereço do imóvel na criação, congelados no jsonb depois.

## Destino no schema

**jsonb** (`avaliacao_secoes.conteudo`, `codigo_secao='localizacao'`), todos os oito campos. Nenhum vira coluna promovida: o filtro por cidade/UF/bairro passa pelo join com `imoveis`/`enderecos`, não pela avaliação. Chaves em `snake_case`: `cep`, `logradouro`, `numero`, `complemento`, `bairro`, `cidade`, `uf`, `descricao`.

Observação (não é decisão): o snapshot aplica **limpo** aqui, todos os campos espelham o endereço e nenhum precisa de leitura ao vivo.

## Dependências de lib e hooks (origem)

- `useCEP` (`src/hooks/useCEP.tsx`): consulta ViaCEP (`https://viacep.com.br/ws/{cep}/json/`), retorna `logradouro`, `bairro`, `localidade`, `uf`. É o mesmo comportamento do hook `useCepAutofill` que o Layso já tem em `@layso/core-ui/use-cep-autofill`. **Reusar o hook do Layso** aqui, não reimplementar.
- `maskUtils.ts` tem `normalizeCEP`, mas o componente de origem **não** o aplica (só `maxLength=9`). No Layso, o campo CEP deve usar máscara/normalização consistente com a plataforma.

## Cálculos e lógica no frontend (origem)

- **Busca de CEP** (`handleCEPSearch`): ao clicar na lupa, chama `fetchCEP(cep)` e preenche `enderecoImovel`, `bairro`, `cidade`, `estado`. No Layso, isso é o autofill por CEP já implementado (debounce automático, sem botão).
- **"Mesmo endereço do solicitante"** (checkbox): copia os campos de endereço da seção Solicitante (`solicitanteCEP`, `solicitanteLogradouro`, `solicitanteNumero`, `solicitanteComplemento`, `solicitanteBairro`, `solicitanteCidade`, `solicitanteUF`) para os desta seção. Conveniência de UI; cria dependência de leitura da seção Solicitante (a mapear no próximo lote).

## Nota — UF como texto livre

`estado` é `Input` de texto livre com `maxLength=2`. No cadastro de imóvel do Layso adotamos um `select` de UF (lista fechada dos 27 estados). Sugestão: usar o mesmo `select` aqui na fase de componente, mais consistente e sem digitação inválida. Não altera o destino (jsonb). Registrado como melhoria, não decisão bloqueante.

## Valor inicial (origem)

Sem defaults explícitos em `types/laudo.ts` para os campos desta seção.

## Termo proibido

Sem ocorrência nesta seção. Convenção "avaliação técnica de imóveis" mantida.
