begin;

select plan(12);

select tests.create_user('10000000-0000-0000-0000-000000000001', 'ana@test.local');
select tests.create_user('10000000-0000-0000-0000-000000000002', 'beto@test.local');
select tests.create_user('10000000-0000-0000-0000-000000000003', 'moderator@test.local');
select tests.create_user('10000000-0000-0000-0000-000000000004', 'admin@test.local');
select tests.set_user_role('10000000-0000-0000-0000-000000000003', 'moderator');
select tests.set_user_role('10000000-0000-0000-0000-000000000004', 'admin');

insert into public.places (id, name, category, address)
values ('20000000-0000-0000-0000-000000000001', 'Tacos Avisados', 'pastor', 'Calle 1');

insert into public.reviews (id, place_id, user_id, rating, body)
values ('30000000-0000-0000-0000-000000000001', '20000000-0000-0000-0000-000000000001', '10000000-0000-0000-0000-000000000001', 1, 'Denunciada');

insert into public.reports (id, review_id, reported_by, reason)
values ('40000000-0000-0000-0000-000000000001', '30000000-0000-0000-0000-000000000001', '10000000-0000-0000-0000-000000000002', 'Spam o publicidad');

insert into public.moderator_notifications (id, recipient_id, report_id) values
  ('50000000-0000-0000-0000-000000000001', '10000000-0000-0000-0000-000000000003', '40000000-0000-0000-0000-000000000001'),
  ('50000000-0000-0000-0000-000000000002', '10000000-0000-0000-0000-000000000004', '40000000-0000-0000-0000-000000000001');

select tests.authenticate_as('10000000-0000-0000-0000-000000000002');

select throws_ok(
  $$ insert into public.moderator_notifications (recipient_id, report_id)
     values ('10000000-0000-0000-0000-000000000003', '40000000-0000-0000-0000-000000000001') $$,
  '42501',
  null,
  'a user cannot create notifications'
);
select is_empty(
  $$ select id from public.moderator_notifications $$,
  'a user without notifications reads none'
);

select tests.authenticate_as('10000000-0000-0000-0000-000000000003');

select throws_ok(
  $$ insert into public.moderator_notifications (recipient_id, report_id)
     values ('10000000-0000-0000-0000-000000000003', '40000000-0000-0000-0000-000000000001') $$,
  '42501',
  null,
  'a moderator cannot create notifications either'
);
select results_eq(
  $$ select id from public.moderator_notifications $$,
  $$ values ('50000000-0000-0000-0000-000000000001'::uuid) $$,
  'a moderator reads only their own notifications'
);
select lives_ok(
  $$ update public.moderator_notifications set read_at = now()
     where id = '50000000-0000-0000-0000-000000000001' $$,
  'a moderator can mark their notification as read'
);
select throws_ok(
  $$ update public.moderator_notifications set recipient_id = '10000000-0000-0000-0000-000000000002'
     where id = '50000000-0000-0000-0000-000000000001' $$,
  '42501',
  null,
  'a moderator cannot change who receives a notification'
);
select throws_ok(
  $$ update public.moderator_notifications set report_id = '40000000-0000-0000-0000-000000000001'
     where id = '50000000-0000-0000-0000-000000000001' $$,
  '42501',
  null,
  'a moderator cannot change the report of a notification'
);
update public.moderator_notifications set read_at = now()
where id = '50000000-0000-0000-0000-000000000002';

select tests.clear_authentication();

select ok(
  (select read_at is null from public.moderator_notifications
   where id = '50000000-0000-0000-0000-000000000002'),
  'a moderator cannot mark the notifications of others as read'
);
select throws_ok(
  $$ insert into public.moderator_notifications (recipient_id, report_id)
     values ('10000000-0000-0000-0000-000000000003', '40000000-0000-0000-0000-000000000001') $$,
  '23505',
  null,
  'the same report cannot notify the same person twice'
);

select tests.authenticate_as_anon();

select throws_ok(
  $$ select id from public.moderator_notifications $$,
  '42501',
  null,
  'a visitor cannot read notifications'
);

select tests.clear_authentication();

delete from public.reports where id = '40000000-0000-0000-0000-000000000001';

select is_empty(
  $$ select id from public.moderator_notifications
     where report_id = '40000000-0000-0000-0000-000000000001' $$,
  'deleting the report deletes its notifications'
);

select ok(
  has_column_privilege('service_role', 'public.profiles', 'role', 'SELECT')
  and has_table_privilege('service_role', 'public.moderator_notifications', 'INSERT, SELECT'),
  'the notify-moderators function can find the moderators and save their notices with the secret key'
);

select * from finish();

rollback;
