'use client';

import * as React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  ChevronDown,
  ChevronRight,
  KeyRound,
  LayoutDashboard,
  LogOut,
  Menu,
  ShieldCheck,
  Users,
  X,
} from 'lucide-react';
import { useAuth } from './auth-provider';
import { RoleBadge } from './ui/badges';
import { LoadingState } from './ui/states';

function getPageLabel(pathname: string): string {
  if (pathname.startsWith('/users')) return 'Admin Management';
  if (pathname.startsWith('/change-password')) return 'Change Password';
  return 'Dashboard';
}

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/);
  if (parts.length >= 2) {
    return `${parts[0]?.[0] ?? ''}${parts[1]?.[0] ?? ''}`.toUpperCase();
  }
  return name.slice(0, 2).toUpperCase();
}

export function AdminShell({ children }: { children: React.ReactNode }) {
  const { admin, loading, logout } = useAuth();
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = React.useState(false);
  const [profileOpen, setProfileOpen] = React.useState(false);

  React.useEffect(() => {
    setMobileOpen(false);
    setProfileOpen(false);
  }, [pathname]);

  if (pathname === '/login' || pathname === '/change-password') {
    return <>{children}</>;
  }

  if (loading || !admin || admin.mustChangePassword) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#F5F7EF]">
        <LoadingState message="Restoring session..." />
      </div>
    );
  }

  const pageLabel = getPageLabel(pathname);

  const navContent = (
    <nav className="space-y-6 p-4" aria-label="Admin navigation">
      <div>
        <p className="mb-2 px-3 text-[11px] font-semibold uppercase tracking-wider text-white/50">
          Operations
        </p>
        <Link
          href="/"
          className={`flex items-center gap-2.5 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors ${
            pathname === '/'
              ? 'bg-[#78A85A] text-white shadow-sm'
              : 'text-white/80 hover:bg-white/10 hover:text-white'
          }`}
        >
          <LayoutDashboard className="h-4 w-4 shrink-0" />
          <span>Dashboard</span>
        </Link>
      </div>

      {admin.role === 'SUPER_ADMIN' && (
        <div>
          <p className="mb-2 px-3 text-[11px] font-semibold uppercase tracking-wider text-white/50">
            Administration
          </p>
          <Link
            href="/users"
            className={`flex items-center gap-2.5 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors ${
              pathname.startsWith('/users')
                ? 'bg-[#78A85A] text-white shadow-sm'
                : 'text-white/80 hover:bg-white/10 hover:text-white'
            }`}
          >
            <Users className="h-4 w-4 shrink-0" />
            <span>Admin Management</span>
          </Link>
        </div>
      )}
    </nav>
  );

  return (
    <div className="flex min-h-screen bg-[#F5F7EF] text-[#1F2937]">
      {/* Desktop Sidebar */}
      <aside className="hidden w-64 shrink-0 flex-col justify-between bg-[#14532D] text-white md:flex">
        <div>
          <div className="flex h-16 items-center gap-2.5 border-b border-white/10 px-6">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#78A85A]/20">
              <ShieldCheck className="h-5 w-5 text-[#78A85A]" />
            </div>
            <div>
              <p className="text-sm font-bold tracking-tight text-white">
                AKDM Admin
              </p>
              <p className="text-[10px] font-medium uppercase tracking-wider text-[#78A85A]">
                Fresh Market
              </p>
            </div>
          </div>
          {navContent}
        </div>
        <div className="border-t border-white/10 p-4 text-xs text-white/50">
          AKDM Operations Platform
        </div>
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-40 flex md:hidden">
          <div
            className="fixed inset-0 bg-black/40"
            onClick={() => setMobileOpen(false)}
            aria-hidden="true"
          />
          <aside className="relative z-50 flex w-64 flex-col justify-between bg-[#14532D] text-white shadow-xl">
            <div>
              <div className="flex h-16 items-center justify-between border-b border-white/10 px-5">
                <div className="flex items-center gap-2">
                  <ShieldCheck className="h-5 w-5 text-[#78A85A]" />
                  <span className="font-bold">AKDM Admin</span>
                </div>
                <button
                  type="button"
                  onClick={() => setMobileOpen(false)}
                  aria-label="Close navigation menu"
                  className="rounded-md p-1 text-white/80 hover:bg-white/10 hover:text-white"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>
              {navContent}
            </div>
          </aside>
        </div>
      )}

      {/* Main Content */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex h-16 items-center justify-between border-b border-[#14532D]/10 bg-white px-4 shadow-xs sm:px-6">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              aria-label="Open navigation menu"
              className="rounded-md p-2 text-[#1F2937] hover:bg-[#F5F7EF] md:hidden"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div className="flex items-center gap-1.5 text-sm">
              <span className="hidden text-slate-400 sm:inline">
                Admin Portal
              </span>
              <ChevronRight className="hidden h-4 w-4 text-slate-300 sm:inline" />
              <span className="font-semibold text-[#1F2937]">{pageLabel}</span>
            </div>
          </div>

          {/* Profile Dropdown */}
          <div className="relative">
            <button
              type="button"
              onClick={() => setProfileOpen((prev) => !prev)}
              aria-expanded={profileOpen}
              className="flex items-center gap-2.5 rounded-lg border border-slate-200 bg-[#F5F7EF]/60 px-2.5 py-1.5 text-sm transition-colors hover:bg-[#F5F7EF] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#14532D]"
            >
              <span className="flex h-7 w-7 items-center justify-center rounded-full bg-[#14532D] text-xs font-semibold text-white">
                {getInitials(admin.fullName)}
              </span>
              <span className="hidden max-w-[140px] truncate font-medium text-[#1F2937] sm:inline">
                {admin.fullName}
              </span>
              <span className="hidden sm:inline-flex">
                <RoleBadge role={admin.role} />
              </span>
              <ChevronDown className="h-4 w-4 text-slate-500" />
            </button>

            {profileOpen && (
              <div className="absolute right-0 z-30 mt-2 w-64 rounded-xl border border-slate-200 bg-white p-2 shadow-lg">
                <div className="border-b border-slate-100 px-3 py-2.5">
                  <p className="truncate text-sm font-semibold text-[#1F2937]">
                    {admin.fullName}
                  </p>
                  <p className="truncate text-xs text-slate-500">
                    {admin.email}
                  </p>
                  <div className="mt-1.5">
                    <RoleBadge role={admin.role} />
                  </div>
                </div>
                <Link
                  href="/change-password"
                  className="mt-1 flex items-center gap-2 rounded-lg px-3 py-2 text-sm text-[#1F2937] transition-colors hover:bg-[#F5F7EF]"
                >
                  <KeyRound className="h-4 w-4 text-[#14532D]" />
                  <span>Change Password</span>
                </Link>
                <button
                  type="button"
                  onClick={() => void logout()}
                  className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-sm text-red-700 transition-colors hover:bg-red-50"
                >
                  <LogOut className="h-4 w-4" />
                  <span>Logout</span>
                </button>
              </div>
            )}
          </div>
        </header>

        <main className="mx-auto w-full max-w-6xl flex-1 p-4 sm:p-6 lg:p-8">
          {children}
        </main>
      </div>
    </div>
  );
}
