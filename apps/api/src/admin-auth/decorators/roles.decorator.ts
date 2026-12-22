import { SetMetadata } from '@nestjs/common';
import type { AdminRoleType } from '@akdm/shared-types';

export const ROLES_KEY = 'admin_roles';
export const Roles = (...roles: AdminRoleType[]) => SetMetadata(ROLES_KEY, roles);
