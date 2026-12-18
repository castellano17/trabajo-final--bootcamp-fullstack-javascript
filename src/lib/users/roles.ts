import type { Database } from "@/types/database";

export type UserRole = Database["public"]["Enums"]["user_role"];

export const userRoles = [
  "user",
  "moderator",
  "admin",
] as const satisfies readonly UserRole[];

export const userRoleLabels: Record<UserRole, string> = {
  user: "Usuario",
  moderator: "Moderador",
  admin: "Admin",
};

export type RoleChange = {
  newRole: UserRole;
  label: string;
  description: string;
  isRemoval: boolean;
};

const promotionToModerator: RoleChange = {
  newRole: "moderator",
  label: "Hacer moderador",
  description: "Podrá revisar las denuncias y ocultar reseñas.",
  isRemoval: false,
};

const promotionToAdmin: RoleChange = {
  newRole: "admin",
  label: "Hacer admin",
  description:
    "Tendrá control total: gestionar lugares, moderar reseñas y cambiar roles.",
  isRemoval: false,
};

const moderatorRemoval: RoleChange = {
  newRole: "user",
  label: "Quitar moderador",
  description: "Vuelve a ser usuario y deja de moderar reseñas.",
  isRemoval: true,
};

const adminRemoval: RoleChange = {
  newRole: "user",
  label: "Quitar admin",
  description:
    "Vuelve a ser usuario y deja de gestionar lugares, reseñas y roles.",
  isRemoval: true,
};

export const roleChangesByRole: Record<UserRole, RoleChange[]> = {
  user: [promotionToModerator, promotionToAdmin],
  moderator: [moderatorRemoval, promotionToAdmin],
  admin: [adminRemoval],
};
