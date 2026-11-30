insert into auth.users (
  id, instance_id, aud, role, email, encrypted_password, email_confirmed_at,
  raw_app_meta_data, raw_user_meta_data, created_at, updated_at,
  confirmation_token, recovery_token, email_change_token_new, email_change
)
select
  seed_user.id,
  '00000000-0000-0000-0000-000000000000',
  'authenticated',
  'authenticated',
  seed_user.email,
  extensions.crypt('password123', extensions.gen_salt('bf')),
  now(),
  '{"provider": "email", "providers": ["email"]}'::jsonb,
  jsonb_build_object('display_name', seed_user.display_name),
  now(),
  now(),
  '', '', '', ''
from (
  values
    ('a0000000-0000-0000-0000-000000000001'::uuid, 'user@resenit.test', 'Usuaria Demo'),
    ('a0000000-0000-0000-0000-000000000002'::uuid, 'moderator@resenit.test', 'Moderador Demo'),
    ('a0000000-0000-0000-0000-000000000003'::uuid, 'admin@resenit.test', 'Admin Demo')
) as seed_user (id, email, display_name);

insert into auth.identities (
  id, user_id, provider_id, provider, identity_data, last_sign_in_at, created_at, updated_at
)
select
  gen_random_uuid(),
  users.id,
  users.id::text,
  'email',
  jsonb_build_object('sub', users.id::text, 'email', users.email, 'email_verified', true),
  now(),
  now(),
  now()
from auth.users
where users.email like '%@resenit.test';

update public.profiles set role = 'moderator' where id = 'a0000000-0000-0000-0000-000000000002';
update public.profiles set role = 'admin' where id = 'a0000000-0000-0000-0000-000000000003';

insert into public.places (id, name, category, description, address, created_by) values
  ('b0000000-0000-0000-0000-000000000001', 'Tacos El Güero', 'pastor',
   'Tacos al pastor con piña asada al trompo.', 'Av. Insurgentes Sur 1234, Ciudad de México',
   'a0000000-0000-0000-0000-000000000003'),
  ('b0000000-0000-0000-0000-000000000002', 'Birria Don Pepe', 'birria',
   'Birria de res con consomé y tortillas hechas a mano.', 'Calle Morelos 45, Guadalajara',
   'a0000000-0000-0000-0000-000000000003'),
  ('b0000000-0000-0000-0000-000000000003', 'Suadero La Esquina', 'suadero',
   'Puesto callejero de suadero y longaniza.', 'Eje Central 210, Ciudad de México',
   'a0000000-0000-0000-0000-000000000003'),
  ('b0000000-0000-0000-0000-000000000004', 'Carnitas Michoacán', 'carnitas',
   'Carnitas estilo Quiroga por kilo o en taco.', 'Av. Revolución 880, Morelia',
   'a0000000-0000-0000-0000-000000000003'),
  ('b0000000-0000-0000-0000-000000000005', 'Mariscos El Faro', 'mariscos',
   'Tacos de pescado y camarón capeado.', 'Malecón 15, Ensenada',
   'a0000000-0000-0000-0000-000000000003');

insert into public.reviews (place_id, user_id, rating, body) values
  ('b0000000-0000-0000-0000-000000000001', 'a0000000-0000-0000-0000-000000000001', 5,
   'El mejor pastor que he probado, la salsa verde es increíble.'),
  ('b0000000-0000-0000-0000-000000000001', 'a0000000-0000-0000-0000-000000000002', 4,
   'Muy buenos tacos, aunque hay que esperar en la noche.'),
  ('b0000000-0000-0000-0000-000000000002', 'a0000000-0000-0000-0000-000000000001', 4,
   'El consomé está riquísimo. Las porciones son generosas.'),
  ('b0000000-0000-0000-0000-000000000002', 'a0000000-0000-0000-0000-000000000003', 5,
   'Birria perfecta para un domingo.'),
  ('b0000000-0000-0000-0000-000000000003', 'a0000000-0000-0000-0000-000000000002', 3,
   'Sabor correcto, pero la tortilla llegó fría.');

insert into public.reviews (id, place_id, user_id, rating, body, is_hidden) values
  ('c0000000-0000-0000-0000-000000000001', 'b0000000-0000-0000-0000-000000000004',
   'a0000000-0000-0000-0000-000000000001', 2, 'Las carnitas estaban secas esta vez.', true);

