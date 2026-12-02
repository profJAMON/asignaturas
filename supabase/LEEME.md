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

## Fase 2: responder en la web

1. En SQL Editor, ejecuta `supabase/02-respuestas.sql`.
2. Con un alumno dentro, cada sesión que tenga preguntas (bloques de "preguntas obligatorias" y "Sube nota") muestra un cuadro debajo de cada pregunta. Se responde tecleando (pegar está desactivado), se guarda solo y al final hay un botón **Entregar**. Una vez entregada, la base de datos no deja cambiar nada.
3. El profesor ve las respuestas en `revisar.html` (enlace **Respuestas** en la barra, o "Ver las respuestas de esta sesión" dentro de cada sesión). Puede **reabrir** una entrega para que el alumno corrija.
4. Junto a cada respuesta salen unos indicadores: intentos de pegar, veces que se fue a otra pestaña con esa pregunta abierta y tiempo escribiendo. Son pistas, no pruebas.

## Pendiente

- Copia de seguridad semanal automática a Google Drive.
- Corrección asistida por IA (propuesta de nota que el profesor revisa).
- Proteger también los apuntes (middleware de Cloudflare), si se decide que no sean públicos.
