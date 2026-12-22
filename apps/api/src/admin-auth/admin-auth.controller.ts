import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Post,
  Req,
  Res,
  UseGuards,
} from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import type { AdminProfile } from '@akdm/shared-types';
import type { Request, Response } from 'express';
import { AdminAuthService } from './admin-auth.service';
import { AllowMustChangePassword } from './decorators/allow-must-change-password.decorator';
import { CurrentAdmin } from './decorators/current-admin.decorator';
import { ChangePasswordDto } from './dto/change-password.dto';
import { AdminLoginDto } from './dto/login.dto';
import {
  ADMIN_ACCESS_COOKIE,
  ADMIN_REFRESH_COOKIE,
  AdminJwtAuthGuard,
} from './guards/admin-jwt-auth.guard';

@ApiTags('Admin Auth')
@Controller('admin/auth')
export class AdminAuthController {
  constructor(private readonly adminAuthService: AdminAuthService) {}

  @Post('login')
  @HttpCode(HttpStatus.OK)
  @Throttle({ default: { limit: 10, ttl: 60000 } })
  @ApiOperation({ summary: 'Admin login' })
  async login(
    @Body() dto: AdminLoginDto,
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response,
  ) {
    const { result, tokens } = await this.adminAuthService.login(dto, {
      ipAddress: req.ip,
      userAgent: req.headers['user-agent'],
    });

    this.setAuthCookies(res, tokens.accessToken, tokens.refreshToken);
    return result;
  }

  @Post('refresh')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Rotate refresh token and issue new access token' })
  async refresh(
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response,
  ) {
    const refreshToken = req.cookies?.[ADMIN_REFRESH_COOKIE] as
      | string
      | undefined;

    const tokens = await this.adminAuthService.refresh(refreshToken, {
      ipAddress: req.ip,
      userAgent: req.headers['user-agent'],
    });

    this.setAuthCookies(res, tokens.accessToken, tokens.refreshToken);
    return { refreshed: true };
  }

  @Post('logout')
  @HttpCode(HttpStatus.OK)
  @UseGuards(AdminJwtAuthGuard)
  @AllowMustChangePassword()
  @ApiOperation({ summary: 'Logout and revoke current admin session' })
  async logout(
    @CurrentAdmin() admin: AdminProfile,
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response,
  ) {
    const refreshToken = req.cookies?.[ADMIN_REFRESH_COOKIE] as
      | string
      | undefined;

    await this.adminAuthService.logout(refreshToken, admin.id, {
      ipAddress: req.ip,
      userAgent: req.headers['user-agent'],
    });

    this.clearAuthCookies(res);
    return { loggedOut: true };
  }

  @Get('me')
  @UseGuards(AdminJwtAuthGuard)
  @AllowMustChangePassword()
  @ApiOperation({ summary: 'Get current authenticated admin profile' })
  me(@CurrentAdmin() admin: AdminProfile): AdminProfile {
    return admin;
  }

  @Post('change-password')
  @HttpCode(HttpStatus.OK)
  @UseGuards(AdminJwtAuthGuard)
  @AllowMustChangePassword()
  @ApiOperation({ summary: 'Change current admin password' })
  async changePassword(
    @CurrentAdmin() admin: AdminProfile,
    @Body() dto: ChangePasswordDto,
    @Req() req: Request,
  ) {
    const refreshToken = req.cookies?.[ADMIN_REFRESH_COOKIE] as
      | string
      | undefined;

    await this.adminAuthService.changePassword(admin.id, dto, refreshToken, {
      ipAddress: req.ip,
      userAgent: req.headers['user-agent'],
    });

    return { passwordChanged: true };
  }

  private setAuthCookies(
    res: Response,
    accessToken: string,
    refreshToken: string,
  ): void {
    const isProd = process.env.NODE_ENV === 'production';

    res.cookie(ADMIN_ACCESS_COOKIE, accessToken, {
      httpOnly: true,
      secure: isProd,
      sameSite: 'lax',
      path: '/api/admin',
      maxAge: 15 * 60 * 1000,
    });

    res.cookie(ADMIN_REFRESH_COOKIE, refreshToken, {
      httpOnly: true,
      secure: isProd,
      sameSite: 'lax',
      path: '/api/admin/auth/refresh',
      maxAge: 7 * 24 * 60 * 60 * 1000,
    });
  }

  private clearAuthCookies(res: Response): void {
    const isProd = process.env.NODE_ENV === 'production';

    res.clearCookie(ADMIN_ACCESS_COOKIE, {
      httpOnly: true,
      secure: isProd,
      sameSite: 'lax',
      path: '/api/admin',
    });

    res.clearCookie(ADMIN_REFRESH_COOKIE, {
      httpOnly: true,
      secure: isProd,
      sameSite: 'lax',
      path: '/api/admin/auth/refresh',
    });
  }
}
