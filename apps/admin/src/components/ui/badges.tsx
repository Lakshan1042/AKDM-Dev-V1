import type { AccountStatusType, AdminRoleType } from '@akdm/shared-types';

export function RoleBadge({ role }: { role: AdminRoleType }) {
  const isSuper = role === 'SUPER_ADMIN';
  return (
    <span
      className={`inline-flex items-center rounded-md px-2 py-0.5 text-xs font-semibold tracking-wide ${
        isSuper
          ? 'bg-[#14532D] text-white'
          : 'bg-[#14532D]/10 text-[#14532D]'
      }`}
    >
      {role}
    </span>
  );
}

export function StatusBadge({ status }: { status: AccountStatusType }) {
  const styles: Record<AccountStatusType, string> = {
    ACTIVE: 'bg-[#78A85A]/20 text-[#14532D]',
    INACTIVE: 'bg-slate-200 text-slate-700',
    SUSPENDED: 'bg-red-100 text-red-800',
  };

  return (
    <span
      className={`inline-flex items-center rounded-md px-2 py-0.5 text-xs font-semibold ${styles[status]}`}
    >
      {status}
    </span>
  );
}
