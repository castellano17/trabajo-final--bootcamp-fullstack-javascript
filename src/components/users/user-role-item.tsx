import Link from "next/link";

import { changeUserRole } from "@/app/usuarios/actions";
import { DeleteConfirmDialog } from "@/components/forms/delete-confirm-dialog";
import { Badge } from "@/components/ui/badge";
import { UserAvatar } from "@/components/user-avatar";
import { formatMemberSince } from "@/lib/profile/format";
import { publicProfilePath } from "@/lib/profile/paths";
import type { ManagedUser } from "@/lib/users/queries";
import { roleChangesByRole, userRoleLabels } from "@/lib/users/roles";

export function UserRoleItem({
  user,
  isCurrentUser,
}: {
  user: ManagedUser;
  isCurrentUser: boolean;
}) {
  return (
    <article className="flex flex-wrap items-center justify-between gap-4 rounded-xl bg-card p-5 ring-1 ring-foreground/10">
      <div className="flex min-w-0 items-center gap-3">
        <UserAvatar
          displayName={user.displayName}
          avatarUrl={user.avatarUrl}
          size="lg"
        />
        <div className="grid min-w-0 gap-1">
          <div className="flex flex-wrap items-center gap-2">
            <Link
              href={publicProfilePath(user.id)}
              className="font-medium break-words hover:text-primary hover:underline"
            >
              {user.displayName}
            </Link>
            <Badge variant={user.role === "user" ? "outline" : "default"}>
              {userRoleLabels[user.role]}
            </Badge>
          </div>
          <p className="text-sm text-muted-foreground">
            Miembro desde {formatMemberSince(user.memberSince)}
          </p>
        </div>
      </div>
      {isCurrentUser ? (
        <p className="text-sm text-muted-foreground">Tu cuenta</p>
      ) : (
        <div className="flex flex-wrap gap-2">
          {roleChangesByRole[user.role].map((roleChange) => (
            <DeleteConfirmDialog
              key={`${user.role}-${roleChange.newRole}`}
              action={changeUserRole.bind(null, user.id, roleChange.newRole)}
              triggerLabel={roleChange.label}
              triggerAccessibleLabel={`${roleChange.label}: ${user.displayName}`}
              triggerSize="sm"
              triggerVariant={roleChange.isRemoval ? "destructive" : "outline"}
              confirmVariant={roleChange.isRemoval ? "destructive" : "default"}
              title={`¿${roleChange.label} a ${user.displayName}?`}
              description={roleChange.description}
              confirmLabel={roleChange.label}
              pendingLabel="Guardando…"
            />
          ))}
        </div>
      )}
    </article>
  );
}
