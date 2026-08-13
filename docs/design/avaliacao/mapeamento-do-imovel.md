# Mapeamento — Avaliação Técnica — Seção Do Imóvel

Seção 6 de 15 do formulário de avaliação técnica de imóveis. Mapeia os campos da fonte real para o schema do Layso. Não implementa componente. Critérios transversais em [CRITERIOS.md](CRITERIOS.md).

## Fonte

- Componente: `_referencia/sis-avaliego/src/components/form-sections/DoImovel.tsx` (346 linhas)
- Estado/tipo: `_referencia/sis-avaliego/src/types/laudo.ts`, bloco "Do Imóvel"
- Validação: `_referencia/sis-avaliego/src/hooks/useFormValidation.tsx`, step 6
- Código da seção no schema Layso: `do_imovel` (migration 0008)

## Campos

| # | Campo (origem) | Tipo | Obrigatório | Validação real | Máscara | Controle UI | Destino |
|---|---|---|---|---|---|---|---|
| 1 | `tipoImovel` | taxonomia fechada | **Sim** (step 6) | não-vazio | Nenhuma | `select`, 6 opções | jsonb (snapshot) — ver decisão |
| 2 | `tipoImovelOutro` | `string` | Não | — | Nenhuma | `Input` condicional (tipo = `outros`) | jsonb |
| 3 | `quartos` | `string` (number) | Não | — | Nenhuma | `Input type=number` | jsonb (snapshot) |
| 4 | `banheiros` | `string` (number) | Não | — | Nenhuma | `Input type=number` | jsonb (snapshot) |
| 5 | `suites` | `string` (number) | Não | — | Nenhuma | `Input type=number` | jsonb (snapshot) |
| 6 | `vagas` | `string` (number) | Não | — | Nenhuma | `Input type=number` | jsonb (snapshot) |
| 7 | `anoConstrucao` | `string` (number) | Não | — | Nenhuma | `Input type=number` | jsonb (snapshot) |
| 8 | `descricaoImovel` | `string` | **Sim** (step 6) | não-vazio | Nenhuma | `Textarea` rows 4 | jsonb (narrativa) |
| 9 | `areaTotal` | `string` (number) | **Sim** (step 6) | não-vazio | Nenhuma | `Input type=number step=0.01`, rótulo "Área Total do Terreno (m²)" | jsonb (snapshot) |
| 10 | `areaConstruida` | `string` (number) | **Sim** (step 6) | não-vazio | Nenhuma | `Input type=number step=0.01` | jsonb (snapshot) |
| 11 | `medidas` | `string` | Não | — | Nenhuma | `Textarea` rows 2 | jsonb (narrativa) |
| 12 | `imovelImagensComplementares` | `ComplementaryImage[]` (`{id, url, annotatedUrl?}`) | Não | máx. 30 | — | upload de imagens | **`avaliacao_anexos` + Storage** — ver abaixo |

Opções de `tipoImovel` (origem, exatas): `apartamento`, `casa`, `casa_condominio`, `sobrado`, `sobrado_condominio`, `outros`. Default: `apartamento`.

Campos 1, 3–7, 9, 10 espelham colunas do imóvel (`imoveis.tipo`, `quartos`, `banheiros`, `suites`, `vagas`, `ano_construcao`, `area_terreno`, `area_construida`). Aplica o Critério 2 (snapshot): pré-preenchidos do imóvel na criação, congelados no jsonb depois.

## Destino no schema

- **jsonb** (`avaliacao_secoes.conteudo`, `codigo_secao='do_imovel'`): todos os campos escalares (1–11). Nenhum vira coluna promovida em `avaliacoes` — `avaliacoes` não tem colunas de tipo/área/cômodos, e o filtro por essas dimensões passa pelo join com `imoveis`. Chaves em `snake_case`: `tipo`, `tipo_outro`, `quartos`, `banheiros`, `suites`, `vagas`, `ano_construcao`, `descricao`, `area_terreno`, `area_construida`, `medidas`.
- **`avaliacao_anexos` + Supabase Storage**: as imagens complementares. Não é jsonb nem coluna. A tabela `avaliacao_anexos` já existe no schema (0008: "Fotos, plantas, matricula e documento gerado da avaliacao."). Ver decisão de bucket abaixo.

### DECISÃO A CONFIRMAR 1 — vocabulário de `tipoImovel` ≠ enum `imoveis.tipo_imovel`

