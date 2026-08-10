import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import { QueryProvider } from '@layso/core-ui/query-provider';
import './globals.css';

export const metadata: Metadata = {
  title: 'Layso',
  description: 'Plataforma de gestão imobiliária',
};

export default function RootLayout({ children }: Readonly<{ children: ReactNode }>) {
  return (
    <html lang="pt-BR">
      <body>
        <QueryProvider>{children}</QueryProvider>
      </body>
    </html>
  );
}
