import { z } from 'zod';

export const registerSchema = z.object({
  name: z.string().min(1, 'Nama wajib diisi'),
  email: z.email('Format email tidak valid').min(1, 'Email wajib diisi'),
  password: z.string().min(1, 'Password wajib diisi'),
});

export type RegisterDto = z.infer<typeof registerSchema>;
