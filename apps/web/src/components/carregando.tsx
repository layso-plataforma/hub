export function Carregando({ texto = 'Carregando...' }: { texto?: string }) {
  return (
    <div className="flex min-h-screen items-center justify-center">
      <p className="text-sm text-muted-foreground">{texto}</p>
    </div>
  );
}
