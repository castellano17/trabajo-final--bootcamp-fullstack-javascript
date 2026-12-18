import { publicStorageUrl } from "@/lib/images/public-url";
import { escapeLikePattern } from "@/lib/places/search-pattern";
import { avatarBucket } from "@/lib/profile/avatar-config";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { usersPerPage } from "@/lib/users/config";
import type { UserFilters } from "@/lib/users/schemas";

const rangeNotSatisfiableCode = "PGRST103";

export async function listUsers(filters: UserFilters) {
  const supabase = await createSupabaseServerClient();
  const firstRow = (filters.page - 1) * usersPerPage;

  let query = supabase
    .from("profiles")
    .select("id, display_name, avatar_url, role, created_at", {
      count: "exact",
    })
    .order("display_name")
    .order("id")
    .range(firstRow, firstRow + usersPerPage - 1);
  if (filters.role) {
    query = query.eq("role", filters.role);
  }
  if (filters.search) {
    query = query.ilike(
      "display_name",
      `%${escapeLikePattern(filters.search)}%`,
    );
  }

  const { data, count, error } = await query;
  if (error?.code === rangeNotSatisfiableCode) {
    return { users: [], totalCount: 0 };
  }
  if (error) {
    throw new Error(`Could not list users: ${error.code}`);
  }
  return {
    users: data.map((profile) => ({
      id: profile.id,
      displayName: profile.display_name,
      avatarUrl: publicStorageUrl(supabase, avatarBucket, profile.avatar_url),
      role: profile.role,
      memberSince: profile.created_at,
    })),
    totalCount: count ?? 0,
  };
}

export type ManagedUser = Awaited<
  ReturnType<typeof listUsers>
>["users"][number];
