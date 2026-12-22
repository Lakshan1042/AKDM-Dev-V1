import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { prisma } from '@akdm/database';
import type {
  AdminProfile,
  AdminTemporaryPasswordResponse,
} from '@akdm/shared-types';
import * as argon2 from 'argon2';
import * as crypto from 'crypto';
import type { RequestMeta } from '../admin-auth/admin-auth.service';
import type { CreateAdminDto } from './dto/create-admin.dto';
import type { UpdateAdminStatusDto } from './dto/update-admin-status.dto';
import type { UpdateAdminDto } from './dto/update-admin.dto';

const TEMP_PASSWORD_TTL_HOURS = 24;

@Injectable()
export class AdminUsersService {
  async list(page = 1, limit = 20): Promise<{
    items: AdminProfile[];
    total: number;
    page: number;
    limit: number;
  }> {
    const skip = (page - 1) * limit;
    const [users, total] = await Promise.all([
      prisma.adminUser.findMany({
        skip,
        take: limit,
        orderBy: { createdAt: 'desc' },
      }),
      prisma.adminUser.count(),
    ]);

    return {
      items: users.map((u) => this.toProfile(u)),
      total,
      page,
      limit,
    };
  }

  async create(
    dto: CreateAdminDto,
    actorId: string,
    meta: RequestMeta,
  ): Promise<AdminTemporaryPasswordResponse> {
    const email = dto.email.trim().toLowerCase();
    const existing = await prisma.adminUser.findUnique({ where: { email } });
    if (existing) {
      throw new ConflictException('An admin with this email already exists');
    }

    const temporaryPassword = this.generateTemporaryPassword();
    const passwordHash = await argon2.hash(temporaryPassword, {
      type: argon2.argon2id,
    });
    const expiresAt = new Date(
      Date.now() + TEMP_PASSWORD_TTL_HOURS * 60 * 60 * 1000,
    );

    const created = await prisma.$transaction(async (tx) => {
      const user = await tx.adminUser.create({
        data: {
          email,
          fullName: dto.fullName.trim(),
          role: dto.role,
          status: 'ACTIVE',
          passwordHash,
          mustChangePassword: true,
          tempPasswordExpiresAt: expiresAt,
          createdById: actorId,
        },
      });

      await tx.adminAuditLog.create({
        data: {
          actorAdminUserId: actorId,
          targetAdminUserId: user.id,
          action: 'ADMIN_CREATED',
          ipAddress: meta.ipAddress,
          userAgent: meta.userAgent,
          metadata: { role: user.role },
        },
      });

      return user;
    });

    return {
      admin: this.toProfile(created),
      temporaryPassword,
      expiresAt: expiresAt.toISOString(),
    };
  }

  async update(
    id: string,
    dto: UpdateAdminDto,
    actorId: string,
    meta: RequestMeta,
  ): Promise<AdminProfile> {
    const target = await prisma.adminUser.findUnique({ where: { id } });
    if (!target) {
      throw new NotFoundException('Admin user not found');
    }

    if (
      target.role === 'SUPER_ADMIN' &&
      dto.role &&
      dto.role !== 'SUPER_ADMIN' &&
      target.status === 'ACTIVE'
    ) {
      const activeSuperAdmins = await prisma.adminUser.count({
        where: { role: 'SUPER_ADMIN', status: 'ACTIVE' },
      });
      if (activeSuperAdmins <= 1) {
        throw new BadRequestException(
          'Cannot demote the last active Super Admin',
        );
      }
    }

    const updated = await prisma.$transaction(async (tx) => {
      const user = await tx.adminUser.update({
        where: { id },
        data: {
          ...(dto.fullName !== undefined
            ? { fullName: dto.fullName.trim() }
            : {}),
          ...(dto.role !== undefined ? { role: dto.role } : {}),
        },
      });

      await tx.adminAuditLog.create({
        data: {
          actorAdminUserId: actorId,
          targetAdminUserId: user.id,
          action: 'ADMIN_UPDATED',
          ipAddress: meta.ipAddress,
          userAgent: meta.userAgent,
          metadata: {
            ...(dto.role !== undefined ? { role: dto.role } : {}),
          },
        },
      });

      return user;
    });

    return this.toProfile(updated);
  }

  async resetPassword(
    id: string,
    actorId: string,
    meta: RequestMeta,
  ): Promise<AdminTemporaryPasswordResponse> {
    const target = await prisma.adminUser.findUnique({ where: { id } });
    if (!target) {
      throw new NotFoundException('Admin user not found');
    }

    const temporaryPassword = this.generateTemporaryPassword();
    const passwordHash = await argon2.hash(temporaryPassword, {
      type: argon2.argon2id,
    });
    const expiresAt = new Date(
      Date.now() + TEMP_PASSWORD_TTL_HOURS * 60 * 60 * 1000,
    );

    const updated = await prisma.$transaction(async (tx) => {
      const user = await tx.adminUser.update({
        where: { id },
        data: {
          passwordHash,
          mustChangePassword: true,
          tempPasswordExpiresAt: expiresAt,
          failedLoginAttempts: 0,
          lockedUntil: null,
        },
      });

      await tx.adminSession.updateMany({
        where: { adminUserId: id, revokedAt: null },
        data: {
          revokedAt: new Date(),
          revokedReason: 'ADMIN_PASSWORD_RESET',
        },
      });

      await tx.adminAuditLog.create({
        data: {
          actorAdminUserId: actorId,
          targetAdminUserId: id,
          action: 'ADMIN_PASSWORD_RESET',
          ipAddress: meta.ipAddress,
          userAgent: meta.userAgent,
          metadata: { expiresAt: expiresAt.toISOString() },
        },
      });

      return user;
    });

    return {
      admin: this.toProfile(updated),
      temporaryPassword,
      expiresAt: expiresAt.toISOString(),
    };
  }

  async updateStatus(
    id: string,
    dto: UpdateAdminStatusDto,
    actorId: string,
    meta: RequestMeta,
  ): Promise<AdminProfile> {
    const target = await prisma.adminUser.findUnique({ where: { id } });
    if (!target) {
      throw new NotFoundException('Admin user not found');
    }

    if (
      target.role === 'SUPER_ADMIN' &&
      target.status === 'ACTIVE' &&
      dto.status !== 'ACTIVE'
    ) {
      const activeSuperAdmins = await prisma.adminUser.count({
        where: { role: 'SUPER_ADMIN', status: 'ACTIVE' },
      });
      if (activeSuperAdmins <= 1) {
        throw new BadRequestException(
          'Cannot deactivate the last active Super Admin',
        );
      }
    }

    const updated = await prisma.$transaction(async (tx) => {
      const user = await tx.adminUser.update({
        where: { id },
        data: { status: dto.status },
      });

      if (dto.status !== 'ACTIVE') {
        await tx.adminSession.updateMany({
          where: { adminUserId: id, revokedAt: null },
          data: {
            revokedAt: new Date(),
            revokedReason: 'ACCOUNT_DEACTIVATED',
          },
        });
      }

      await tx.adminAuditLog.create({
        data: {
          actorAdminUserId: actorId,
          targetAdminUserId: id,
          action:
            dto.status === 'ACTIVE' ? 'ADMIN_ACTIVATED' : 'ADMIN_DEACTIVATED',
          ipAddress: meta.ipAddress,
          userAgent: meta.userAgent,
          metadata: { status: dto.status },
        },
      });

      return user;
    });

    return this.toProfile(updated);
  }

  private generateTemporaryPassword(): string {
    return crypto.randomBytes(12).toString('base64url');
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
}
