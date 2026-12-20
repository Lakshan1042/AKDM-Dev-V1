import { Controller, Get } from '@nestjs/common';
import { ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';
import { checkDatabaseConnection } from '@akdm/database';
import type { HealthCheckResult } from '@akdm/shared-types';

@ApiTags('Health')
@Controller('health')
export class HealthController {
  @Get()
  @ApiOperation({ summary: 'Check API and database health' })
  @ApiResponse({ status: 200, description: 'Health check result' })
  async check(): Promise<HealthCheckResult> {
    const db = await checkDatabaseConnection();

    return {
      status: db.connected ? 'ok' : 'degraded',
      service: 'akdm-api',
      environment: process.env.NODE_ENV ?? 'development',
      timestamp: new Date().toISOString(),
      uptime: Math.floor(process.uptime()),
      database: {
        status: db.connected ? 'connected' : 'disconnected',
        ...(db.latencyMs !== undefined ? { latencyMs: db.latencyMs } : {}),
      },
    };
  }
}
