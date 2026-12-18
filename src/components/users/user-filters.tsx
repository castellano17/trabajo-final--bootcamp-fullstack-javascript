import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  NativeSelect,
  NativeSelectOption,
} from "@/components/ui/native-select";
import { usersPath } from "@/lib/navigation";
import { userSearchMaxLength } from "@/lib/users/config";
import { userRoleLabels, userRoles } from "@/lib/users/roles";
import type { UserFilters as UserFiltersValues } from "@/lib/users/schemas";

export function UserFilters({ filters }: { filters: UserFiltersValues }) {
  return (
    <form
      action={usersPath}
      method="get"
      role="search"
      aria-label="Filtrar usuarios"
      className="grid gap-3 rounded-2xl border bg-card p-4 shadow-xs sm:grid-cols-[1fr_auto_auto] sm:items-end"
    >
      <div className="grid gap-2">
        <Label htmlFor="user-search">Buscar</Label>
        <Input
          id="user-search"
          name="q"
          type="search"
          maxLength={userSearchMaxLength}
          defaultValue={filters.search ?? ""}
          placeholder="Nombre de la persona"
        />
      </div>
      <div className="grid gap-2">
        <Label htmlFor="user-role">Rol</Label>
        <NativeSelect
          id="user-role"
          name="rol"
          defaultValue={filters.role ?? ""}
        >
          <NativeSelectOption value="">Todos</NativeSelectOption>
          {userRoles.map((role) => (
            <NativeSelectOption key={role} value={role}>
              {userRoleLabels[role]}
            </NativeSelectOption>
          ))}
        </NativeSelect>
      </div>
      <Button type="submit">Filtrar</Button>
    </form>
  );
}
