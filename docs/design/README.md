# Design de referência da Fase de layout

Fonte visual e de tokens para a reconstrução das telas. Versionado de propósito: não depender do que sobra no contexto de uma sessão. Ao mexer em qualquer tela, ler daqui, não da conversa.

## Conteúdo

- `design-system.json`: design system completo (cores, tipografia, espaçamento, raios, sombras, componentes, padrões responsivos). Gerado no ChatGPT, fora do fluxo. É a fonte dos tokens.
- `mockups/`: oito mockups de referência, desktop e mobile, para quatro telas.
  - `login-desktop.webp`, `login-mobile.webp`
  - `organizacoes-desktop.webp`, `organizacoes-mobile.webp`
  - `imoveis-desktop.webp`, `imoveis-mobile.webp`
  - `cadastro-desktop.webp`, `cadastro-mobile.webp`

## Precedência

1. `docs/PADROES_VITE_SPA.md` e demais docs de arquitetura mandam em stack e estrutura.
2. `design-system.json` manda em tokens visuais (cor, tipo, raio, altura, sombra).
3. Os mockups são a fonte visual primária de layout e copy.
4. Onde o mockup usa dado fictício (nomes de imóveis, CNPJ de exemplo), o valor vem da query real; a estrutura visual permanece idêntica.

## Valores que já entraram no código

- Paleta e tokens em `packages/core-ui/src/styles/theme.css` (camada de sistema fixa mais `--brand` por tenant).
- Raio base 8px (`--radius`), inputs/botões/cards 8px, badges pill.
- Sombra de superfície flutuante: `0 8px 24px rgba(7,23,53,0.08)`.
- Alturas de controle desktop: input 42px, botão 40px. Mobile: 48px ambos.
- Densidade de tabela: linha 56px, cabeçalho peso 600, borda em vez de sombra.
- Badges de papel no seletor de organização: Administrador info, Gerente success, Consultor warning.
