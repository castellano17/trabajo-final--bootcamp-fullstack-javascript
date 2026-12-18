import Link from "next/link";

import { Button } from "@/components/ui/button";

type PagePaginationProps = {
  page: number;
  totalPages: number;
  pageHref: (page: number) => string;
};

export function PagePagination({
  page,
  totalPages,
  pageHref,
}: PagePaginationProps) {
  const previousPage = page > 1 ? page - 1 : null;
  const nextPage = page < totalPages ? page + 1 : null;

  return (
    <nav
      aria-label="Paginación"
      className="flex items-center justify-between gap-4"
    >
      {previousPage ? (
        <Button asChild variant="outline">
          <Link href={pageHref(previousPage)}>Anterior</Link>
        </Button>
      ) : (
        <span />
      )}
      <p className="rounded-full bg-muted px-3 py-1 text-sm font-medium text-muted-foreground">
        Página {page} de {totalPages}
      </p>
      {nextPage ? (
        <Button asChild variant="outline">
          <Link href={pageHref(nextPage)}>Siguiente</Link>
        </Button>
      ) : (
        <span />
      )}
    </nav>
  );
}
