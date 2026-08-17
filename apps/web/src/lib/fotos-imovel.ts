// Peças client-side do upload de fotos do Do Imóvel (Lote 3.2). Compressão, saneamento do nome
// e montagem do path. Puras/isoladas de propósito, para o teste sem sessão cobrir o que roda no
// browser antes de tocar o Storage. O upload e a persistência ficam em queries.ts (precisam de
// sessão). browser-image-compression entra por import dinâmico, code-split pelo tamanho.

export const MAX_FOTOS_IMOVEL = 30;

// Comprime para no máximo 1 MB e 1920 px no maior lado (números do mapeamento). Devolve um File
// com o nome original, para o upload preservar nome_original. Import dinâmico da lib client-only.
export async function comprimirImagem(arquivo: File): Promise<File> {
  const { default: imageCompression } = await import('browser-image-compression');
  const comprimida = await imageCompression(arquivo, {
    maxSizeMB: 1,
    maxWidthOrHeight: 1920,
    useWebWorker: true,
  });
  return new File([comprimida], arquivo.name, {
    type: comprimida.type || arquivo.type || 'image/jpeg',
  });
}

// Nome seguro para o path do Storage: só [a-z0-9._-], resto vira hífen, sem hífen nas pontas,
// curto. Acento cai no "resto vira hífen" (aceitável para um path, não precisa transliterar).
export function sanitizarNomeArquivo(nome: string): string {
  const limpo = nome
    .replace(/[^a-zA-Z0-9._-]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 80);
  return limpo || 'foto';
}

// Path do objeto no bucket avaliacoes: {org}/{avaliacao}/{uuid}-{nome}. O primeiro segmento é a
// org, que a RLS do Storage extrai (app.organizacao_do_caminho) para checar app.pertence.
export function caminhoFoto(organizacaoId: string, avaliacaoId: string, nome: string): string {
  return `${organizacaoId}/${avaliacaoId}/${crypto.randomUUID()}-${sanitizarNomeArquivo(nome)}`;
}
