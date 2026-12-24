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
   · Al entrar, entrar.html guarda en sessionStorage (clave "ob-campus",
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
  // Copia propia (no de un CDN): si la web carga, se puede entrar. Ruta relativa a este archivo.
  const LIBRERIA = new URL('lib/supabase-2.119.0.js', document.currentScript.src).href;
  const config = window.CAMPUS_CONFIG || {};
  const activo = !!(config.url && config.claveAnon);

  /* Contraseña cada vez (Carles, 21/12/2026): la sesión del campus
     (la de Supabase y la copia "ob-campus") vive en sessionStorage, no
     en localStorage. Dura mientras la pestaña esté abierta (recargar o
     ir de una página a otra no la cierra); al cerrar la pestaña o el
     navegador, hay que volver a poner la contraseña. Vale igual para
     alumnado y profesor. «Te recuerda» (solo nombre y correo) sigue
     en localStorage: saluda y pide solo la contraseña.
     Las sesiones guardadas antes en localStorage se borran aquí. */
  try {
    localStorage.removeItem(CLAVE);
    Object.keys(localStorage).forEach(k => { if (/^sb-.*-auth-token/.test(k)) localStorage.removeItem(k); });
  } catch (e) { /* sin almacenamiento: da igual */ }

  function leer() {
    try { return JSON.parse(sessionStorage.getItem(CLAVE) || 'null'); } catch (e) { return null; }
  }
  function guardar(datos) {
    try { sessionStorage.setItem(CLAVE, JSON.stringify(datos)); } catch (e) { /* sin memoria: da igual */ }
    recordar(datos);
  }

  /* «Te recuerda» (entrar.html, 03/12/2026): quién entró por última
     vez en este navegador, para saludarle con su nombre aunque haya
     salido o le haya caducado la sesión. Solo nombre de pila y correo,
     y solo en este ordenador. Se borra
     con «No soy yo». */
  const CLAVE_RECUERDO = 'ob-campus-recuerdo';
  function recordar(datos) {
    if (!datos || !datos.correo) return;
    const nombre = String(datos.nombre || '').trim().split(/\s+/)[0] || '';
    try { localStorage.setItem(CLAVE_RECUERDO, JSON.stringify({ correo: datos.correo, nombre })); } catch (e) { /* da igual */ }
  }
  function recuerdo() {
    try { return JSON.parse(localStorage.getItem(CLAVE_RECUERDO) || 'null'); } catch (e) { return null; }
  }
  function olvidar() {
    try { localStorage.removeItem(CLAVE_RECUERDO); } catch (e) { /* da igual */ }
  }
  function borrar() {
    try { sessionStorage.removeItem(CLAVE); localStorage.removeItem(CLAVE); } catch (e) { /* idem */ }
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
    _cliente = window.supabase.createClient(config.url, config.claveAnon, {
      auth: { storage: window.sessionStorage, persistSession: true, autoRefreshToken: true, detectSessionInUrl: true }
    });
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

    return {
      correo,
      nombre: ficha.data.nombre,
      rol: ficha.data.rol,
      grupo: ficha.data.grupo_id,
      asignaturas: mats.data.map(m => m.asignatura_id).sort()
    };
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

  /* ---------- Círculo de cada sesión en el menú (07/12/2026) ----------
     Carles: verde si la ha ENTREGADO; gris si la ha abierto pero no
     la ha entregado (js/sidebar.js ya pone .sesion--vista al abrirla).
     Una sesión sin preguntas no se entrega: abierta ya cuenta como
     hecha (lo apunta js/campus-actividades.js en «ob-campus-sin-preguntas»).
     La lista de entregadas se guarda en el navegador para pintar al
     momento y se pide a Supabase en segundo plano. */
  const CLAVE_ENTREGADAS = 'ob-campus-entregadas';
  const CLAVE_SIN_PREGUNTAS = 'ob-campus-sin-preguntas';
  function leerJson(k, def) { try { return JSON.parse(localStorage.getItem(k) || 'null') || def; } catch (e) { return def; } }
  function entregadas() {
    const s = leer(), g = leerJson(CLAVE_ENTREGADAS, {});
    return new Set(s && g.correo === s.correo ? g.ids || [] : []);
  }
  function apuntarEntregada(id) {
    const s = leer();
    if (!s || !id) return;
    const ids = entregadas(); ids.add(id);
    try { localStorage.setItem(CLAVE_ENTREGADAS, JSON.stringify({ correo: s.correo, ids: [...ids] })); } catch (e) { /* da igual */ }
    marcarSesiones();
  }
  function apuntarSinPreguntas(id) {
    const l = leerJson(CLAVE_SIN_PREGUNTAS, []);
    if (!id || l.includes(id)) return;
    l.push(id);
    try { localStorage.setItem(CLAVE_SIN_PREGUNTAS, JSON.stringify(l)); } catch (e) { /* da igual */ }
    marcarSesiones();
  }
  function marcarSesiones() {
    const ids = entregadas(), sinPreg = new Set(leerJson(CLAVE_SIN_PREGUNTAS, []));
    document.querySelectorAll('a.sesion[href*="id="]').forEach(a => {
      const id = new URL(a.href, location.href).searchParams.get('id');
      const hecha = ids.has(id) || (sinPreg.has(id) && a.classList.contains('sesion--vista'));
      a.classList.toggle('sesion--entregada', hecha);
      if (hecha) a.title = ids.has(id) ? 'Ya la has entregado' : 'Ya la has hecho';
      else if (a.classList.contains('sesion--vista')) a.title = 'La has abierto, pero no la has entregado';
    });
  }
  async function pedirEntregadas() {
    const s = leer();
    if (!s || s.rol === 'profesor') return;
    try {
      const sb = await cliente();
      const r = await sb.from('entregas').select('sesion_id').eq('correo', s.correo);
      if (r.error) return;
      localStorage.setItem(CLAVE_ENTREGADAS, JSON.stringify({ correo: s.correo, ids: r.data.map(x => x.sesion_id) }));
      marcarSesiones();
    } catch (e) { /* sin red: lo guardado */ }
  }
  function vigilarMenu() {
    marcarSesiones();
    /* El menú se pinta después (js/sidebar.js, js/finder.js): se repasa
       cuando cambia, durante los primeros segundos. */
    let pendiente = false;
    const obs = new MutationObserver(() => {
      if (pendiente) return;
      pendiente = true;
      requestAnimationFrame(() => { pendiente = false; marcarSesiones(); });
    });
    obs.observe(document.body, { childList: true, subtree: true });
    setTimeout(() => obs.disconnect(), 15000);
    pedirEntregadas();
  }


  /* ---------- Sesiones ya dadas en su grupo (19/12/2026) ----------
     «Entregadas hasta hoy» (escritorio y portada): solo cuentan las
     sesiones que alguien de su grupo ya ha entregado (regla de Carles,
     03/12/2026: si nadie la entrega, no se hizo). Lo da la función
     sesiones_hechas() de supabase/07-panel.sql, sin decir quién. Se
     guarda en el navegador (ob-campus-dadas) para pintar al momento.
     La sesión de hoy la añade quien llama (sabe el grupo). */
  const CLAVE_DADAS = 'ob-campus-dadas';
  function dadasGuardadas(asig) {
    const s = leer(), g = leerJson(CLAVE_DADAS, {});
    return s && g.correo === s.correo && Array.isArray(g[asig]) ? new Set(g[asig]) : null;
  }
  async function sesionesDadas(asig) {
    const sb = await cliente();
    const r = await sb.rpc('sesiones_hechas', { asig });
    if (r.error) throw r.error;
    const ids = r.data.map(x => x.sesion_id);
    const s = leer();
    if (s) {
      const g = leerJson(CLAVE_DADAS, {});
      const nuevo = g.correo === s.correo ? g : { correo: s.correo };
      nuevo[asig] = ids;
      try { localStorage.setItem(CLAVE_DADAS, JSON.stringify(nuevo)); } catch (e) { /* da igual */ }
    }
    return new Set(ids);
  }
  /* Entregadas (con las sin preguntas ya abiertas) que guarda el menú. */
  function entregadasGuardadas() { return entregadas(); }
  function sinPreguntasGuardadas() { return new Set(leerJson(CLAVE_SIN_PREGUNTAS, [])); }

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
    grupoWeb,
    apuntarEntregada,
    apuntarSinPreguntas,
    dadasGuardadas,
    sesionesDadas,
    entregadasGuardadas,
    sinPreguntasGuardadas
  };

  /* Quien ya estaba dentro antes de existir «Te recuerda». */
  if (activo && leer() && !recuerdo()) recordar(leer());

  if (activo && leer()) {
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', revisar);
    else revisar();
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', vigilarMenu);
    else vigilarMenu();
  }
})();
