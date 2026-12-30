#!/usr/bin/env -S node
import type { Contract as End } from '../../snapshots/b0ad7e3c141efba833f9d13d8b5a400b021e19fe76439c79cb143e9da7ebe8c2/contract';
import endContract from '../../snapshots/b0ad7e3c141efba833f9d13d8b5a400b021e19fe76439c79cb143e9da7ebe8c2/contract.json' with { type: 'json' };
import type { Contract as Start } from '../../snapshots/f469983bf0ac4cd83633408550847e007a208c97cd01ff577b8bdb23f65c637f/contract';
import startContract from '../../snapshots/f469983bf0ac4cd83633408550847e007a208c97cd01ff577b8bdb23f65c637f/contract.json' with { type: 'json' };
import { Migration, MigrationCLI, col, primaryKey } from '@prisma/orm-postgres/migration';

export default class M extends Migration<Start, End> {
  override readonly startContractJson = startContract;
  override readonly endContractJson = endContract;

  override get operations() {
    return [
      this.createTable({
        schema: 'public',
        table: 'email_tokens',
        columns: [
          col('expires_at', 'timestamptz(3)', {
            notNull: true,
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
          col('purpose', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('token_hash', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('user_id', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
        ],
        constraints: [primaryKey(['token_hash'])],
      }),
      this.addColumn({
        schema: 'public',
        table: 'users',
        column: col('email_verified_at', 'timestamptz(3)', {
          codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
        }),
      }),
      this.addUnique({
        schema: 'public',
        table: 'email_tokens',
        constraint: 'email_tokens_user_id_purpose_key',
        columns: ['user_id', 'purpose'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'email_tokens',
        index: 'email_tokens_user_id_idx_6c952402',
        columns: ['user_id'],
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'email_tokens',
        foreignKey: {
          name: 'email_tokens_user_id_fkey',
          columns: ['user_id'],
          references: { schema: 'public', table: 'users', columns: ['id'] },
          onDelete: 'cascade',
        },
      }),
    ];
  }
}

MigrationCLI.run(import.meta.url, M);
