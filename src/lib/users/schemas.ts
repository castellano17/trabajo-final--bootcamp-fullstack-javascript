import { z } from "zod";

import { profileIdSchema } from "@/lib/profile/schemas";
import { firstValueOf } from "@/lib/search-params";
import { userSearchMaxLength } from "@/lib/users/config";
import { userRoles } from "@/lib/users/roles";

export const roleChangeSchema = z.object({
  userId: profileIdSchema,
  newRole: z.enum(userRoles),
});

export const userFiltersSchema = z
  .object({
    rol: z.preprocess(
      firstValueOf,
      z.enum(userRoles).optional().catch(undefined),
    ),
    q: z.preprocess(
      firstValueOf,
      z
        .string()
        .trim()
        .transform((search) => search.slice(0, userSearchMaxLength))
        .optional()
        .catch(undefined),
    ),
    pagina: z.preprocess(firstValueOf, z.coerce.number().int().min(1).catch(1)),
  })
  .transform(({ rol, q, pagina }) => ({
    role: rol,
    search: q || undefined,
    page: pagina,
  }));

export type UserFilters = z.infer<typeof userFiltersSchema>;
