'use client';

import * as React from 'react';
import { useRouter } from 'next/navigation';
import { Eye, EyeOff, Leaf, ShieldCheck } from 'lucide-react';
import type { AdminLoginResponse } from '@akdm/shared-types';
import { ApiClientError, apiFetch } from '@/lib/api-client';
import { useAuth } from '@/components/auth-provider';

export default function AdminLoginPage() {
  const router = useRouter();
  const { setAdmin } = useAuth();

  const [email, setEmail] = React.useState('');
  const [password, setPassword] = React.useState('');
  const [showPassword, setShowPassword] = React.useState(false);
  const [submitting, setSubmitting] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    if (!email.trim() || !password) {
      setError('Email and password are required.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await apiFetch<AdminLoginResponse>('/admin/auth/login', {
        method: 'POST',
        body: JSON.stringify({ email: email.trim(), password }),
        skipAuthRefresh: true,
      });

      if (res.data) {
        setAdmin(res.data.admin);
        if (res.data.mustChangePassword) {
          router.replace('/change-password');
        } else {
          router.replace('/');
        }
      }
    } catch (err) {
      if (err instanceof ApiClientError) {
        if (err.status === 429) {
          setError(
            'Too many login attempts. Please wait a minute and try again.',
          );
        } else {
          setError(err.message);
        }
      } else {
        setError('Unable to reach authentication server.');
      }
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="flex min-h-screen flex-col bg-[#F5F7EF] lg:flex-row">
      {/* Left Branding Panel (Desktop) / Compact Banner (Mobile) */}
      <div className="relative flex flex-col justify-between overflow-hidden bg-[#14532D] px-6 py-8 text-white lg:w-1/2 lg:px-14 lg:py-14">
        <div className="relative z-10 flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#78A85A]/20 ring-1 ring-[#78A85A]/40">
            <ShieldCheck className="h-6 w-6 text-[#78A85A]" />
          </div>
          <div>
            <p className="text-base font-bold tracking-tight">
              AKDM Fresh Market
            </p>
            <p className="text-xs font-medium tracking-wide text-[#78A85A]">
              Fresh • Affordable • Reliable
            </p>
          </div>
        </div>

        <div className="relative z-10 mt-6 lg:my-auto lg:max-w-md">
          <h1 className="text-2xl font-bold tracking-tight sm:text-3xl lg:text-4xl">
            Supermarket Operations Portal
          </h1>
          <p className="mt-3 text-sm leading-relaxed text-white/80 lg:text-base">
            Centralized administration for AKDM Fresh Market teams. Sign in with
            your individual administrator credentials to manage operations.
          </p>
        </div>

        <div className="relative z-10 hidden items-center gap-2 text-xs text-white/60 lg:flex">
          <Leaf className="h-4 w-4 text-[#78A85A]" />
          <span>Protected by role-based access control &amp; audit logging</span>
        </div>

        {/* Subtle decorative background accent */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-24 -right-24 h-80 w-80 rounded-full bg-[#78A85A]/15 blur-3xl"
        />
      </div>

      {/* Right Login Card */}
      <div className="flex flex-1 items-center justify-center px-4 py-10 sm:px-8">
        <div className="w-full max-w-md rounded-2xl border border-[#14532D]/10 bg-white p-6 shadow-md sm:p-8">
          <div className="mb-6">
            <h2 className="text-xl font-bold tracking-tight text-[#1F2937]">
              Admin Portal Sign In
            </h2>
            <p className="mt-1 text-sm text-slate-500">
              Enter your email and password to continue.
            </p>
          </div>

          <form onSubmit={(e) => void handleSubmit(e)} className="space-y-4">
            {error && (
              <div
                role="alert"
                className="rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm text-red-700"
              >
                {error}
              </div>
            )}

            <div className="space-y-1.5">
              <label
                htmlFor="email"
                className="block text-sm font-medium text-[#1F2937]"
              >
                Email address
              </label>
              <input
                id="email"
                type="email"
                autoComplete="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-[#1F2937] transition-colors focus:border-[#14532D] focus:outline-none focus:ring-2 focus:ring-[#14532D]/20"
                placeholder="admin@akdm.com"
              />
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="password"
                className="block text-sm font-medium text-[#1F2937]"
              >
                Password
              </label>
              <div className="relative">
                <input
                  id="password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="current-password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 pr-10 text-sm text-[#1F2937] transition-colors focus:border-[#14532D] focus:outline-none focus:ring-2 focus:ring-[#14532D]/20"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  className="absolute inset-y-0 right-0 flex items-center px-3 text-slate-400 hover:text-[#14532D]"
                >
                  {showPassword ? (
                    <EyeOff className="h-4 w-4" />
                  ) : (
                    <Eye className="h-4 w-4" />
                  )}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="mt-2 inline-flex h-11 w-full items-center justify-center rounded-lg bg-[#14532D] px-4 py-2 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-[#14532D]/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#14532D] focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50"
            >
              {submitting ? 'Signing in...' : 'Sign In'}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
