import { Link } from 'react-router';
import { Button } from '@layso/core-ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@layso/core-ui/card';

// Placeholder da etapa 2. Tela de login real com Supabase entra na etapa 5.
export function Login() {
  return (
    <main className="flex min-h-screen items-center justify-center p-8">
      <Card className="w-full max-w-sm">
        <CardHeader>
          <CardTitle>Entrar</CardTitle>
          <CardDescription>Tela real na etapa 5.</CardDescription>
        </CardHeader>
        <CardContent>
          <Button asChild variant="ghost" className="w-full">
            <Link to="/">Voltar</Link>
          </Button>
        </CardContent>
      </Card>
    </main>
  );
}
