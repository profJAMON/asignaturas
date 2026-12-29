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
- **Imagen propia del alumno: QUITADA (Carles, 03/12/2026).** Ya no hay `imagen.html` ni «Tu imagen»: la entrada saca la inicial. Si llegaste a ejecutar `05-imagenes.sql`, para borrarlo todo: en Storage vacía y borra el cubo `imagenes`, y en el SQL Editor `drop table if exists public.imagenes;`. `05-imagenes.sql` se borra del repo.
- La copia semanal a Drive no guarda las imágenes (solo las tablas).

## Avisos en post-it (03/12/2026)

- Ejecutar `06-avisos.sql` una vez (SQL Editor → Run). Crea `avisos` y `avisos_vistos`.
- El profesor los pone en `avisos.html` (enlace «Avisos» en la barra). Examen (post-it amarillo) o aviso (azul); asignatura y grupo vacíos = para todos; «Sale a partir del» para dejarlo preparado.
- **Para algunos alumnos (12/12/2026):** ejecutar `17-avisos-alumnos.sql` una vez (después del 06) y sustituir `copia-drive` en **Copia campus** por el nuevo. En el formulario, «Para quién»: «Todo el grupo» o «Algunos alumnos» (se marcan en un desplegable con los alumnos de la asignatura y grupo elegidos). Cada alumno solo ve los post-its que le tocan y no sabe a quién más le han salido.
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
- `cuaderno.html` («Cuaderno» en el dock del profesor), **desde el 03/12/2026 solo media de trabajos** (Carles: el examen y la ponderación, en su Excel): asignatura, grupo y evaluación; evaluación de cada unidad; exámenes solo con día y hora (uno puede ser de varias unidades; opción de poner el post-it); la hoja (trabajos de cada unidad y «Media de trabajos» de la evaluación, todas las sesiones con el mismo peso) con «Copiar para Excel»; el detalle de sesiones de una unidad. Ya no se usan `examen_notas` ni `unidad_alumno` (se pueden dejar; no molestan) ni el `examen` de `cuaderno_ajustes`.
- Reglas: a tiempo hasta las 23:59 del día de la sesión (hora de Mallorca); tarde hasta la **hora** del examen (`10-hora-examen.sql`; sin hora apuntada, todo ese día), como mucho 5; después o sin entregar, 0; una sesión que no ha entregado nadie del grupo no cuenta; entregada sin nota = «sin corregir», no cuenta hasta tener nota.
- Al alumno no se le publica ninguna media (fuera «Publicar Ux» y «Tus unidades», 03/12/2026).
- Copia semanal: `TABLAS` incluye las cuatro tablas.

## Corrección con Gemini (03/12/2026)

Cada noche, hacia las 23:00, un Apps Script corrige con Gemini (plan gratuito) las entregas nuevas y deja en «Respuestas» una **nota propuesta** sobre 10 y un comentario en cada pregunta. **Nadie ve nada hasta que envías la nota.** El alumno nunca habla con Gemini.

- **A Gemini va:** enunciado, respuesta (con el nombre del alumno cambiado por «[nombre]» si lo escribió), sus indicadores (caracteres, segundos, pegar, pestañas) y el texto de la sesión. **Nunca** nombres, correos ni ids: «Alumno 1, 2…».
- **Criterio duro:** baja si falta un dato, sobra algo o está mal explicado; con sus palabras y correcto, 10.
- **Peso:** cada pregunta obligatoria vale 10 / nº de obligatorias (las del cuaderno cuentan en el número). Las de «⭐ Sube nota» valen lo mismo y suman encima, hasta 10. En blanco = 0. Una entrega sin nada tecleado no se corrige (nota a mano).
- **Qué repasar:** si la respuesta no es un 10, el comentario acaba diciendo qué apartado de la sesión hay que mirar.
- **«⭐ Sube nota» en el Cuaderno:** columnas «⭐ Sube nota» (respondidas de las que había, en las sesiones que ha entregado) y «⭐ bien (IA)» (con 5 o más). Salen también en «Copiar para Excel», para valorar el interés en la nota de la evaluación.
- **«⚠ Parece IA»:** Gemini no resta. Sale el motivo y el botón **Aplicar**: esa respuesta vale la mitad de lo que sacó (un 9 pasa a 4,5). Se puede quitar.
- **Sesiones con cuaderno:** la IA puntúa lo tecleado; tú pones «Tus puntos del cuaderno» y la nota total se suma sola.
- **No pisa lo tuyo:** si cambias la nota o un comentario a mano, la IA no los toca. Si reabres y el alumno vuelve a entregar, se corrige otra vez. Lo ya enviado no se corrige.
- **Cupo gratuito** (lecturas del 21/10 y 15/11/2026; Google no publica las cifras, se ven en AI Studio → Rate limit): Flash ~5 por minuto y **~20 al día**; Flash-Lite ~15 por minuto y ~500 al día. Se reinicia a las 9:00 de Mallorca. Por eso cada petición lleva **hasta 6 entregas de la misma sesión**; el script espera 13 s entre peticiones, usa como mucho 15 al día del Flash, luego pasa al Flash-Lite, y lo que no quepa queda para la noche siguiente.

