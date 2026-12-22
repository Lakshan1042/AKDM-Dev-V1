import { createParamDecorator, ExecutionContext } from '@nestjs/common';
import type { AdminProfile } from '@akdm/shared-types';

export const CurrentAdmin = createParamDecorator(
  (_data: unknown, ctx: ExecutionContext): AdminProfile => {
    const request = ctx.switchToHttp().getRequest<{ admin: AdminProfile }>();
    return request.admin;
  },
);
