import { z } from "zod";

import { commentBodyMaxLength } from "@/lib/comments/config";

export const commentFormSchema = z.object({
  body: z
    .string()
    .trim()
    .min(1, "Escribe tu comentario.")
    .max(
      commentBodyMaxLength,
      `El comentario no puede superar los ${commentBodyMaxLength} caracteres.`,
    ),
});

export type CommentForm = z.infer<typeof commentFormSchema>;

export const commentIdSchema = z.guid();
