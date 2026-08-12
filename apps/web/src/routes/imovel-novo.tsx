import { useEffect, type ReactNode } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Link, useNavigate } from 'react-router';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { createClient } from '@layso/core-auth/client';
import { useSession } from '@layso/core-auth/session';
import { fetchMembros, fetchOrgAtiva, queryKeys } from '../lib/queries';
import { novoImovelSchema, tipoImovelValues, type NovoImovel } from '../lib/imovel-schema';
import { Button } from '@layso/core-ui/button';
import { Input } from '@layso/core-ui/input';
import { Card, CardContent, CardHeader, CardTitle } from '@layso/core-ui/card';

async function criarImovel(dados: NovoImovel): Promise<void> {
  const supabase = createClient();
  const orgId = await fetchOrgAtiva();
  if (!orgId) throw new Error('Sem organização ativa.');

  const { data: endereco, error: erroEndereco } = await supabase
    .from('enderecos')
    .insert({
      organizacao_id: orgId,
      cidade: dados.cidade,
      uf: dados.uf.toUpperCase(),
      logradouro: dados.logradouro,
      numero: dados.numero,
      bairro: dados.bairro || null,
      cep: dados.cep || null,
    })
    .select('id')
    .single();
  if (erroEndereco || !endereco) throw new Error('Falha ao criar o endereço.');

  const { error: erroImovel } = await supabase.from('imoveis').insert({
    organizacao_id: orgId,
    endereco_id: endereco.id,
    responsavel_membro_id: dados.responsavel_membro_id,
    codigo_interno: dados.codigo_interno,
    tipo: dados.tipo,
    titulo: dados.titulo || null,
    area_total: dados.area_total ? Number(dados.area_total) : null,
    quartos: dados.quartos ? Number(dados.quartos) : null,
    valor_venda: dados.valor_venda ? Number(dados.valor_venda) : null,
  });

  if (erroImovel) {
    // Compensa o endereco orfao com update direto. A RLS permite ao membro da org.
    // Delete fisico continua bloqueado; isto e soft delete.
    await supabase
      .from('enderecos')
      .update({ excluido_em: new Date().toISOString() })
      .eq('id', endereco.id);
    throw new Error('Falha ao criar o imóvel.');
  }
}

export function ImovelNovo() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { session } = useSession();

  const {
    register,
    handleSubmit,
    setValue,
    formState: { errors },
  } = useForm<NovoImovel>({ resolver: zodResolver(novoImovelSchema) });

  const { data: orgAtivaId } = useQuery({ queryKey: queryKeys.orgAtiva, queryFn: fetchOrgAtiva });
  const { data: membros } = useQuery({
    queryKey: queryKeys.membros(orgAtivaId ?? undefined),
    queryFn: () => fetchMembros(orgAtivaId as string),
    enabled: !!orgAtivaId,
  });

  // Padrao: o responsavel default e o proprio usuario logado.
  useEffect(() => {
    if (membros && session) {
      const meu = membros.find((m) => m.perfilId === session.user.id);
      if (meu) setValue('responsavel_membro_id', meu.id);
    }
  }, [membros, session, setValue]);

  const mutation = useMutation({
    mutationFn: criarImovel,
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['imoveis'] });
      navigate('/imoveis');
    },
  });

  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-semibold tracking-tight">Novo imóvel</h1>
        <Button asChild variant="ghost" size="sm">
          <Link to="/imoveis">Voltar</Link>
        </Button>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Dados do imóvel</CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit((d) => mutation.mutate(d))} className="flex flex-col gap-4">
            <Campo label="Código interno" erro={errors.codigo_interno?.message}>
              <Input {...register('codigo_interno')} />
            </Campo>

            <div className="flex flex-col gap-1.5">
              <label htmlFor="tipo" className="text-sm font-medium">
                Tipo
              </label>
              <select
                id="tipo"
                {...register('tipo')}
                className="h-9 rounded-md border border-input bg-transparent px-3 text-sm"
              >
                {tipoImovelValues.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex flex-col gap-1.5">
              <label htmlFor="responsavel" className="text-sm font-medium">
                Responsável
              </label>
              <select
                id="responsavel"
                {...register('responsavel_membro_id')}
                className="h-9 rounded-md border border-input bg-transparent px-3 text-sm"
              >
                <option value="">Selecione</option>
                {membros?.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.nome || m.id}
                  </option>
                ))}
              </select>
              {errors.responsavel_membro_id && (
                <p className="text-xs text-destructive">{errors.responsavel_membro_id.message}</p>
              )}
            </div>

            <div className="grid grid-cols-2 gap-4">
              <Campo label="Logradouro" erro={errors.logradouro?.message}>
                <Input {...register('logradouro')} />
              </Campo>
              <Campo label="Número" erro={errors.numero?.message}>
                <Input {...register('numero')} />
              </Campo>
              <Campo label="Cidade" erro={errors.cidade?.message}>
                <Input {...register('cidade')} />
              </Campo>
              <Campo label="UF" erro={errors.uf?.message}>
                <Input {...register('uf')} maxLength={2} />
              </Campo>
            </div>

            <details className="rounded-md border border-input p-3">
              <summary className="cursor-pointer text-sm font-medium">Mais campos, opcionais</summary>
              <div className="mt-3 grid grid-cols-2 gap-4">
                <Campo label="Bairro">
                  <Input {...register('bairro')} />
                </Campo>
                <Campo label="CEP">
                  <Input {...register('cep')} />
                </Campo>
                <Campo label="Título">
                  <Input {...register('titulo')} />
                </Campo>
                <Campo label="Área total">
                  <Input {...register('area_total')} inputMode="decimal" />
                </Campo>
                <Campo label="Quartos">
                  <Input {...register('quartos')} inputMode="numeric" />
                </Campo>
                <Campo label="Valor de venda">
                  <Input {...register('valor_venda')} inputMode="decimal" />
                </Campo>
              </div>
            </details>

            {mutation.isError && (
              <p className="text-sm text-destructive">Não foi possível salvar o imóvel.</p>
            )}
            <Button type="submit" disabled={mutation.isPending}>
              {mutation.isPending ? 'Salvando...' : 'Salvar imóvel'}
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}

function Campo({ label, erro, children }: { label: string; erro?: string; children: ReactNode }) {
  return (
    <div className="flex flex-col gap-1.5">
      <label className="text-sm font-medium">{label}</label>
      {children}
      {erro && <p className="text-xs text-destructive">{erro}</p>}
    </div>
  );
}
