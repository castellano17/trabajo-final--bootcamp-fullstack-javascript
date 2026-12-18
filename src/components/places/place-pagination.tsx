import { PagePagination } from "@/components/page-pagination";
import type { PlaceFilters } from "@/lib/places/schemas";

type PlacePaginationProps = {
  filters: PlaceFilters;
  totalPages: number;
};

function placesPageHref(filters: PlaceFilters, page: number) {
  const searchParams = new URLSearchParams();
  if (filters.search) {
    searchParams.set("q", filters.search);
  }
  if (filters.category) {
    searchParams.set("categoria", filters.category);
  }
  if (page > 1) {
    searchParams.set("pagina", String(page));
  }
  const query = searchParams.toString();
  return query ? `/lugares?${query}` : "/lugares";
}

export function PlacePagination({ filters, totalPages }: PlacePaginationProps) {
  return (
    <PagePagination
      page={filters.page}
      totalPages={totalPages}
      pageHref={(page) => placesPageHref(filters, page)}
    />
  );
}
