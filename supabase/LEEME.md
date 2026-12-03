# Campus: puesta en marcha

El campus es una capa encima de la web: la web sigue en GitHub y Cloudflare, y Supabase solo guarda quién puede entrar, qué asignaturas cursa cada uno y, más adelante, sus entregas y notas.

Mientras `js/campus-config.js` esté vacío, el campus está apagado y la web funciona igual que siempre.

## Fase 1: entrar y ver solo tus asignaturas

1. **Crear el proyecto.** En supabase.com, crea un proyecto gratuito. Región: la de Europa más cercana (Frankfurt o París).
2. **Crear las tablas.** Abre SQL Editor, pega el contenido de `supabase/esquema.sql` y pulsa Run.
3. **Activar el código por correo.**
   - En Authentication → Sign In / Providers → Email: deja Email activado.
   - En Authentication → Emails → Magic Link, cambia la plantilla para que muestre el código: `Tu código para entrar: {{ .Token }}`.
4. **Configurar un SMTP propio** (Resend o Brevo, ambos tienen plan gratuito) en Authentication → Emails → SMTP Settings. El correo que trae Supabase de serie solo sirve para pruebas: con una clase entera pidiendo código a la vez se queda corto.
5. **Cargar la clase** desde Table Editor. Nunca en el repositorio, que es público.
   - `grupos`: p. ej. `fpb1`.
   - `lista_clase`: correo (en minúsculas), nombre, rol (`alumno` o `profesor`) y grupo. Tú también, con rol `profesor`.
   - `matriculas`: un par correo–asignatura por cada asignatura que cursa cada alumno.
6. **Encender el campus en la web.** En Project Settings → API, copia la URL y la clave anon/publishable en `js/campus-config.js`.
7. **Que no se duerma.** En GitHub → Settings → Secrets and variables → Actions, crea `SUPABASE_URL` y `SUPABASE_ANON_KEY` con esos mismos dos valores. La Action `Supabase despierto` hace una consulta los lunes y los viernes. Para probarla: pestaña Actions → Supabase despierto → Run workflow.

## Contraseña (03/12/2026)

- Lo normal: **correo + contraseña**. La primera vez, o si se olvida, «envíame un código»: llega el código (o el enlace) al correo, entra con él y crea su contraseña en ese momento. La lógica está en `js/campus-entrar.js`; `entrar.html` solo pone el aspecto.
- En Supabase no hay que activar nada más: el proveedor Email ya acepta contraseña. Mínimo de 6 caracteres (Authentication → Providers → Email → Minimum password length; la web pide lo mismo).
- El profesor también entra así. Si un alumno no recibe el correo, desde el panel (Authentication → Users → el usuario → Send password recovery / o borrar y que lo vuelva a pedir).

## Entrada nueva: «H · Neón» (03/12/2026)

- **La entrada es la portada:** sin nadie dentro, `index.html` (sin `?a=`) lleva a `entrar.html` (`js/campus-pasarela.js`, en el `<head>`). «Ver los apuntes sin entrar» deja ver la web el resto de la visita (`sessionStorage` `ob-campus-invitado`). Los enlaces directos a una asignatura o sesión no pasan por la entrada.
- **Te recuerda:** el navegador guarda el nombre de pila y el correo del último que entró (`localStorage` `ob-campus-recuerdo`, lo escribe `campus.guardar`). Al volver sale «Hola de nuevo, Nombre» y solo pide la contraseña. «No soy Nombre» lo borra.
- **Fondo:** lo elige el profesor en la tabla `ajustes` (`fondo_entrada` = `auto`, `red`, `navidad` o `liso`). **Hay que ejecutar `04-ajustes.sql` una vez.** Sin la tabla, `auto` (Navidad del 15/12 al 06/01). Para ver uno: `entrar.html?fondo=navidad`.
- **Imagen propia del alumno (03/12/2026, visto bueno de protección de datos según Carles):** **hay que ejecutar `05-imagenes.sql` una vez** (crea el cubo de Storage `imagenes`, público, máximo 1 MB, JPG/PNG/WebP, y la tabla `imagenes`). La página es `imagen.html` («Tu imagen» en la barra; el profesor ve «Imágenes», con todas y un botón Borrar). La web la recorta y la reduce a 256 × 256 antes de subirla. La ruta es `<id de usuario>/imagen.jpg`: sin correo ni nombre en la dirección. Norma: nada de fotos de personas. Sin el SQL, la entrada saca la inicial y la página avisa de que no está activado.
- La copia semanal a Drive no guarda las imágenes (solo las tablas).

## Avisos en post-it (03/12/2026)

- Ejecutar `06-avisos.sql` una vez (SQL Editor → Run). Crea `avisos` y `avisos_vistos`.
- El profesor los pone en `avisos.html` (enlace «Avisos» en la barra). Examen (post-it amarillo) o aviso (azul); asignatura y grupo vacíos = para todos; «Sale a partir del» para dejarlo preparado.
- Al alumno le tapa la pantalla (portada, sesiones y calendario) hasta que pulsa «Vale»; después sigue en pequeño en la portada hasta que pasa el día. El profesor ve «lo han visto 7 de 9» y quién falta.
- Copia semanal: `copia-drive.gs` ya incluye las dos tablas; en el proyecto de Apps Script hay que cambiar la línea `TABLAS` igual.

## Panel del alumno (03/12/2026)

