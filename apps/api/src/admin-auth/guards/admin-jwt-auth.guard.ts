import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { JwtService } from '@nestjs/jwt';
import { prisma } from '@akdm/database';
import type { AdminProfile } from '@akdm/shared-types';
import type { Request } from 'express';
import { ALLOW_MUST_CHANGE_PASSWORD_KEY } from '../decorators/allow-must-change-password.decorator';

export const ADMIN_ACCESS_COOKIE = 'akdm_admin_access';
export const ADMIN_REFRESH_COOKIE = 'akdm_admin_refresh';

interface AdminJwtPayload {
  sub: string;
  email: string;
  role: string;
  type: string;
}

@Injectable()
export class AdminJwtAuthGuard implements CanActivate {
  constructor(
    private readonly jwtService: JwtService,
    private readonly reflector: Reflector,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context
      .switchToHttp()
      .getRequest<Request & { admin?: AdminProfile }>();

    const token = this.extractToken(request);
    if (!token) {
      throw new UnauthorizedException('Authentication required');
    }

    let payload: AdminJwtPayload;
    try {
      payload = await this.jwtService.verifyAsync<AdminJwtPayload>(token, {
        secret:
          process.env.JWT_ADMIN_ACCESS_SECRET ?? 'dev-admin-access-secret',
      });
    } catch {
      throw new UnauthorizedException('Invalid or expired access token');
    }

    if (payload.type !== 'admin') {
      throw new UnauthorizedException('Invalid token type');
    }

    const admin = await prisma.adminUser.findUnique({
      where: { id: payload.sub },
    });

    if (!admin || admin.status !== 'ACTIVE') {
      throw new UnauthorizedException('Account is inactive or not found');
    }

    const allowMustChange = this.reflector.getAllAndOverride<boolean>(
      ALLOW_MUST_CHANGE_PASSWORD_KEY,
      [context.getHandler(), context.getClass()],
    );

    if (admin.mustChangePassword && !allowMustChange) {
      throw new ForbiddenException({
        message: 'Password change required before accessing this resource',
        error: 'PASSWORD_CHANGE_REQUIRED',
      });
    }

    request.admin = {
      id: admin.id,
      email: admin.email,
      fullName: admin.fullName,
      role: admin.role,
      status: admin.status,
      mustChangePassword: admin.mustChangePassword,
      lastLoginAt: admin.lastLoginAt ? admin.lastLoginAt.toISOString() : null,
      createdAt: admin.createdAt.toISOString(),
    };

    return true;
  }

  private extractToken(request: Request): string | undefined {
    const cookieToken = request.cookies?.[ADMIN_ACCESS_COOKIE] as
      | string
      | undefined;
    if (cookieToken) {
      return cookieToken;
    }

    const authHeader = request.headers.authorization;
    if (authHeader?.startsWith('Bearer ')) {
      return authHeader.slice(7);
    }

    return undefined;
  }
}
