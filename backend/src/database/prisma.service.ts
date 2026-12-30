import { Injectable, type OnApplicationShutdown } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import postgres from '@prisma/orm-postgres/runtime';
import { contractFromJson } from '@prisma/orm-postgres/static';
import type { Environment } from '../config/env.schema.js';
import type { Contract } from './contract.js';
import json from './contract.json' with { type: 'json' };

const contract = contractFromJson<Contract>(json);

function createClient(url: string) {
  return postgres({ contract, url });
}

@Injectable()
export class PrismaService implements OnApplicationShutdown {
  readonly db: ReturnType<typeof createClient>;

  constructor(config: ConfigService<Environment>) {
    this.db = createClient(config.getOrThrow('DATABASE_URL', { infer: true }));
  }

  async onApplicationShutdown(): Promise<void> {
    await this.db.close();
  }
}

export type Transaction = Parameters<
  Parameters<PrismaService['db']['transaction']>[0]
>[0];
