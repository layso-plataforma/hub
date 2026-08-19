import { type FormEvent, useState } from 'react';
import { useNavigate } from 'react-router';
import { useQueryClient } from '@tanstack/react-query';
import { Eye, EyeOff } from 'lucide-react';
import { createClient } from '@layso/core-auth/client';
import { fetchImoveis, queryKeys } from '../lib/queries';
import { Button } from '@layso/core-ui/button';
import { Input } from '@layso/core-ui/input';
import { Logo } from '../components/logo';
import { ImagemPredio } from '../components/imagem-predio';

// G do Google, 4 cores. Inline para nao depender de asset externo. Botao fica desabilitado.
function GoogleG() {
  return (
    <svg viewBox="0 0 24 24" className="size-4 shrink-0" aria-hidden="true">
      <path
        fill="#4285F4"
        d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
      />
      <path
        fill="#34A853"
        d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
      />
      <path
        fill="#FBBC05"
        d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l3.66-2.84z"
      />
      <path
        fill="#EA4335"
        d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
      />
    </svg>
  );
}

export function Login() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [email, setEmail] = useState('');
  const [senha, setSenha] = useState('');
  const [mostrarSenha, setMostrarSenha] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const [carregando, setCarregando] = useState(false);

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setErro(null);
    setCarregando(true);
    const supabase = createClient();
    const { error } = await supabase.auth.signInWithPassword({ email, password: senha });
    if (error) {
      setCarregando(false);
      setErro('E-mail ou senha inválidos.');
      return;
    }
    // Prefetch da rota provavel: a listagem carrega instantanea depois do login.
    await queryClient.prefetchQuery({ queryKey: queryKeys.imoveis(0), queryFn: () => fetchImoveis(0) });
    navigate('/imoveis', { replace: true });
  }

  return (
    <main className="min-h-screen bg-canvas lg:grid lg:min-h-screen lg:place-items-center lg:p-6">
      <div className="flex min-h-screen w-full flex-col bg-card lg:min-h-0 lg:max-w-6xl lg:flex-row lg:overflow-hidden lg:rounded-2xl lg:shadow-[0_8px_24px_rgba(7,23,53,0.08)]">
        {/* Coluna do formulario */}
        <div className="flex flex-1 flex-col px-6 py-10 lg:w-1/2 lg:px-16 lg:py-14">
          {/* Header: mobile centralizado, desktop em linha com divisor */}
          <div className="mb-10 flex flex-col items-center gap-2 lg:mb-14 lg:flex-row lg:items-center lg:gap-3">
            <Logo />
            <span className="hidden h-9 w-px bg-border lg:block" />
            <p className="text-center text-sm leading-tight text-muted-foreground lg:max-w-[7.5rem] lg:text-left">
              Gestão imobiliária inteligente
            </p>
          </div>

          <h1 className="text-2xl font-semibold tracking-tight text-foreground">Bem-vindo de volta</h1>
          <p className="mt-2 text-sm text-muted-foreground">
            Acesse sua conta para continuar gerenciando seus negócios.
          </p>

          <form onSubmit={onSubmit} className="mt-8 flex flex-col gap-5">
            <div className="flex flex-col gap-1.5">
              <label htmlFor="email" className="text-sm font-medium text-foreground">
                E-mail
              </label>
              <Input
                id="email"
                type="email"
                autoComplete="email"
                placeholder="seu@email.com"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="h-12 lg:h-[42px]"
              />
            </div>

            <div className="flex flex-col gap-1.5">
              <div className="flex items-center justify-between">
                <label htmlFor="senha" className="text-sm font-medium text-foreground">
                  Senha
                </label>
                <button type="button" className="text-sm font-medium text-primary hover:underline">
                  Esqueci minha senha
                </button>
              </div>
              <div className="relative">
                <Input
                  id="senha"
                  type={mostrarSenha ? 'text' : 'password'}
                  autoComplete="current-password"
                  required
                  value={senha}
                  onChange={(e) => setSenha(e.target.value)}
                  className="h-12 pr-11 lg:h-[42px]"
                />
                <button
                  type="button"
                  onClick={() => setMostrarSenha((v) => !v)}
                  aria-label={mostrarSenha ? 'Ocultar senha' : 'Mostrar senha'}
                  className="absolute right-0 top-0 flex h-12 w-11 items-center justify-center text-muted-foreground hover:text-foreground lg:h-[42px]"
                >
                  {mostrarSenha ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
                </button>
              </div>
            </div>

            {erro && <p className="text-sm text-destructive">{erro}</p>}

            <Button type="submit" disabled={carregando} className="h-12 w-full lg:h-10">
              {carregando ? 'Entrando...' : 'Entrar'}
            </Button>
          </form>

          {/* Separador */}
          <div className="my-6 flex items-center gap-4">
            <span className="h-px flex-1 bg-border" />
            <span className="text-xs text-muted-foreground">ou</span>
            <span className="h-px flex-1 bg-border" />
          </div>

          {/* Google, presente no layout mas desabilitado (sem handler, sem funcao) */}
          <button
            type="button"
            disabled
            aria-disabled="true"
            className="flex h-12 w-full cursor-not-allowed items-center justify-center gap-2 rounded-md border border-input bg-background text-sm font-medium text-foreground opacity-60 lg:h-10"
          >
            <GoogleG />
            Entrar com Google
          </button>

          {/* Empurra a banda e o rodape para baixo no mobile */}
          <div className="flex-1 lg:hidden" />
          {/* Banda de imagem no rodape, so no mobile */}
          <ImagemPredio className="mt-10 h-44 w-full rounded-xl lg:hidden" />

          <footer className="mt-8 text-center text-xs text-muted-foreground lg:mt-auto lg:pt-10">
            © 2024 Layso. Todos os direitos reservados.
          </footer>
        </div>

        {/* Painel da imagem, metade direita no desktop */}
        <ImagemPredio className="hidden lg:block lg:w-1/2" />
      </div>
    </main>
  );
}
