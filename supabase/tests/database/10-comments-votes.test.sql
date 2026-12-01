begin;

select plan(16);

select tests.create_user('10000000-0000-0000-0000-000000000001', 'ana@test.local');
select tests.create_user('10000000-0000-0000-0000-000000000002', 'beto@test.local');
select tests.create_user('10000000-0000-0000-0000-000000000003', 'carla@test.local');
select tests.create_user('10000000-0000-0000-0000-000000000004', 'moderator@test.local');
select tests.set_user_role('10000000-0000-0000-0000-000000000004', 'moderator');

insert into public.places (id, name, category, address) values
  ('20000000-0000-0000-0000-000000000001', 'Tacos Contador', 'pastor', 'Calle 1'),
  ('20000000-0000-0000-0000-000000000002', 'Birria Contador', 'birria', 'Calle 2');

insert into public.reviews (id, place_id, user_id, rating, body) values
  ('30000000-0000-0000-0000-000000000001', '20000000-0000-0000-0000-000000000001', '10000000-0000-0000-0000-000000000001', 4, 'De Ana'),
  ('30000000-0000-0000-0000-000000000002', '20000000-0000-0000-0000-000000000001', '10000000-0000-0000-0000-000000000002', 2, 'De Beto');

update public.reviews
set updated_at = '2020-01-01 00:00:00+00'
where id = '30000000-0000-0000-0000-000000000001';

update public.places
set average_rating = 1.11
where id = '20000000-0000-0000-0000-000000000001';

select tests.authenticate_as('10000000-0000-0000-0000-000000000002');
insert into public.review_votes (review_id, user_id)
values ('30000000-0000-0000-0000-000000000001', '10000000-0000-0000-0000-000000000002');

select tests.authenticate_as('10000000-0000-0000-0000-000000000003');
insert into public.review_votes (review_id, user_id)
values ('30000000-0000-0000-0000-000000000001', '10000000-0000-0000-0000-000000000003');

select tests.clear_authentication();

select is(
  (select helpful_count from public.reviews where id = '30000000-0000-0000-0000-000000000001'),
  2,
  'two votes on the same review add up to 2'
);

select tests.authenticate_as('10000000-0000-0000-0000-000000000003');
delete from public.review_votes
where review_id = '30000000-0000-0000-0000-000000000001'
  and user_id = '10000000-0000-0000-0000-000000000003';
select tests.clear_authentication();

select is(
  (select helpful_count from public.reviews where id = '30000000-0000-0000-0000-000000000001'),
  1,
  'removing a vote subtracts 1'
);

select tests.authenticate_as('10000000-0000-0000-0000-000000000002');
insert into public.comments (review_id, user_id, body) values
  ('30000000-0000-0000-0000-000000000001', '10000000-0000-0000-0000-000000000002', 'Coincido'),
  ('30000000-0000-0000-0000-000000000001', '10000000-0000-0000-0000-000000000002', 'Y la salsa');
select tests.clear_authentication();

select is(
  (select comment_count from public.reviews where id = '30000000-0000-0000-0000-000000000001'),
  2,
  'each comment adds 1'
);

select tests.authenticate_as('10000000-0000-0000-0000-000000000002');
delete from public.comments
where review_id = '30000000-0000-0000-0000-000000000001' and body = 'Y la salsa';
select tests.clear_authentication();

select is(
  (select comment_count from public.reviews where id = '30000000-0000-0000-0000-000000000001'),
  1,
  'deleting a comment subtracts 1'
);

select is(
  (select updated_at from public.reviews where id = '30000000-0000-0000-0000-000000000001'),
  '2020-01-01 00:00:00+00'::timestamptz,
  'votes and comments do not change the review edit date'
);

select is(
  (select average_rating from public.places where id = '20000000-0000-0000-0000-000000000001'),
  1.11,
  'votes and comments do not recalculate the place rating'
);

select tests.authenticate_as('10000000-0000-0000-0000-000000000001');

select throws_ok(
  $$ update public.reviews set helpful_count = 99
     where id = '30000000-0000-0000-0000-000000000001' $$,
  '42501',
  null,
  'an author cannot write helpful_count'
);
select throws_ok(
  $$ update public.reviews set comment_count = 99
     where id = '30000000-0000-0000-0000-000000000001' $$,
  '42501',
  null,
  'an author cannot write comment_count'
);
select throws_ok(
  $$ insert into public.reviews (place_id, user_id, rating, body, helpful_count, comment_count)
     values ('20000000-0000-0000-0000-000000000002', '10000000-0000-0000-0000-000000000001', 5, 'Inflada', 50, 50) $$,
  '42501',
  null,
  'a user cannot set the counters when creating a review'
);

update public.reviews set rating = 5 where id = '30000000-0000-0000-0000-000000000001';
select tests.clear_authentication();

select is(
  (select average_rating from public.places where id = '20000000-0000-0000-0000-000000000001'),
  3.50,
  'editing the rating recalculates the place rating'
);
select isnt(
  (select updated_at from public.reviews where id = '30000000-0000-0000-0000-000000000001'),
  '2020-01-01 00:00:00+00'::timestamptz,
  'editing the rating changes the review edit date'
);

select tests.authenticate_as('10000000-0000-0000-0000-000000000004');
select public.set_review_hidden('30000000-0000-0000-0000-000000000002', true);
select tests.clear_authentication();

select is(
  (select average_rating from public.places where id = '20000000-0000-0000-0000-000000000001'),
  5.00,
  'hiding a review recalculates the place rating'
);

select tests.authenticate_as('10000000-0000-0000-0000-000000000003');
select throws_ok(
  $$ insert into public.review_votes (review_id, user_id)
     values ('30000000-0000-0000-0000-000000000002', '10000000-0000-0000-0000-000000000003') $$,
  '42501',
  null,
  'a user cannot vote a hidden review'
);
select tests.clear_authentication();

select tests.authenticate_as('10000000-0000-0000-0000-000000000001');
select lives_ok(
  $$ delete from public.reviews where id = '30000000-0000-0000-0000-000000000001' $$,
  'an author can delete a review that has votes and comments'
);
select tests.clear_authentication();

select is_empty(
  $$ select 1 from public.review_votes where review_id = '30000000-0000-0000-0000-000000000001'
     union all
     select 1 from public.comments where review_id = '30000000-0000-0000-0000-000000000001' $$,
  'deleting a review removes its votes and comments'
);

select is_empty(
  $$ select reviews.id
     from public.reviews
     where helpful_count <> (
         select count(*) from public.review_votes where review_votes.review_id = reviews.id
       )
       or comment_count <> (
         select count(*) from public.comments where comments.review_id = reviews.id
       ) $$,
  'every review has counters that match its votes and comments'
);

select * from finish();

rollback;
