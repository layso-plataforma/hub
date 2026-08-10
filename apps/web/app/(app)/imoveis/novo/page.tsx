'use client';

import { type ReactNode, useState, useTransition } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import Link from 'next/link';
import { criarImovel } from '../actions';
import { novoImovelSchema, tipoImovelValues, type NovoImovel } from '../schema';
import { Button } from '@layso/core-ui/button';
import { Input } from '@layso/core-ui/input';
import { Card, CardContent, CardHeader, CardTitle } from '@layso/core-ui/card';

export default function NovoImovelPage() {
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<NovoImovel>({ resolver: zodResolver(novoImovelSchema) });
  const [erro, setErro] = useState<string | null>(null);
  const [pending, start] = useTransition();

  function onSubmit(dados: NovoImovel) {
    setErro(null);
    start(async () => {
      const res = await criarImovel(dados);
      if (res?.error) setErro(res.error);
    });
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-semibold tracking-tight">Novo imóvel</h1>
        <Button asChild variant="ghost" size="sm">
          <Link href="/imoveis">Voltar</Link>
        </Button>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Dados do imóvel</CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit(onSubmit)} className="flex flex-col gap-4">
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

            <Campo label="Título (opcional)">
              <Input {...register('titulo')} />
            </Campo>

            <div className="grid grid-cols-2 gap-4">
              <Campo label="Logradouro" erro={errors.logradouro?.message}>
                <Input {...register('logradouro')} />
              </Campo>
              <Campo label="Número" erro={errors.numero?.message}>
                <Input {...register('numero')} />
              </Campo>
              <Campo label="Bairro">
                <Input {...register('bairro')} />
              </Campo>
              <Campo label="CEP">
                <Input {...register('cep')} />
              </Campo>
              <Campo label="Cidade" erro={errors.cidade?.message}>
                <Input {...register('cidade')} />
              </Campo>
              <Campo label="UF" erro={errors.uf?.message}>
                <Input {...register('uf')} maxLength={2} />
              </Campo>
            </div>

            {erro && <p className="text-sm text-destructive">{erro}</p>}
            <Button type="submit" disabled={pending}>
              {pending ? 'Salvando...' : 'Salvar imóvel'}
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
