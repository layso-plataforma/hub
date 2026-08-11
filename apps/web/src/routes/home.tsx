import { Link } from 'react-router';
import { Button } from '@layso/core-ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@layso/core-ui/card';

// Placeholder da etapa 2, prova o shell Vite mais router mais core-ui.
export function Home() {
  return (
    <main className="flex min-h-screen items-center justify-center p-8">
      <Card className="w-full max-w-sm">
        <CardHeader>
          <CardTitle>Layso</CardTitle>
          <CardDescription>Vite SPA. Fase 0.</CardDescription>
        </CardHeader>
        <CardContent>
          <Button asChild className="w-full">
            <Link to="/login">Entrar</Link>
          </Button>
        </CardContent>
      </Card>
    </main>
  );
}
