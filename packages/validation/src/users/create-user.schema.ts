import { z } from 'zod';

export const emailSchema = z
  .email({ error: 'Email must be valid.' })
  .toLowerCase();

export const usernameSchema = z
  .string()
  .min(3)
  .max(30)
  .regex(/^[a-zA-Z0-9_]+(?:\.[a-zA-Z0-9_]+)*$/, {
    error:
      'Use letters, digits, underscores and single periods between characters.',
  })
  .toLowerCase();

// Count Unicode code points, so a supplementary character counts once.
export const passwordSchema = z.string().refine(
  (value) => {
    const length = Array.from(value).length;
    return length >= 15 && length <= 128;
  },
  { error: 'Password must be between 15 and 128 characters.' },
);

export const createUserSchema = z.strictObject({
  email: emailSchema,
  username: usernameSchema,
  displayName: z
    .string()
    .trim()
    .min(1)
    .refine((value) => Array.from(value).length <= 80, {
      error: 'Display name must not exceed 80 characters.',
    }),
  password: passwordSchema,
});

export type CreateUserDto = z.infer<typeof createUserSchema>;