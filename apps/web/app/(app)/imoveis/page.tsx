import Link from 'next/link';
import { createClient } from '@layso/core-auth/server';
import { Button } from '@layso/core-ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@layso/core-ui/card';

// Dado de tenant nunca cacheado.
export const dynamic = 'force-dynamic';

export default async function ImoveisPage() {
  const supabase = await createClient();

  // Sem filtro de organizacao_id. A RLS (app.pertence + excluido_em is null) filtra.
  const { data: imoveis, error } = await supabase
    .from('imoveis')
    .select('id, codigo_interno, tipo, situacao, titulo')
    .order('criado_em', { ascending: false });

  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-semibold tracking-tight">Imóveis</h1>
        <Button asChild>
          <Link href="/imoveis/novo">Novo imóvel</Link>
        </Button>
      </div>

      {error && <p className="text-sm text-destructive">Não foi possível carregar os imóveis.</p>}

      {!error && (!imoveis || imoveis.length === 0) && (
        <Card>
          <CardContent className="p-6 text-sm text-muted-foreground">
            Nenhum imóvel cadastrado ainda.
          </CardContent>
        </Card>
      )}

      {imoveis && imoveis.length > 0 && (
        <div className="grid gap-3">
          {imoveis.map((imovel) => (
            <Card key={imovel.id}>
              <CardHeader>
                <CardTitle className="text-base">{imovel.titulo ?? imovel.codigo_interno}</CardTitle>
              </CardHeader>
              <CardContent className="flex gap-4 text-sm text-muted-foreground">
                <span>{imovel.codigo_interno}</span>
                <span>{imovel.tipo}</span>
                <span>{imovel.situacao}</span>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
