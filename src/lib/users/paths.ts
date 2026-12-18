import { usersPath } from "@/lib/navigation";
import type { UserFilters } from "@/lib/users/schemas";

export function usersPagePath(filters: UserFilters, page: number): string {
  const searchParams = new URLSearchParams();
  if (filters.search) {
    searchParams.set("q", filters.search);
  }
  if (filters.role) {
    searchParams.set("rol", filters.role);
  }
  if (page > 1) {
    searchParams.set("pagina", String(page));
  }
  const query = searchParams.toString();
  return query ? `${usersPath}?${query}` : usersPath;
}
