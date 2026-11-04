import { z } from 'zod';

export const postSchema = z.object({
  title: z
    .string()
    .min(1, 'Judul wajib diisi')
    .max(255, 'Judul maksimal 255 karakter'),
  content: z.string().min(1, 'Konten wajib diisi'),
});

export type PostDto = z.infer<typeof postSchema>;
