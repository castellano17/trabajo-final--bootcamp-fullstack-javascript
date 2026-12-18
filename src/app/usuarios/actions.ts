"use server";

import { revalidatePath } from "next/cache";

import { getCurrentUser, isAdmin } from "@/lib/auth/session";
import type { FormState } from "@/lib/forms/form-state";
import { logger } from "@/lib/logger";
import { usersPath } from "@/lib/navigation";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import type { UserRole } from "@/lib/users/roles";
import { roleChangeSchema } from "@/lib/users/schemas";

const noDataFoundCode = "P0002";

const forbiddenState: FormState = {
  status: "error",
  message: "No tienes permiso para cambiar roles.",
};

const ownRoleState: FormState = {
  status: "error",
  message: "No puedes cambiar tu propio rol.",
};

const missingUserState: FormState = {
  status: "error",
  message: "No encontramos a esa persona.",
};

const failedRoleChangeState: FormState = {
  status: "error",
  message: "No pudimos cambiar el rol. Inténtalo de nuevo.",
};

export async function changeUserRole(
  userId: string,
  newRole: UserRole,
): Promise<FormState> {
  const currentUser = await getCurrentUser();
  if (!currentUser || !isAdmin(currentUser)) {
    return forbiddenState;
  }
  if (!roleChangeSchema.safeParse({ userId, newRole }).success) {
    return missingUserState;
  }
  if (userId === currentUser.id) {
    return ownRoleState;
  }

  const supabase = await createSupabaseServerClient();
  const { error } = await supabase.rpc("set_user_role", {
    target_user_id: userId,
    new_role: newRole,
  });
  if (error) {
    logger.warn("users.role_change_failed", {
      userId: currentUser.id,
      targetUserId: userId,
      newRole,
      reason: error.code,
    });
    return error.code === noDataFoundCode
      ? missingUserState
      : failedRoleChangeState;
  }

  logger.info("users.role_changed", {
    userId: currentUser.id,
    targetUserId: userId,
    newRole,
  });
  revalidatePath(usersPath);
  return { status: "success", message: "Rol actualizado." };
}
