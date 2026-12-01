begin;

select plan(14);

select tests.create_user('10000000-0000-0000-0000-000000000001', 'ana@test.local');
select tests.create_user('10000000-0000-0000-0000-000000000002', 'beto@test.local');
select tests.create_user('10000000-0000-0000-0000-000000000003', 'carla@test.local');
select tests.create_user('10000000-0000-0000-0000-000000000004', 'dani@test.local');
select tests.create_user('10000000-0000-0000-0000-000000000005', 'moderator@test.local');
select tests.create_user('10000000-0000-0000-0000-000000000006', 'admin@test.local');
select tests.set_user_role('10000000-0000-0000-0000-000000000005', 'moderator');
select tests.set_user_role('10000000-0000-0000-0000-000000000006', 'admin');

insert into public.places (id, name, category, address) values
  ('20000000-0000-0000-0000-000000000001', 'Tacos Denunciados', 'pastor', 'Calle 1'),
  ('20000000-0000-0000-0000-000000000002', 'Birria Denunciada', 'birria', 'Calle 2'),
  ('20000000-0000-0000-0000-000000000003', 'Suadero Denunciado', 'suadero', 'Calle 3');

insert into public.reviews (id, place_id, user_id, rating, body) values
  ('30000000-0000-0000-0000-000000000001', '20000000-0000-0000-0000-000000000001', '10000000-0000-0000-0000-000000000001', 1, 'Para ocultar'),
  ('30000000-0000-0000-0000-000000000002', '20000000-0000-0000-0000-000000000002', '10000000-0000-0000-0000-000000000001', 2, 'Para descartar'),
  ('30000000-0000-0000-0000-000000000003', '20000000-0000-0000-0000-000000000003', '10000000-0000-0000-0000-000000000001', 3, 'Para el admin');

insert into public.reports (id, review_id, reported_by, reason, status) values
  ('40000000-0000-0000-0000-000000000001', '30000000-0000-0000-0000-000000000001', '10000000-0000-0000-0000-000000000002', 'Spam o publicidad', 'pending'),
  ('40000000-0000-0000-0000-000000000002', '30000000-0000-0000-0000-000000000001', '10000000-0000-0000-0000-000000000003', 'Lenguaje ofensivo', 'pending'),
  ('40000000-0000-0000-0000-000000000003', '30000000-0000-0000-0000-000000000001', '10000000-0000-0000-0000-000000000004', 'Otro: ya revisada', 'rejected'),
  ('40000000-0000-0000-0000-000000000004', '30000000-0000-0000-0000-000000000002', '10000000-0000-0000-0000-000000000002', 'No habla del lugar', 'pending'),
  ('40000000-0000-0000-0000-000000000005', '30000000-0000-0000-0000-000000000003', '10000000-0000-0000-0000-000000000003', 'Información falsa', 'pending');

select tests.authenticate_as('10000000-0000-0000-0000-000000000005');

select is(
  public.resolve_review_reports('30000000-0000-0000-0000-000000000001', 'accepted'),
  2,
  'accepting resolves the two pending reports of the review'
);

select tests.clear_authentication();

select ok(
  (select is_hidden from public.reviews where id = '30000000-0000-0000-0000-000000000001'),
  'accepting the reports hides the review'
);
select is(
  (select count(*)::integer from public.reports
   where review_id = '30000000-0000-0000-0000-000000000001'
     and status = 'accepted'
     and resolved_by = '10000000-0000-0000-0000-000000000005'),
  2,
  'the accepted reports record which moderator resolved them'
);
select is(
  (select status from public.reports where id = '40000000-0000-0000-0000-000000000003'),
  'rejected'::public.report_status,
  'a report that was already resolved does not change'
);

select tests.authenticate_as('10000000-0000-0000-0000-000000000005');

select is(
  public.resolve_review_reports('30000000-0000-0000-0000-000000000002', 'rejected'),
  1,
  'rejecting resolves the pending reports of the review'
);
select throws_ok(
  $$ select public.resolve_review_reports('30000000-0000-0000-0000-000000000002', 'rejected') $$,
  'P0002',
  null,
  'a review without pending reports cannot be resolved again'
);
select throws_ok(
  $$ select public.resolve_review_reports('30000000-0000-0000-0000-000000000003', 'pending') $$,
  '22023',
  null,
  'reports cannot be resolved back to pending'
);

select tests.clear_authentication();

select ok(
  not (select is_hidden from public.reviews where id = '30000000-0000-0000-0000-000000000002'),
  'rejecting the reports keeps the review visible'
);

select tests.authenticate_as('10000000-0000-0000-0000-000000000006');

select is(
  public.resolve_review_reports('30000000-0000-0000-0000-000000000003', 'rejected'),
  1,
  'an admin can resolve the reports of a review'
);

select tests.authenticate_as('10000000-0000-0000-0000-000000000002');

select throws_ok(
  $$ select public.resolve_review_reports('30000000-0000-0000-0000-000000000001', 'rejected') $$,
  '42501',
  null,
  'a user cannot resolve the reports of a review'
);
select is(
  (select count(*)::integer from public.reports),
  2,
  'a reporter reads their own reports'
);
select is_empty(
  $$ select id from public.reports
     where reported_by <> '10000000-0000-0000-0000-000000000002' $$,
  'a reporter does not read the reports of others'
);

select tests.authenticate_as_anon();

select throws_ok(
  $$ select public.resolve_review_reports('30000000-0000-0000-0000-000000000001', 'rejected') $$,
  '42501',
  null,
  'a visitor cannot execute resolve_review_reports'
);
select throws_ok(
  $$ select id from public.reports $$,
  '42501',
  null,
  'a visitor cannot read reports'
);

select * from finish();

rollback;