- Ejecutar `07-panel.sql` una vez (después de `06-avisos.sql`). Crea `sesiones_hechas(asig)`: qué sesiones ha entregado alguien del grupo, sin decir quién.
- `panel.html` («Tu escritorio» en la barra; es adonde se llega al entrar; desde el 03/12/2026, un escritorio con carpetas, «Tu misión de hoy», dock y ventanas): avisos en pequeño, «Sigue donde lo dejaste», «Te falta entregar» (a tiempo / tarde, como mucho un 5 / pasado el examen, 0) y «Tu mes» con sesiones, exámenes, avisos y festivos.
- Grupo: el del campus se traduce al del calendario por el número (`fpb2` → `2n`). Si los grupos de Supabase no llevan número, usa el que el alumno eligió en el selector.

## Notas por actividad (03/12/2026)

- Ejecutar `08-notas.sql` una vez. Crea `notas` (nota 0–10, comentario general, enviada) y `comentarios` (uno por pregunta).
- Se corrige en «Respuestas» → una sesión: nota, comentario general, comentario en cada pregunta y botón «Sin enviar / Enviada». «Enviar todas las que tienen nota» las envía de golpe. Se guarda solo al salir de cada casilla.
- El alumno solo ve las enviadas, en «Tu escritorio» → «Mis notas», sin medias; al abrir una, su respuesta y tu comentario en cada pregunta.
- Copia semanal: `TABLAS` incluye `notas` y `comentarios`.

## Cuaderno de notas (03/12/2026)

- Ejecutar también `10-hora-examen.sql` (hora de cada examen; el alumno ve día y hora de los exámenes de su grupo).

- Ejecutar `09-cuaderno.sql` una vez (después de `08-notas.sql`). Crea `cuaderno_ajustes`, `examenes`, `examen_notas` y `unidad_alumno`.
- `cuaderno.html` («Cuaderno» en la barra del profesor): asignatura, grupo y evaluación; % del examen (60 por defecto), evaluación y peso de cada unidad; exámenes (uno puede ser de varias unidades; opción de poner el post-it); la hoja (trabajos, examen, unidad, evaluación, GestIB) con «Copiar la columna GestIB»; el detalle de sesiones de una unidad.
- Reglas: a tiempo hasta las 23:59 del día de la sesión (hora de Mallorca); tarde hasta la **hora** del examen (`10-hora-examen.sql`; sin hora apuntada, todo ese día), como mucho 5; después o sin entregar, 0; una sesión que no ha entregado nadie del grupo no cuenta; entregada sin nota = «sin corregir», no cuenta hasta tener nota.
- «Publicar Ux»: el alumno ve en «Tu escritorio» → «Mis notas» qué nota necesita en el examen (5, 7, 9) o, con el examen puesto, su nota de la unidad. La de evaluación, nunca.
- Copia semanal: `TABLAS` incluye las cuatro tablas.

## Fase 2: responder en la web

1. En SQL Editor, ejecuta `supabase/02-respuestas.sql`.
2. Con un alumno dentro, cada sesión que tenga preguntas (bloques de "preguntas obligatorias" y "Sube nota") muestra un cuadro debajo de cada pregunta. Se responde tecleando (pegar está desactivado), se guarda solo y al final hay un botón **Entregar**. Una vez entregada, la base de datos no deja cambiar nada.
3. El profesor ve las respuestas en `revisar.html` (enlace **Respuestas** en la barra, o "Ver las respuestas de esta sesión" dentro de cada sesión). Puede **reabrir** una entrega para que el alumno corrija.
4. Junto a cada respuesta salen unos indicadores: intentos de pegar, veces que se fue a otra pestaña con esa pregunta abierta y tiempo escribiendo. Son pistas, no pruebas.

## Copia de seguridad semanal (Google Drive)

El plan gratuito de Supabase no deja descargar copias, así que la copia la hace un Google Apps Script en la cuenta del instituto. Guarda cada domingo un `campus-AAAA-MM-DD_HHmm.json` con todas las tablas en una carpeta de Drive y conserva las 12 últimas.

1. Entra en script.google.com con la cuenta del instituto → **Nuevo proyecto**. Llámalo `Copia campus`.
2. Borra lo que trae y pega el contenido de `supabase/copia-drive.gs`. Guarda.
3. **Configuración del proyecto** (rueda dentada) → **Propiedades del script** → añade:
   - `SUPABASE_URL`: la URL del proyecto.
   - `SUPABASE_SECRET`: la clave **secret** (Supabase → Project Settings → API Keys → Secret keys). Solo aquí, nunca en la web ni en el repositorio.
   - `CARPETA_ID`: el id de la carpeta de Drive (lo que va después de `/folders/` en su enlace).
4. En el editor, elige la función `hacerCopia` y pulsa **Ejecutar**. La primera vez pide permisos: acéptalos. Debe aparecer el archivo en la carpeta.
   - Si sale «permission denied for table grupos» (403, 42501): las tablas se crearon con un `esquema.sql` anterior al 02/12/2026. En Supabase → SQL Editor, ejecuta `supabase/03-permisos-copia.sql` y vuelve a ejecutar `hacerCopia`.
5. Elige `programarCopiaSemanal` y pulsa **Ejecutar** una sola vez. Desde entonces se hace sola los domingos hacia las 22:00. Si falla, Google avisa por correo.

## Pendiente

- Corrección asistida por IA (propuesta de nota que el profesor revisa).
- Proteger también los apuntes (middleware de Cloudflare), si se decide que no sean públicos.
