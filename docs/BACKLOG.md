# Backlog

Itens adiados de propósito, com escopo nomeado. Não são pendências soltas nem migrations. Revisitar na fase indicada.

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

## Multi-organização (quando houver caso real de dois vínculos)

### Escopo das listagens por organização ativa
Hoje a RLS filtra por **vínculo de membro**, não pela organização ativa. Um usuário membro de várias organizações vê, nas listagens (`fetchImoveis`, avaliações, etc.), os dados de **todas** as suas organizações juntos, não só o da org ativa. A org ativa serve para cabeçalho, cor da marca e para decidir em qual org o novo registro cai na criação.

Isto é **comportamento correto por design da Fase 0** (decisão tomada: "membro de várias orgs vê tudo junto"), não bug. Documentado aqui para não parecer bug quando o segundo vínculo real aparecer.

Decisão de produto em aberto, a revisitar com caso real multi-org: vínculo múltiplo deve mesmo significar "ver tudo junto", ou a organização ativa deveria filtrar as listagens? Não decidir nem implementar sem esse caso real para testar.
