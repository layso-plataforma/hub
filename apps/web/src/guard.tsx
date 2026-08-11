import { Navigate, Outlet } from 'react-router';
import { useSession } from '@layso/core-auth/session';
import { Carregando } from './components/carregando';

// Guarda de rota, so UX. A autorizacao real e RLS no banco.
// Estado intermediario: sessao carregando nao e sessao ausente.
// Redirecionar enquanto o getSession resolve e o bug classico do padrao.
export function RotaProtegida() {
  const { session, carregando } = useSession();

  if (carregando) return <Carregando texto="Verificando sessão..." />;
  if (!session) return <Navigate to="/login" replace />;
  return <Outlet />;
}
