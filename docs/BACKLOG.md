# Backlog

Itens adiados de propósito, com escopo nomeado. Não são pendências soltas nem migrations. Revisitar na fase indicada.

## Avaliação técnica (Etapa 3)

### Versionamento antes de distribuir documento de avaliação reaberta
Requisito de bloqueio, não item solto. O Lote 3.1 (Finalizar) permite reabrir uma avaliação concluída (gated por `avaliacao.concluir`, com auditoria e confirmação), voltando a `rascunho` e editando o MESMO registro. Não há versionamento.

Enquanto não existir documento oficial gerado (Lote 3.3), isto é seguro: nada foi entregue. É lacuna temporária, não permanente.

Bloqueio explícito: antes de qualquer distribuição (download/envio) de documento oficial gerado por uma avaliação que já foi reaberta ao menos uma vez, o versionamento precisa existir. Sem ele, um documento entregue a um cliente pode divergir silenciosamente de uma versão reaberta e reeditada depois, sem rastro de que houve duas versões. É risco jurídico, não estético.

Modelo alvo: reabrir (ou editar após documento gerado) clona a avaliação numa nova versão, ligada à original por `versao_estrutura`/pai; a versão anterior fica imutável como registro do que foi entregue. Amarra com a Decisão 7 da Etapa 3 (documento oficial só de avaliação bloqueada) e a Decisão 2 (reabrir). Revisitar no fim do Lote 3.3, antes de habilitar entrega/download do documento oficial.

Decisão de versionamento do DOCUMENTO (Lote 3.3, Opção 2, aprovada): cada geração insere um novo anexo `tipo=documento` com `metadados.versao = n+1` e caminho `documento-v{n}.pdf`; todos ficam retidos (nada de soft delete na regeração); o oficial é o de maior `metadados.versao` entre os ativos. Sem coluna nova. Escolhida por dar numeração explícita (auditável qual versão saiu), ser um INSERT simples que a trava já permite quando bloqueada, e não brigar com o RPC de remoção de anexo (que recusa remoção quando bloqueada). Isto versiona o documento; a trava de distribuição acima (versionar a avaliação inteira antes de distribuir documento de avaliação reaberta) continua valendo como gate futuro separado.

### Polimento visual do documento de avaliação (PDF/DOCX) — CONCLUÍDO (Etapa 4)
Redesenho visual do documento a partir da referência do sis-avaliego, feito na Etapa 4, em dois commits: `2df363c` (Lote 4.1 chassi ABNT mais Lote 4.2 componentes especiais) e `ea651f7` (Lote 4.3 anexo fotográfico). Entregue: capa com logo real da org e fallback de nome, cabeçalho/rodapé por página com numeração, títulos de seção em texto escuro com régua fina da marca (cor de marca só como acento fino, nunca bloco), assinatura com registro no conselho (CRECI/CAU-CREA) e data de referência; componentes Do Imóvel (box de área), Fatores (verde/vermelho), Quadro Resumo (linha de total), Conclusão (hero com pill de arbítrio), Liquidação, badge de grau com cor dinâmica (Forte verde, Médio âmbar, Fraco vermelho); fonte embutida com subset (DejaVu Sans, licença livre), que resolve o m² e a dependência de fonte do leitor; regra de manter seção junta. PDF (pdfkit) e DOCX (docx) do mesmo modelo intermediário.

Detalhe de fotos, resolvido no Lote 4.3: seção "Anexo Fotográfico" no fim do documento, depois da assinatura, fotos agrupadas por orientação (Verticais/Horizontais) detectada pelo cabeçalho PNG/JPEG, grid de 3 colunas, cada foto em caixa arredondada com legenda, linha de 3 atômica (não corta entre páginas nem sobrepõe o rodapé). Não há mais sobreposição nem corte.

Pendências abertas, não bloqueiam o redesenho:
1. Deploy Vercel do carregamento de fonte via `readFileSync` mais `import.meta.url` no `core-docs`. Funciona localmente; o empacotador da Vercel pode precisar incluir os TTF explicitamente. Resolver antes de ligar a geração real em produção.
2. Teste de ligadura fi/fl/ff: concluído. O PDF atual não usa glifo de ligadura (ToUnicode 1 para 1, verificado com pdftotext e pdf.js), então extração e copiar/colar saem completos em leitor forte e fraco. Sem mudança de código.

## Imóveis

### Edição de imóvel existente
Hoje só existe cadastro (`/imoveis/novo`), não há tela nem rota de edição de um imóvel já criado. Não é bug, é escopo ainda não mapeado. Fica para quando entrarmos em melhorias do módulo de imóveis, fora da Fase 1 de avaliação.

## Fase de layout (reconstrução das telas)

### Mobile da listagem de imóveis
Tela própria, não ajuste de breakpoint. O desktop está fiel ao mockup; o mobile pede tratamento dedicado:
- Card-list vertical no lugar da tabela.
- Menu de navegação em drawer (sidebar vira gaveta).
- FAB de "novo imóvel" no canto inferior direito.
- Filtros avançados em bottom-sheet.

