#!/usr/bin/env -S node
import type { Contract as Start } from '../../snapshots/b0ad7e3c141efba833f9d13d8b5a400b021e19fe76439c79cb143e9da7ebe8c2/contract';
import startContract from '../../snapshots/b0ad7e3c141efba833f9d13d8b5a400b021e19fe76439c79cb143e9da7ebe8c2/contract.json' with { type: 'json' };
import type { Contract as End } from '../../snapshots/e1c0d33cd482644a585f66c2bbc6973821e0ba8cdd27c41595e0f6f694d0d7f9/contract';
import endContract from '../../snapshots/e1c0d33cd482644a585f66c2bbc6973821e0ba8cdd27c41595e0f6f694d0d7f9/contract.json' with { type: 'json' };
import { Migration, MigrationCLI, col } from '@prisma/orm-postgres/migration';

export default class M extends Migration<Start, End> {
  override readonly startContractJson = startContract;
  override readonly endContractJson = endContract;

  override get operations() {
    return [
      this.addColumn({
        schema: 'public',
        table: 'sessions',
        column: col('browser', 'character varying(80)', {
          codecRef: { codecId: 'sql/varchar@1', typeParams: { length: 80 } },
        }),
      }),
      this.addColumn({
        schema: 'public',
        table: 'sessions',
        column: col('operating_system', 'character varying(80)', {
          codecRef: { codecId: 'sql/varchar@1', typeParams: { length: 80 } },
        }),
      }),
    ];
  }
}

MigrationCLI.run(import.meta.url, M);