### Puesta en marcha

1. Supabase → SQL Editor: ejecuta `11-correccion-ia.sql`.
2. **Clave de Gemini:** entra en https://aistudio.google.com/apikey → **Create API key** (en un proyecto nuevo) → copia la clave. Si la cuenta del instituto no deja entrar en AI Studio, hazlo con una cuenta personal de Gmail. **No actives la facturación**: así sigue gratis (si se acaba el cupo, da error y espera al día siguiente; nunca cobra).
3. script.google.com → el proyecto **Copia campus** → **+** (Archivos) → **Script** → llámalo `correccion-ia` → pega `supabase/correccion-ia.gs` → Guardar. (Pega también la `copia-drive.gs` nueva: copia `correccion_ia`.)
4. **Configuración del proyecto → Propiedades del script** → añade `GEMINI_API_KEY` con la clave. `SUPABASE_URL` y `SUPABASE_SECRET` ya están.
5. En el editor, elige y **Ejecuta**, por orden:
   - `verQueSeEnvia`: no llama a Gemini ni escribe; en el registro sale exactamente lo que se enviaría (comprueba que no hay nombres).
   - `probarGemini`: debe decir «funciona». Si da 404, el modelo ha cambiado de nombre: pon la propiedad `MODELO` con el que salga en AI Studio.
   - `programarCorreccionDiaria`: una sola vez. Desde entonces, cada noche.
   - `corregirEntregas` corrige ya, si no quieres esperar.
6. **Probar sin clave:** propiedad `SIMULAR` = `si` y ejecuta `corregirEntregas`: notas de mentira (comentarios con «(SIMULADO)»). Cuando pongas la clave, esas se corrigen de verdad. Quita `SIMULAR` después.

## Simulaciones: se puntúan solas (06/12/2026)

Las preguntas enlazadas a una simulación (la caja lleva `data-pregunta="N"`) **no pasan por Gemini**: no sabe qué pasa dentro de la simulación. El alumno no escribe nada en esa pregunta: ve «🎮 Llevas 2 de 4 pasos guardados». Cada paso de la misión se guarda al momento, con la hora del servidor (tabla `sim_checks`). Un paso hecho cuenta aunque luego lo deshaga o pulse «Empezar otra vez»; después de entregar no se guarda nada.

- **Nota de esa pregunta:** 10 × pasos hechos / pasos de la misión (2 de 4 = 5). La pone la corrección nocturna, como «🎮 Automática». Si solo hay simulaciones y nada tecleado, se puntúa igual, sin Gemini.
- **En «Poner notas»:** cada paso con su hora.
- **Para que un alumno la repita:** borra su fila en `sim_checks` (Table Editor) y reabre la entrega.
- **Dato al azar:** cada simulación enseña a cada alumno un dato suyo (una IP, el nombre de un archivo, un número…) en un sitio al que llega haciendo la misión, y debajo de la pregunta hay un campo «🔑» para escribirlo. Se compara sin IA (sin mayúsculas, tildes ni espacios; si es un número, «512 GB» vale por 512). **Mal o en blanco: la pregunta vale la mitad de lo que den los pasos** (Carles, 06/12/2026). En «Poner notas» ves lo que escribió y el bueno. El alumno no puede leer el bueno de la tabla.
- Se pueden falsear desde la consola del navegador: riesgo aceptado.

