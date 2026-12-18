# ReseñIt

Plataforma de reseñas de taquerías: descubre taquerías, publica reseñas con puntaje y fotos, y sigue la actividad en vivo.

Trabajo final del Bootcamp Fullstack JavaScript.

Producción: <https://trabajo-final-bootcamp-fullstack-ja.vercel.app> · [Demo en video](https://youtu.be/FcBsWVFHBXg)

## Índice

- [Requisitos](#requisitos)
- [Correr en local](#correr-en-local)
- [Variables de entorno](#variables-de-entorno)
- [Autenticación](#autenticación)
- [Perfil y avatares](#perfil-y-avatares)
- [Lugares](#lugares)
- [Reseñas](#reseñas)
- [Compartir un lugar](#compartir-un-lugar)
- [Comentarios y votos](#comentarios-y-votos)
- [Tiempo real](#tiempo-real)
- [Denuncias y moderación](#denuncias-y-moderación)
- [Búsqueda](#búsqueda)
- [Perfil público e insignias](#perfil-público-e-insignias)
- [Permisos por rol (RLS)](#permisos-por-rol-rls)
- [Modelo de datos](#modelo-de-datos)
- [Decisiones de diseño](#decisiones-de-diseño)
- [Logs](#logs)
- [Base de datos local](#base-de-datos-local)
- [Demo](#demo)
- [Próximas mejoras](#próximas-mejoras)
- [Créditos de las fotos](#créditos-de-las-fotos)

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

- `/lugares` lista las taquerías de 12 en 12, ordenadas por mejor promedio, luego por más reseñas y luego por nombre. Se pueden filtrar por categoría y buscar por nombre, palabras o significado (ver [Búsqueda](#búsqueda)); los filtros viven en la URL (`?categoria=birria&q=don&pagina=2`), así que un enlace filtrado se puede compartir y funciona sin JavaScript.
- `/lugares/<slug>` (por ejemplo `/lugares/tacos-el-guero`) muestra la ficha del lugar de inmediato, y las reseñas visibles llegan después con `Suspense` mientras se ve un esqueleto de carga. Las reseñas ocultas por moderación no aparecen para nadie en esta página.

Quién puede hacer qué, y cómo lo exige la base: ver [Permisos por rol (RLS)](#permisos-por-rol-rls).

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

Quién puede hacer qué, y cómo lo exige la base: ver [Permisos por rol (RLS)](#permisos-por-rol-rls).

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
- La vista previa también lleva una imagen: una tarjeta de 1200×630 con la categoría, el nombre, la dirección, las estrellas, el promedio y la cantidad de reseñas, que `next/og` genera en `/lugares/<slug>/opengraph-image` con el promedio del momento. El resto del sitio comparte una imagen de marca (`/opengraph-image`). La URL absoluta sale de `metadataBase`, que usa el mismo origen que el QR. Las fuentes de la marca están en `src/assets/fonts/` (licencia OFL), y como `next/og` no lee variables CSS ni `oklch()`, los colores se copian en hex y un test los compara con `globals.css`.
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

Quién puede hacer qué, y cómo lo exige la base: ver [Permisos por rol (RLS)](#permisos-por-rol-rls).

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

Quién puede hacer qué, y cómo lo exige la base: ver [Permisos por rol (RLS)](#permisos-por-rol-rls).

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

## Búsqueda

El buscador de `/lugares` (y el del inicio, que lleva ahí) encuentra taquerías por lo que la gente cuenta en sus reseñas, aunque no use las mismas palabras: "caldo caliente para el invierno" encuentra una reseña que habla de un "consomé humeante".

- La función SQL `search_places` combina tres señales con _Reciprocal Rank Fusion_: el nombre que contiene el texto (que, como antes, sale primero), las palabras y el significado.
- **Palabras:** búsqueda de texto de Postgres con la configuración `spanish_unaccent` (`unaccent` más el _stemmer_ español), así "camaron picosos" encuentra "camarón picoso".
- **Significado:** cada reseña y cada lugar tienen un _embedding_ de 384 dimensiones en `review_embeddings` y `place_embeddings`, con `pgvector`. Lo calcula el modelo `gte-small`, que corre dentro de las Edge Functions de Supabase, sin API externa ni costo. La búsqueda también se convierte en _embedding_, y se compara por similitud de coseno desde 0,85.
- Cada resultado muestra "Lo que dicen: …", el fragmento de la reseña que mejor coincide. Un lugar que coincidió solo por su nombre o su descripción no muestra fragmento.
- Muestra hasta 12 resultados, sin paginación, y respeta el filtro de categoría. Sin texto, el listado sigue ordenado por puntaje.
- **Indexado:** al publicar o editar una reseña o un lugar, la Server Action le pide a la Edge Function `embeddings` que guarde su _embedding_ después de responder (`after()`), así publicar no se demora. Si falla, lo guardado no se pierde.
- **Plan B:** si la función falla o tarda más de 3 s, la búsqueda sigue por nombre y palabras.
- Las reseñas ocultas nunca aparecen: `search_places` corre con los permisos de quien busca (`security invoker`), así RLS las deja afuera.
- **Calidad medida:** con los textos de producción, 10 búsquedas en español escritas con otras palabras ponen el lugar esperado entre los 3 primeros en 9 de 10.
- El umbral, el máximo de resultados, el tiempo máximo y el largo del fragmento están en `src/lib/places/config.ts`.

Para indexar lo que falta o quedó viejo (por ejemplo, después de cargar datos con SQL), se ejecuta el relleno con la clave secreta. Solo vuelve a indexar lo que cambió, comparando el hash del texto:

```bash
curl -X POST "https://<project-ref>.supabase.co/functions/v1/embeddings" \
  -H "Authorization: Bearer <clave secreta sb_secret_…>" \
  -H "Content-Type: application/json" \
  -d '{"backfill": true}'
```

En local, la URL es `http://127.0.0.1:55321/functions/v1/embeddings`, y la clave secreta sale de `pnpm exec supabase status`. Sin la clave secreta, el relleno responde 401 o 403.

## Perfil público e insignias

Cada persona tiene una página pública en `/usuarios/<id>`, abierta a visitantes. El nombre y el avatar del autor llevan a ella desde las reseñas, el detalle de una reseña y los comentarios, y `/perfil` tiene el enlace "Ver mi perfil público".

- Muestra el nombre, el avatar, "Miembro desde", la cantidad de reseñas, los votos "útil" recibidos, las insignias y las 20 reseñas visibles más recientes, cada una con su lugar enlazado. Un id inexistente responde 404.
- Solo cuentan y se muestran las reseñas visibles, para todos. RLS le deja leer al dueño y al moderador las reseñas ocultas, pero las consultas filtran `is_hidden = false` a propósito, así las cifras y las insignias no delatan una reseña oculta.
- Las cifras salen de dos funciones SQL, `profile_review_stats` y `top_reviewers`, con `security invoker`. Las reglas de las insignias están en `src/lib/profile/badges.ts`, y sus umbrales y límites en `src/lib/profile/badge-config.ts`:

| Insignia               | Se gana con                                                                      |
| ---------------------- | -------------------------------------------------------------------------------- |
| Primera reseña         | 1 o más reseñas                                                                  |
| Reseñador frecuente    | 5 o más reseñas                                                                  |
| Crítico de _categoría_ | 3 o más reseñas de una misma categoría (la categoría "Otro" no da esta insignia) |
| Explorador             | Reseñas en 3 o más categorías                                                    |
| Fotógrafo              | 5 o más fotos                                                                    |
| Útil para la comunidad | 10 o más votos "útil" recibidos                                                  |

- El inicio muestra "Reseñadores destacados": los 5 que más votos "útil" recibieron, desempatando por cantidad de reseñas y por nombre. Si nadie tiene votos, la sección no aparece.

## Administrar usuarios

- El admin ve "Usuarios" en el header, también en el menú del celular, y entra a `/usuarios`. Cualquier otro usuario recibe "no encontrado", y un visitante va a iniciar sesión.
- La lista muestra todos los perfiles, de a 20 por página, con búsqueda por nombre y filtro por rol.
- Desde cada perfil se da o se quita el rol de moderador o de admin, siempre con una confirmación. El cambio vale desde la siguiente página que abra esa persona, sin volver a iniciar sesión.
- Nadie cambia su propio rol: la cuenta del admin aparece como "Tu cuenta", sin botones.
- La Server Action revisa el rol antes de tocar la base, y `set_user_role` lo vuelve a exigir.

## Permisos por rol (RLS)

Los permisos viven en la base, no solo en la interfaz. Aunque alguien llame a la API de Supabase directamente, con la clave publicable y su sesión, solo puede hacer lo que dicen estas tablas.

- Todas las tablas tienen Row Level Security activado. Se parte de `revoke all` y se dan grants explícitos; para escribir, columna por columna. Así ningún rol escribe un promedio, un contador, un slug o `is_hidden` por su cuenta.
- Postgres ve dos roles: `anon` (visitante, sin sesión) y `authenticated` (con sesión). El rol de la app (usuario, moderador o admin) vive en `profiles.role`, y las políticas lo leen con `private.current_user_role()`, una función `security definer` con `search_path` vacío. Nunca se usa `user_metadata`, que el propio usuario puede editar.
- Nadie cambia su propio rol: `role` no tiene grant de `update`, y el trigger `guard_profile_role` lo vuelve a impedir. Solo `set_user_role`, que exige ser admin.
- En el servidor, la sesión se valida con `getClaims()`. Las Server Actions revisan el rol (`isAdmin()`, `isModerator()`) antes de tocar la base, y RLS queda como última barrera.
- Los roles suman permisos: el moderador y el admin pueden todo lo que puede un usuario.

### `profiles`

| Acción | Visitante | Usuario                               | Moderador | Admin                                        |
| ------ | --------- | ------------------------------------- | --------- | -------------------------------------------- |
| Leer   | Sí        | Sí                                    | Sí        | Sí                                           |
| Crear  | No        | No: lo crea un trigger al registrarse | No        | No                                           |
| Editar | No        | Solo el suyo: nombre y avatar         | Igual     | Igual, y el rol de otros con `set_user_role` |
| Borrar | No        | No                                    | No        | No                                           |

Por qué: el nombre y el avatar se muestran junto a cada reseña, así que son públicos. El perfil lo crea el trigger `handle_new_user` al registrarse, y el rol solo lo cambia un admin, sobre otra persona, desde `/usuarios`.

### `places`

| Acción | Visitante | Usuario | Moderador | Admin                                                          |
| ------ | --------- | ------- | --------- | -------------------------------------------------------------- |
| Leer   | Sí        | Sí      | Sí        | Sí                                                             |
| Crear  | No        | No      | No        | Sí                                                             |
| Editar | No        | No      | No        | Sí: nombre, categoría, descripción, dirección y enlace de Maps |
| Borrar | No        | No      | No        | Sí                                                             |

Por qué: el catálogo es público y solo el admin lo gestiona. El promedio y la cantidad de reseñas los escribe un trigger, y el slug no se puede editar, para que los QR impresos no se rompan.

### `reviews`

| Acción                     | Visitante     | Usuario                         | Moderador                           | Admin |
| -------------------------- | ------------- | ------------------------------- | ----------------------------------- | ----- |
| Leer                       | Solo visibles | Visibles y las suyas ocultas    | Todas, incluidas las ocultas        | Igual |
| Crear                      | No            | Una por lugar, a su nombre      | Igual                               | Igual |
| Editar                     | No            | Solo las suyas: puntaje y texto | Igual (nunca ajenas)                | Igual |
| Borrar                     | No            | Solo las suyas                  | Igual (nunca ajenas)                | Igual |
| Ocultar o volver a mostrar | No            | No                              | Sí, con las funciones de moderación | Sí    |

Por qué: cada quien responde por su reseña. Una reseña oculta desaparece para el público, pero su autor la sigue viendo para entender qué pasó, y el moderador para poder revisarla. `is_hidden` no tiene grant de `update`: solo cambia con las funciones de moderación.

### `review_photos`

| Acción | Visitante                     | Usuario                                                           | Moderador | Admin |
| ------ | ----------------------------- | ----------------------------------------------------------------- | --------- | ----- |
| Leer   | De las reseñas que puede leer | Igual                                                             | Igual     | Igual |
| Crear  | No                            | En sus reseñas, con la ruta `<su id>/<id de la reseña>/`, hasta 3 | Igual     | Igual |
| Editar | No                            | No                                                                | No        | No    |
| Borrar | No                            | De sus reseñas                                                    | Igual     | Igual |

Por qué: la ruta obligatoria impide registrar como propia la foto de otra persona, y las fotos de una reseña oculta dejan de listarse junto con ella.

### `comments`

| Acción | Visitante                     | Usuario                          | Moderador | Admin |
| ------ | ----------------------------- | -------------------------------- | --------- | ----- |
| Leer   | De las reseñas que puede leer | Igual                            | Igual     | Igual |
| Crear  | No                            | En reseñas visibles, a su nombre | Igual     | Igual |
| Editar | No                            | Solo los suyos: el texto         | Igual     | Igual |
| Borrar | No                            | Solo los suyos                   | Igual     | Igual |

Por qué: leer un comentario depende de poder leer su reseña, así que los de una reseña oculta tampoco salen por la API. Nadie modera comentarios ajenos: la consigna solo pide ocultar reseñas.

### `review_votes`

| Acción | Visitante                     | Usuario                                            | Moderador | Admin |
| ------ | ----------------------------- | -------------------------------------------------- | --------- | ----- |
| Leer   | De las reseñas que puede leer | Igual                                              | Igual     | Igual |
| Crear  | No                            | En reseñas visibles de otros, a su nombre, una vez | Igual     | Igual |
| Editar | No                            | No                                                 | No        | No    |
| Borrar | No                            | Solo sus votos                                     | Igual     | Igual |

Por qué: votar tu propia reseña inflaría su contador, y votar una oculta no tiene sentido. El contador `helpful_count` lo mantiene un trigger.

### `reports`

| Acción | Visitante | Usuario                               | Moderador                                         | Admin |
| ------ | --------- | ------------------------------------- | ------------------------------------------------- | ----- |
| Leer   | No        | Solo las suyas                        | Todas, con quién las envió                        | Igual |
| Crear  | No        | En reseñas visibles de otros, una vez | Igual                                             | Igual |
| Editar | No        | No                                    | Solo resolverlas, con las funciones de moderación | Igual |
| Borrar | No        | No                                    | No                                                | No    |

Por qué: quién denunció a quién solo lo ven quienes moderan. Cada usuario ve sus denuncias para saber que ya denunció una reseña, y las denuncias quedan como historial.

### `moderator_notifications`

| Acción | Visitante | Usuario                           | Moderador                    | Admin |
| ------ | --------- | --------------------------------- | ---------------------------- | ----- |
| Leer   | No        | Solo los suyos (no recibe avisos) | Solo los suyos               | Igual |
| Crear  | No        | No                                | No                           | No    |
| Editar | No        | No                                | Marcar los suyos como leídos | Igual |
| Borrar | No        | No                                | No                           | No    |

Por qué: los avisos los crea solo la Edge Function `notify-moderators`, con la clave secreta, así que nadie puede llenar de avisos a los moderadores desde la app. Se borran solos con su denuncia.

### `review_embeddings` y `place_embeddings`

| Acción | Visitante                                                     | Usuario                               | Moderador                    | Admin |
| ------ | ------------------------------------------------------------- | ------------------------------------- | ---------------------------- | ----- |
| Leer   | Los de las reseñas que puede leer, y los de todos los lugares | Igual, más los de sus reseñas ocultas | Todos, incluidas las ocultas | Igual |
| Crear  | No                                                            | No                                    | No                           | No    |
| Editar | No                                                            | No                                    | No                           | No    |
| Borrar | No                                                            | No                                    | No                           | No    |

Por qué: los escribe solo la Edge Function `embeddings`, con la clave secreta. Se pueden leer porque `search_places` corre con los permisos de quien busca, y la política de `review_embeddings` repite la visibilidad de su reseña, así un vector no delata una reseña oculta. Se borran solos con su reseña o su lugar.

### Storage

| Bucket          | Leer                       | Subir y borrar                                                                  |
| --------------- | -------------------------- | ------------------------------------------------------------------------------- |
| `avatars`       | Público, con la URL exacta | Solo en la carpeta propia (`avatars/<su id>/`); también reemplazar              |
| `review-photos` | Público, con la URL exacta | Solo en la carpeta propia; el admin además borra cualquiera, al borrar un lugar |

Por qué: los archivos se leen por URL para que las páginas sean rápidas, y sus nombres son UUIDs que no se pueden adivinar. Escribir siempre queda limitado a la carpeta de cada usuario.

### Funciones de moderación

| Función                                  | Quién puede ejecutarla             | Qué hace                                                         |
| ---------------------------------------- | ---------------------------------- | ---------------------------------------------------------------- |
| `set_review_hidden(review, hidden)`      | Moderador y admin                  | Oculta una reseña o la vuelve a mostrar                          |
| `resolve_report(report, status)`         | Moderador y admin                  | Acepta o rechaza una denuncia; aceptar oculta la reseña          |
| `resolve_review_reports(review, status)` | Moderador y admin                  | Resuelve de una vez todas las denuncias pendientes de una reseña |
| `set_user_role(user, role)`              | Admin, y nunca sobre su propio rol | Cambia el rol de otro usuario                                    |

Son funciones `security definer` que revisan el rol por dentro, y un visitante no puede ejecutar ninguna. Las funciones internas viven en el esquema `private`, que la API no expone.

`search_places`, en cambio, la puede ejecutar cualquiera, incluido un visitante: corre con `security invoker`, así solo encuentra lo que RLS le deja ver a quien busca.

`profile_review_stats` y `top_reviewers` también las puede ejecutar cualquiera, y corren con `security invoker`: leen `reviews`, `review_photos`, `places` y `profiles`, que un visitante ya puede leer. Filtran `is_hidden = false` a propósito, para que el dueño y el moderador vean las mismas cifras que un visitante.

## Modelo de datos

```mermaid
erDiagram
    profiles ||--o{ reviews : escribe
    places ||--o{ reviews : recibe
    profiles |o--o{ places : "crea (created_by)"
    reviews ||--o{ review_photos : tiene
    reviews ||--o{ comments : recibe
    profiles ||--o{ comments : escribe
    reviews ||--o{ review_votes : recibe
    profiles ||--o{ review_votes : vota
    reviews ||--o{ reports : recibe
    profiles ||--o{ reports : "denuncia (reported_by)"
    profiles |o--o{ reports : "resuelve (resolved_by)"
    reports ||--o{ moderator_notifications : genera
    profiles ||--o{ moderator_notifications : recibe
    reviews ||--o| review_embeddings : "se indexa en"
    places ||--o| place_embeddings : "se indexa en"

    profiles {
        uuid id PK "mismo id que auth.users"
        text display_name
        text avatar_url "ruta en el bucket avatars"
        user_role role "user, moderator, admin"
    }
    places {
        uuid id PK
        text slug UK "no cambia nunca"
        text name
        place_category category
        text description
        text address
        text maps_url
        numeric average_rating "lo calcula un trigger"
        int review_count "lo calcula un trigger"
        uuid created_by FK
    }
    reviews {
        uuid id PK
        uuid place_id FK
        uuid user_id FK
        smallint rating "de 1 a 5"
        text body
        boolean is_hidden
        int helpful_count "lo calcula un trigger"
        int comment_count "lo calcula un trigger"
    }
    review_photos {
        uuid id PK
        uuid review_id FK
        text storage_path UK "ruta en el bucket review-photos"
    }
    comments {
        uuid id PK
        uuid review_id FK
        uuid user_id FK
        text body
    }
    review_votes {
        uuid review_id PK, FK
        uuid user_id PK, FK
    }
    reports {
        uuid id PK
        uuid review_id FK
        uuid reported_by FK
        text reason
        report_status status "pending, accepted, rejected"
        uuid resolved_by FK
        timestamptz resolved_at
    }
    moderator_notifications {
        uuid id PK
        uuid recipient_id FK
        uuid report_id FK
        timestamptz read_at
    }
    review_embeddings {
        uuid review_id PK, FK
        vector embedding "384 dimensiones (gte-small)"
        text content_hash "SHA-256 del texto indexado"
        timestamptz embedded_at
    }
    place_embeddings {
        uuid place_id PK, FK
        vector embedding "384 dimensiones (gte-small)"
        text content_hash "SHA-256 del texto indexado"
        timestamptz embedded_at
    }
```

Restricciones clave, todas exigidas por la base:

- Una reseña por persona y lugar: `unique (place_id, user_id)` en `reviews`.
- Puntaje de 1 a 5: `check (rating between 1 and 5)` en `reviews`.
- Hasta 3 fotos por reseña: el trigger `enforce_review_photo_limit` rechaza la cuarta.
- Un voto "útil" por persona y reseña: la clave primaria de `review_votes` es `(review_id, user_id)`.
- Una denuncia por persona y reseña: `unique (review_id, reported_by)` en `reports`.
- Un aviso por moderador y denuncia: `unique (recipient_id, report_id)` en `moderator_notifications`.

Archivos en Storage (las tablas guardan la ruta, nunca la URL):

| Bucket          | Límite                          | Ruta                                                           |
| --------------- | ------------------------------- | -------------------------------------------------------------- |
| `avatars`       | 2 MB, JPEG, PNG o WebP          | `avatars/<id del usuario>/<uuid>.webp`                         |
| `review-photos` | 2 MB por foto, JPEG, PNG o WebP | `review-photos/<id del usuario>/<id de la reseña>/<uuid>.webp` |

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

## Decisiones de diseño

- **Server Components y Server Actions, sin API propia.** Las páginas leen de Supabase en el servidor, y cada cambio es una Server Action que valida con Zod y revisa la sesión con `getClaims()`.
- **La base es la última barrera.** Cada permiso vive en políticas de RLS y en grants por columna, aunque la interfaz ya oculte el botón (ver [Permisos por rol (RLS)](#permisos-por-rol-rls)).
- **Promedios y contadores con triggers.** `average_rating`, `review_count`, `helpful_count` y `comment_count` los mantiene la base, y los contadores suman o restan 1 para que dos acciones a la vez no se pisen.
- **URLs con un slug que no cambia.** `/lugares/tacos-el-guero` sigue funcionando aunque se renombre el lugar, así un QR impreso no se rompe. Las tablas y las Server Actions siguen usando el id.
- **Fotos achicadas en el navegador.** Se convierten a WebP de hasta 1600 px antes de subirse, y así pierden la ubicación GPS. El servidor revisa su tipo real, y la base guarda la ruta, nunca la URL.
- **Tiempo real como aviso, no como dato.** Un cambio en `reviews` solo pide la página de nuevo al servidor, así RLS y el render son siempre los mismos.
- **La clave secreta, solo en las Edge Functions.** La app usa la clave publicable; lo que necesita más permisos, como guardar los avisos para los moderadores o los _embeddings_, lo hacen `notify-moderators` y `embeddings` dentro de Supabase.
- **Perfiles públicos con cifras en SQL e insignias en TypeScript.** Las cifras (`profile_review_stats`, `top_reviewers`) salen de la base y solo cuentan reseñas visibles; las reglas de las insignias viven en el código, con sus umbrales en la configuración, así se ajustan sin una migración y se prueban con tests unitarios.
- **Búsqueda híbrida sin servicios externos.** Nombre, palabras en español y significado se combinan en SQL, y el modelo corre dentro de Supabase. Como `gte-small` está entrenado sobre todo en inglés, se midió su calidad en español antes de construir, y las palabras cubren lo que el modelo no entiende.
- **CSP con nonce por petición y Turnstile.** Cada página lleva su propio nonce, por eso no se usa PPR (`cacheComponents`), y los formularios de autenticación pasan por Turnstile.
- **Un PR por funcionalidad, con checks obligatorios.** `lint`, `typecheck`, `unit`, `e2e`, `build` y `db` tienen que pasar antes de fusionar, y al llegar a `main`, `deploy-db` aplica las migraciones y publica las Edge Functions.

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

| Evento                                                                                           | Nivel       | Para qué sirve                                                                                                                                              |
| ------------------------------------------------------------------------------------------------ | ----------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `auth.sign_up.requested`, `auth.sign_up.confirmed`                                               | info        | Medir cuántos registros llegan a confirmarse                                                                                                                |
| `auth.sign_in.succeeded`, `auth.sign_out`                                                        | info        | Auditar el acceso de cada usuario                                                                                                                           |
| `auth.sign_in.failed`                                                                            | warn        | Detectar intentos de fuerza bruta (`invalid_credentials`) o cuentas sin confirmar                                                                           |
| `auth.sign_up.failed`, `auth.confirmation.resend_failed`, `auth.password_reset.failed`           | warn        | Detectar CAPTCHA fallidos o límites de envío alcanzados                                                                                                     |
| `auth.confirmation.resent`, `auth.password_reset.requested`                                      | info        | Seguir los envíos de correo cuando alguien dice que no le llegó                                                                                             |
| `auth.password_reset.verified`, `auth.password.updated`, `auth.password.update_failed`           | info / warn | Auditar los cambios de contraseña                                                                                                                           |
| `auth.confirm.failed`                                                                            | warn        | Detectar enlaces vencidos o manipulados (`otp_expired`, `malformed_link`)                                                                                   |
| `profile.display_name.updated`, `profile.avatar.updated`, `profile.avatar.removed`               | info        | Auditar los cambios de perfil                                                                                                                               |
| `profile.avatar.rejected`                                                                        | warn        | Detectar archivos que no son imágenes (`unsupported_type`) o demasiado grandes (`too_large`)                                                                |
| `profile.update.failed`                                                                          | warn        | Detectar fallos al guardar en la base o en Storage, incluido un avatar anterior que no se pudo borrar                                                       |
| `place.created`, `place.updated`, `place.deleted`                                                | info        | Auditar qué admin cambió el catálogo de lugares y cuándo                                                                                                    |
| `place.save_failed`                                                                              | warn        | Detectar fallos al guardar o borrar un lugar, incluidas las fotos que no se pudieron leer (`photo_read_failed`) o borrar del bucket (`photo_delete_failed`) |
| `review.created`, `review.updated`, `review.deleted`                                             | info        | Auditar quién publicó, cambió o borró cada reseña                                                                                                           |
| `review.photo.rejected`                                                                          | warn        | Detectar fotos que no son imágenes (`unsupported_type`), demasiado grandes (`too_large`) o de más (`too_many`)                                              |
| `review.save_failed`, `review.delete_failed`                                                     | warn        | Detectar fallos al guardar o borrar una reseña, como una reseña duplicada (`23505`) o una foto que no se pudo subir o borrar                                |
| `comment.created`, `comment.updated`, `comment.deleted`                                          | info        | Auditar quién comentó, editó o borró cada comentario                                                                                                        |
| `comment.save_failed`                                                                            | warn        | Detectar fallos al comentar, editar o borrar, como una reseña que se ocultó o se borró mientras alguien escribía (`42501`, `23503`)                         |
| `review.vote_failed`                                                                             | warn        | Detectar fallos al marcar o desmarcar una reseña como útil                                                                                                  |
| `report.created`                                                                                 | info        | Auditar quién denunció cada reseña                                                                                                                          |
| `report.save_failed`                                                                             | warn        | Detectar denuncias repetidas (`23505`) o de reseñas que se ocultaron o borraron (`42501`, `23503`)                                                          |
| `moderation.review_hidden`, `moderation.reports_dismissed`, `moderation.review_restored`         | info        | Auditar qué moderador ocultó, descartó o volvió a mostrar cada reseña, y cuántas denuncias resolvió                                                         |
| `moderation.action_failed`                                                                       | warn        | Detectar acciones que llegaron tarde, como una reseña que otro moderador ya resolvió (`P0002`)                                                              |
| `report.notify_failed`                                                                           | warn        | Detectar denuncias que se guardaron pero no avisaron al moderador, por ejemplo si la función no estaba publicada                                            |
| `moderation.report_notified`, `moderation.report_notify_failed`                                  | info / warn | Logs de la Edge Function: cuántos avisos dejó cada denuncia, o por qué falló, sin nombres ni correos                                                        |
| `search.index_failed`                                                                            | warn        | Detectar reseñas o lugares que se guardaron sin _embedding_, que igual se encuentran por palabras y se recuperan con el relleno                             |
| `search.embedding_failed`                                                                        | warn        | Detectar búsquedas que cayeron al plan B (solo nombre y palabras) porque la función falló o tardó más de 3 s                                                |
| `search.review_indexed`, `search.place_indexed`, `search.backfilled`, `search.embeddings_failed` | info / warn | Logs de la Edge Function `embeddings`: qué indexó, cuánto rellenó, o por qué falló                                                                          |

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

Todos los usuarios nacen con el rol `user`, y nadie puede cambiar su propio rol. El primer admin se asigna desde el **SQL Editor** del proyecto de Supabase; los demás roles, desde `/usuarios` con esa cuenta (ver [Administrar usuarios](#administrar-usuarios)).

Para el primer admin, regístrate en la app y ejecuta esto una sola vez:

```sql
update public.profiles
set role = 'admin'
where id = (select id from auth.users where email = 'tu-email@ejemplo.com');
```

Este `update` funciona desde el SQL Editor porque corre como `postgres`. Para cualquier otra sesión, `role` no tiene grant de `update`, y el trigger `guard_profile_role` también lo impide. Desde el código, un admin cambia roles con la función `set_user_role(target_user_id, new_role)`, que exige una sesión de admin y no deja cambiar el propio rol: desde el SQL Editor responde "Only admins can change roles".

## Demo

Video: <https://youtu.be/FcBsWVFHBXg>

El video recorre la app en producción con las tres cuentas: visitante, usuario, moderador y admin, la actividad en vivo, las denuncias con el aviso al moderador y la galería de fotos.

Para grabarlo hacen falta, en producción:

- una cuenta de usuario, una de moderador y una de admin (ver [Primer administrador en producción](#primer-administrador-en-producción));
- un lugar con al menos dos reseñas con fotos, de cuentas distintas.

## Próximas mejoras

- MFA (TOTP) para moderadores y admins: las funciones de moderación exigirían una sesión verificada con un segundo factor (`aal2`).
- Que una reseña ocultada o borrada desaparezca en vivo de las páginas abiertas; hoy deja de verse al recargar.

## Créditos de las fotos

Las fotos de la portada son de [Unsplash](https://unsplash.com) y se usan bajo la [licencia de Unsplash](https://unsplash.com/license). Están optimizadas en WebP dentro de `public/images/`.

| Archivo                 | Autor          | Foto original                             |
| ----------------------- | -------------- | ----------------------------------------- |
| `tacos-callejeros.webp` | Joshua Soliz   | <https://unsplash.com/photos/4xwEQ6IIubA> |
| `tacos-con-limon.webp`  | Tai's Captures | <https://unsplash.com/photos/JiRSy0GfqPA> |
| `letrero-de-tacos.webp` | Jason Leung    | <https://unsplash.com/photos/7UxRDi7Z9KA> |
