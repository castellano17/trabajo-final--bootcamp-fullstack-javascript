"use client";

import { deleteComment } from "@/app/lugares/[slug]/resenas/[id]/actions";
import { DeleteConfirmDialog } from "@/components/forms/delete-confirm-dialog";

export function DeleteCommentDialog({ commentId }: { commentId: string }) {
  return (
    <DeleteConfirmDialog
      action={deleteComment.bind(null, commentId)}
      triggerAccessibleLabel="Borrar tu comentario"
      triggerSize="xs"
      title="¿Borrar tu comentario?"
      description="Se borrará tu comentario. No se puede deshacer."
      confirmLabel="Borrar comentario"
    />
  );
}
