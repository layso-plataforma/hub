import { useEffect, type ComponentType, type ReactNode } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Link, useNavigate } from 'react-router';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ArrowLeft, Asterisk, Building2, ChevronDown, MapPin, Tag } from 'lucide-react';
import { createClient } from '@layso/core-auth/client';
import { useSession } from '@layso/core-auth/session';
import { fetchMembros, orgAtivaQueryOptions, orgsQueryOptions, queryKeys } from '../lib/queries';
import {
  finalidadeImovelValues,
  novoImovelSchema,
  tipoImovelValues,
  type NovoImovel,
} from '../lib/imovel-schema';
import { UF_ESTADOS, rotuloTipo } from '../lib/imovel-format';
import { Button } from '@layso/core-ui/button';
import { Input } from '@layso/core-ui/input';
import { useCepAutofill } from '@layso/core-ui/use-cep-autofill';

const CLASSE_SELECT =
  'h-[42px] w-full rounded-md border border-input bg-background px-3 text-sm text-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring';

const ROTULO_FINALIDADE_FORM: Record<(typeof finalidadeImovelValues)[number], string> = {
  venda: 'Venda',
  locacao: 'Locação',
  venda_e_locacao: 'Venda e locação',
  nenhuma: 'Nenhuma',
};

const DICAS: { icon: ComponentType<{ className?: string }>; corIcone: string; titulo: string; texto: string }[] = [
  {
    icon: Asterisk,
    corIcone: 'text-destructive',
    titulo: 'Campos obrigatórios',
    texto: 'Preencha todos os campos com * para salvar.',
  },
  {
    icon: Tag,
    corIcone: 'text-muted-foreground',
    titulo: 'Referência',
    texto: 'Use um código único para identificar o imóvel.',
  },
  {
    icon: Building2,
    corIcone: 'text-muted-foreground',
    titulo: 'Tipo e finalidade',
    texto: 'Essas informações impactam na divulgação.',
  },
  {
    icon: MapPin,
    corIcone: 'text-muted-foreground',
    titulo: 'Endereço completo',
    texto: 'Informe o endereço completo para melhor localização do imóvel.',
  },
];

function numeroOuNulo(v?: string): number | null {
  return v && v.trim() ? Number(v.replace(',', '.')) : null;
}

function inteiroOuNulo(v?: string): number | null {
  return v && v.trim() ? Number.parseInt(v, 10) : null;
}