insert into public.places (id, name, category, description, address, created_by) values
  ('b0000000-0000-0000-0000-000000000006', 'Barbacoa Los Compadres', 'barbacoa',
   'Barbacoa de borrego en hoyo, solo los fines de semana.', 'Carretera México-Pachuca km 32, Tizayuca',
   'a0000000-0000-0000-0000-000000000003'),
  ('b0000000-0000-0000-0000-000000000007', 'Tacos de Canasta Doña Lupe', 'canasta',
   'Tacos sudados de chicharrón, papa y frijol.', 'Salida del metro Hidalgo, Ciudad de México',
   'a0000000-0000-0000-0000-000000000003'),
  ('b0000000-0000-0000-0000-000000000008', 'Guisados La Abuela', 'guisado',
   'Más de veinte guisados caseros cada día.', 'Calle Durango 87, Ciudad de México',
   'a0000000-0000-0000-0000-000000000003'),
  ('b0000000-0000-0000-0000-000000000009', 'El Trompo de Oro', 'pastor',
   'Pastor con piña y salsas de molcajete.', 'Av. Vallarta 1520, Guadalajara',
   'a0000000-0000-0000-0000-000000000003'),
  ('b0000000-0000-0000-0000-000000000010', 'Birriería La Tapatía', 'birria',
   'Birria de chivo estilo Jalisco.', 'Av. Chapultepec 300, Guadalajara',
   'a0000000-0000-0000-0000-000000000003'),
  ('b0000000-0000-0000-0000-000000000011', 'Suadero El Primo', 'suadero',
   'Suadero y tripa dorada hasta la madrugada.', 'Calzada de Tlalpan 1500, Ciudad de México',
   'a0000000-0000-0000-0000-000000000003'),
  ('b0000000-0000-0000-0000-000000000012', 'Mariscos La Güera', 'mariscos',
   'Tacos gobernador y de marlin.', 'Av. Juárez 45, Mazatlán',
   'a0000000-0000-0000-0000-000000000003'),
  ('b0000000-0000-0000-0000-000000000013', 'Taquería Los Cocuyos', 'other',
   'Cabeza, lengua y longaniza desde hace cincuenta años.', 'Bolívar 56, Ciudad de México',
   'a0000000-0000-0000-0000-000000000003'),
  ('b0000000-0000-0000-0000-000000000014', 'Canastas El Güerito', 'canasta',
   'Canasta de adobo y de mole verde.', 'Av. Universidad 900, Ciudad de México',
   'a0000000-0000-0000-0000-000000000003'),
  ('b0000000-0000-0000-0000-000000000015', 'Tacos Árabes Puebla', 'other',
   'Tacos árabes en pan pita con chipotle.', 'Calle 5 de Mayo 210, Puebla',
   'a0000000-0000-0000-0000-000000000003');

insert into public.reviews (place_id, user_id, rating, body) values
  ('b0000000-0000-0000-0000-000000000009', 'a0000000-0000-0000-0000-000000000001', 5,
   'El pastor más jugoso de Guadalajara.'),
  ('b0000000-0000-0000-0000-000000000009', 'a0000000-0000-0000-0000-000000000002', 4,
   'Buenas salsas, el lugar se llena rápido.'),
  ('b0000000-0000-0000-0000-000000000010', 'a0000000-0000-0000-0000-000000000003', 4,
   'Consomé potente y tortillas recién hechas.'),
  ('b0000000-0000-0000-0000-000000000013', 'a0000000-0000-0000-0000-000000000001', 5,
   'Los tacos de cabeza son una tradición que vale la fila.');

insert into public.comments (review_id, user_id, body, created_at, updated_at)
select reviews.id, seed_comment.user_id, seed_comment.body, seed_comment.created_at, seed_comment.created_at
from (
  values
    ('a0000000-0000-0000-0000-000000000002'::uuid, '¿Pediste la salsa de la casa? Es la de habanero.', now() - interval '3 hours'),
    ('a0000000-0000-0000-0000-000000000001'::uuid, 'Sí, la verde. La de habanero la pruebo la próxima.', now() - interval '2 hours'),
    ('a0000000-0000-0000-0000-000000000003'::uuid, 'Confirmo, el pastor sale directo del trompo.', now() - interval '1 hour')
) as seed_comment (user_id, body, created_at)
join public.reviews
  on reviews.place_id = 'b0000000-0000-0000-0000-000000000001'
  and reviews.user_id = 'a0000000-0000-0000-0000-000000000001';

insert into public.review_votes (review_id, user_id)
select reviews.id, seed_vote.user_id
from (
  values
    ('b0000000-0000-0000-0000-000000000001'::uuid, 'a0000000-0000-0000-0000-000000000001'::uuid, 'a0000000-0000-0000-0000-000000000002'::uuid),
    ('b0000000-0000-0000-0000-000000000001'::uuid, 'a0000000-0000-0000-0000-000000000001'::uuid, 'a0000000-0000-0000-0000-000000000003'::uuid),
    ('b0000000-0000-0000-0000-000000000001'::uuid, 'a0000000-0000-0000-0000-000000000002'::uuid, 'a0000000-0000-0000-0000-000000000003'::uuid),
    ('b0000000-0000-0000-0000-000000000009'::uuid, 'a0000000-0000-0000-0000-000000000001'::uuid, 'a0000000-0000-0000-0000-000000000003'::uuid)
) as seed_vote (place_id, author_id, user_id)
join public.reviews
  on reviews.place_id = seed_vote.place_id
  and reviews.user_id = seed_vote.author_id;
