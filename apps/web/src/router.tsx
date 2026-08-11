import { createBrowserRouter } from 'react-router';

// Rotas em objeto, lazy por rota. Code splitting desde o inicio.
// Telas reais entram na etapa 5. Guarda de rota no cliente tambem.
export const router = createBrowserRouter([
  {
    path: '/',
    lazy: async () => {
      const { Home } = await import('./routes/home');
      return { Component: Home };
    },
  },
  {
    path: '/login',
    lazy: async () => {
      const { Login } = await import('./routes/login');
      return { Component: Login };
    },
  },
]);
