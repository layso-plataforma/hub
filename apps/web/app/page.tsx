import { Button } from '@layso/core-ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@layso/core-ui/card';

export default function Home() {
  return (
    <main className="flex min-h-screen items-center justify-center p-8">
      <Card className="w-full max-w-sm">
        <CardHeader>
          <CardTitle>Layso</CardTitle>
          <CardDescription>Fase 0. Fundação.</CardDescription>
        </CardHeader>
        <CardContent>
          <Button className="w-full">Entrar</Button>
        </CardContent>
      </Card>
    </main>
  );
}
