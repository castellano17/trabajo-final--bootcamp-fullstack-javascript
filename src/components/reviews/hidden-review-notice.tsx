const ownHiddenReviewMessage =
  "Un moderador ocultó tu reseña. No aparece en la lista ni cuenta en el promedio. Puedes editarla o borrarla, pero seguirá oculta.";

const moderatedHiddenReviewMessage =
  "Esta reseña está oculta por moderación. Solo la ven su autor, los moderadores y el admin.";

export function HiddenReviewNotice({ isOwn = true }: { isOwn?: boolean }) {
  return (
    <p
      role="status"
      className="rounded-lg bg-secondary px-3 py-2 text-sm text-secondary-foreground"
    >
      {isOwn ? ownHiddenReviewMessage : moderatedHiddenReviewMessage}
    </p>
  );
}
