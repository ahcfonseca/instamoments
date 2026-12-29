import { z } from 'zod';

export const emailSchema = z
  .email({
    error: ({ input }) =>
      input === ''
        ? 'Enter your email address.'
        : 'Enter a valid email address.',
  })
  .toLowerCase();

export const usernameSchema = z
  .string()
  .min(3, {
    error: ({ input }) =>
      input === '' ? 'Choose a username.' : 'Use at least 3 characters.',
  })
  .max(30, { error: 'Use up to 30 characters.' })
  .regex(/^[a-zA-Z0-9_]+(?:\.[a-zA-Z0-9_]+)*$/, {
    error:
      'Use letters, numbers, underscores or single periods between characters.',
  })
  .toLowerCase();

// Count Unicode code points, so a supplementary character counts once.
export const passwordSchema = z.string().superRefine((value, context) => {
  const length = Array.from(value).length;
  if (length === 0) {
    context.addIssue({ code: 'custom', message: 'Create a password.' });
  } else if (length < 15) {
    context.addIssue({
      code: 'custom',
      message: 'Use at least 15 characters.',
    });
  } else if (length > 128) {
    context.addIssue({ code: 'custom', message: 'Use up to 128 characters.' });
  }
});

export const createUserSchema = z.strictObject({
  email: emailSchema,
  username: usernameSchema,
  displayName: z
    .string()
    .trim()
    .min(1, { error: 'Enter your name.' })
    .refine((value) => Array.from(value).length <= 80, {
      error: 'Your name can have up to 80 characters.',
    }),
  password: passwordSchema,
});

export type CreateUserDto = z.infer<typeof createUserSchema>;
