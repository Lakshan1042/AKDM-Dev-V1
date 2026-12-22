'use client';

import Link from 'next/link';
import { ArrowRight, KeyRound, ShieldCheck, Users } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@akdm/ui';
import { useAuth } from '@/components/auth-provider';
import { PageHeader } from '@/components/ui/page-header';
import { RoleBadge, StatusBadge } from '@/components/ui/badges';

export default function AdminDashboardPage() {
  const { admin } = useAuth();

  if (!admin) return null;

  return (
    <div className="space-y-6">
      <PageHeader
        title={`Welcome back, ${admin.fullName}`}
        description="AKDM Fresh Market Operations Portal"
        action={<RoleBadge role={admin.role} />}
      />

      {/* Account & Session Overview (Real API data only) */}
      <div className="grid gap-4 sm:grid-cols-3">
        <Card className="border-[#14532D]/10 bg-white shadow-xs">
          <CardContent className="p-5">
            <p className="text-xs font-medium uppercase tracking-wider text-slate-500">
              Account Status
            </p>
            <div className="mt-2">
              <StatusBadge status={admin.status} />
            </div>
          </CardContent>
        </Card>

        <Card className="border-[#14532D]/10 bg-white shadow-xs">
          <CardContent className="p-5">
            <p className="text-xs font-medium uppercase tracking-wider text-slate-500">
              Assigned Role
            </p>
            <div className="mt-2">
              <RoleBadge role={admin.role} />
            </div>
          </CardContent>
        </Card>

        <Card className="border-[#14532D]/10 bg-white shadow-xs">
          <CardContent className="p-5">
            <p className="text-xs font-medium uppercase tracking-wider text-slate-500">
              Last Sign In
            </p>
            <p className="mt-2 text-sm font-semibold text-[#1F2937]">
              {admin.lastLoginAt
                ? new Date(admin.lastLoginAt).toLocaleString()
                : 'Current session'}
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Quick Access */}
      <div>
        <h2 className="mb-3 text-sm font-semibold uppercase tracking-wider text-slate-500">
          Quick Access
        </h2>
        <div className="grid gap-4 sm:grid-cols-2">
          {admin.role === 'SUPER_ADMIN' && (
            <Link href="/users" className="group block">
              <Card className="h-full border-[#14532D]/15 bg-white shadow-xs transition-all group-hover:border-[#78A85A] group-hover:shadow-md">
                <CardHeader className="pb-2">
                  <CardTitle className="flex items-center justify-between text-base text-[#14532D]">
                    <span className="flex items-center gap-2">
                      <Users className="h-5 w-5 text-[#78A85A]" />
                      <span>Admin Management</span>
                    </span>
                    <ArrowRight className="h-4 w-4 text-slate-400 transition-transform group-hover:translate-x-0.5 group-hover:text-[#14532D]" />
                  </CardTitle>
                </CardHeader>
                <CardContent className="text-sm text-slate-600">
                  Create administrator accounts, reset temporary passwords, and
                  manage account status.
                </CardContent>
              </Card>
            </Link>
          )}

          <Link href="/change-password" className="group block">
            <Card className="h-full border-[#14532D]/15 bg-white shadow-xs transition-all group-hover:border-[#78A85A] group-hover:shadow-md">
              <CardHeader className="pb-2">
                <CardTitle className="flex items-center justify-between text-base text-[#14532D]">
                  <span className="flex items-center gap-2">
                    <KeyRound className="h-5 w-5 text-[#78A85A]" />
                    <span>Security &amp; Password</span>
                  </span>
                  <ArrowRight className="h-4 w-4 text-slate-400 transition-transform group-hover:translate-x-0.5 group-hover:text-[#14532D]" />
                </CardTitle>
              </CardHeader>
              <CardContent className="text-sm text-slate-600">
                Update your administrator password and keep your account secure.
              </CardContent>
            </Card>
          </Link>
        </div>
      </div>

      {/* System Notice */}
      <Card className="border-l-4 border-l-[#78A85A] bg-white shadow-xs">
        <CardContent className="flex items-start gap-3 p-5 text-sm text-slate-600">
          <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-[#14532D]" />
          <p>
            Signed in as <strong className="text-[#1F2937]">{admin.email}</strong>.
            Supermarket operational modules will appear in the sidebar as they
            are enabled.
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
