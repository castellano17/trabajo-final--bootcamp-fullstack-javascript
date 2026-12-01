import { notFound, redirect } from "next/navigation";

import { signInPath } from "@/lib/auth/paths";
import {
  type CurrentUser,
  getCurrentUser,
  isModerator,
} from "@/lib/auth/session";

export async function requireModeratorPage(
  currentPath: string,
): Promise<CurrentUser> {
  const currentUser = await getCurrentUser();
  if (!currentUser) {
    redirect(signInPath(currentPath));
  }
  if (!isModerator(currentUser)) {
    notFound();
  }
  return currentUser;
}