Fonte visual: `docs/design/mockups/imoveis-mobile.webp`. Tokens em `docs/design/design-system.json` (`mobile_patterns`, `property_listing.mobile`).

## Melhoria de busca (fase de CRM ou busca cross-tabela)

### Busca ampla de imóveis
Hoje a busca da listagem cobre só referência e título (colunas da própria `imoveis`). Ampliar para:
- Endereço, bairro (join com `enderecos`).
- Proprietário (join com `pessoas`).

Exige busca cross-tabela. Fica para quando entrarmos em CRM ou numa melhoria dedicada de busca.

### Upload de fotos do imóvel
O mockup de cadastro tem uma dropzone "Fotos do imóvel". Omitida por ora para não renderizar controle morto. Exige integração com Supabase Storage (bucket por tenant, RLS, thumbnails). Fonte visual: `docs/design/mockups/cadastro-desktop.webp`.

### Cadastro mobile em stepper
O cadastro mobile do mockup usa um stepper de três passos (Dados principais, Opcionais, Fotos) com "Salvar e continuar". Hoje o cadastro é desktop-first (mesmo formulário, responsivo simples). O stepper mobile é tela própria. Fonte: `docs/design/mockups/cadastro-mobile.webp`.

## Perfil e conta (pós-Fase 1)

### Tela de edição de perfil
Não existe tela para o usuário editar o próprio perfil (`perfis`: nome, email, telefone, CRECI, CAU/CREA, avatar). O item "Configurações" do menu é stub (`app-layout.tsx`, `to: null`) e não há nenhum `update` em `perfis` no código, só leitura. Consequência prática: campos ausentes no perfil (ex: telefone null) só se preenchem hoje direto no Supabase.

Surgiu no Lote 2a da avaliação: o Avaliador puxa telefone e credenciais do perfil; sem tela de perfil, o avaliador não tem onde cadastrar o que falta. Mitigado na seção (telefone destrava para preenchimento manual quando ausente), mas a origem do dado, o perfil, continua sem edição no app. Candidato para depois da Fase 1, quando houver módulo de conta/configurações. Estender `perfis` com CNAI e CAU/CREA separados (hoje só `creci` e `cau_crea` combinado) entra junto.

## Multi-organização (quando houver caso real de dois vínculos)

### Escopo das listagens por organização ativa
Hoje a RLS filtra por **vínculo de membro**, não pela organização ativa. Um usuário membro de várias organizações vê, nas listagens (`fetchImoveis`, avaliações, etc.), os dados de **todas** as suas organizações juntos, não só o da org ativa. A org ativa serve para cabeçalho, cor da marca e para decidir em qual org o novo registro cai na criação.

Isto é **comportamento correto por design da Fase 0** (decisão tomada: "membro de várias orgs vê tudo junto"), não bug. Documentado aqui para não parecer bug quando o segundo vínculo real aparecer.

Decisão de produto em aberto, a revisitar com caso real multi-org: vínculo múltiplo deve mesmo significar "ver tudo junto", ou a organização ativa deveria filtrar as listagens? Não decidir nem implementar sem esse caso real para testar.

## Segurança e RLS (decisões arquiteturais)

### Modelo de staff cross-tenant em documento probatório
Decisão arquitetural em aberto, não bug. Hoje `staff_plataforma` (claim de JWT) atravessa a fronteira de organização em toda escrita sensível: `app.pertence` e `app.tem_permissao` (0004) embutem `app.is_staff()` no OR, então staff passa em qualquer org sem ser membro. Isso inclui editar seção de avaliação bloqueada (o trigger `impedir_edicao_avaliacao_bloqueada` em 0008 tem `and not app.is_staff()`, exímio da trava) e reabrir/concluir avaliação (0017, via `tem_permissao`).

Decidir de propósito se esse é o comportamento desejado para documentos com valor probatório, ou se o staff deveria ter trilha de auditoria mais explícita (e não só a mesma permissão de negócio) quando atravessa tenant numa operação sensível como reabrir ou editar documento bloqueado. Surgiu no Lote 3.1: a restrição só no `reabrir` seria meia-medida, porque o trigger 0008 já dá o mesmo poder ao staff por outra porta.

Afeta 0004 (helpers `pertence`/`tem_permissao`), 0008 (trigger de bloqueio), 0016 (Solicitante) e 0017 (concluir/reabrir). Não é remendo de função isolada: é o modelo de staff inteiro. Revisitar como decisão fechada, com o resto da política de staff, não às cegas por lote.

### Limite de fotos por avaliação sem defesa no banco
Risco consciente, nomeado, não silencioso (mesmo espírito do item de staff cross-tenant acima). O Lote 3.2 impõe o máximo de 30 fotos por avaliação só no cliente, no gate da UI do uploader do Do Imóvel, como os comparáveis das calculadoras. Não há constraint nem trigger no banco, nem quota no Storage.

