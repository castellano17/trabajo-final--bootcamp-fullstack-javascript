begin;

select plan(9);

select tests.create_user('10000000-0000-0000-0000-000000000001', 'ana@test.local');
select tests.create_user('10000000-0000-0000-0000-000000000002', 'beto@test.local');
select tests.create_user('10000000-0000-0000-0000-000000000003', 'carla@test.local');
select tests.create_user('10000000-0000-0000-0000-000000000004', 'dani@test.local');
select tests.create_user('10000000-0000-0000-0000-000000000005', 'eva@test.local');
select tests.create_user('10000000-0000-0000-0000-000000000006', 'moderator@test.local');
select tests.set_user_role('10000000-0000-0000-0000-000000000006', 'moderator');

insert into public.places (id, name, category, address) values
  ('20000000-0000-0000-0000-000000000001', 'Birria Uno', 'birria', 'Calle 1'),
  ('20000000-0000-0000-0000-000000000002', 'Birria Dos', 'birria', 'Calle 2'),
  ('20000000-0000-0000-0000-000000000003', 'Birria Tres', 'birria', 'Calle 3'),
  ('20000000-0000-0000-0000-000000000004', 'Pastor Uno', 'pastor', 'Calle 4');

insert into public.reviews (id, place_id, user_id, rating, body, is_hidden) values
  ('30000000-0000-0000-0000-000000000001', '20000000-0000-0000-0000-000000000001', '10000000-0000-0000-0000-000000000001', 5, 'Visible uno', false),
  ('30000000-0000-0000-0000-000000000002', '20000000-0000-0000-0000-000000000002', '10000000-0000-0000-0000-000000000001', 4, 'Visible dos', false),
  ('30000000-0000-0000-0000-000000000003', '20000000-0000-0000-0000-000000000003', '10000000-0000-0000-0000-000000000001', 4, 'Visible tres', false),
  ('30000000-0000-0000-0000-000000000004', '20000000-0000-0000-0000-000000000004', '10000000-0000-0000-0000-000000000001', 1, 'Oculta', true),
  ('30000000-0000-0000-0000-000000000005', '20000000-0000-0000-0000-000000000001', '10000000-0000-0000-0000-000000000003', 5, 'De Carla', false),
  ('30000000-0000-0000-0000-000000000006', '20000000-0000-0000-0000-000000000002', '10000000-0000-0000-0000-000000000004', 3, 'De Dani sin votos', false),
  ('30000000-0000-0000-0000-000000000007', '20000000-0000-0000-0000-000000000003', '10000000-0000-0000-0000-000000000005', 2, 'De Eva oculta', true);

insert into public.review_votes (review_id, user_id) values
  ('30000000-0000-0000-0000-000000000001', '10000000-0000-0000-0000-000000000002'),
  ('30000000-0000-0000-0000-000000000004', '10000000-0000-0000-0000-000000000002'),
  ('30000000-0000-0000-0000-000000000005', '10000000-0000-0000-0000-000000000001'),
  ('30000000-0000-0000-0000-000000000005', '10000000-0000-0000-0000-000000000002'),
  ('30000000-0000-0000-0000-000000000007', '10000000-0000-0000-0000-000000000002');

insert into public.review_photos (review_id, storage_path) values
  ('30000000-0000-0000-0000-000000000001', '10000000-0000-0000-0000-000000000001/30000000-0000-0000-0000-000000000001/40000000-0000-0000-0000-000000000001.webp'),
  ('30000000-0000-0000-0000-000000000001', '10000000-0000-0000-0000-000000000001/30000000-0000-0000-0000-000000000001/40000000-0000-0000-0000-000000000002.webp'),
  ('30000000-0000-0000-0000-000000000004', '10000000-0000-0000-0000-000000000001/30000000-0000-0000-0000-000000000004/40000000-0000-0000-0000-000000000003.webp');

create function tests.top_test_reviewers() returns table (user_id uuid, review_count integer, helpful_count integer)
language sql
as $$
  select ranked.user_id, ranked.review_count, ranked.helpful_count
  from public.top_reviewers(1000) with ordinality as ranked
  where ranked.user_id::text like '10000000-%'
  order by ranked.ordinality
$$;

grant execute on function tests.top_test_reviewers() to anon, authenticated;

select tests.authenticate_as_anon();

select results_eq(
  $$ select review_count, helpful_count, photo_count, category_counts
     from public.profile_review_stats('10000000-0000-0000-0000-000000000001') $$,
  $$ values (3, 1, 2, '{"birria": 3}'::jsonb) $$,
  'a visitor sees the figures of the visible reviews only: count, helpful votes, photos and categories'
);
select results_eq(
  $$ select review_count, helpful_count, photo_count, category_counts
     from public.profile_review_stats('10000000-0000-0000-0000-000000000002') $$,
  $$ values (0, 0, 0, '{}'::jsonb) $$,
  'a person without reviews has zero figures and no categories'
);
select results_eq(
  $$ select user_id, review_count, helpful_count from tests.top_test_reviewers() $$,
  $$ values
       ('10000000-0000-0000-0000-000000000003'::uuid, 1, 2),
       ('10000000-0000-0000-0000-000000000001'::uuid, 3, 1) $$,
  'the ranking orders by helpful votes, counts only visible reviews and leaves out people without votes'
);
select ok(
  has_function_privilege('anon', 'public.profile_review_stats(uuid)', 'execute')
  and has_function_privilege('anon', 'public.top_reviewers(integer)', 'execute'),
  'a visitor can read the figures and the ranking'
);

select tests.authenticate_as('10000000-0000-0000-0000-000000000001');

select results_eq(
  $$ select review_count, photo_count, category_counts
     from public.profile_review_stats('10000000-0000-0000-0000-000000000001') $$,
  $$ values (3, 2, '{"birria": 3}'::jsonb) $$,
  'the owner sees the same figures as a visitor, without the hidden review'
);

select tests.authenticate_as('10000000-0000-0000-0000-000000000006');

select results_eq(
  $$ select review_count, helpful_count from public.profile_review_stats('10000000-0000-0000-0000-000000000001') $$,
  $$ values (3, 1) $$,
  'a moderator sees the same figures as a visitor, without the hidden review'
);
select results_eq(
  $$ select user_id from tests.top_test_reviewers() $$,
  $$ values ('10000000-0000-0000-0000-000000000003'::uuid), ('10000000-0000-0000-0000-000000000001'::uuid) $$,
  'a moderator sees the same ranking, without the votes of hidden reviews'
);

select tests.clear_authentication();

insert into public.review_votes (review_id, user_id) values
  ('30000000-0000-0000-0000-000000000002', '10000000-0000-0000-0000-000000000002');

select results_eq(
  $$ select user_id from tests.top_test_reviewers() $$,
  $$ values ('10000000-0000-0000-0000-000000000001'::uuid), ('10000000-0000-0000-0000-000000000003'::uuid) $$,
  'on a tie of helpful votes, more reviews come first'
);
select is_empty(
  $$ select * from tests.top_test_reviewers() where user_id in ('10000000-0000-0000-0000-000000000004', '10000000-0000-0000-0000-000000000005') $$,
  'people whose only votes are on hidden reviews, or who have no votes, are not ranked'
);

select * from finish();
rollback;