O `tipoImovel` da avaliação (`apartamento`, `casa`, `casa_condominio`, `sobrado`, `sobrado_condominio`, `outros`) **não** é o mesmo vocabulário de `imoveis.tipo_imovel` (`apartamento`, `casa`, `terreno`, `sala_comercial`, `loja`, `galpao`, `sitio`, `fazenda`, `chacara`, `predio`, `garagem`, `outro`). O da origem é residencial e traz `sobrado`/`casa_condominio`, que não existem no enum do imóvel; e o enum do imóvel tem tipos comerciais/rurais que a origem não lista.

Consequência: o snapshot no jsonb continua limpo (a seção guarda o próprio valor), mas o **pré-preenchimento a partir do imóvel é lossy** — mapear `imoveis.tipo` para o vocabulário da avaliação não é 1:1.

Opções:
1. A avaliação mantém o próprio vocabulário no jsonb; o pré-preenchimento tenta o melhor mapa possível (`apartamento→apartamento`, `casa→casa`, resto cai em `outros`) e o avaliador ajusta. Recomendada, menos intrusiva.
2. Reconciliar os dois vocabulários num só (ex: estender o enum do imóvel com `sobrado`). Mexe em migration fechada, evitar agora.

**APROVADA: opção 1.** A avaliação mantém o próprio vocabulário, snapshot, pré-preenchimento aproximado do imóvel. Não quebra o Critério 2.

**Requisito de UI (fase de componente, não implementar agora):** quando o pré-preenchimento cair no fallback `outros` ou em qualquer mapeamento não-exato, o campo precisa sinalizar visualmente que o valor foi **inferido, não confirmado** — um estado tipo "sugerido, revisar", não popular como se fosse certo. Motivo: documento com valor probatório; o avaliador não pode salvar sem saber que aquele campo foi um palpite do sistema. O pré-preenchimento exato (`apartamento→apartamento`, `casa→casa`) não precisa do aviso.

### DECISÃO RESOLVIDA 2 — bucket de Storage

A origem sobe as imagens para o bucket `ptam-images` (termo proibido) com compressão (`browser-image-compression`, `maxSizeMB: 1`, `maxWidthOrHeight: 1920`) e `getPublicUrl`.

Resolvido pela convenção já existente na migration 0012: os buckets são `imoveis`, `vistorias`, `avaliacoes`, `documentos`, `publico` (id = nome, minúsculo, nome de módulo no plural, sem hífen, privados, limite 25 MB nos de entidade). Path obrigatório `{organizacao_id}/{entidade_id}/{arquivo}`.

Portanto: **as imagens da avaliação vão para o bucket existente `avaliacoes`**, com path `{organizacao_id}/{avaliacao_id}/{arquivo}`. Não se cria bucket novo (`avaliacao-imagens` fica descartado, fugia da convenção). Cada imagem vira linha em `avaliacao_anexos` apontando para o objeto no Storage; a anotação de imagem (`ImageAnnotation`) gera uma segunda URL (`annotatedUrl`), também anexo.

## Dependências de lib (origem)

Nenhuma de `masks.ts`/`validators.ts`/`numberToWords.ts`. Usa libs externas para imagem: `browser-image-compression` (compressão) e `@/integrations/supabase/client` (upload). `quartos`/`banheiros`/`suites`/`vagas`/`anoConstrucao`/`areaTotal`/`areaConstruida` são `type=number` (sem máscara), guardados como `string` no estado.

## Cálculos e lógica no frontend (origem)

- **Gerar Descrição Automática** (`handleGenerateDescription`): compõe `descricaoImovel` a partir dos outros campos, sem chamar IA apesar do ícone `Sparkles`. Fórmula de composição:
  1. Base: `"Imóvel tipo {rótulo do tipoImovel}"` (mapa de rótulos; `outros` usa `tipoImovelOutro` ou "Imóvel").
  2. Detalhes, na ordem, só os preenchidos: `"{quartos} quarto(s)"`, `"{banheiros} banheiro(s)"`, `"{suites} suíte(s)"`, `"{vagas} vaga(s) na garagem"` (pluraliza se > 1).
  3. Junta base + `", " + detalhes.join(", ")` + `"."`.
  Ex: "Imóvel tipo Apartamento, 3 quartos, 2 banheiros, 1 suíte, 2 vagas na garagem."
- Imagens: máximo 30; compressão antes do upload; captura por câmera em mobile (`capture="environment"`); anotação sobre a imagem.

## Valor inicial (origem)

`tipoImovel: "apartamento"`. Demais sem default explícito.

## Termo proibido

Bucket `ptam-images` na origem carrega o termo proibido; renomear no Layso (ver decisão 2). Convenção "avaliação técnica de imóveis" mantida no resto.
