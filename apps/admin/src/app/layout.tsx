import type { Metadata } from 'next';
import { AuthProvider } from '@/components/auth-provider';
import { AdminShell } from '@/components/admin-shell';
import './globals.css';

export const metadata: Metadata = {
  title: 'AKDM Admin Portal',
  description: 'AKDM Supermarket Administration Portal',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="min-h-screen bg-slate-100 text-slate-900 antialiased">
        <AuthProvider>
          <AdminShell>{children}</AdminShell>
        </AuthProvider>
      </body>
    </html>
  );
}
