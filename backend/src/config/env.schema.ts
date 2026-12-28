import { z } from 'zod';

export const envSchema = z.object({
  DATABASE_URL: z.url({ protocol: /^postgres(ql)?$/, hostname: /.+/ }),
  NODE_ENV: z
    .enum(['development', 'test', 'production'])
    .default('development'),

  PORT: z
    .string()
    .regex(/^[0-9]+$/, 'PORT must contain only digits.')
    .transform(Number)
    .pipe(z.int().min(1).max(65535))
    .default(3001),
});

export type Environment = z.infer<typeof envSchema>;
