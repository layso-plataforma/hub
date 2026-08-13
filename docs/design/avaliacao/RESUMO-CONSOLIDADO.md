# Resumo consolidado — Mapeamento da Avaliação Técnica

Fecha a etapa de mapeamento da Fase 1. Cobre as 15 seções e as 4 calculadoras. **Nenhum componente novo foi escrito.** Este documento é o portão de revisão: as decisões abertas abaixo precisam ser resolvidas antes de escrever a primeira linha de componente.

Critérios transversais confirmados: [CRITERIOS.md](CRITERIOS.md).

## 1. Decisões abertas

**Nenhuma.** As duas últimas (calculadora CUB) foram fechadas:

- **Fonte do CUB**: opção A, entrada manual + atalho de busca, fiel à origem. Base automatizada fica fora da Fase 1.
- **Decomposição terreno/benfeitorias**: aprovada. A calculadora exporta `valor_terreno` e `valor_benfeitorias` além do total, preenchendo as colunas existentes.

O mapeamento das 15 seções + 4 calculadoras está fechado, sem pendência de decisão.

## 2. Decisões já fechadas (registro)

| Tema | Decisão | Onde |
|---|---|---|
| Coluna promovida vs jsonb | Critério a/b/c; narrativa sempre jsonb | CRITERIOS.md |
| Snapshot de dado do imóvel/pessoa | Sempre snapshot no jsonb por valor probatório; nunca leitura ao vivo | CRITERIOS.md |
| Objeto (matrícula, IPTU) | Snapshot | mapeamento-objeto.md |
| `tipoImovel` vocabulário próprio | Snapshot, prefill aproximado + UI "sugerido, revisar" | mapeamento-do-imovel.md |
| Bucket de imagens | `avaliacoes` (convenção da 0012), não `avaliacao-imagens` | mapeamento-do-imovel.md |
| Solicitante | Fiel à origem (física/estrangeiro); pessoa + FK + snapshot; PJ é melhoria futura | mapeamento-solicitante.md |
| Avaliador credenciais | Prefill parcial do perfil + UI "pendente" para o que faltar | mapeamento-avaliador.md |
| `aluguelMedio` → `valor_locacao_sugerido` | Aprovado | mapeamento-valores.md |
| `data_referencia` = `dataVistoria` | Fechado | mapeamento-conclusao.md |
| `grau_precisao` | Reservada (taxonomia NBR sem fonte na origem), não inventar | mapeamento-justificativa.md |
| `metodologia` (coluna) | Reservada; narrativa fica no jsonb | mapeamento-metodologia.md |
| `valor_terreno` / `valor_benfeitorias` | Fonte é o CUBCalculator (ver decisão B acima) | mapeamento-calc-cub.md |

## 3. Colunas promovidas em `avaliacoes` — nomes e tipos exatos (migration 0008)

| Coluna | Tipo | Fonte | Seção/Calc | Conversão |
|---|---|---|---|---|
| `finalidade` | text | `finalidade` | Finalidade | normalizar snake_case |
| `data_vistoria` | date | `dataVistoria` | Vistoria | DD/MM/YYYY → date |
| `data_referencia` | date | `dataVistoria` | Vistoria | DD/MM/YYYY → date |
| `data_conclusao` | date | `dataParecer` | Considerações Finais | texto por extenso → date |
| `valor_total` | numeric(14,2) | `valorFinal` | Conclusão | string BR → numeric |
| `campo_arbitrio_pct` | numeric(5,2) | `percentualVariacao` | Conclusão | string → numeric |
| `valor_liquidacao_forcada` | numeric(14,2) | `valorLiquidacao` | Liquidação | string BR → numeric |
| `grau_fundamentacao` | smallint 1–3 | `grauFundamentacao` | Justificativa | Fraco/Médio/Forte → 1/2/3 |
| `valor_locacao_sugerido` | numeric(14,2) | `aluguelMedio` | Valores | string BR → numeric |
| `valor_terreno` | numeric(14,2) | preço do terreno | Calc CUB | string BR → numeric (decisão B) |
| `valor_benfeitorias` | numeric(14,2) | CUB × área | Calc CUB | (decisão B) |
| `metodologia` | text | — | — | reservada |
| `grau_precisao` | smallint 1–3 | — | — | reservada |

Todo o resto do conteúdo das 15 seções vai para `avaliacao_secoes.conteudo` (jsonb), por `codigo_secao`.

## 4. Notas de fase de componente (não bloqueiam o mapeamento)

- **Descompasso UI × validação**: asteriscos de UI que a validação não exige (Localização: número/bairro/descrição; Justificativa: grauFundamentacao; Considerações Finais: consideracoesFinais) ou o inverso (Vistoria: situacaoImovel exigido sem asterisco). Alinhar na UI.
- **`percentualLiquidacao`**: default `"100"` no tipo vs texto "80%" e fallback `"80"` no cálculo. Alinhar (provável intenção: 80).
- **Vocabulário de tipo**: `DoImovel.tsx` e `Valores.tsx` divergem entre si na origem; unificar no vocabulário decidido.
- **UF como select**: Localização usa texto livre; usar o select de UF do cadastro.
- **Comparativo sem homogeneização**: o "Método Comparativo por Homogeneização" faz média direta de preço/m², sem fatores. Homogeneização real é evolução, não migração.
- **Textos por extenso e datas**: preferir guardar o valor/data canônico (numeric/date) e gerar o "por extenso"/formato na apresentação.
- **CEP**: as seções Solicitante e Localização usam ViaCEP; reusar `@layso/core-ui/use-cep-autofill`.
- **Imagens**: Do Imóvel → `avaliacao_anexos` + bucket `avaliacoes`, path `{org}/{avaliacao_id}/{arquivo}`; compressão 1 MB / 1920 px; máx. 30; anotação gera segunda URL.

## 5. Inventário dos documentos

Seções: [metodologia](mapeamento-metodologia.md) · [situacao-documental](mapeamento-situacao-documental.md) · [finalidade](mapeamento-finalidade.md) · [objeto](mapeamento-objeto.md) · [do-imovel](mapeamento-do-imovel.md) · [localizacao](mapeamento-localizacao.md) · [solicitante](mapeamento-solicitante.md) · [avaliador](mapeamento-avaliador.md) · [vistoria](mapeamento-vistoria.md) · [fatores](mapeamento-fatores.md) · [valores](mapeamento-valores.md) · [liquidacao](mapeamento-liquidacao.md) · [justificativa](mapeamento-justificativa.md) · [consideracoes-finais](mapeamento-consideracoes-finais.md) · [conclusao](mapeamento-conclusao.md)

Calculadoras: [calc-cub](mapeamento-calc-cub.md) · [calc-comparativo](mapeamento-calc-comparativo.md) · [calc-capitalizacao-renda](mapeamento-calc-capitalizacao-renda.md) · [calc-capitalizacao-comparativa](mapeamento-calc-capitalizacao-comparativa.md)

Critérios: [CRITERIOS.md](CRITERIOS.md).
