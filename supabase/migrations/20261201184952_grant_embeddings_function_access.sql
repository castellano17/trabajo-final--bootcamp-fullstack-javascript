grant select (id, body) on public.reviews to service_role;
grant select (id, name, category, description) on public.places to service_role;

grant select, insert, update on public.review_embeddings to service_role;
grant select, insert, update on public.place_embeddings to service_role;
