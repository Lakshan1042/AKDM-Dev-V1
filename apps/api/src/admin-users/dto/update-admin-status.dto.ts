import { ApiProperty } from '@nestjs/swagger';
import { IsEnum } from 'class-validator';
import { AccountStatus } from '@akdm/database';

export class UpdateAdminStatusDto {
  @ApiProperty({ enum: AccountStatus, example: AccountStatus.INACTIVE })
  @IsEnum(AccountStatus)
  status!: AccountStatus;
}
