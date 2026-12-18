import type { Metadata } from "next";

import { PagePagination } from "@/components/page-pagination";
import { UserFilters } from "@/components/users/user-filters";
import { UserRoleItem } from "@/components/users/user-role-item";
import { requireAdminPage } from "@/lib/auth/admin-page";
import { usersPath } from "@/lib/navigation";
import { usersPerPage } from "@/lib/users/config";
import { usersPagePath } from "@/lib/users/paths";
import { listUsers } from "@/lib/users/queries";
import { userFiltersSchema } from "@/lib/users/schemas";

export const metadata: Metadata = {
  title: "Usuarios · ReseñIt",
};

export default async function UsersPage({
  searchParams,
}: PageProps<"/usuarios">) {
  const currentUser = await requireAdminPage(usersPath);
  const filters = userFiltersSchema.parse(await searchParams);
  const { users, totalCount } = await listUsers(filters);
  const totalPages = Math.ceil(totalCount / usersPerPage);

  return (
    <main className="mx-auto grid w-full max-w-3xl flex-1 content-start gap-6 px-4 py-10">
      <div className="grid gap-1">
        <h1 className="font-heading text-3xl font-bold">Usuarios</h1>
        <p className="text-muted-foreground">
          Elige quién modera las reseñas y quién administra el sitio.
        </p>
      </div>
      <UserFilters filters={filters} />
      {users.length === 0 ? (
        <p className="rounded-2xl border border-dashed bg-card px-4 py-10 text-center text-muted-foreground">
          No encontramos usuarios con esos filtros.
        </p>
      ) : (
        <ul className="grid gap-4">
          {users.map((user) => (
            <li key={user.id}>
              <UserRoleItem
                user={user}
                isCurrentUser={user.id === currentUser.id}
              />
            </li>
          ))}
        </ul>
      )}
      {totalPages > 1 && (
        <PagePagination
          page={filters.page}
          totalPages={totalPages}
          pageHref={(page) => usersPagePath(filters, page)}
        />
      )}
    </main>
  );
}
