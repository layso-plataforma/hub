import type { ReactNode } from 'react';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { createClient } from '@layso/core-auth/server';
import { Button } from '@layso/core-ui/button';

export default async function AppLayout({ children }: { children: ReactNode }) {
  const supabase = await createClient();

  const { data: orgs } = await supabase
    .from('organizacoes')
    .select('id, razao_social, nome_fantasia')
    .order('razao_social');

  const { data: orgAtivaId } = await supabase.schema('app').rpc('org_ativa');
  const ativa = orgs?.find((o) => o.id === orgAtivaId) ?? orgs?.[0] ?? null;

  async function sair() {
    'use server';
    const client = await createClient();
    await client.auth.signOut();
    redirect('/login');
  }

  return (
    <div className="min-h-screen">
      <header className="flex items-center justify-between border-b px-6 py-3">
        <div className="flex items-center gap-3">
          <span className="font-semibold">Layso</span>
          {ativa && (
            <span className="text-sm text-muted-foreground">
              {ativa.nome_fantasia ?? ativa.razao_social}
            </span>
          )}
          {orgs && orgs.length > 1 && (
            <Link href="/organizacoes" className="text-sm underline underline-offset-4">
              Trocar
            </Link>
          )}
        </div>
        <form action={sair}>
          <Button type="submit" variant="ghost" size="sm">
            Sair
          </Button>
        </form>
      </header>
      <main className="mx-auto max-w-4xl p-6">{children}</main>
    </div>
  );
}
