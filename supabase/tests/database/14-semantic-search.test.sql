begin;

select plan(19);

create function tests.unit_vector(axis integer) returns extensions.vector
language sql
as $$
  select array_agg(case when position = axis then 1 else 0 end order by position)::extensions.vector(384)
  from generate_series(1, 384) as position
$$;

grant execute on function tests.unit_vector(integer) to anon, authenticated;

create function tests.test_place_matches(
  search_text text,
  search_embedding extensions.vector,
  category_filter public.place_category default null
)
returns table (place_id uuid, matched_excerpt text)
language sql
as $$
  select matches.place_id, matches.matched_excerpt
  from public.search_places(search_text, 0.85, 12, search_embedding, category_filter) as matches
  where matches.place_id::text like '20000000-%'
$$;

grant execute on function tests.test_place_matches(text, extensions.vector, public.place_category) to anon, authenticated;

select tests.create_user('10000000-0000-0000-0000-000000000001', 'ana@test.local');
select tests.create_user('10000000-0000-0000-0000-000000000002', 'beto@test.local');
select tests.create_user('10000000-0000-0000-0000-000000000003', 'moderator@test.local');
select tests.set_user_role('10000000-0000-0000-0000-000000000003', 'moderator');

insert into public.places (id, name, category, address, description) values
  ('20000000-0000-0000-0000-000000000001', 'Mariscos de Prueba', 'mariscos', 'Calle 1', ''),
  ('20000000-0000-0000-0000-000000000002', 'Pastor de Prueba', 'pastor', 'Calle 2', ''),
  ('20000000-0000-0000-0000-000000000003', 'La Ola Azul de Prueba', 'mariscos', 'Calle 3', 'Frente al mar');

insert into public.reviews (id, place_id, user_id, rating, body, is_hidden) values
  ('30000000-0000-0000-0000-000000000001', '20000000-0000-0000-0000-000000000001', '10000000-0000-0000-0000-000000000001', 5, 'El camarón picoso con salsa azul está buenísimo', false),
  ('30000000-0000-0000-0000-000000000002', '20000000-0000-0000-0000-000000000002', '10000000-0000-0000-0000-000000000001', 2, 'Agua de jamaica tibia', true);

insert into public.review_embeddings (review_id, embedding, content_hash) values
  ('30000000-0000-0000-0000-000000000001', tests.unit_vector(1), 'visible'),
  ('30000000-0000-0000-0000-000000000002', tests.unit_vector(3), 'hidden');

select tests.authenticate_as_anon();

select throws_ok(
  $$ insert into public.review_embeddings (review_id, embedding, content_hash)
     values ('30000000-0000-0000-0000-000000000001', tests.unit_vector(2), 'x') $$,
  '42501',
  null,
  'a visitor cannot write review embeddings'
);
select is(
  (select count(*) from public.review_embeddings where review_id = '30000000-0000-0000-0000-000000000002'),
  0::bigint,
  'a visitor cannot read the embedding of a hidden review'
);
select is(
  (select count(*) from public.review_embeddings where review_id = '30000000-0000-0000-0000-000000000001'),
  1::bigint,
  'a visitor reads the embedding of a visible review'
);
select results_eq(
  $$ select place_id, matched_excerpt from tests.test_place_matches('camaron', null) $$,
  $$ values ('20000000-0000-0000-0000-000000000001'::uuid, 'El camarón picoso con salsa azul está buenísimo'::text) $$,
  'searching without an accent finds the review with the accent, and its excerpt'
);
select results_eq(
  $$ select place_id from tests.test_place_matches('picosos', null) $$,
  $$ values ('20000000-0000-0000-0000-000000000001'::uuid) $$,
  'a plural finds the singular word of the review'
);
select is_empty(
  $$ select * from tests.test_place_matches('jamaica', null) $$,
  'the words of a hidden review find nothing for a visitor'
);
select is_empty(
  $$ select * from tests.test_place_matches('zzzz', tests.unit_vector(3)) $$,
  'the meaning of a hidden review finds nothing for a visitor'
);
select results_eq(
  $$ select place_id, matched_excerpt from tests.test_place_matches('zzzz', tests.unit_vector(1)) $$,
  $$ values ('20000000-0000-0000-0000-000000000001'::uuid, 'El camarón picoso con salsa azul está buenísimo'::text) $$,
  'a close meaning finds the place without shared words, with its excerpt'
);
select is_empty(
  $$ select * from tests.test_place_matches('zzzz', tests.unit_vector(2)) $$,
  'a meaning below the threshold finds nothing'
);
select is_empty(
  $$ select * from tests.test_place_matches('camaron', null, 'pastor') $$,
  'the category filter leaves out places of other categories'
);
select results_eq(
  $$ select place_id from tests.test_place_matches('azul', null) limit 1 $$,
  $$ values ('20000000-0000-0000-0000-000000000003'::uuid) $$,
  'a place whose name contains the text comes first'
);
select is(
  (select matched_excerpt from tests.test_place_matches('azul', null) where place_id = '20000000-0000-0000-0000-000000000003'),
  null,
  'a place found only by its name has no excerpt'
);
select ok(
  has_function_privilege('anon', 'public.search_places(text, double precision, integer, extensions.vector, public.place_category)', 'execute'),
  'a visitor can search'
);

select tests.authenticate_as('10000000-0000-0000-0000-000000000002');

select throws_ok(
  $$ insert into public.place_embeddings (place_id, embedding, content_hash)
     values ('20000000-0000-0000-0000-000000000001', tests.unit_vector(2), 'x') $$,
  '42501',
  null,
  'a user cannot write place embeddings'
);
select is_empty(
  $$ select * from tests.test_place_matches('jamaica', null) $$,
  'the words of a hidden review find nothing for another user'
);

select tests.authenticate_as('10000000-0000-0000-0000-000000000001');

select is(
  (select count(*) from public.review_embeddings where review_id = '30000000-0000-0000-0000-000000000002'),
  1::bigint,
  'the author reads the embedding of their hidden review'
);

select tests.authenticate_as('10000000-0000-0000-0000-000000000003');

select is(
  (select count(*) from public.review_embeddings where review_id = '30000000-0000-0000-0000-000000000002'),
  1::bigint,
  'the moderator reads the embedding of a hidden review'
);

select tests.clear_authentication();

delete from public.reviews where id = '30000000-0000-0000-0000-000000000001';

select is(
  (select count(*) from public.review_embeddings where review_id = '30000000-0000-0000-0000-000000000001'),
  0::bigint,
  'deleting a review deletes its embedding'
);

select ok(
  has_column_privilege('service_role', 'public.reviews', 'body', 'SELECT')
  and has_column_privilege('service_role', 'public.places', 'description', 'SELECT')
  and has_table_privilege('service_role', 'public.review_embeddings', 'INSERT, UPDATE, SELECT')
  and has_table_privilege('service_role', 'public.place_embeddings', 'INSERT, UPDATE, SELECT'),
  'the embeddings function can read the texts and write the embeddings with the secret key'
);

select * from finish();
rollback;
