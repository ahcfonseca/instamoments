#!/usr/bin/env -S node
import type { Contract as End } from '../../snapshots/77f3f4f9d87f0aabfcc205fc4b0e2679b9217487cd8f417957158d9053bc8c10/contract';
import endContract from '../../snapshots/77f3f4f9d87f0aabfcc205fc4b0e2679b9217487cd8f417957158d9053bc8c10/contract.json' with { type: 'json' };
import type { Contract as Start } from '../../snapshots/e1c0d33cd482644a585f66c2bbc6973821e0ba8cdd27c41595e0f6f694d0d7f9/contract';
import startContract from '../../snapshots/e1c0d33cd482644a585f66c2bbc6973821e0ba8cdd27c41595e0f6f694d0d7f9/contract.json' with { type: 'json' };
import { Migration, MigrationCLI, col } from '@prisma/orm-postgres/migration';

export default class M extends Migration<Start, End> {
  override readonly startContractJson = startContract;
  override readonly endContractJson = endContract;

  override get operations() {
    return [
      this.addColumn({
        schema: 'public',
        table: 'sessions',
        column: col('device_type', 'character varying(16)', {
          codecRef: { codecId: 'sql/varchar@1', typeParams: { length: 16 } },
        }),
      }),
    ];
  }
}

MigrationCLI.run(import.meta.url, M);
