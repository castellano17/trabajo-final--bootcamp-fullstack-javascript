create extension if not exists vector with schema extensions;

create table public.review_embeddings (
  review_id uuid primary key references public.reviews (id) on delete cascade,
  embedding extensions.vector(384) not null,
  content_hash text not null,
  embedded_at timestamptz not null default now()
);

create table public.place_embeddings (
  place_id uuid primary key references public.places (id) on delete cascade,
  embedding extensions.vector(384) not null,
  content_hash text not null,
  embedded_at timestamptz not null default now()
);

create index review_embeddings_embedding_idx
  on public.review_embeddings using hnsw (embedding extensions.vector_cosine_ops);

create index place_embeddings_embedding_idx
  on public.place_embeddings using hnsw (embedding extensions.vector_cosine_ops);

alter table public.review_embeddings enable row level security;
alter table public.place_embeddings enable row level security;

revoke all on public.review_embeddings from anon, authenticated;
revoke all on public.place_embeddings from anon, authenticated;
grant select on public.review_embeddings to anon, authenticated;
grant select on public.place_embeddings to anon, authenticated;

create policy "Embeddings of readable reviews are readable"
  on public.review_embeddings
  for select
  to anon, authenticated
  using (exists (select 1 from public.reviews where reviews.id = review_embeddings.review_id));

create policy "Place embeddings are readable by everyone"
  on public.place_embeddings
  for select
  to anon, authenticated
  using (true);

create text search configuration public.spanish_unaccent (copy = pg_catalog.spanish);

alter text search configuration public.spanish_unaccent
  alter mapping for hword, hword_part, word
  with extensions.unaccent, pg_catalog.spanish_stem;

create function private.place_search_document(
  place_name text,
  place_category public.place_category,
  place_description text
)
returns text
language plpgsql
immutable
set search_path = ''
as $$
begin
  return concat_ws(
    ' ',
    place_name,
    case place_category::text
      when 'pastor' then 'Pastor'
      when 'birria' then 'Birria'
      when 'suadero' then 'Suadero'
      when 'carnitas' then 'Carnitas'
      when 'barbacoa' then 'Barbacoa'
      when 'canasta' then 'Canasta'
      when 'guisado' then 'Guisado'
      when 'mariscos' then 'Mariscos'
      else 'Otro'
    end,
    place_description
  );
end;
$$;

revoke execute on function private.place_search_document(text, public.place_category, text) from public;
grant execute on function private.place_search_document(text, public.place_category, text) to anon, authenticated;

create index reviews_body_search_idx
  on public.reviews
  using gin (to_tsvector('public.spanish_unaccent'::regconfig, body));

create index places_search_idx
  on public.places
  using gin (to_tsvector('public.spanish_unaccent'::regconfig, private.place_search_document(name, category, description)));

