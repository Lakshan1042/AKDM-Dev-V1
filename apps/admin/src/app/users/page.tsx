'use client';

import * as React from 'react';
import {
  Copy,
  KeyRound,
  Plus,
  Search,
  UserCheck,
  Users,
  UserX,
} from 'lucide-react';
import { Card, CardContent } from '@akdm/ui';
import type {
  AccountStatusType,
  AdminProfile,
  AdminRoleType,
  AdminTemporaryPasswordResponse,
} from '@akdm/shared-types';
import { ApiClientError, apiFetch } from '@/lib/api-client';
import { useAuth } from '@/components/auth-provider';
import { PageHeader } from '@/components/ui/page-header';
import { RoleBadge, StatusBadge } from '@/components/ui/badges';
import { Modal } from '@/components/ui/modal';
import { EmptyState, LoadingState } from '@/components/ui/states';

interface AdminListResponse {
  items: AdminProfile[];
  total: number;
  page: number;
  limit: number;
}

export default function AdminUsersPage() {
  const { admin } = useAuth();

  const [users, setUsers] = React.useState<AdminProfile[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState<string | null>(null);

  const [searchQuery, setSearchQuery] = React.useState('');
  const [statusFilter, setStatusFilter] = React.useState<
    'ALL' | AccountStatusType
  >('ALL');

  const [showCreateModal, setShowCreateModal] = React.useState(false);
  const [newName, setNewName] = React.useState('');
  const [newEmail, setNewEmail] = React.useState('');
  const [newRole, setNewRole] = React.useState<AdminRoleType>('ADMIN');
  const [submitting, setSubmitting] = React.useState(false);

  const [tempSecretModal, setTempSecretModal] =
    React.useState<AdminTemporaryPasswordResponse | null>(null);
  const [copied, setCopied] = React.useState(false);

  const [confirmDeactivateUser, setConfirmDeactivateUser] =
    React.useState<AdminProfile | null>(null);

  const fetchUsers = React.useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await apiFetch<AdminListResponse>('/admin/users');
      setUsers(res.data?.items ?? []);
    } catch (err) {
      setError(
        err instanceof ApiClientError ? err.message : 'Failed to load admins',
      );
    } finally {
      setLoading(false);
    }
  }, []);

  React.useEffect(() => {
    if (admin?.role === 'SUPER_ADMIN') {
      void fetchUsers();
    }
  }, [admin?.role, fetchUsers]);

  if (admin?.role !== 'SUPER_ADMIN') {
    return null;
  }

  const filteredUsers = users.filter((u) => {
    const q = searchQuery.trim().toLowerCase();
    const matchesQuery =
      !q ||
      u.fullName.toLowerCase().includes(q) ||
      u.email.toLowerCase().includes(q);
    const matchesStatus = statusFilter === 'ALL' || u.status === statusFilter;
    return matchesQuery && matchesStatus;
  });

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    setError(null);
    try {
      const res = await apiFetch<AdminTemporaryPasswordResponse>(
        '/admin/users',
        {
          method: 'POST',
          body: JSON.stringify({
            fullName: newName.trim(),
            email: newEmail.trim(),
            role: newRole,
          }),
        },
      );
      setNewName('');
      setNewEmail('');
      setShowCreateModal(false);
      if (res.data) {
        setTempSecretModal(res.data);
      }
      await fetchUsers();
    } catch (err) {
      setError(
        err instanceof ApiClientError ? err.message : 'Failed to create admin',
      );
    } finally {
      setSubmitting(false);
    }
  }

  async function handleResetPassword(userId: string) {
    setError(null);
    try {
      const res = await apiFetch<AdminTemporaryPasswordResponse>(
        `/admin/users/${userId}/reset-password`,
        { method: 'POST' },
      );
      if (res.data) {
        setTempSecretModal(res.data);
      }
      await fetchUsers();
    } catch (err) {
      setError(
        err instanceof ApiClientError
          ? err.message
          : 'Failed to reset password',
      );
    }
  }

  async function applyStatusChange(
    user: AdminProfile,
    nextStatus: 'ACTIVE' | 'INACTIVE',
  ) {
    setError(null);
    try {
      await apiFetch(`/admin/users/${user.id}/status`, {
        method: 'PATCH',
        body: JSON.stringify({ status: nextStatus }),
      });
      setConfirmDeactivateUser(null);
      await fetchUsers();
    } catch (err) {
      setConfirmDeactivateUser(null);
      setError(
        err instanceof ApiClientError
          ? err.message
          : 'Failed to update status',
      );
    }
  }

  async function copyTempPassword() {
    if (!tempSecretModal) return;
    await navigator.clipboard.writeText(tempSecretModal.temporaryPassword);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Admin Management"
        description="Create administrator accounts, reset temporary passwords, and manage access."
        action={
          <button
            type="button"
            onClick={() => setShowCreateModal(true)}
            className="inline-flex h-10 items-center gap-2 rounded-lg bg-[#14532D] px-4 py-2 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-[#14532D]/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#14532D] focus-visible:ring-offset-2"
          >
            <Plus className="h-4 w-4" />
            <span>Create Admin</span>
          </button>
        }
      />

      {error && (
        <div
          role="alert"
          className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
        >
          {error}
        </div>
      )}

      {/* Search & Status Filter */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative flex-1 sm:max-w-xs">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search by name or email..."
            aria-label="Search administrators"
            className="w-full rounded-lg border border-slate-300 bg-white py-2 pl-9 pr-3 text-sm text-[#1F2937] focus:border-[#14532D] focus:outline-none focus:ring-2 focus:ring-[#14532D]/20"
          />
        </div>

        <select
          value={statusFilter}
          onChange={(e) =>
            setStatusFilter(e.target.value as 'ALL' | AccountStatusType)
          }
          aria-label="Filter by status"
          className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-[#1F2937] focus:border-[#14532D] focus:outline-none focus:ring-2 focus:ring-[#14532D]/20"
        >
          <option value="ALL">All Statuses</option>
          <option value="ACTIVE">Active</option>
          <option value="INACTIVE">Inactive</option>
          <option value="SUSPENDED">Suspended</option>
        </select>
      </div>

      {/* Create Admin Modal */}
      <Modal
        open={showCreateModal}
        onClose={() => setShowCreateModal(false)}
        title="New Administrator"
      >
        <form onSubmit={(e) => void handleCreate(e)} className="space-y-4">
          <div className="space-y-1.5">
            <label className="block text-sm font-medium text-[#1F2937]">
              Full Name
            </label>
            <input
              type="text"
              required
              placeholder="Jane Doe"
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-[#14532D] focus:outline-none focus:ring-2 focus:ring-[#14532D]/20"
            />
          </div>
          <div className="space-y-1.5">
            <label className="block text-sm font-medium text-[#1F2937]">
              Email Address
            </label>
            <input
              type="email"
              required
              placeholder="jane@akdm.com"
              value={newEmail}
              onChange={(e) => setNewEmail(e.target.value)}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-[#14532D] focus:outline-none focus:ring-2 focus:ring-[#14532D]/20"
            />
          </div>
          <div className="space-y-1.5">
            <label className="block text-sm font-medium text-[#1F2937]">
              Role
            </label>
            <select
              value={newRole}
              onChange={(e) => setNewRole(e.target.value as AdminRoleType)}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-[#14532D] focus:outline-none focus:ring-2 focus:ring-[#14532D]/20"
            >
              <option value="ADMIN">ADMIN</option>
              <option value="SUPER_ADMIN">SUPER_ADMIN</option>
            </select>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setShowCreateModal(false)}
              className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-[#1F2937] hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="rounded-lg bg-[#14532D] px-4 py-2 text-sm font-semibold text-white hover:bg-[#14532D]/90 disabled:opacity-50"
            >
              {submitting ? 'Creating...' : 'Create & Generate Password'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Temporary Password Modal (One-Time) */}
      <Modal
        open={Boolean(tempSecretModal)}
        onClose={() => setTempSecretModal(null)}
        title="Temporary Password (Shown Once)"
        borderClassName="border-amber-200"
      >
        {tempSecretModal && (
          <div>
            <p className="text-sm text-slate-600">
              Communicate this temporary password securely to{' '}
              <strong className="text-[#1F2937]">
                {tempSecretModal.admin.email}
              </strong>
              . It cannot be viewed again.
            </p>
            <div className="mt-4 flex items-center gap-2">
              <code className="flex-1 overflow-x-auto rounded-lg border border-slate-200 bg-[#F5F7EF] px-3 py-2 font-mono text-sm text-[#1F2937]">
                {tempSecretModal.temporaryPassword}
              </code>
              <button
                type="button"
                onClick={() => void copyTempPassword()}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-medium text-[#1F2937] hover:bg-slate-50"
              >
                <Copy className="h-4 w-4" />
                <span>{copied ? 'Copied' : 'Copy'}</span>
              </button>
            </div>
            <div className="mt-5 flex justify-end">
              <button
                type="button"
                onClick={() => setTempSecretModal(null)}
                className="rounded-lg bg-[#14532D] px-4 py-2 text-sm font-semibold text-white hover:bg-[#14532D]/90"
              >
                Done
              </button>
            </div>
          </div>
        )}
      </Modal>

      {/* Deactivate Confirmation Modal */}
      <Modal
        open={Boolean(confirmDeactivateUser)}
        onClose={() => setConfirmDeactivateUser(null)}
        title="Deactivate Administrator"
      >
        {confirmDeactivateUser && (
          <div>
            <p className="text-sm text-slate-600">
              Are you sure you want to deactivate{' '}
              <strong className="text-[#1F2937]">
                {confirmDeactivateUser.fullName}
              </strong>{' '}
              ({confirmDeactivateUser.email})? All active sessions will be
              revoked immediately.
            </p>
            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setConfirmDeactivateUser(null)}
                className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-[#1F2937] hover:bg-slate-50"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() =>
                  void applyStatusChange(confirmDeactivateUser, 'INACTIVE')
                }
                className="rounded-lg bg-red-600 px-4 py-2 text-sm font-semibold text-white hover:bg-red-700"
              >
                Deactivate
              </button>
            </div>
          </div>
        )}
      </Modal>

      {/* Admin Table */}
      <Card className="border-[#14532D]/10 bg-white shadow-xs">
        <CardContent className="overflow-x-auto p-0">
          {loading ? (
            <LoadingState message="Loading administrators..." />
          ) : filteredUsers.length === 0 ? (
            <EmptyState
              icon={<Users className="h-5 w-5" />}
              title="No matching administrators"
              description="Try adjusting your search query or status filter."
            />
          ) : (
            <table className="w-full min-w-[680px] text-left text-sm">
              <thead className="border-b border-slate-200 bg-[#F5F7EF] text-xs font-semibold uppercase tracking-wider text-slate-600">
                <tr>
                  <th className="px-4 py-3.5">Name</th>
                  <th className="px-4 py-3.5">Email</th>
                  <th className="px-4 py-3.5">Role</th>
                  <th className="px-4 py-3.5">Status</th>
                  <th className="px-4 py-3.5">Created</th>
                  <th className="px-4 py-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {filteredUsers.map((u) => (
                  <tr
                    key={u.id}
                    className="transition-colors hover:bg-[#F5F7EF]/50"
                  >
                    <td className="px-4 py-3.5 font-medium text-[#1F2937]">
                      {u.fullName}
                    </td>
                    <td className="px-4 py-3.5 text-slate-600">{u.email}</td>
                    <td className="px-4 py-3.5">
                      <RoleBadge role={u.role} />
                    </td>
                    <td className="px-4 py-3.5">
                      <StatusBadge status={u.status} />
                    </td>
                    <td className="px-4 py-3.5 text-slate-500">
                      {new Date(u.createdAt).toLocaleDateString()}
                    </td>
                    <td className="px-4 py-3.5 text-right">
                      <div className="inline-flex gap-2">
                        <button
                          type="button"
                          onClick={() => void handleResetPassword(u.id)}
                          className="inline-flex items-center gap-1.5 rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-medium text-[#1F2937] transition-colors hover:bg-slate-50"
                        >
                          <KeyRound className="h-3.5 w-3.5" />
                          <span>Reset</span>
                        </button>
                        {u.status === 'ACTIVE' ? (
                          <button
                            type="button"
                            onClick={() => setConfirmDeactivateUser(u)}
                            className="inline-flex items-center gap-1.5 rounded-md border border-red-200 bg-white px-2.5 py-1.5 text-xs font-medium text-red-700 transition-colors hover:bg-red-50"
                          >
                            <UserX className="h-3.5 w-3.5" />
                            <span>Deactivate</span>
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={() => void applyStatusChange(u, 'ACTIVE')}
                            className="inline-flex items-center gap-1.5 rounded-md border border-[#78A85A] bg-white px-2.5 py-1.5 text-xs font-medium text-[#14532D] transition-colors hover:bg-[#F5F7EF]"
                          >
                            <UserCheck className="h-3.5 w-3.5" />
                            <span>Activate</span>
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
