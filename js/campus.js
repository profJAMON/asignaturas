/* ============================================================
   Campus — quién ha entrado y qué asignaturas ve
   ============================================================

   Para qué
   --------
   La web sigue siendo pública y estática. Este archivo solo añade una
   capa encima: si el alumno ha entrado con su correo (entrar.html), la
   portada le enseña únicamente las asignaturas en las que está
   matriculado. El profesor las ve todas. Sin entrar, todo sigue como
   siempre.

   Cómo funciona
   -------------
   · Al entrar, entrar.html guarda en localStorage (clave "ob-campus",
     misma convención que el resto del sitio) el correo, el rol y la
     lista de asignaturas. Así la portada puede filtrar las tarjetas
     AL MOMENTO, sin esperar a la red y sin parpadeo.
   · Después, y solo si hay alguien dentro, se carga la librería de
     Supabase y se comprueba que la sesión sigue viva y que la lista
     no ha cambiado (p. ej. una matrícula nueva). Si cambió, se
     guarda y se recarga la página una vez.
   · Quien no ha entrado no descarga nada de Supabase.

   Ojo: el filtro de la portada es comodidad, no seguridad. Lo que de
   verdad protege los datos de cada alumno son las reglas RLS de
   supabase/esquema.sql.
   ============================================================ */

(function () {
  'use strict';

  const CLAVE = 'ob-campus';
  const LIBRERIA = 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.119.0';  // versión fija: que no cambie sola
  const config = window.CAMPUS_CONFIG || {};
  const activo = !!(config.url && config.claveAnon);

  function leer() {
    try { return JSON.parse(localStorage.getItem(CLAVE) || 'null'); } catch (e) { return null; }
  }
  function guardar(datos) {
    try { localStorage.setItem(CLAVE, JSON.stringify(datos)); } catch (e) { /* sin memoria: da igual */ }
    recordar(datos);
  }

  /* «Te recuerda» (entrar.html, 03/12/2026): quién entró por última
     vez en este navegador, para saludarle con su nombre aunque haya
     salido o le haya caducado la sesión. Solo nombre de pila, correo
     y la dirección de su imagen, y solo en este ordenador. Se borra
     con «No soy yo». */
  const CLAVE_RECUERDO = 'ob-campus-recuerdo';
  function recordar(datos) {
    if (!datos || !datos.correo) return;
    const nombre = String(datos.nombre || '').trim().split(/\s+/)[0] || '';
    try { localStorage.setItem(CLAVE_RECUERDO, JSON.stringify({ correo: datos.correo, nombre, imagen: datos.imagen || null })); } catch (e) { /* da igual */ }
  }
  function recuerdo() {
    try { return JSON.parse(localStorage.getItem(CLAVE_RECUERDO) || 'null'); } catch (e) { return null; }
  }
  function olvidar() {
    try { localStorage.removeItem(CLAVE_RECUERDO); } catch (e) { /* da igual */ }
  }
  function borrar() {
    try { localStorage.removeItem(CLAVE); } catch (e) { /* idem */ }
  }

  let _cliente = null;
  function cargarLibreria() {
    if (window.supabase && window.supabase.createClient) return Promise.resolve();
    return new Promise((ok, mal) => {
      const s = document.createElement('script');
      s.src = LIBRERIA;
      s.onload = ok;
      s.onerror = () => mal(new Error('No se pudo cargar Supabase'));
      document.head.appendChild(s);
    });
  }
  async function cliente() {
    if (!activo) throw new Error('El campus no está configurado (js/campus-config.js)');
    if (_cliente) return _cliente;
    await cargarLibreria();
    _cliente = window.supabase.createClient(config.url, config.claveAnon);
    return _cliente;
  }

  /* Lo que la web necesita saber de quien ha entrado. Se filtra por el
     propio correo aunque RLS ya lo haga: un profesor puede leer todas
     las filas y aquí solo interesan las suyas. */
  async function datosDeSesion() {
    const sb = await cliente();
    const { data: { session } } = await sb.auth.getSession();
    if (!session) return null;
    const correo = (session.user.email || '').toLowerCase();

    const ficha = await sb.from('lista_clase').select('nombre, rol, grupo_id').eq('correo', correo).maybeSingle();
    if (ficha.error) throw ficha.error;
    if (!ficha.data) return null;

    const mats = await sb.from('matriculas').select('asignatura_id').eq('correo', correo);
    if (mats.error) throw mats.error;

    /* Su imagen (supabase/05-imagenes.sql). Si la tabla aún no existe
       o falla, sin imagen: nunca debe impedir entrar. */
    let imagen = null;
    try {
      const img = await sb.from('imagenes').select('ruta, cambiado').eq('correo', correo).maybeSingle();
      if (!img.error && img.data) imagen = urlImagen(img.data.ruta, img.data.cambiado);
    } catch (e) { /* sin imagen */ }

    return {
      correo,
      nombre: ficha.data.nombre,
      rol: ficha.data.rol,
      grupo: ficha.data.grupo_id,
      asignaturas: mats.data.map(m => m.asignatura_id).sort(),
      imagen
    };
  }

  /* Dirección pública de una imagen del cubo "imagenes". El ?v= cambia
     con cada subida para que el navegador no enseñe la antigua. */
  function urlImagen(ruta, cambiado) {
    if (!ruta || !config.url) return null;
    return config.url.replace(/\/$/, '') + '/storage/v1/object/public/imagenes/' + ruta + '?v=' + encodeURIComponent(new Date(cambiado || Date.now()).getTime());
  }

  /* El grupo del campus (lista_clase.grupo_id, p. ej. «fpb2») en el
     calendario de la web («2n»). Vale si es el mismo id o si coincide
     el primer número («fpb2» → «2n»). Sin coincidencia, null. */
  function grupoWeb(grupoCampus, idsCalendario) {
    if (!grupoCampus || !idsCalendario || !idsCalendario.length) return null;
    const g = String(grupoCampus).toLowerCase();
    if (idsCalendario.includes(g)) return g;
    const n = (g.match(/\d/) || [])[0];
    return n ? idsCalendario.find(id => (String(id).match(/\d/) || [])[0] === n) || null : null;
  }

  async function salir() {
    borrar();
    if (!activo) return;
    try { const sb = await cliente(); await sb.auth.signOut(); } catch (e) { /* ya estaba fuera */ }
  }

  /* ¿Se enseña esta asignatura? Sin sesión o siendo profesor, todas. */
  function visible(idAsignatura) {
    const s = activo ? leer() : null;
    if (!s || s.rol === 'profesor') return true;
    return (s.asignaturas || []).includes(idAsignatura);
  }

  /* Comprobación en segundo plano, solo si hay alguien dentro. */
  async function revisar() {
    const antes = leer();
    if (!activo || !antes) return;
    try {
      const ahora = await datosDeSesion();
      if (!ahora) { borrar(); location.reload(); return; }
      if (JSON.stringify(ahora) !== JSON.stringify(antes)) { guardar(ahora); location.reload(); }
    } catch (e) {
      /* Sin red o Supabase caído: se queda lo guardado, que es
         mejor que dejar al alumno sin portada. */
      console.warn('[campus]', e);
    }
  }

  window.campus = {
    activo,
    sesion: () => (activo ? leer() : null),
    visible,
    cliente,
    datosDeSesion,
    guardar,
    salir,
    recuerdo,
    olvidar,
    urlImagen,
    grupoWeb
  };

  /* Quien ya estaba dentro antes de existir «Te recuerda». */
  if (activo && leer() && !recuerdo()) recordar(leer());

  if (activo && leer()) {
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', revisar);
    else revisar();
  }
})();
