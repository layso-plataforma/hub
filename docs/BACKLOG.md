# Backlog

Itens adiados de propósito, com escopo nomeado. Não são pendências soltas nem migrations. Revisitar na fase indicada.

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
