import type { Metadata } from 'next';
import Link from 'next/link';
import { ShoppingBasket } from 'lucide-react';
import './globals.css';

export const metadata: Metadata = {
  title: 'AKDM Supermarket',
  description: 'AKDM Supermarket Customer Storefront',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="min-h-screen bg-slate-50 text-slate-900 antialiased">
        <header className="border-b border-slate-200 bg-white">
          <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
            <Link href="/" className="flex items-center gap-2 font-semibold text-emerald-700">
              <ShoppingBasket className="h-6 w-6" />
              <span>AKDM Supermarket</span>
            </Link>
            <span className="text-xs font-medium text-slate-500">
              Customer Storefront
            </span>
          </div>
        </header>
        <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
          {children}
        </main>
      </body>
    </html>
  );
}