async function criarImovel(dados: NovoImovel, orgId: string): Promise<void> {
  const supabase = createClient();

  const { data: endereco, error: erroEndereco } = await supabase
    .from('enderecos')
    .insert({
      organizacao_id: orgId,
      cidade: dados.cidade,
      uf: dados.uf.toUpperCase(),
      logradouro: dados.logradouro,
      numero: dados.numero,
      complemento: dados.complemento || null,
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
    finalidade: dados.finalidade,
    area_privativa: numeroOuNulo(dados.area_privativa),
    area_total: numeroOuNulo(dados.area_total),
    ano_construcao: inteiroOuNulo(dados.ano_construcao),
    matricula: dados.matricula || null,
  });

  if (erroImovel) {
    // Compensa o endereco orfao com soft delete. Delete fisico continua bloqueado.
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
    watch,
    formState: { errors },
  } = useForm<NovoImovel>({
    resolver: zodResolver(novoImovelSchema),
    defaultValues: { tipo: 'apartamento', finalidade: 'venda' },
  });

  // Autofill de endereco por CEP. Preenche logradouro, bairro, cidade e UF; o resto continua editavel.
  const cepEstado = useCepAutofill(watch('cep') ?? '', (endereco) => {
    setValue('logradouro', endereco.logradouro, { shouldValidate: true });
    setValue('bairro', endereco.bairro, { shouldValidate: true });
    setValue('cidade', endereco.cidade, { shouldValidate: true });
    setValue('uf', endereco.uf, { shouldValidate: true });
  });

  const { data: orgs } = useQuery(orgsQueryOptions);
  const { data: orgAtivaId } = useQuery(orgAtivaQueryOptions);
  // Fallback para a primeira org quando o claim organizacao_ativa nao chega (hook desligado
  // no painel, ou token antigo). Mesmo padrao do AppLayout. A criacao de avaliacao nao depende
  // disto: a funcao no banco resolve a org pelo imovel e o membro por auth.uid.
  const orgId = orgAtivaId ?? orgs?.[0]?.id ?? null;

  const { data: membros } = useQuery({
    queryKey: queryKeys.membros(orgId ?? undefined),
    queryFn: () => fetchMembros(orgId as string),
    enabled: !!orgId,
  });

  // O responsavel nao aparece no formulario (o mockup nao o mostra). Padrao: o usuario logado.
  useEffect(() => {
    if (membros && session) {
      const meu = membros.find((m) => m.perfilId === session.user.id);
      if (meu) setValue('responsavel_membro_id', meu.id);
    }
  }, [membros, session, setValue]);

  const mutation = useMutation({
    mutationFn: (dados: NovoImovel) => {
      if (!orgId) throw new Error('Sem organização.');
      return criarImovel(dados, orgId);
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['imoveis'] });
      navigate('/imoveis');
    },
  });

  const acoes = (
    <div className="flex shrink-0 gap-2">
      <Button asChild variant="outline" className="h-10">
        <Link to="/imoveis">Cancelar</Link>
      </Button>
      <Button type="submit" disabled={mutation.isPending} className="h-10">
        {mutation.isPending ? 'Salvando...' : 'Salvar imóvel'}
      </Button>
    </div>
  );

  return (
    <form onSubmit={handleSubmit((d) => mutation.mutate(d))} className="flex flex-col gap-6">
      {/* Cabecalho */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div className="flex items-start gap-3">
          <Button asChild variant="outline" size="icon" className="size-9 shrink-0">
            <Link to="/imoveis" aria-label="Voltar">
              <ArrowLeft className="size-4" />
            </Link>
          </Button>
          <div>
            <h1 className="text-2xl font-semibold tracking-tight text-foreground">Novo imóvel</h1>
            <p className="mt-1 text-sm text-muted-foreground">
              Preencha os dados do imóvel. Campos obrigatórios estão marcados com{' '}
              <span className="text-destructive">*</span>.
            </p>
          </div>
        </div>
        {acoes}
      </div>

      {/* Corpo: formulario e sidebar de ajuda */}
      <div className="flex flex-col gap-6 lg:flex-row lg:items-start">
        <div className="flex flex-1 flex-col gap-6">
          {/* Dados principais */}
          <section className="rounded-lg border border-border bg-card p-5">
            <h2 className="text-base font-semibold text-foreground">Dados principais</h2>
            <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
              <Campo label="Referência" obrigatorio htmlFor="codigo_interno" erro={errors.codigo_interno?.message}>
                <Input id="codigo_interno" {...register('codigo_interno')} className="h-[42px]" placeholder="Ex.: IMP-1251" />
              </Campo>
              <Campo label="Tipo de imóvel" obrigatorio htmlFor="tipo" erro={errors.tipo?.message}>
                <select id="tipo" {...register('tipo')} className={CLASSE_SELECT}>
                  {tipoImovelValues.map((t) => (
                    <option key={t} value={t}>
                      {rotuloTipo(t)}
                    </option>
                  ))}
                </select>
              </Campo>
              <Campo label="Finalidade" obrigatorio htmlFor="finalidade" erro={errors.finalidade?.message}>
                <select id="finalidade" {...register('finalidade')} className={CLASSE_SELECT}>
                  {finalidadeImovelValues.map((f) => (
                    <option key={f} value={f}>
                      {ROTULO_FINALIDADE_FORM[f]}
                    </option>
                  ))}
                </select>
              </Campo>

              <Campo label="Endereço" obrigatorio htmlFor="logradouro" className="lg:col-span-2" erro={errors.logradouro?.message}>
                <Input id="logradouro" {...register('logradouro')} className="h-[42px]" placeholder="Ex.: Rua das Palmeiras" />
              </Campo>
              <Campo label="Número" obrigatorio htmlFor="numero" erro={errors.numero?.message}>
                <Input id="numero" {...register('numero')} className="h-[42px]" placeholder="Ex.: 321" />
              </Campo>

              <Campo label="Complemento" htmlFor="complemento" erro={errors.complemento?.message}>
                <Input id="complemento" {...register('complemento')} className="h-[42px]" placeholder="Ex.: Apto 101" />
              </Campo>
              <Campo label="Bairro" obrigatorio htmlFor="bairro" erro={errors.bairro?.message}>
                <Input id="bairro" {...register('bairro')} className="h-[42px]" placeholder="Ex.: Jardins" />
              </Campo>
              <Campo label="CEP" obrigatorio htmlFor="cep" erro={errors.cep?.message}>
                <Input id="cep" {...register('cep')} className="h-[42px]" placeholder="Ex.: 01454-000" inputMode="numeric" />
                {cepEstado.carregando && (
                  <span className="text-xs text-muted-foreground">Buscando endereço...</span>
                )}
                {cepEstado.erro && (
                  <span className="text-xs text-muted-foreground">
                    CEP não encontrado. Preencha o endereço manualmente.
                  </span>
                )}
              </Campo>

              <Campo label="Cidade" obrigatorio htmlFor="cidade" className="lg:col-span-2" erro={errors.cidade?.message}>
                <Input id="cidade" {...register('cidade')} className="h-[42px]" placeholder="Ex.: São Paulo" />
              </Campo>
              <Campo label="UF" obrigatorio htmlFor="uf" erro={errors.uf?.message}>
                <select id="uf" {...register('uf')} className={CLASSE_SELECT} defaultValue="">
                  <option value="" disabled>
                    UF
                  </option>
                  {UF_ESTADOS.map((uf) => (
                    <option key={uf} value={uf}>
                      {uf}
                    </option>
                  ))}
                </select>
              </Campo>
            </div>
          </section>

          {/* Informacoes opcionais */}
          <details className="group rounded-lg border border-border bg-card">
            <summary className="flex cursor-pointer list-none items-center justify-between p-5">
              <span className="flex items-center gap-2 text-base font-semibold text-foreground">
                Informações opcionais
                <span className="rounded-full bg-neutral-bg px-2 py-0.5 text-xs font-medium text-neutral">
                  Opcional
                </span>
              </span>
              <ChevronDown className="size-5 text-muted-foreground transition-transform group-open:rotate-180" />
            </summary>
            <div className="grid grid-cols-1 gap-4 border-t border-border p-5 sm:grid-cols-2 lg:grid-cols-4">
              <Campo label="Área privativa (m²)" htmlFor="area_privativa">
                <Input id="area_privativa" {...register('area_privativa')} inputMode="decimal" className="h-[42px]" placeholder="Ex.: 85,00" />
              </Campo>
              <Campo label="Área total (m²)" htmlFor="area_total">
                <Input id="area_total" {...register('area_total')} inputMode="decimal" className="h-[42px]" placeholder="Ex.: 120,00" />
              </Campo>
              <Campo label="Ano de construção" htmlFor="ano_construcao">
                <Input id="ano_construcao" {...register('ano_construcao')} inputMode="numeric" className="h-[42px]" placeholder="Ex.: 2020" />
              </Campo>
              <Campo label="Matrícula" htmlFor="matricula">
                <Input id="matricula" {...register('matricula')} className="h-[42px]" placeholder="Ex.: 123456" />
              </Campo>
            </div>
          </details>

          {errors.responsavel_membro_id && (
            <p className="text-sm text-destructive">{errors.responsavel_membro_id.message}</p>
          )}
          {mutation.isError && (
            <p className="text-sm text-destructive">Não foi possível salvar o imóvel.</p>
          )}

          <div className="flex justify-end">{acoes}</div>
        </div>

        {/* Informacoes rapidas */}
        <aside className="rounded-lg border border-border bg-card p-5 lg:w-80 lg:shrink-0">
          <h2 className="text-base font-semibold text-foreground">Informações rápidas</h2>
          <ul className="mt-5 flex flex-col gap-5">
            {DICAS.map((d) => (
              <li key={d.titulo} className="flex gap-3">
                <d.icon className={`mt-0.5 size-5 shrink-0 ${d.corIcone}`} />
                <div>
                  <p className="text-sm font-medium text-foreground">{d.titulo}</p>
                  <p className="text-sm text-muted-foreground">{d.texto}</p>
                </div>
              </li>
            ))}
          </ul>
        </aside>
      </div>
    </form>
  );
}

function Campo({
  label,
  obrigatorio,
  erro,
  htmlFor,
  className,
  children,
}: {
  label: string;
  obrigatorio?: boolean;
  erro?: string;
  htmlFor?: string;
  className?: string;
  children: ReactNode;
}) {
  return (
    <div className={`flex flex-col gap-1.5 ${className ?? ''}`}>
      <label htmlFor={htmlFor} className="text-sm font-medium text-foreground">
        {label} {obrigatorio && <span className="text-destructive">*</span>}
      </label>
      {children}
      {erro && <p className="text-xs text-destructive">{erro}</p>}
    </div>
  );
}