**Puesta en marcha:** (1) SQL Editor → ejecuta `12-simulaciones.sql`. (2) En el proyecto **Copia campus** de Apps Script, sustituye `correccion-ia` y `copia-drive` por los nuevos de `supabase/` (la copia semanal ya guarda `sim_checks`: ejecuta antes el SQL).

## Resumen al entrar y errores frecuentes (07/12/2026)

**Desde tu última conexión** (escritorio del profesor, debajo de «Actividad de clase»): lo que ha pasado desde la última vez que abriste el escritorio **un día anterior**. El lunes sale el viernes y el fin de semana; después de un puente, todo el puente. Si vuelves a entrar el mismo día, no se vacía. Se guarda en la base de datos (`profesor_visitas`, función `marcar_visita()`), así que vale igual en casa y en el instituto.

- **No han entregado:** sesiones del calendario de cada grupo desde ese día hasta ayer (la de hoy aún está a tiempo). Si nadie del grupo la entregó, no sale (no se hizo o no tenía preguntas). Una nota puesta a mano cuenta como entregada.
- **Notas bajas de la IA:** menos de 5, corregidas desde entonces y sin enviar.
- **⚠️ Parece IA, sin aplicar:** por alumno y sesión.
- **📒 Cuaderno por completar:** sesiones con parte en papel con notas de la IA sin tus puntos. Sale mientras esté pendiente, sea de cuando sea.
- Cada fila lleva a «Poner notas» de esa sesión.

**Errores frecuentes** (botón 🎯 «Errores» del dock): cuando una unidad **termina** en un grupo (su última sesión del calendario ya ha pasado), la corrección de la noche, después de corregir, junta las respuestas con menos de 5 de cada pregunta y pide a Gemini **una vez por unidad y grupo** que agrupe los fallos que se repiten: «Fallan 4 de 6», hasta 3 errores con cuántos alumnos, una idea para repasarlo en clase y un resumen de la unidad. Solo preguntas tecleadas obligatorias (ni cuaderno, ni simulaciones, ni «Sube nota»).

- **A Gemini va:** enunciado y respuestas que fallan (con «[nombre]» y «[correo]»), con el comentario de la corrección. Ni alumnos ni números de alumno. `verErroresQueSeEnvian` enseña lo que se enviaría.
- **Cupo:** como mucho 3 peticiones por noche y solo si ya está todo corregido. Se rehace si llegan respuestas nuevas de esa unidad (entregas tarde); unidades terminadas hace más de 45 días, ya no.
- La fecha de fin sale del calendario de la web (`data/calendario-*.js`): si cambias el calendario, cambia cuándo sale.

**Puesta en marcha:** (1) SQL Editor → ejecuta `13-resumen-errores.sql`. (2) En **Copia campus**, sustituye `correccion-ia` por el nuevo de `supabase/`. (3) Opcional: ejecuta `verErroresQueSeEnvian` y luego `generarErroresFrecuentes` para no esperar a la noche. Sin el SQL, el resumen funciona igual pero recuerda la última conexión solo en ese navegador.

## Entregar, círculos del menú, sin internet y aviso de la corrección (07/12/2026)

- **Entregar:** solo cuando el alumno pulsa «Entregar respuestas» y confirma; puede entregar aunque falten preguntas. **Cada obligatoria en blanco baja 1 punto la nota máxima, como mucho 6** (techo = máx(4, 10 − blancas)); lo contestado se puntúa sobre ese techo: techo × lo que sacó / lo que valía lo contestado (12 obligatorias, 3 en blanco, 6 bien de 9: 7 × 6/9 = 4,67). Sin ninguna obligatoria contestada, 0 (más «Sube nota»). Carles, 19/12/2026. Se le avisa arriba de las preguntas y al confirmar. La corrección lo marca con el comentario «Sin responder: resta 1 punto a la nota máxima.»; «Sube nota» en blanco no resta.
- **Círculo de cada sesión en el menú:** vacío = sin abrir; gris = abierta sin entregar; verde = entregada (o abierta, si la sesión no tiene preguntas).
- **Sin internet:** cada tecla se guarda también en el navegador; lo que no llegó al campus se envía solo al volver la conexión o al abrir otra vez la sesión, y se borra del navegador en cuanto llega.
- **Aviso de la corrección:** cada vez que corre, `correccion-ia.gs` lo apunta en `ia_ejecuciones`. Si quedan entregas de antes de las últimas 23:00 sin corregir, el escritorio avisa arriba del resumen: si no se ejecutó (mira los Activadores), si falló (con el error) o si faltó cupo.
- **Copia semanal:** guarda también `ajustes`, `errores_unidad`, `profesor_visitas` e `ia_ejecuciones`.

