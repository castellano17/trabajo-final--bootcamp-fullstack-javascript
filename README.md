# ReseñIt

Plataforma de reseñas de taquerías: descubre taquerías, publica reseñas con puntaje y fotos, y sigue la actividad en vivo.

Trabajo final del Bootcamp Fullstack JavaScript.

## Requisitos

- Node.js 24 (versión fijada en `.nvmrc`)
- pnpm 10
- Docker (para la base de datos local de Supabase)

## Correr en local

```bash
pnpm install
cp .env.example .env.local
echo "SUPABASE_AUTH_CAPTCHA_SECRET=1x0000000000000000000000000000000AA" > supabase/.env
pnpm db:start
pnpm dev
```

Completa `.env.local` con los valores de la tabla siguiente y abre <http://localhost:3000>.

## Variables de entorno

| Variable                               | Local                                                                       | Producción (Vercel)                   |
| -------------------------------------- | --------------------------------------------------------------------------- | ------------------------------------- |
| `NEXT_PUBLIC_SUPABASE_URL`             | `http://127.0.0.1:55321`                                                    | `https://<project-ref>.supabase.co`   |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | `PUBLISHABLE_KEY` de `pnpm exec supabase status`                            | Clave `sb_publishable_…` del proyecto |
| `NEXT_PUBLIC_TURNSTILE_SITE_KEY`       | `1x00000000000000000000AA` (clave de prueba de Cloudflare, siempre aprueba) | Site key del widget de Turnstile      |

`supabase/.env` solo lo usa el Supabase local: contiene la clave secreta de prueba de Turnstile. En producción la clave secreta vive únicamente en la configuración de Supabase Auth; la app nunca la ve.

## Autenticación

- Registro con email y contraseña (mínimo 8 caracteres, con mayúsculas, minúsculas y números) y confirmación por correo.
- Inicio y cierre de sesión, reenvío de la confirmación y recuperación de contraseña.
- Los campos de contraseña tienen un botón para mostrarla u ocultarla.
- La sesión se valida en el servidor con `getClaims()`. Los mensajes nunca revelan si un correo está registrado.
- Todos los formularios llevan Cloudflare Turnstile, que Supabase Auth valida en el servidor.
- Cabeceras de seguridad: Content Security Policy con `nonce` por petición, HSTS, `X-Content-Type-Options`, `Referrer-Policy` y `Permissions-Policy`.