Consequência: uma chamada direta à API, fora da UI, pode inserir linhas em `avaliacao_anexos` e objetos no bucket `avaliacoes` além de 30, sem defesa no banco contra flood de upload numa avaliação. O gate client-side é UX, não autorização.

Mitigação parcial viável: trigger `BEFORE INSERT` em `avaliacao_anexos` contando as fotos não-excluídas da avaliação (barato, no máximo 30 linhas, o índice `idx_avaliacao_anexos_avaliacao` ajuda) que recusa acima do limite. Cobre a tabela, não os objetos crus no Storage. Defesa completa contra flood, quota de bytes por tenant e rate-limit de upload, é escopo maior, no Storage, não numa tabela. Revisitar quando houver endurecimento de Storage/quota, ou se o flood virar problema real.

## Infraestrutura e deploy

### api/index.mjs commitado como artefato gerado (dívida temporária)
A function serverless da Vercel (`apps/api/api/index.mjs`) é um bundle esbuild self-contained (core-docs inlinado, deps npm externas) COMMITADO no repositório, não gerado no build da Vercel. Foi a solução para dois problemas em sequência: o `@vercel/node` não empacotava a function, quebrando o import do core-docs (TS de workspace) em runtime, `ERR_MODULE_NOT_FOUND` (commit `f33e31d`); e a Vercel detecta functions a partir do source do repositório, então um `.mjs` gerado só no build e gitignored não era reconhecido como function roteável, "pattern doesn't match any Serverless Functions" (commit `400f361`). Comitar o bundle resolve os dois: a Vercel roteia a function em modo de trace, mantém pdfkit e docx externos e os inclui pelo trace de arquivos.

Risco: dessincronia. Se `apps/api/src/app.ts` ou o `@layso/core-docs` mudarem e alguém commitar sem rodar `pnpm --filter api build:fn` antes, o `api/index.mjs` deployado fica velho, divergente do source. É um artefato gerado, versionado à mão, sem garantia de estar em dia.

A avaliar antes da Fase 2: gerar o bundle em CI, não à mão. Opções: uma GitHub Action que roda `build:fn` e commita o `api/index.mjs` automaticamente a cada mudança em `apps/api/src` ou `packages/core-docs`; ou uma estratégia de empacotamento que a Vercel aceite sem artefato versionado (por exemplo Build Output API, com o esbuild no build gerando `.vercel/output/functions`, se der para incluir as deps externas corretamente). Enquanto isso, a disciplina é: rodar `build:fn` e recomitar o `api/index.mjs` sempre que o app ou o core-docs mudar.

## Notas de método (lições de verificação)

### Fórmula pura testada isolada não substitui teste do fluxo de UI
Lote 3b.1 (Valores + calculadoras). O teste "diferencial" (minha porta vs cópia literal da origem) provou as fórmulas matematicamente corretas, número a número, e mesmo assim três bugs reais passaram: a máscara de moeda em centavos ("3500" virava "35,00"), o fator de área do Comparativo, e a regressão do autosave. Motivo: esses bugs só aparecem no fluxo real de digitação e importação, não na função pura chamada com valores já parseados.

Limite do método, a valer para lotes futuros com calculadoras ou campos mascarados: a fórmula pura testada isoladamente não substitui o teste do fluxo completo de UI, digitar → mascarar → calcular → importar → gravar, especialmente em componentes com estado visual. Verificação sem sessão de agora em diante inclui digitação caractere a caractere no campo real e o import de ponta a ponta, não só o diferencial das funções.

### Soft delete direto do cliente bate na RLS quando a policy de SELECT filtra por excluido_em
Lote 3.2 (fotos do Do Imóvel). Custou 12 rodadas de investigação; registrado para não repetir. Causa raiz: uma tabela com policy de SELECT `using (excluido_em is null ...)` NÃO aceita um UPDATE direto do cliente que set `excluido_em`, mesmo com o `WITH CHECK` da policy de UPDATE passando e mesmo sem `RETURNING`. O PostgreSQL exige que a linha NOVA de um UPDATE continue visível pela policy de SELECT (não se pode atualizar uma linha para fora da própria visibilidade), e a linha soft-deletada deixa de satisfazer `excluido_em is null`. O erro é `42501 "new row violates row-level security policy"`, que parece falha de WITH CHECK mas é a policy de SELECT imposta na linha nova.

O que despistou: um UPDATE que não mexe em `excluido_em` (ex: legenda) passa; só o que seta `excluido_em` falha. Comprovado em Postgres descartável: update mantendo `excluido_em null` passa; sem a policy de SELECT não erra; SELECT `using(true)` passa.

Regra a valer: soft delete de tabela com policy de SELECT `excluido_em is null` SEMPRE precisa de função `SECURITY DEFINER` (que ignora RLS), nunca UPDATE direto do cliente. É a razão concreta da convenção "exclusão só por app.excluir". Padrão do projeto: RPC própria com checagem de permissão por dentro (ex: `app.remover_anexo_avaliacao`, migration 0019), mais wrapper fino em `public`, igual ao Solicitante e ao concluir/reabrir.
