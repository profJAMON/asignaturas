/**
 * Copia de seguridad semanal del campus (Supabase → Google Drive).
 *
 * Va en un proyecto de Google Apps Script de la cuenta del instituto, NO en la web.
 * Las claves y la carpeta se guardan en las propiedades del script, nunca aquí:
 *   SUPABASE_URL       https://xxxx.supabase.co
 *   SUPABASE_SECRET    clave secret (sb_secret_…) o service_role
 *   CARPETA_ID         id de la carpeta de Drive donde se guardan las copias
 *
 * Pasos: ver supabase/LEEME.md («Copia de seguridad semanal»).
 */

const TABLAS = ['grupos', 'asignaturas', 'lista_clase', 'matriculas', 'respuestas', 'entregas', 'avisos', 'avisos_vistos', 'avisos_para', 'notas', 'comentarios', 'cuaderno_ajustes', 'examenes', 'examen_notas', 'unidad_alumno', 'correccion_ia', 'sim_checks', 'ajustes', 'errores_unidad', 'profesor_visitas', 'ia_ejecuciones',
  'ritmo', 'quiz_preguntas', 'quiz_partidas', 'quiz_jugadores', 'quiz_respuestas',
  'control_partidas', 'control_hojas', 'control_respuestas', 'web_parejas', 'web_entregas', 'segunda'];
const COPIAS_A_CONSERVAR = 12; // unas 12 semanas
const POR_PAGINA = 1000;

function hacerCopia() {
  const props = PropertiesService.getScriptProperties();
  const url = (props.getProperty('SUPABASE_URL') || '').replace(/\/+$/, '');
  const clave = props.getProperty('SUPABASE_SECRET');
  const carpetaId = props.getProperty('CARPETA_ID');
  if (!url || !clave || !carpetaId) {
    throw new Error('Faltan propiedades del script: SUPABASE_URL, SUPABASE_SECRET y CARPETA_ID.');
  }

  // Las claves nuevas (sb_secret_…) van solo en «apikey»; las antiguas (JWT) también en Authorization.
  const cabeceras = { apikey: clave };
  if (!clave.startsWith('sb_')) cabeceras.Authorization = 'Bearer ' + clave;

  const copia = { fecha: new Date().toISOString(), tablas: {} };
  /* Si una tabla falla, se guarda el resto y se avisa al final. */
  const fallos = [];
  TABLAS.forEach(function (tabla) {
    try {
      copia.tablas[tabla] = leerTabla(url, cabeceras, tabla);
    } catch (e) {
      copia.tablas[tabla] = [];
      fallos.push(e.message);
    }
  });
  if (fallos.length) copia.fallos = fallos;

  const nombre = 'campus-' + Utilities.formatDate(new Date(), 'Europe/Madrid', 'yyyy-MM-dd_HHmm') + '.json';
  const carpeta = DriveApp.getFolderById(carpetaId);
  carpeta.createFile(nombre, JSON.stringify(copia, null, 1), 'application/json');

  /* Con fallos no se borran las copias viejas (pueden ser las buenas). */
  if (!fallos.length) borrarCopiasViejas(carpeta);

  const resumen = TABLAS.map(function (t) { return t + ': ' + copia.tablas[t].length; }).join(', ');
  console.log('Copia guardada: ' + nombre + ' (' + resumen + ')');
  if (fallos.length) throw new Error('Copia INCOMPLETA (' + nombre + '). ' + fallos.join(' | '));
}

function leerTabla(url, cabeceras, tabla) {
  const filas = [];
  for (let desde = 0; ; desde += POR_PAGINA) {
    const resp = UrlFetchApp.fetch(url + '/rest/v1/' + tabla + '?select=*', {
      headers: Object.assign({ Range: desde + '-' + (desde + POR_PAGINA - 1) }, cabeceras),
      muteHttpExceptions: true,
    });
    const codigo = resp.getResponseCode();
    /* Una tabla que aún no existe (su .sql sin ejecutar): se salta. */
    if (codigo === 404 && desde === 0) { console.log('Sin la tabla «' + tabla + '»: no se copia.'); return filas; }
    if (codigo >= 300) {
      throw new Error('Error leyendo «' + tabla + '» (' + codigo + '): ' + resp.getContentText().slice(0, 300));
    }
    const pagina = JSON.parse(resp.getContentText());
    filas.push.apply(filas, pagina);
    if (pagina.length < POR_PAGINA) return filas;
  }
}

function borrarCopiasViejas(carpeta) {
  const archivos = [];
  const it = carpeta.getFiles();
  while (it.hasNext()) {
    const f = it.next();
    if (/^campus-.*\.json$/.test(f.getName())) archivos.push(f);
  }
  archivos.sort(function (a, b) { return b.getDateCreated() - a.getDateCreated(); });
  archivos.slice(COPIAS_A_CONSERVAR).forEach(function (f) { f.setTrashed(true); });
}

/** Ejecutar UNA vez: programa la copia cada domingo hacia las 22:00. */
function programarCopiaSemanal() {
  ScriptApp.getProjectTriggers().forEach(function (t) {
    if (t.getHandlerFunction() === 'hacerCopia') ScriptApp.deleteTrigger(t);
  });
  ScriptApp.newTrigger('hacerCopia')
    .timeBased()
    .onWeekDay(ScriptApp.WeekDay.SUNDAY)
    .atHour(22)
    .inTimezone('Europe/Madrid')
    .create();
  console.log('Copia programada: domingos hacia las 22:00.');
}