En local los correos no se envían: se ven en Mailpit (<http://127.0.0.1:55324>).

### Configuración de producción

Supabase (<https://supabase.com/dashboard>, proyecto de producción):

1. **Authentication → URL Configuration**
   - Site URL: `https://trabajo-final-bootcamp-fullstack-ja.vercel.app`
   - Redirect URLs: `https://trabajo-final-bootcamp-fullstack-ja.vercel.app/**` y `https://*-castellano17s-projects.vercel.app/**` (previews de Vercel)
2. **Authentication → Sign In / Providers → Email**: activar _Confirm email_.
3. **Authentication → Sign In / Providers → Email → Password**: longitud mínima `8` y requisitos _Lowercase, uppercase letters and digits_.
4. **Authentication → Emails → SMTP Settings**: activar _Custom SMTP_ con Gmail.
   - Host `smtp.gmail.com`, puerto `587`.
   - Usuario y remitente: tu dirección de Gmail. Nombre del remitente: `ReseñIt`.
   - Contraseña: una contraseña de aplicación de Google (<https://myaccount.google.com/apppasswords>, requiere la verificación en dos pasos). Si un correo no llega, revisa la carpeta de spam.
5. **Authentication → Emails → Templates**
   - _Confirm signup_: asunto `Confirma tu cuenta en ReseñIt` y el contenido de `supabase/templates/confirmation.html`.
   - _Reset password_: asunto `Recupera tu contraseña de ReseñIt` y el contenido de `supabase/templates/recovery.html`.
6. **Authentication → Attack Protection**: activar _CAPTCHA protection_ con el proveedor _Turnstile_ y la secret key del widget.
7. **Project Settings → JWT Keys**: comprobar que la clave en uso es asimétrica (ECC o RSA), para que `getClaims()` valide el token sin llamar al servidor de Auth.
8. **Project Settings → API Keys**: copiar la clave `sb_publishable_…`.

Cloudflare (<https://dash.cloudflare.com> → Turnstile): crear un widget _Managed_ con el dominio `trabajo-final-bootcamp-fullstack-ja.vercel.app`. Turnstile no acepta comodines, así que para probar una preview hay que agregar en _Hostname Management_ el dominio de su rama, el que Vercel publica en el PR y que se mantiene en cada push (por ejemplo `trabajo-final-bootcamp-fullst-git-fd4654-castellano17s-projects.vercel.app`). El plan gratuito admite 10 dominios por widget. Si falta el dominio, el widget muestra el error `110200`.

Vercel (proyecto → **Settings → Environment Variables**): crear las tres variables `NEXT_PUBLIC_*` para _Production_ y _Preview_ y volver a desplegar.

## Perfil y avatares

- En `/perfil` cada usuario cambia su nombre (de 1 a 50 caracteres) y su foto. La cabecera muestra la foto, o las iniciales si no hay foto.
- La foto se cambia desde un modal: se arrastra la imagen o se elige con un clic, y en el celular también se puede tomar con la cámara. Después se encuadra moviéndola y con un zoom de 1× a 3×. El navegador recorta esa área a 512×512 en WebP antes de subirla, así que una foto de celular queda en unos 50 KB.
- Se aceptan JPEG, PNG y WebP de hasta 2 MB.
- Cómo se protegen los archivos:
  - El servidor revisa el tipo real del archivo por sus primeros bytes, no por la extensión ni por el tipo que declara el navegador.
  - El bucket `avatars` es público para lectura, pero sus políticas solo dejan subir, reemplazar y borrar dentro de la carpeta propia (`avatars/<id del usuario>/`).
  - `profiles.avatar_url` guarda la ruta del archivo, y una restricción de la base obliga a que esté en la carpeta del propio usuario: nadie puede usar una imagen externa ni la de otro usuario.
  - Cada subida usa un nombre de archivo nuevo y borra el anterior, así que ninguna caché muestra una foto vieja y no se acumulan archivos.
- El bucket y sus políticas los crea la migración `create_avatars_bucket`. En producción los aplica `deploy-db`; no hay que configurar nada en el panel de Supabase.

## Lugares

- `/lugares` lista las taquerías de 12 en 12, ordenadas por mejor promedio, luego por más reseñas y luego por nombre. Se pueden filtrar por categoría y buscar por nombre; los filtros viven en la URL (`?categoria=birria&q=don&pagina=2`), así que un enlace filtrado se puede compartir y funciona sin JavaScript.
- `/lugares/<slug>` (por ejemplo `/lugares/tacos-el-guero`) muestra la ficha del lugar de inmediato, y las reseñas visibles llegan después con `Suspense` mientras se ve un esqueleto de carga. Las reseñas ocultas por moderación no aparecen para nadie en esta página.

| Acción                                 | Visitante | Usuario | Moderador | Admin |
| -------------------------------------- | --------- | ------- | --------- | ----- |
| Ver el listado y la página de un lugar | Sí        | Sí      | Sí        | Sí    |
| Crear, editar y borrar lugares         | No        | No      | No        | Sí    |

Cómo se protege la gestión:

- Los botones "Nuevo lugar", "Editar" y "Borrar" solo se muestran al admin, y los formularios de `/lugares/nuevo` y `/lugares/<slug>/editar` responden 404 a cualquier otra sesión.
- Las Server Actions comprueban que quien llama sea admin antes de tocar la base, y las políticas de RLS de `places` vuelven a exigirlo en cada escritura.
- Borrar un lugar borra también sus reseñas y los archivos de sus fotos en el bucket. El diálogo de confirmación dice cuántas reseñas se van a borrar, incluidas las ocultas.

En producción no hay lugares al principio: el admin los crea desde `/lugares/nuevo` (ver "Primer administrador en producción"). En local, el seed trae 15 taquerías y una reseña oculta.

## Reseñas

- Desde la página del lugar, "Escribir reseña" lleva a `/lugares/<slug>/resena`. Sin sesión, primero pasa por `/iniciar-sesion` y después vuelve al formulario. Si ya tienes reseña de ese lugar, aparecen "Editar tu reseña" y "Borrar", y el formulario llega con tu reseña cargada.
- Cada usuario tiene una sola reseña por lugar: puntaje de 1 a 5, texto de 1 a 2000 caracteres y hasta 3 fotos. Si otra pestaña ya la publicó, el formulario avisa "Ya escribiste una reseña de este lugar." en lugar de sobrescribirla.
- El promedio y la cantidad de reseñas los recalcula un trigger de la base. Al publicar, editar o borrar, se refrescan la página del lugar, el listado y el inicio.
- Si un moderador ocultó tu reseña, la página del lugar te lo avisa. Puedes editarla o borrarla, pero sigue oculta.

Fotos:

- El navegador las achica a WebP de hasta 1600 px por lado, sin recortarlas. Así pesan mucho menos y pierden sus datos internos, incluida la ubicación GPS.
- Se aceptan JPEG, PNG y WebP de hasta 2 MB cada una. El servidor revisa el tipo real por los primeros bytes, y la base vuelve a exigir el máximo de 3 fotos con un trigger.
- Se guardan en el bucket `review-photos` (público para lectura, 2 MB por archivo) en `review-photos/<id del usuario>/<id de la reseña>/<uuid>.webp`. `review_photos.storage_path` guarda la ruta, nunca la URL.
- Si una subida falla, la Server Action borra los archivos que alcanzó a subir y, si la reseña era nueva, también la reseña. Al quitar una foto o borrar la reseña, también se borran sus archivos del bucket.
- La tarjeta de cada reseña muestra las miniaturas. Al tocar una, se abre una galería en esa foto: se pasa de una a otra con las flechas, deslizando con el dedo, con ← y → o tocando las miniaturas de abajo, y se detiene en la primera y en la última (`Carousel` de shadcn, con `embla-carousel-react`). Con una sola foto, se ve solo esa foto, sin controles.

| Acción                                     | Visitante | Usuario | Moderador | Admin |
| ------------------------------------------ | --------- | ------- | --------- | ----- |
| Ver las reseñas visibles y sus fotos       | Sí        | Sí      | Sí        | Sí    |
| Publicar, editar y borrar su propia reseña | No        | Sí      | Sí        | Sí    |
| Editar o borrar la reseña de otra persona  | No        | No      | No        | No    |

Cómo se protegen las fotos:

- Las políticas del bucket solo dejan subir y borrar dentro de la carpeta propia (`review-photos/<id del usuario>/`).
- La política de `review_photos` exige que la reseña sea tuya y que la ruta empiece con `<tu id>/<id de tu reseña>/`, y una restricción de la base valida su formato. Nadie puede registrar como suya la foto de otra persona.
- El bucket y sus políticas los crea la migración `create_review_photos_bucket`. En producción los aplica `deploy-db`.

## Compartir un lugar

- Cada lugar tiene una URL corta y legible, como `/lugares/tacos-el-guero`. La base genera el slug a partir del nombre al crear el lugar: minúsculas, sin acentos y con guiones. Es único (`-2`, `-3`…), `nuevo` está reservado y nunca cambia, ni al renombrar el lugar, así los QR impresos siguen funcionando.
- Los enlaces viejos con el id (`/lugares/<uuid>`, `/lugares/<uuid>/resena` y `/lugares/<uuid>/editar`) redirigen de forma permanente a la URL con slug.
- "Compartir" aparece en la página de cada lugar, con o sin sesión. Abre un diálogo con el QR, la URL corta, "Descargar QR" (`qr-<slug>.png`), "Copiar enlace" y, en los navegadores que pueden, "Compartir", que abre el menú del sistema con la imagen y el enlace.
- El QR lo genera el servidor en `/lugares/<slug>/qr` con la librería `qrcode`: un PNG negro sobre blanco que lleva a la página del lugar. En producción usa el dominio principal (`VERCEL_PROJECT_PRODUCTION_URL`, una variable de sistema de Vercel), aunque la página se abra desde la URL de un despliegue. En local y en preview usa el dominio de la petición, así que **solo se imprimen los QR de producción**: un QR de preview deja de funcionar cuando se borra ese despliegue.
- Al pegar el enlace en WhatsApp o en redes, la vista previa muestra el nombre del lugar y su descripción, o su dirección si no tiene descripción (Open Graph).
- La dirección abre Google Maps en una pestaña nueva. Si el admin pegó un "Enlace de Google Maps" en el formulario, abre ese pin; si no, busca la dirección. Solo se aceptan enlaces `https` de Google Maps (`maps.app.goo.gl`, `goo.gl/maps`, `google.com/maps` y `maps.google.com`), y la base vuelve a exigirlo.
- Las columnas `slug` y `maps_url` las crea la migración `add_place_slug_and_maps_url`. La migración `allow_admin_delete_review_photo_files` deja que el admin borre las fotos de reseñas ajenas, que es lo que hace al borrar un lugar.

## Comentarios y votos

- Cada reseña tiene su página en `/lugares/<slug>/resenas/<id>`, con la reseña completa, todos sus comentarios (del más viejo al más nuevo) y el formulario para comentar. La fecha de cada reseña en la página del lugar lleva ahí, y los enlaces con el id del lugar redirigen a la URL con slug.
- En la página del lugar, cada reseña muestra sus 2 comentarios más recientes y, si tiene más, "Ver los N comentarios". "Comentar" lleva al formulario del detalle. Sin sesión aparece "Inicia sesión para comentar", que vuelve al detalle después de entrar.
- Un comentario tiene de 1 a 1000 caracteres. Su autor lo edita en el mismo lugar, y entonces muestra "(editado)", o lo borra después de confirmar.
- "Útil" marca y desmarca la reseña de otra persona. El contador cambia al instante con `useOptimistic` y, si no se pudo guardar, vuelve a como estaba y muestra el error. En tu propia reseña se ve cuántos la marcaron, sin el botón. Sin sesión, el botón lleva a iniciar sesión y vuelve a la misma página.
- `reviews.helpful_count` y `reviews.comment_count` los mantienen los triggers `count_review_votes` y `count_review_comments`. Suman o restan 1 sobre el valor guardado, así dos votos al mismo tiempo no se pisan, y nadie los puede escribir desde la app. Un voto o un comentario no cambia la fecha de edición de la reseña ni recalcula el promedio del lugar.
- Si la reseña se oculta o se borra mientras alguien escribe, el formulario avisa "Esta reseña ya no acepta comentarios.".
- El detalle de una reseña oculta muestra "no encontrado" a los demás. Su autor, los moderadores y el admin la ven con un aviso, sin "Útil" ni formulario.

| Acción                                          | Visitante | Usuario | Moderador | Admin |
| ----------------------------------------------- | --------- | ------- | --------- | ----- |
| Ver los comentarios y votos de reseñas visibles | Sí        | Sí      | Sí        | Sí    |
| Comentar una reseña visible                     | No        | Sí      | Sí        | Sí    |
| Editar y borrar sus propios comentarios         | No        | Sí      | Sí        | Sí    |
| Editar o borrar el comentario de otra persona   | No        | No      | No        | No    |
| Marcar como útil la reseña de otra persona      | No        | Sí      | Sí        | Sí    |
| Marcar como útil su propia reseña o una oculta  | No        | No      | No        | No    |

Cómo se protegen:

- Las políticas de `comments` y `review_votes` solo dejan comentar o votar reseñas visibles y a nombre propio, y editar o borrar lo propio. Leer comentarios y votos depende de poder leer la reseña, así que los de una reseña oculta tampoco salen por la API.
- Las columnas y los triggers los crea la migración `add_review_counters`. En producción los aplica `deploy-db`.

## Tiempo real

- La página de cada lugar y la de detalle de cada reseña se actualizan solas cuando otro usuario publica o edita una reseña, comenta o marca "Útil", sin recargar. El promedio y la cantidad de reseñas de la ficha cambian junto con la lista.
- Escuchan con Supabase Realtime (`postgres_changes`) los cambios de la tabla `reviews`: altas y cambios de las reseñas del lugar (`place_id=eq.<id>`), o los cambios de esa reseña en el detalle (`id=eq.<id>`). Comentar o votar ya cambia la fila de la reseña, porque suma o resta en `comment_count` y `helpful_count`, así que no hace falta escuchar `comments` ni `review_votes`.
- El evento no se usa como dato: solo avisa que hay que pedir la página de nuevo al servidor (`router.refresh()`). Así, la lista la sigue armando el servidor con RLS, y lo que escribiste en un formulario no se pierde. Varios cambios seguidos se juntan en un solo refresco, con una espera de 500 ms configurable en `src/lib/realtime/config.ts`.
- Realtime aplica a cada suscriptor las mismas políticas `select` de `reviews`: un visitante nunca recibe una reseña oculta. La suscripción usa la sesión del navegador, y se cierra al salir de la página.
- Si Realtime no conecta, la página funciona igual que antes, sin avisos ni errores.

Lo que no llega en vivo, y por qué:

- Una reseña borrada: Supabase no puede filtrar los borrados por lugar, y con RLS solo envía el id. Desaparece al recargar.
- Una reseña que ocultó el moderador: RLS ya no envía ese cambio a quien no puede verla. Deja de verse al recargar y no cuenta en el promedio.
- Un comentario editado: editar no cambia la fila de la reseña. Se ve con el próximo cambio o al recargar.

La migración `add_reviews_to_realtime` suma `reviews` a la publicación `supabase_realtime`, y en producción la aplica `deploy-db`. En CI, el job `e2e` arranca Supabase con Realtime para probarlo con dos navegadores.

## Denuncias y moderación

- Cualquier usuario con sesión puede denunciar la reseña de otra persona con "Denunciar", desde la página del lugar o desde el detalle. Elige un motivo ("Spam o publicidad", "Lenguaje ofensivo", "No habla del lugar", "Información falsa" u "Otro", que pide escribirlo), y el motivo se guarda como texto en `reports.reason`. Una vez enviada, el botón pasa a "Ya la denunciaste". Cada usuario denuncia una sola vez por reseña, y una reseña oculta no se puede denunciar.
- El moderador y el admin ven "Moderación" en el header y entran a `/moderacion`. Cualquier otro usuario recibe "no encontrado", y un visitante va a iniciar sesión.
- "Pendientes" muestra una fila por reseña denunciada, primero las que tienen más denuncias, con cada motivo y quién lo envió. "Ocultar reseña" acepta todas sus denuncias pendientes y oculta la reseña; "Descartar" las rechaza y la reseña sigue visible.
- "Ocultas" lista las reseñas ocultas con "Volver a mostrar".
- Al ocultar o volver a mostrar, el promedio y la cantidad del lugar se recalculan, y el autor ve el aviso de reseña oculta. Las denuncias nunca ocultan una reseña solas: siempre decide un moderador.

| Acción                                              | Visitante | Usuario | Moderador | Admin |
| --------------------------------------------------- | --------- | ------- | --------- | ----- |
| Denunciar la reseña de otra persona (una vez)       | No        | Sí      | Sí        | Sí    |
| Ver sus propias denuncias                           | No        | Sí      | Sí        | Sí    |
| Ver todas las denuncias y quién las envió           | No        | No      | Sí        | Sí    |
| Ocultar una reseña denunciada o descartar denuncias | No        | No      | Sí        | Sí    |
| Volver a mostrar una reseña oculta                  | No        | No      | Sí        | Sí    |

### Aviso al moderador

- Cada denuncia nueva dispara la Edge Function `notify-moderators` (`supabase/functions/notify-moderators/`). La llama `reportReview` justo después de guardar la denuncia, con la sesión del usuario.
- La función verifica la sesión con `getClaims()` y comprueba que la denuncia sea de quien llama y siga pendiente. Después guarda un aviso por cada moderador y admin en `moderator_notifications`, con la clave secreta que Supabase le da (`SUPABASE_SECRET_KEYS`). Esa clave nunca llega a la app, y un usuario no puede crear avisos desde la app.
- Responde 400 con un cuerpo inválido, 401 sin una sesión válida y 404 si la denuncia no existe, no es tuya o ya se resolvió. Llamarla dos veces con la misma denuncia no duplica avisos.
- El header muestra "Moderación (N)" con los avisos sin leer, también en el menú del celular. El número se vuelve a pedir al cambiar de página, y abrir `/moderacion` marca como leídos los avisos de ese moderador, no los de los demás.
- Si la función falla o todavía no está publicada, la denuncia queda guardada igual, el usuario ve el mismo mensaje y se registra `report.notify_failed`. El moderador igual la ve en la cola.
- La función tiene `verify_jwt` apagado en `supabase/config.jsonc`, porque verifica la sesión en su código, como recomienda Supabase con las claves de firma nuevas. Corre en Deno, así que queda fuera del typecheck y del lint de Next.
- En local la sirve `pnpm db:start`. Si el runtime de Edge Functions está apagado, `pnpm exec supabase functions serve` la levanta. En producción la publica `deploy-db`, después de las migraciones. La tabla la crea la migración `create_moderator_notifications`.

Cómo se protege:

- La política `Reporters read their own reports` deja a cada usuario leer solo sus denuncias, y solo el moderador y el admin leen todas.
- `resolve_review_reports` resuelve en una sola transacción todas las denuncias pendientes de una reseña, y exige el rol de moderador o admin. Si dos moderadores actúan a la vez, el segundo recibe "Esta reseña ya no tiene denuncias pendientes.". Al aceptar, un trigger oculta la reseña.
- Las Server Actions de `/moderacion` revisan el rol antes de tocar la base, y la función lo vuelve a exigir.
- La política y la función las crea la migración `add_own_reports_and_bulk_resolution`. En producción las aplica `deploy-db`.

## Logs

La app escribe una línea JSON por evento de autenticación, de perfil, de gestión de lugares y de reseñas en la salida estándar, que Vercel muestra en **Logs**. Cada línea tiene `level`, `event`, `timestamp` y contexto como `userId` o `reason`:

```json
{
  "level": "warn",
  "event": "auth.sign_in.failed",
  "timestamp": "2026-11-27T00:44:33.065Z",
  "reason": "invalid_credentials"
}
```

| Evento                                                                                   | Nivel       | Para qué sirve                                                                                                                                              |
| ---------------------------------------------------------------------------------------- | ----------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `auth.sign_up.requested`, `auth.sign_up.confirmed`                                       | info        | Medir cuántos registros llegan a confirmarse                                                                                                                |
| `auth.sign_in.succeeded`, `auth.sign_out`                                                | info        | Auditar el acceso de cada usuario                                                                                                                           |
| `auth.sign_in.failed`                                                                    | warn        | Detectar intentos de fuerza bruta (`invalid_credentials`) o cuentas sin confirmar                                                                           |
| `auth.sign_up.failed`, `auth.confirmation.resend_failed`, `auth.password_reset.failed`   | warn        | Detectar CAPTCHA fallidos o límites de envío alcanzados                                                                                                     |
| `auth.confirmation.resent`, `auth.password_reset.requested`                              | info        | Seguir los envíos de correo cuando alguien dice que no le llegó                                                                                             |
| `auth.password_reset.verified`, `auth.password.updated`, `auth.password.update_failed`   | info / warn | Auditar los cambios de contraseña                                                                                                                           |
| `auth.confirm.failed`                                                                    | warn        | Detectar enlaces vencidos o manipulados (`otp_expired`, `malformed_link`)                                                                                   |
| `profile.display_name.updated`, `profile.avatar.updated`, `profile.avatar.removed`       | info        | Auditar los cambios de perfil                                                                                                                               |
| `profile.avatar.rejected`                                                                | warn        | Detectar archivos que no son imágenes (`unsupported_type`) o demasiado grandes (`too_large`)                                                                |
| `profile.update.failed`                                                                  | warn        | Detectar fallos al guardar en la base o en Storage, incluido un avatar anterior que no se pudo borrar                                                       |
| `place.created`, `place.updated`, `place.deleted`                                        | info        | Auditar qué admin cambió el catálogo de lugares y cuándo                                                                                                    |
| `place.save_failed`                                                                      | warn        | Detectar fallos al guardar o borrar un lugar, incluidas las fotos que no se pudieron leer (`photo_read_failed`) o borrar del bucket (`photo_delete_failed`) |
| `review.created`, `review.updated`, `review.deleted`                                     | info        | Auditar quién publicó, cambió o borró cada reseña                                                                                                           |
| `review.photo.rejected`                                                                  | warn        | Detectar fotos que no son imágenes (`unsupported_type`), demasiado grandes (`too_large`) o de más (`too_many`)                                              |
| `review.save_failed`, `review.delete_failed`                                             | warn        | Detectar fallos al guardar o borrar una reseña, como una reseña duplicada (`23505`) o una foto que no se pudo subir o borrar                                |
| `comment.created`, `comment.updated`, `comment.deleted`                                  | info        | Auditar quién comentó, editó o borró cada comentario                                                                                                        |
| `comment.save_failed`                                                                    | warn        | Detectar fallos al comentar, editar o borrar, como una reseña que se ocultó o se borró mientras alguien escribía (`42501`, `23503`)                         |
| `review.vote_failed`                                                                     | warn        | Detectar fallos al marcar o desmarcar una reseña como útil                                                                                                  |
| `report.created`                                                                         | info        | Auditar quién denunció cada reseña                                                                                                                          |
| `report.save_failed`                                                                     | warn        | Detectar denuncias repetidas (`23505`) o de reseñas que se ocultaron o borraron (`42501`, `23503`)                                                          |
| `moderation.review_hidden`, `moderation.reports_dismissed`, `moderation.review_restored` | info        | Auditar qué moderador ocultó, descartó o volvió a mostrar cada reseña, y cuántas denuncias resolvió                                                         |
| `moderation.action_failed`                                                               | warn        | Detectar acciones que llegaron tarde, como una reseña que otro moderador ya resolvió (`P0002`)                                                              |
| `report.notify_failed`                                                                   | warn        | Detectar denuncias que se guardaron pero no avisaron al moderador, por ejemplo si la función no estaba publicada                                            |
| `moderation.report_notified`, `moderation.report_notify_failed`                          | info / warn | Logs de la Edge Function: cuántos avisos dejó cada denuncia, o por qué falló, sin nombres ni correos                                                        |

Qué no se registra y por qué: correos, contraseñas, tokens, cookies ni nombres de archivo. El logger descarta cualquier campo cuyo nombre contenga `email`, `password`, `token`, `secret` o `cookie`, aunque se le pase por error. Así los logs sirven para investigar incidentes sin convertirse en una fuga de datos personales.

## Base de datos local

La base de datos corre con la CLI de Supabase en Docker. Los puertos usan el rango `553xx` para no chocar con otros proyectos de Supabase:

| Servicio      | URL                                                       |
| ------------- | --------------------------------------------------------- |
| API           | <http://127.0.0.1:55321>                                  |
| Postgres      | `postgresql://postgres:postgres@127.0.0.1:55322/postgres` |
| Studio        | <http://127.0.0.1:55323>                                  |
| Correo (test) | <http://127.0.0.1:55324>                                  |

| Comando         | Qué hace                                                           |
| --------------- | ------------------------------------------------------------------ |
| `pnpm db:start` | Levanta Supabase en local                                          |
| `pnpm db:stop`  | Lo detiene                                                         |
| `pnpm db:reset` | Recrea la base: aplica todas las migraciones y `supabase/seed.sql` |
| `pnpm db:test`  | Corre los tests de base de datos (pgTAP) de `supabase/tests`       |
| `pnpm db:types` | Regenera `src/types/database.ts` a partir del esquema              |

Después de cambiar el esquema hay que crear una migración nueva con `pnpm exec supabase migration new <nombre>` y regenerar los tipos con `pnpm db:types`. Las migraciones ya aplicadas no se modifican.

### Cuentas de prueba

El seed crea tres cuentas, solo en local, todas con la contraseña `password123`:

| Email                    | Rol       |
| ------------------------ | --------- |
| `user@resenit.test`      | usuario   |
| `moderator@resenit.test` | moderador |
| `admin@resenit.test`     | admin     |

### Primer administrador en producción

Todos los usuarios nacen con el rol `user` y nadie puede cambiar su propio rol. Para crear el primer admin, regístrate en la app y ejecuta esto una sola vez en el SQL Editor del proyecto de Supabase:

```sql
update public.profiles
set role = 'admin'
where id = (select id from auth.users where email = 'tu-email@ejemplo.com');
```

A partir de ahí, los roles se gestionan desde la app con la función `set_user_role`, que solo pueden usar los administradores.

## Modelo de datos

El esquema usa nombres en inglés. Equivalencia con los campos de la consigna:

| Tabla           | Consigna                                                              | Esquema                                                                        |
| --------------- | --------------------------------------------------------------------- | ------------------------------------------------------------------------------ |
| `profiles`      | nombre, avatar_url, rol (usuario, moderador, admin)                   | `display_name`, `avatar_url`, `role` (user, moderator, admin)                  |
| `places`        | nombre, categoría, descripción, dirección, promedio, cantidad_reseñas | `name`, `category`, `description`, `address`, `average_rating`, `review_count` |
| `reviews`       | puntaje, texto, oculta                                                | `rating`, `body`, `is_hidden`                                                  |
| `review_photos` | storage_path                                                          | `storage_path`                                                                 |
| `comments`      | texto                                                                 | `body`                                                                         |
| `review_votes`  | review_id, user_id                                                    | `review_id`, `user_id`                                                         |
| `reports`       | reportado_por, motivo, estado                                         | `reported_by`, `reason`, `status` (pending, accepted, rejected)                |

## Créditos de las fotos

Las fotos de la portada son de [Unsplash](https://unsplash.com) y se usan bajo la [licencia de Unsplash](https://unsplash.com/license). Están optimizadas en WebP dentro de `public/images/`.

| Archivo                 | Autor          | Foto original                             |
| ----------------------- | -------------- | ----------------------------------------- |
| `tacos-callejeros.webp` | Joshua Soliz   | <https://unsplash.com/photos/4xwEQ6IIubA> |
| `tacos-con-limon.webp`  | Tai's Captures | <https://unsplash.com/photos/JiRSy0GfqPA> |
| `letrero-de-tacos.webp` | Jason Leung    | <https://unsplash.com/photos/7UxRDi7Z9KA> |
