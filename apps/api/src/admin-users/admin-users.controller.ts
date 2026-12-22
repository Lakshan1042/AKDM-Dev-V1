import {
  Body,
  Controller,
  Get,
  Header,
  Param,
  Patch,
  Post,
  Query,
  Req,
  UseGuards,
} from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import type { AdminProfile } from '@akdm/shared-types';
import type { Request } from 'express';
import { CurrentAdmin } from '../admin-auth/decorators/current-admin.decorator';
import { Roles } from '../admin-auth/decorators/roles.decorator';
import { AdminJwtAuthGuard } from '../admin-auth/guards/admin-jwt-auth.guard';
import { RolesGuard } from '../admin-auth/guards/roles.guard';
import { AdminUsersService } from './admin-users.service';
import { CreateAdminDto } from './dto/create-admin.dto';
import { UpdateAdminStatusDto } from './dto/update-admin-status.dto';
import { UpdateAdminDto } from './dto/update-admin.dto';

@ApiTags('Admin Users')
@Controller('admin/users')
@UseGuards(AdminJwtAuthGuard, RolesGuard)
@Roles('SUPER_ADMIN')
export class AdminUsersController {
  constructor(private readonly adminUsersService: AdminUsersService) {}

  @Get()
  @ApiOperation({ summary: 'List admin accounts (SUPER_ADMIN only)' })
  list(@Query('page') page?: string, @Query('limit') limit?: string) {
    return this.adminUsersService.list(
      page ? Number(page) : 1,
      limit ? Number(limit) : 20,
    );
  }

  @Post()
  @Header('Cache-Control', 'no-store')
  @ApiOperation({ summary: 'Create admin account with temporary password' })
  create(
    @Body() dto: CreateAdminDto,
    @CurrentAdmin() actor: AdminProfile,
    @Req() req: Request,
  ) {
    return this.adminUsersService.create(dto, actor.id, {
      ipAddress: req.ip,
      userAgent: req.headers['user-agent'],
    });
  }

  @Patch(':id')
  @ApiOperation({ summary: 'Update admin account details (SUPER_ADMIN only)' })
  update(
    @Param('id') id: string,
    @Body() dto: UpdateAdminDto,
    @CurrentAdmin() actor: AdminProfile,
    @Req() req: Request,
  ) {
    return this.adminUsersService.update(id, dto, actor.id, {
      ipAddress: req.ip,
      userAgent: req.headers['user-agent'],
    });
  }

  @Post(':id/reset-password')
  @Header('Cache-Control', 'no-store')
  @ApiOperation({ summary: 'Reset admin password and return temporary password' })
  resetPassword(
    @Param('id') id: string,
    @CurrentAdmin() actor: AdminProfile,
    @Req() req: Request,
  ) {
    return this.adminUsersService.resetPassword(id, actor.id, {
      ipAddress: req.ip,
      userAgent: req.headers['user-agent'],
    });
  }

  @Patch(':id/status')
  @ApiOperation({ summary: 'Activate or deactivate admin account' })
  updateStatus(
    @Param('id') id: string,
    @Body() dto: UpdateAdminStatusDto,
    @CurrentAdmin() actor: AdminProfile,
    @Req() req: Request,
  ) {
    return this.adminUsersService.updateStatus(id, dto, actor.id, {
      ipAddress: req.ip,
      userAgent: req.headers['user-agent'],
    });
  }
}
