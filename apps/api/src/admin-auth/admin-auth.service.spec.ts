import { BadRequestException, UnauthorizedException } from '@nestjs/common';
import * as argon2 from 'argon2';
import { prisma } from '@akdm/database';
import { AdminAuthService } from './admin-auth.service';

jest.mock('@nestjs/jwt', () => ({
  JwtService: jest.fn().mockImplementation(() => ({
    signAsync: jest.fn().mockResolvedValue('mock-jwt-token'),
  })),
}));

import { JwtService } from '@nestjs/jwt';

jest.mock('@akdm/database', () => ({
  prisma: {
    adminUser: {
      findUnique: jest.fn(),
      update: jest.fn(),
    },
    adminSession: {
      findUnique: jest.fn(),
      create: jest.fn(),
      updateMany: jest.fn(),
    },
    adminAuditLog: {
      create: jest.fn(),
    },
    $transaction: jest.fn(),
  },
}));

describe('AdminAuthService', () => {
  let service: AdminAuthService;
  let jwtService: JwtService;

  const baseAdmin = {
    id: 'admin-1',
    email: 'admin@akdm.com',
    fullName: 'Test Admin',
    role: 'ADMIN' as const,
    status: 'ACTIVE' as const,
    passwordHash: '',
    mustChangePassword: false,
    tempPasswordExpiresAt: null,
    lastLoginAt: null,
    failedLoginAttempts: 0,
    lockedUntil: null,
    createdById: null,
    createdAt: new Date(),
    updatedAt: new Date(),
  };

  beforeEach(async () => {
    jest.clearAllMocks();
    jwtService = new JwtService({ secret: 'test-secret' });
    service = new AdminAuthService(jwtService);
    baseAdmin.passwordHash = await argon2.hash('CorrectPassword123!', {
      type: argon2.argon2id,
    });
  });

  it('logs in successfully with valid credentials', async () => {
    (prisma.adminUser.findUnique as jest.Mock).mockResolvedValue(baseAdmin);
    (prisma.$transaction as jest.Mock).mockImplementation(async (cb) =>
      cb({
        adminUser: { update: jest.fn().mockResolvedValue(baseAdmin) },
        adminSession: { create: jest.fn().mockResolvedValue({}) },
        adminAuditLog: { create: jest.fn().mockResolvedValue({}) },
      }),
    );

    const res = await service.login(
      { email: 'admin@akdm.com', password: 'CorrectPassword123!' },
      { ipAddress: '127.0.0.1' },
    );

    expect(res.result.admin.email).toBe('admin@akdm.com');
    expect(res.tokens.accessToken).toBeDefined();
    expect(res.tokens.refreshToken).toBeDefined();
  });

  it('rejects invalid password and increments failedLoginAttempts', async () => {
    (prisma.adminUser.findUnique as jest.Mock).mockResolvedValue(baseAdmin);
    (prisma.adminUser.update as jest.Mock).mockResolvedValue({
      ...baseAdmin,
      failedLoginAttempts: 1,
    });
    (prisma.adminAuditLog.create as jest.Mock).mockResolvedValue({});

    await expect(
      service.login(
        { email: 'admin@akdm.com', password: 'WrongPassword!' },
        {},
      ),
    ).rejects.toThrow(UnauthorizedException);

    expect(prisma.adminUser.update).toHaveBeenCalled();
  });

  it('rejects expired temporary password', async () => {
    const expiredAdmin = {
      ...baseAdmin,
      mustChangePassword: true,
      tempPasswordExpiresAt: new Date(Date.now() - 60_000),
    };
    (prisma.adminUser.findUnique as jest.Mock).mockResolvedValue(expiredAdmin);
    (prisma.adminAuditLog.create as jest.Mock).mockResolvedValue({});

    await expect(
      service.login(
        { email: 'admin@akdm.com', password: 'CorrectPassword123!' },
        {},
      ),
    ).rejects.toThrow(UnauthorizedException);
  });

  it('rejects reusing current/temporary password on changePassword', async () => {
    (prisma.adminUser.findUnique as jest.Mock).mockResolvedValue(baseAdmin);

    await expect(
      service.changePassword(
        'admin-1',
        {
          currentPassword: 'CorrectPassword123!',
          newPassword: 'CorrectPassword123!',
        },
        undefined,
        {},
      ),
    ).rejects.toThrow(BadRequestException);
  });

  it('detects refresh token reuse and revokes entire family', async () => {
    (prisma.adminSession.findUnique as jest.Mock).mockResolvedValue({
      id: 'sess-1',
      familyId: 'fam-1',
      adminUserId: 'admin-1',
      revokedAt: new Date(),
      expiresAt: new Date(Date.now() + 60_000),
      adminUser: baseAdmin,
    });

    const updateManyMock = jest.fn().mockResolvedValue({ count: 2 });
    const auditCreateMock = jest.fn().mockResolvedValue({});
    (prisma.$transaction as jest.Mock).mockImplementation(async (cb) =>
      cb({
        adminSession: { updateMany: updateManyMock },
        adminAuditLog: { create: auditCreateMock },
      }),
    );

    await expect(service.refresh('some-token', {})).rejects.toThrow(
      UnauthorizedException,
    );
    expect(updateManyMock).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { familyId: 'fam-1', revokedAt: null },
      }),
    );
    expect(auditCreateMock).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({ action: 'TOKEN_REUSE_DETECTED' }),
      }),
    );
  });

  it('handles concurrent refresh conflict atomically', async () => {
    (prisma.adminSession.findUnique as jest.Mock).mockResolvedValue({
      id: 'sess-1',
      familyId: 'fam-1',
      adminUserId: 'admin-1',
      revokedAt: null,
      expiresAt: new Date(Date.now() + 60_000),
      adminUser: baseAdmin,
    });

    (prisma.$transaction as jest.Mock).mockImplementation(async (cb) =>
      cb({
        adminSession: {
          updateMany: jest.fn().mockResolvedValue({ count: 0 }),
          create: jest.fn(),
        },
      }),
    );

    await expect(service.refresh('valid-token', {})).rejects.toThrow(
      UnauthorizedException,
    );
  });
});
