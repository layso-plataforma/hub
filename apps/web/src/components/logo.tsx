import { cn } from '@layso/core-ui/utils';

// Marca placeholder. Cubo/hexagono com gradiente azul para violeta, ecoando o mock.
// Isolado de proposito: quando existir a logo final, trocar so aqui, sem tocar em layout.
function LogoMark({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 32 32"
      role="img"
      aria-label="Layso"
      className={cn('size-8 shrink-0', className)}
    >
      <defs>
        <linearGradient id="layso-mark" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#3b6df6" />
          <stop offset="100%" stopColor="#6a37e6" />
        </linearGradient>
      </defs>
      <path d="M16 1.5 L28.7 8.75 L28.7 23.25 L16 30.5 L3.3 23.25 L3.3 8.75 Z" fill="url(#layso-mark)" />
      <path d="M16 1.5 L28.7 8.75 L16 16 Z" fill="#ffffff" fillOpacity="0.28" />
      <path d="M16 16 L28.7 8.75 L28.7 23.25 L16 30.5 Z" fill="#000000" fillOpacity="0.12" />
    </svg>
  );
}

type LogoProps = {
  className?: string;
  markClassName?: string;
  nomeClassName?: string;
  comNome?: boolean;
};

export function Logo({ className, markClassName, nomeClassName, comNome = true }: LogoProps) {
  return (
    <div className={cn('flex items-center gap-2', className)}>
      <LogoMark className={markClassName} />
      {comNome && (
        <span
          className={cn('text-2xl font-bold lowercase tracking-tight text-foreground', nomeClassName)}
        >
          layso
        </span>
      )}
    </div>
  );
}
