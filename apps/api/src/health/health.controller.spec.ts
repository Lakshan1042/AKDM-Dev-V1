import { Test, TestingModule } from '@nestjs/testing';
import { HealthController } from './health.controller';
import * as database from '@akdm/database';

jest.mock('@akdm/database', () => ({
  checkDatabaseConnection: jest.fn(),
}));

describe('HealthController', () => {
  let controller: HealthController;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [HealthController],
    }).compile();

    controller = module.get<HealthController>(HealthController);
  });

  it('returns ok when database is connected', async () => {
    jest.spyOn(database, 'checkDatabaseConnection').mockResolvedValue({
      connected: true,
      latencyMs: 3,
    });

    const result = await controller.check();

    expect(result.status).toBe('ok');
    expect(result.service).toBe('akdm-api');
    expect(result.database.status).toBe('connected');
    expect(result.database.latencyMs).toBe(3);
  });

  it('returns degraded when database is disconnected', async () => {
    jest.spyOn(database, 'checkDatabaseConnection').mockResolvedValue({
      connected: false,
      error: 'Connection refused',
    });

    const result = await controller.check();

    expect(result.status).toBe('degraded');
    expect(result.database.status).toBe('disconnected');
  });
});
