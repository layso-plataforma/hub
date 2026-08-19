import { cn } from '@layso/core-ui/utils';

// Placeholder do painel visual do login e do seletor de organizacao.
// Tom monocromatico azul claro, arquitetura urbana, como pede o design system.
// Isolado de proposito: trocar por foto real depois sem mexer no layout das telas.
export function ImagemPredio({ className }: { className?: string }) {
  return (
    <div
      className={cn(
        'relative overflow-hidden bg-gradient-to-b from-[#e9f0fb] to-[#cdddf4]',
        className,
      )}
    >
      <svg
        className="absolute inset-x-0 bottom-0 h-2/3 w-full"
        viewBox="0 0 400 260"
        preserveAspectRatio="xMidYMax slice"
        aria-hidden="true"
      >
        {/* predios de fundo */}
        <g fill="#ffffff" fillOpacity="0.5">
          <rect x="16" y="90" width="46" height="170" />
          <rect x="150" y="58" width="54" height="202" />
          <rect x="300" y="80" width="46" height="180" />
        </g>
        {/* predios da frente */}
        <g fill="#ffffff" fillOpacity="0.85">
          <rect x="66" y="120" width="72" height="140" />
          <rect x="208" y="98" width="84" height="162" />
          <rect x="344" y="132" width="48" height="128" />
        </g>
        {/* janelas do predio central */}
        <g fill="#b7ccea">
          {[116, 140, 164, 188].map((y) =>
            [222, 240, 258].map((x) => <rect key={`${x}-${y}`} x={x} y={y} width="10" height="12" />),
          )}
        </g>
      </svg>
    </div>
  );
}
