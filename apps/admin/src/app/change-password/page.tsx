'use client';

import * as React from 'react';
import { useRouter } from 'next/navigation';
import { Eye, EyeOff, KeyRound } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@akdm/ui';
import { ApiClientError, apiFetch } from '@/lib/api-client';
import { useAuth } from '@/components/auth-provider';

export default function ChangePasswordPage() {
  const router = useRouter();
  const { admin, loading, refreshAdmin, logout } = useAuth();

  const [currentPassword, setCurrentPassword] = React.useState('');
  const [newPassword, setNewPassword] = React.useState('');
  const [confirmPassword, setConfirmPassword] = React.useState('');
  const [showPasswords, setShowPasswords] = React.useState(false);
  const [submitting, setSubmitting] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  if (loading || !admin) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#F5F7EF]">
        <p className="text-sm font-medium text-[#1F2937]/70">Loading...</p>
      </div>
    );
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    if (newPassword.length < 12) {
      setError('New password must be at least 12 characters.');
      return;
    }

    if (newPassword !== confirmPassword) {
      setError('New password and confirmation do not match.');
      return;
    }

    setSubmitting(true);
    try {
      await apiFetch('/admin/auth/change-password', {
        method: 'POST',
        body: JSON.stringify({ currentPassword, newPassword }),
      });

      await refreshAdmin();
      router.replace('/');
    } catch (err) {
      if (err instanceof ApiClientError) {
        setError(err.message);
      } else {
        setError('Unable to change password.');
      }
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-[#F5F7EF] px-4 py-8">
      <Card className="w-full max-w-md border-[#14532D]/15 bg-white shadow-md">
        <CardHeader className="space-y-2 pb-4">
          <div className="flex items-center gap-2.5 text-[#14532D]">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#14532D] text-white">
              <KeyRound className="h-5 w-5 text-[#78A85A]" />
            </div>
            <CardTitle className="text-xl text-[#1F2937]">
              {admin.mustChangePassword
                ? 'Password Change Required'
                : 'Change Password'}
            </CardTitle>
          </div>
          <p className="text-sm text-slate-500">
            {admin.mustChangePassword
              ? 'You must set a new permanent password (minimum 12 characters) before accessing the Admin Portal.'
              : 'Update your administrator password (minimum 12 characters).'}
          </p>
        </CardHeader>
        <CardContent>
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
                htmlFor="currentPassword"
                className="block text-sm font-medium text-[#1F2937]"
              >
                Current Password
              </label>
              <input
                id="currentPassword"
                type={showPasswords ? 'text' : 'password'}
                required
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-[#1F2937] focus:border-[#14532D] focus:outline-none focus:ring-2 focus:ring-[#14532D]/20"
              />
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="newPassword"
                className="block text-sm font-medium text-[#1F2937]"
              >
                New Password (min 12 characters)
              </label>
              <input
                id="newPassword"
                type={showPasswords ? 'text' : 'password'}
                required
                minLength={12}
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-[#1F2937] focus:border-[#14532D] focus:outline-none focus:ring-2 focus:ring-[#14532D]/20"
              />
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="confirmPassword"
                className="block text-sm font-medium text-[#1F2937]"
              >
                Confirm New Password
              </label>
              <input
                id="confirmPassword"
                type={showPasswords ? 'text' : 'password'}
                required
                minLength={12}
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-[#1F2937] focus:border-[#14532D] focus:outline-none focus:ring-2 focus:ring-[#14532D]/20"
              />
            </div>

            <button
              type="button"
              onClick={() => setShowPasswords((prev) => !prev)}
              className="flex items-center gap-1.5 text-xs font-medium text-slate-500 hover:text-[#14532D]"
            >
              {showPasswords ? (
                <>
                  <EyeOff className="h-3.5 w-3.5" />
                  <span>Hide passwords</span>
                </>
              ) : (
                <>
                  <Eye className="h-3.5 w-3.5" />
                  <span>Show passwords</span>
                </>
              )}
            </button>

            <div className="flex flex-col gap-2 sm:flex-row">
              <button
                type="submit"
                disabled={submitting}
                className="inline-flex h-10 flex-1 items-center justify-center rounded-lg bg-[#14532D] px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-[#14532D]/90 disabled:opacity-50"
              >
                {submitting ? 'Updating...' : 'Update Password'}
              </button>
              {admin.mustChangePassword ? (
                <button
                  type="button"
                  onClick={() => void logout()}
                  className="inline-flex h-10 items-center justify-center rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-[#1F2937] hover:bg-slate-50"
                >
                  Logout
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => router.push('/')}
                  className="inline-flex h-10 items-center justify-center rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-[#1F2937] hover:bg-slate-50"
                >
                  Cancel
                </button>
              )}
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
