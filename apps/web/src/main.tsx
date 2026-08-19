import '@fontsource-variable/inter';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { RouterProvider } from 'react-router';
import { ReactQueryDevtools } from '@tanstack/react-query-devtools';
import { QueryProvider } from '@layso/core-ui/query-provider';
import { TemaDoTenant } from './tema-do-tenant';
import { router } from './router';
import './index.css';

const root = document.getElementById('root');
if (!root) throw new Error('Elemento #root nao encontrado.');

createRoot(root).render(
  <StrictMode>
    <QueryProvider>
      <TemaDoTenant>
        <RouterProvider router={router} />
        {import.meta.env.DEV && <ReactQueryDevtools initialIsOpen={false} />}
      </TemaDoTenant>
    </QueryProvider>
  </StrictMode>,
);
