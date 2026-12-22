import {
  BadRequestException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { prisma } from '@akdm/database';
import type { AdminLoginResponse, AdminProfile } from '@akdm/shared-types';
import * as argon2 from 'argon2';
import * as crypto from 'crypto';
import type { AdminLoginDto } from './dto/login.dto';
import type { ChangePasswordDto } from './dto/change-password.dto';

export interface RequestMeta {
  ipAddress?: string;
  userAgent?: string;
}

export interface TokenPair {
  accessToken: string;
  refreshToken: string;
}

const MAX_FAILED_ATTEMPTS = 5;
const LOCKOUT_MINUTES = 15;
const REFRESH_TTL_DAYS = 7;

@Injectable()
export class AdminAuthService {
  constructor(private readonly jwtService: JwtService) {}

  async login(
    dto: AdminLoginDto,
    meta: RequestMeta,
  ): Promise<{ result: AdminLoginResponse; tokens: TokenPair }> {
    const email = dto.email.trim().toLowerCase();
    const admin = await prisma.adminUser.findUnique({ where: { email } });

    if (!admin || admin.status !== 'ACTIVE') {
      await this.recordAudit({
        actorAdminUserId: null,
        targetAdminUserId: admin?.id ?? null,
        action: 'LOGIN_FAILED',
        meta,
        metadata: { reason: admin ? 'INACTIVE_ACCOUNT' : 'UNKNOWN_EMAIL' },
      });
      throw new UnauthorizedException('Invalid credentials');
    }

    if (admin.lockedUntil && admin.lockedUntil > new Date()) {
      await this.recordAudit({
        actorAdminUserId: null,
        targetAdminUserId: admin.id,
        action: 'LOGIN_FAILED',
        meta,
        metadata: { reason: 'ACCOUNT_LOCKED' },
      });
      throw new UnauthorizedException('Invalid credentials');
    }

    const passwordValid = await argon2.verify(admin.passwordHash, dto.password);
    if (!passwordValid) {
      const updated = await prisma.adminUser.update({
        where: { id: admin.id },
        data: { failedLoginAttempts: { increment: 1 } },
      });

      if (updated.failedLoginAttempts >= MAX_FAILED_ATTEMPTS) {
        await prisma.adminUser.update({
          where: { id: admin.id },
          data: {
            lockedUntil: new Date(Date.now() + LOCKOUT_MINUTES * 60 * 1000),
          },
        });
      }

      await this.recordAudit({
        actorAdminUserId: null,
        targetAdminUserId: admin.id,
        action: 'LOGIN_FAILED',
        meta,
        metadata: { reason: 'INVALID_PASSWORD' },
      });
      throw new UnauthorizedException('Invalid credentials');
    }

    if (
      admin.mustChangePassword &&
      admin.tempPasswordExpiresAt &&
      admin.tempPasswordExpiresAt <= new Date()
    ) {
      await this.recordAudit({
        actorAdminUserId: null,
        targetAdminUserId: admin.id,
        action: 'LOGIN_FAILED',
        meta,
        metadata: { reason: 'TEMP_PASSWORD_EXPIRED' },
      });
      throw new UnauthorizedException(
        'Temporary password has expired. Contact a Super Admin for a reset.',
      );
    }

    const familyId = crypto.randomUUID();
    const rawRefreshToken = crypto.randomBytes(48).toString('hex');
    const refreshTokenHash = this.hashToken(rawRefreshToken);
    const expiresAt = new Date(
      Date.now() + REFRESH_TTL_DAYS * 24 * 60 * 60 * 1000,
    );

    const updatedAdmin = await prisma.$transaction(async (tx) => {
      const saved = await tx.adminUser.update({
        where: { id: admin.id },
        data: {
          failedLoginAttempts: 0,
          lockedUntil: null,
          lastLoginAt: new Date(),
        },
      });

      await tx.adminSession.create({
        data: {
          familyId,
          adminUserId: admin.id,
          refreshTokenHash,
          ipAddress: meta.ipAddress,
          userAgent: meta.userAgent,
          expiresAt,
        },
      });

      await tx.adminAuditLog.create({
        data: {
          actorAdminUserId: admin.id,
          targetAdminUserId: admin.id,
          action: 'LOGIN_SUCCESS',
          ipAddress: meta.ipAddress,
          userAgent: meta.userAgent,
        },
      });

      return saved;
    });

    const accessToken = await this.signAccessToken(updatedAdmin);

    return {
      result: {
        admin: this.toProfile(updatedAdmin),
        mustChangePassword: updatedAdmin.mustChangePassword,
      },
      tokens: { accessToken, refreshToken: rawRefreshToken },
    };
  }

  async refresh(
    rawRefreshToken: string | undefined,
    meta: RequestMeta,
  ): Promise<TokenPair> {
    if (!rawRefreshToken) {
      throw new UnauthorizedException('Refresh token is required');
    }

    const tokenHash = this.hashToken(rawRefreshToken);
    const session = await prisma.adminSession.findUnique({
      where: { refreshTokenHash: tokenHash },
      include: { adminUser: true },
    });

    if (!session) {
      throw new UnauthorizedException('Invalid refresh token');
    }

    if (session.revokedAt !== null) {
      await prisma.$transaction(async (tx) => {
        await tx.adminSession.updateMany({
          where: { familyId: session.familyId, revokedAt: null },
          data: {
            revokedAt: new Date(),
            revokedReason: 'TOKEN_REUSE_DETECTED',
          },
        });

        await tx.adminAuditLog.create({
          data: {
            actorAdminUserId: session.adminUserId,
            targetAdminUserId: session.adminUserId,
            action: 'TOKEN_REUSE_DETECTED',
            ipAddress: meta.ipAddress,
            userAgent: meta.userAgent,
            metadata: { familyId: session.familyId },
          },
        });
      });

      throw new UnauthorizedException('Refresh token reuse detected');
    }

    if (session.expiresAt <= new Date() || session.adminUser.status !== 'ACTIVE') {
      throw new UnauthorizedException('Session expired or account inactive');
    }

    const newRawRefreshToken = crypto.randomBytes(48).toString('hex');
    const newRefreshTokenHash = this.hashToken(newRawRefreshToken);
    const expiresAt = new Date(
      Date.now() + REFRESH_TTL_DAYS * 24 * 60 * 60 * 1000,
    );

    await prisma.$transaction(async (tx) => {
      const revoked = await tx.adminSession.updateMany({
        where: { id: session.id, revokedAt: null },
        data: {
          revokedAt: new Date(),
          revokedReason: 'ROTATED',
        },
      });

      if (revoked.count === 0) {
        throw new UnauthorizedException('Concurrent refresh conflict');
      }

      await tx.adminSession.create({
        data: {
          familyId: session.familyId,
          adminUserId: session.adminUserId,
          refreshTokenHash: newRefreshTokenHash,
          ipAddress: meta.ipAddress,
          userAgent: meta.userAgent,
          expiresAt,
        },
      });
    });

    const accessToken = await this.signAccessToken(session.adminUser);
    return { accessToken, refreshToken: newRawRefreshToken };
  }

  async logout(
    rawRefreshToken: string | undefined,
    adminId: string,
    meta: RequestMeta,
  ): Promise<void> {
    if (rawRefreshToken) {
      const tokenHash = this.hashToken(rawRefreshToken);
      await prisma.adminSession.updateMany({
        where: { refreshTokenHash: tokenHash, revokedAt: null },
        data: {
          revokedAt: new Date(),
          revokedReason: 'LOGOUT',
        },
      });
    }

    await this.recordAudit({
      actorAdminUserId: adminId,
      targetAdminUserId: adminId,
      action: 'LOGOUT',
      meta,
    });
  }

  async changePassword(
    adminId: string,
    dto: ChangePasswordDto,
    rawRefreshToken: string | undefined,
    meta: RequestMeta,
  ): Promise<void> {
    const admin = await prisma.adminUser.findUnique({ where: { id: adminId } });
    if (!admin || admin.status !== 'ACTIVE') {
      throw new UnauthorizedException('Account not found or inactive');
    }

    const currentValid = await argon2.verify(
      admin.passwordHash,
      dto.currentPassword,
    );
    if (!currentValid) {
      throw new UnauthorizedException('Current password is incorrect');
    }

    const isSameAsCurrent = await argon2.verify(
      admin.passwordHash,
      dto.newPassword,
    );
    if (isSameAsCurrent) {
      throw new BadRequestException(
        'New password must not match your current or temporary password',
      );
    }

    const newHash = await argon2.hash(dto.newPassword, {
      type: argon2.argon2id,
    });
    const currentHash = rawRefreshToken
      ? this.hashToken(rawRefreshToken)
      : undefined;

    await prisma.$transaction(async (tx) => {
      await tx.adminUser.update({
        where: { id: admin.id },
        data: {
          passwordHash: newHash,
          mustChangePassword: false,
          tempPasswordExpiresAt: null,
        },
      });

      await tx.adminSession.updateMany({
        where: {
          adminUserId: admin.id,
          revokedAt: null,
          ...(currentHash ? { refreshTokenHash: { not: currentHash } } : {}),
        },
        data: {
          revokedAt: new Date(),
          revokedReason: 'PASSWORD_CHANGED',
        },
      });

      await tx.adminAuditLog.create({
        data: {
          actorAdminUserId: admin.id,
          targetAdminUserId: admin.id,
          action: 'PASSWORD_CHANGED',
          ipAddress: meta.ipAddress,
          userAgent: meta.userAgent,
        },
      });
    });
  }

  private async signAccessToken(admin: {
    id: string;
    email: string;
    role: string;
  }): Promise<string> {
    return this.jwtService.signAsync(
      {
        sub: admin.id,
        email: admin.email,
        role: admin.role,
        type: 'admin',
      },
      {
        secret:
          process.env.JWT_ADMIN_ACCESS_SECRET ?? 'dev-admin-access-secret',
        expiresIn: '15m',
      },
    );
  }

  private hashToken(token: string): string {
    return crypto.createHash('sha256').update(token).digest('hex');
  }

  private toProfile(admin: {
    id: string;
    email: string;
    fullName: string;
    role: 'SUPER_ADMIN' | 'ADMIN';
    status: 'ACTIVE' | 'INACTIVE' | 'SUSPENDED';
    mustChangePassword: boolean;
    lastLoginAt: Date | null;
    createdAt: Date;
  }): AdminProfile {
    return {
      id: admin.id,
      email: admin.email,
      fullName: admin.fullName,
      role: admin.role,
      status: admin.status,
      mustChangePassword: admin.mustChangePassword,
      lastLoginAt: admin.lastLoginAt ? admin.lastLoginAt.toISOString() : null,
      createdAt: admin.createdAt.toISOString(),
    };
  }

  private async recordAudit(params: {
    actorAdminUserId: string | null;
    targetAdminUserId: string | null;
    action: string;
    meta: RequestMeta;
    metadata?: Record<string, unknown>;
  }): Promise<void> {
    await prisma.adminAuditLog.create({
      data: {
        actorAdminUserId: params.actorAdminUserId,
        targetAdminUserId: params.targetAdminUserId,
        action: params.action,
        ipAddress: params.meta.ipAddress,
        userAgent: params.meta.userAgent,
        metadata: params.metadata as object | undefined,
      },
    });
  }
}
