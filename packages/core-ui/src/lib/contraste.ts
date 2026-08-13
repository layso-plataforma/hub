// Utilitarios de contraste WCAG. Puros, sem dependencia.

function hexParaRgb(hex: string): [number, number, number] | null {
  const grupo = /^#?([0-9a-f]{6})$/i.exec(hex.trim())?.[1];
  if (!grupo) return null;
  const n = Number.parseInt(grupo, 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

function luminanciaRelativa([r, g, b]: [number, number, number]): number {
  const canal = (c: number) => {
    const s = c / 255;
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * canal(r) + 0.7152 * canal(g) + 0.0722 * canal(b);
}

// Razao de contraste entre duas cores hex. null se alguma nao for hex valido.
export function razaoContraste(corA: string, corB: string): number | null {
  const a = hexParaRgb(corA);
  const b = hexParaRgb(corB);
  if (!a || !b) return null;
  const la = luminanciaRelativa(a);
  const lb = luminanciaRelativa(b);
  const clara = Math.max(la, lb);
  const escura = Math.min(la, lb);
  return (clara + 0.05) / (escura + 0.05);
}

// A marca serve de fundo com texto branco e de texto sobre superficie clara. Aparece sobre
// branco (cards) e sobre o canvas (#F8FAFC: fundo e linhas em hover). O canvas e a superficie
// clara mais escura, entao validar contra ele garante AA nos dois usos. Hex invalido reprova.
const SUPERFICIE_CLARA_MAIS_ESCURA = '#f8fafc';

export function corValidaParaMarca(cor: string): boolean {
  const razao = razaoContraste(cor, SUPERFICIE_CLARA_MAIS_ESCURA);
  return razao !== null && razao >= 4.5;
}
