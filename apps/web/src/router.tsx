import { createBrowserRouter, Navigate } from 'react-router';
import { RotaProtegida } from './guard';
import { AppLayout } from './routes/app-layout';

// Rotas em objeto, lazy por rota nas telas. Guarda e layout sao o shell, sempre carregados.
export const router = createBrowserRouter([
  {
    path: '/login',
    lazy: async () => ({ Component: (await import('./routes/login')).Login }),
  },
  {
    element: <RotaProtegida />,
    children: [
      // Seletor de organizacao: tela standalone (split-screen), protegida mas fora do AppLayout.
      {
        path: 'organizacoes',
        lazy: async () => ({ Component: (await import('./routes/organizacoes')).Organizacoes }),
      },
      {
        element: <AppLayout />,
        children: [
          { index: true, element: <Navigate to="/imoveis" replace /> },
          {
            path: 'imoveis',
            lazy: async () => ({ Component: (await import('./routes/imoveis')).Imoveis }),
          },
          {
            path: 'imoveis/novo',
            lazy: async () => ({ Component: (await import('./routes/imovel-novo')).ImovelNovo }),
          },
          {
            path: 'avaliacoes',
            lazy: async () => ({ Component: (await import('./routes/avaliacoes')).Avaliacoes }),
          },
          {
            path: 'avaliacoes/:id',
            lazy: async () => ({ Component: (await import('./routes/avaliacao-editor')).AvaliacaoEditor }),
          },
        ],
      },
    ],
  },
]);
