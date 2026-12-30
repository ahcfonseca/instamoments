import { z } from 'zod';
import { passwordSchema } from '../users/create-user.schema.ts';

export const changePasswordSchema = z
    .strictObject({
        currentPassword: z.string().min(1, {
            error: 'Enter your current password.',
        }),
        newPassword: passwordSchema,
    })
    .refine(
        (data) => data.currentPassword !== data.newPassword,
        {
            error: 'Your new password must be different from your current password.',
            path: ['newPassword'],
        },
    );

export type ChangePasswordDto = z.infer<typeof changePasswordSchema>;