create function public.search_places(
  search_text text,
  match_threshold double precision,
  result_limit integer,
  search_embedding extensions.vector(384) default null,
  category_filter public.place_category default null
)
returns table (
  place_id uuid,
  score double precision,
  matched_review_id uuid,
  matched_excerpt text
)
language sql
stable
security invoker
set search_path = ''
as $$
  with search_query as (
    select
      websearch_to_tsquery('public.spanish_unaccent'::regconfig, search_text) as terms,
      lower(btrim(search_text)) as fragment
  ),
  candidate_places as (
    select places.id, places.name, places.category, places.description
    from public.places
    where category_filter is null or places.category = category_filter
  ),
  name_matches as (
    select
      candidate_places.id as place_id,
      row_number() over (
        order by strpos(lower(candidate_places.name), search_query.fragment), candidate_places.name
      ) as position
    from candidate_places
    cross join search_query
    where search_query.fragment <> ''
      and strpos(lower(candidate_places.name), search_query.fragment) > 0
  ),
  review_word_matches as (
    select
      reviews.place_id,
      reviews.id as review_id,
      reviews.body,
      ts_rank(to_tsvector('public.spanish_unaccent'::regconfig, reviews.body), search_query.terms) as relevance
    from public.reviews
    join candidate_places on candidate_places.id = reviews.place_id
    cross join search_query
    where to_tsvector('public.spanish_unaccent'::regconfig, reviews.body) @@ search_query.terms
  ),
  place_word_matches as (
    select
      candidate_places.id as place_id,
      ts_rank(
        to_tsvector(
          'public.spanish_unaccent'::regconfig,
          private.place_search_document(candidate_places.name, candidate_places.category, candidate_places.description)
        ),
        search_query.terms
      ) as relevance
    from candidate_places
    cross join search_query
    where to_tsvector(
      'public.spanish_unaccent'::regconfig,
      private.place_search_document(candidate_places.name, candidate_places.category, candidate_places.description)
    ) @@ search_query.terms
  ),
  word_matches as (
    select
      matches.place_id,
      row_number() over (order by max(matches.relevance) desc) as position
    from (
      select review_word_matches.place_id, review_word_matches.relevance from review_word_matches
      union all
      select place_word_matches.place_id, place_word_matches.relevance from place_word_matches
    ) as matches
    group by matches.place_id
  ),
  review_meaning_matches as (
    select
      reviews.place_id,
      reviews.id as review_id,
      reviews.body,
      1 - (review_embeddings.embedding operator(extensions.<=>) search_embedding) as similarity
    from public.review_embeddings
    join public.reviews on reviews.id = review_embeddings.review_id
    join candidate_places on candidate_places.id = reviews.place_id
    where search_embedding is not null
      and 1 - (review_embeddings.embedding operator(extensions.<=>) search_embedding) >= match_threshold
  ),
  place_meaning_matches as (
    select
      place_embeddings.place_id,
      1 - (place_embeddings.embedding operator(extensions.<=>) search_embedding) as similarity
    from public.place_embeddings
    join candidate_places on candidate_places.id = place_embeddings.place_id
    where search_embedding is not null
      and 1 - (place_embeddings.embedding operator(extensions.<=>) search_embedding) >= match_threshold
  ),
  meaning_matches as (
    select
      matches.place_id,
      row_number() over (order by max(matches.similarity) desc) as position
    from (
      select review_meaning_matches.place_id, review_meaning_matches.similarity from review_meaning_matches
      union all
      select place_meaning_matches.place_id, place_meaning_matches.similarity from place_meaning_matches
    ) as matches
    group by matches.place_id
  ),
  fused_matches as (
    select ranked.place_id, sum(1.0 / (60 + ranked.position))::double precision as score
    from (
      select name_matches.place_id, name_matches.position from name_matches
      union all
      select word_matches.place_id, word_matches.position from word_matches
      union all
      select meaning_matches.place_id, meaning_matches.position from meaning_matches
    ) as ranked
    group by ranked.place_id
  ),
  best_reviews as (
    select distinct on (review_matches.place_id)
      review_matches.place_id,
      review_matches.review_id,
      review_matches.body
    from (
      select review_word_matches.place_id, review_word_matches.review_id, review_word_matches.body,
        2 as tier, review_word_matches.relevance::double precision as strength
      from review_word_matches
      union all
      select review_meaning_matches.place_id, review_meaning_matches.review_id, review_meaning_matches.body,
        1 as tier, review_meaning_matches.similarity as strength
      from review_meaning_matches
    ) as review_matches
    order by review_matches.place_id, review_matches.tier desc, review_matches.strength desc
  )
  select
    fused_matches.place_id,
    fused_matches.score,
    best_reviews.review_id as matched_review_id,
    best_reviews.body as matched_excerpt
  from fused_matches
  left join name_matches on name_matches.place_id = fused_matches.place_id
  left join best_reviews on best_reviews.place_id = fused_matches.place_id
  order by (name_matches.place_id is not null) desc, fused_matches.score desc, fused_matches.place_id
  limit result_limit
$$;

revoke execute on function public.search_places(text, double precision, integer, extensions.vector, public.place_category) from public;
grant execute on function public.search_places(text, double precision, integer, extensions.vector, public.place_category) to anon, authenticated;
