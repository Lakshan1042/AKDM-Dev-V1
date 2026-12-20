import type { Metadata } from 'next';
import Link from 'next/link';
import { LayoutDashboard, ShieldCheck } from 'lucide-react';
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
        <div className="flex min-h-screen flex-col md:flex-row">
          <aside className="w-full border-b border-slate-200 bg-slate-900 text-white md:w-64 md:border-b-0 md:border-r">
            <div className="flex h-16 items-center gap-2 border-b border-slate-800 px-6 font-semibold">
              <ShieldCheck className="h-5 w-5 text-emerald-400" />
              <span>AKDM Admin</span>
            </div>
            <nav className="p-4">
              <Link
                href="/"
                className="flex items-center gap-2 rounded-md bg-slate-800 px-3 py-2 text-sm font-medium text-white"
              >
                <LayoutDashboard className="h-4 w-4" />
                <span>Dashboard</span>
              </Link>
            </nav>
          </aside>
          <main className="flex-1 p-6 md:p-8">{children}</main>
        </div>
      </body>
    </html>
  );
}
