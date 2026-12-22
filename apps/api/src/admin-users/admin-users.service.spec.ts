import { BadRequestException } from '@nestjs/common';
import { prisma } from '@akdm/database';
import { AdminUsersService } from './admin-users.service';

jest.mock('@akdm/database', () => ({
  prisma: {
    adminUser: {
      findUnique: jest.fn(),
      findMany: jest.fn(),
      count: jest.fn(),
      create: jest.fn(),
      update: jest.fn(),
    },
    adminSession: {
      updateMany: jest.fn(),
    },
    adminAuditLog: {
      create: jest.fn(),
    },
    $transaction: jest.fn(),
  },
}));

describe('AdminUsersService', () => {
  let service: AdminUsersService;

  beforeEach(() => {
    jest.clearAllMocks();
    service = new AdminUsersService();
  });

  it('creates an admin with temporary password and mustChangePassword=true', async () => {
    (prisma.adminUser.findUnique as jest.Mock).mockResolvedValue(null);
    const createdUser = {
      id: 'admin-2',
      email: 'new@akdm.com',
      fullName: 'New Admin',
      role: 'ADMIN' as const,
      status: 'ACTIVE' as const,
      mustChangePassword: true,
      lastLoginAt: null,
      createdAt: new Date(),
    };

    const auditCreateMock = jest.fn().mockResolvedValue({});
    (prisma.$transaction as jest.Mock).mockImplementation(async (cb) =>
      cb({
        adminUser: { create: jest.fn().mockResolvedValue(createdUser) },
        adminAuditLog: { create: auditCreateMock },
      }),
    );

    const res = await service.create(
      { email: 'new@akdm.com', fullName: 'New Admin', role: 'ADMIN' },
      'super-1',
      {},
    );

    expect(res.admin.mustChangePassword).toBe(true);
    expect(res.temporaryPassword).toBeDefined();
    expect(auditCreateMock).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          actorAdminUserId: 'super-1',
          targetAdminUserId: 'admin-2',
          action: 'ADMIN_CREATED',
        }),
      }),
    );
  });

  it('prevents deactivation of the last active SUPER_ADMIN', async () => {
    (prisma.adminUser.findUnique as jest.Mock).mockResolvedValue({
      id: 'super-1',
      role: 'SUPER_ADMIN',
      status: 'ACTIVE',
    });
    (prisma.adminUser.count as jest.Mock).mockResolvedValue(1);

    await expect(
      service.updateStatus('super-1', { status: 'INACTIVE' }, 'super-1', {}),
    ).rejects.toThrow(BadRequestException);
  });

  it('revokes all active sessions when resetting an admin password', async () => {
    (prisma.adminUser.findUnique as jest.Mock).mockResolvedValue({
      id: 'admin-2',
      email: 'new@akdm.com',
      fullName: 'New Admin',
      role: 'ADMIN',
      status: 'ACTIVE',
      mustChangePassword: false,
      lastLoginAt: null,
      createdAt: new Date(),
    });

    const sessionUpdateManyMock = jest.fn().mockResolvedValue({ count: 3 });
    (prisma.$transaction as jest.Mock).mockImplementation(async (cb) =>
      cb({
        adminUser: {
          update: jest.fn().mockResolvedValue({
            id: 'admin-2',
            email: 'new@akdm.com',
            fullName: 'New Admin',
            role: 'ADMIN',
            status: 'ACTIVE',
            mustChangePassword: true,
            lastLoginAt: null,
            createdAt: new Date(),
          }),
        },
        adminSession: { updateMany: sessionUpdateManyMock },
        adminAuditLog: { create: jest.fn().mockResolvedValue({}) },
      }),
    );

    const res = await service.resetPassword('admin-2', 'super-1', {});
    expect(res.admin.mustChangePassword).toBe(true);
    expect(res.temporaryPassword).toBeDefined();
    expect(sessionUpdateManyMock).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { adminUserId: 'admin-2', revokedAt: null },
      }),
    );
  });
});
