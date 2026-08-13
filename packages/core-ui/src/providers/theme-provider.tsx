import { useLayoutEffect, type ReactNode } from 'react';
import { corValidaParaMarca } from '../lib/contraste';

// Injeta a cor de marca do tenant no :root em runtime. Desacoplado do app:
// recebe a cor por prop, nao conhece supabase nem React Query.
// So sobrescreve --brand. Hover, active, soft e border derivam por CSS no theme.css.
export function ThemeProvider({
  corPrimaria,
  children,
}: {
  corPrimaria?: string | null;
  children: ReactNode;
}) {
  useLayoutEffect(() => {
    const root = document.documentElement;
    if (corPrimaria && corValidaParaMarca(corPrimaria)) {
      root.style.setProperty('--brand', corPrimaria);
    } else {
      // Remove o override, volta ao default do theme.css. Nao quebra a tela.
      root.style.removeProperty('--brand');
      if (corPrimaria) {
        console.warn(
          `[tema] cor_primaria "${corPrimaria}" invalida ou sem contraste AA contra branco. Usando o default do sistema.`,
        );
      }
    }
  }, [corPrimaria]);

  return <>{children}</>;
}
