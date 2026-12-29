import { z } from 'zod';
import { emailSchema } from '../users/create-user.schema.ts';

export const loginSchema = z.strictObject({
    email: emailSchema,
    password: z.string().min(1, {
        error: 'Enter your password.',
    }),
});

export type LoginDto = z.infer<typeof loginSchema>;
