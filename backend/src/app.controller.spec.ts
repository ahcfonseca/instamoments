import { Test } from '@nestjs/testing';
import { vi } from 'vitest';
import { AppController } from './app.controller.js';
import { AppService } from './app.service.js';

describe('AppController', () => {
  it('returns the greeting provided by AppService', async () => {
    const getHello = vi
      .fn<AppService['getHello']>()
      .mockReturnValue('Mocked response');
    const app = await Test.createTestingModule({
      controllers: [AppController],
      providers: [{ provide: AppService, useValue: { getHello } }],
    }).compile();

    try {
      const controller = app.get(AppController);
      expect(controller.getHello()).toBe('Mocked response');
      expect(getHello).toHaveBeenCalledTimes(1);
    } finally {
      await app.close();
    }
  });
});