**Puesta en marcha:** (1) SQL Editor → ejecuta `14-avisos-correccion.sql` (después del 13). (2) En **Copia campus**, sustituye `correccion-ia` y `copia-drive` por los nuevos de `supabase/`.

## Web de pareja de Proyecto (19/12/2026)

La pareja entrega el código de su web en `web-pareja.html` (botón 🌐 «Web» del dock, solo alumnado de Proyecto). Tú la ves y le pones nota en la misma página (enlace «🌐 Web de pareja» en «Poner notas»).

1. Ejecutar `19-web-pareja.sql` una vez (después del 08). Crea `web_parejas`, `web_entregas`, las funciones `web_mi_pareja` y `web_entregar` y el cubo privado `webs` de Storage (25 MB por archivo) con sus reglas.
2. En **Copia campus** (Apps Script), añadir un archivo `correccion-web` con el contenido de `correccion-web.gs` y sustituir `correccion-ia` por el nuevo (llama a la web de pareja al final de cada noche). Para mirar sin enviar nada: `verWebQueSeEnvia`.
3. En el campus, «Hacer parejas»: con quién va cada uno, por el nombre (el número lo pone el campus por dentro).

- **Alumno:** elige la carpeta (o la suelta encima). El navegador busca `index.html`, comprueba los 12 requisitos y los enseña con ✓ / ? / ✗; entrega uno de los dos y puede volver a entregar mientras la nota no esté enviada. **No se le dice que hay IA ni hay fecha límite** (Carles, 19/12/2026).
- **Por la noche:** una petición a Gemini por pareja entregada: HTML y CSS (imágenes no, solo el nombre), con los nombres de la clase cambiados por «[nombre]». Devuelve Sí / ½ / No por requisito, un comentario, lo que usa que no se ha visto y datos personales.
- **Tú:** su web dentro de la página (sin scripts; los enlaces entre sus páginas funcionan), el código, el zip, los 12 requisitos (manda lo que marques), aviso si sale el nombre o apellido de alguien de clase, comentario y nota (cada requisito 10/12, ½ la mitad). «Enviar» pone la nota a los dos en `notas` (`proy-web-pareja`); «Quitar el envío» les deja volver a entregar. Una entrega nueva borra tus marcas de esa pareja.
- Copia semanal: añadir `web_parejas` y `web_entregas` a `TABLAS` de `copia-drive` si quieres guardarlas (los zips no van a Drive).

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
**Copia completa (22/12/2026):** ejecuta una vez `20-copia-completa.sql` y sustituye `copia-drive` por el nuevo: añade «Hoy damos», quiz, control de entrada y web de pareja. Si una tabla falla, guarda el resto, no borra las copias viejas y Google avisa del error.
5. Elige `programarCopiaSemanal` y pulsa **Ejecutar** una sola vez. Desde entonces se hace sola los domingos hacia las 22:00. Si falla, Google avisa por correo.

## Pendiente

- Proteger también los apuntes (middleware de Cloudflare), si se decide que no sean públicos.

## Segunda oportunidad (22/12/2026)

- Ejecutar `21-segunda.sql` una vez (después de 02, 08 y 11).
- En Apps Script, sustituir `correccion-ia` y `copia-drive` por los nuevos (no hace falta volver a programar nada).
- Con la nota enviada, el alumno ve en la sesión un segundo cuadro debajo de sus dos peores respuestas (tecleadas, obligatorias, con menos de 5; ni en blanco, ni con «parece IA» aplicado). Un intento, 7 días (`segunda_dias()`).
- La IA la corrige de noche. En «Respuestas»: 🔁 en la lista; «Aceptar» o «Descartar» por alumno, o «Aceptar segundas oportunidades» (deja fuera las que parecen IA). Cada respuesta cuenta como mucho 5 y la nota nunca baja.
