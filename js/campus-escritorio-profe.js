/* ============================================================
   Campus — el escritorio del profesor (panel.html, 03/12/2026)
   ============================================================
   «Modo profesor» del mismo escritorio que ve el alumno:
     · Cuadernos de las asignaturas (js/cuadernos.js) con «corregidas
       / entregas» (entregas con nota puesta / entregas), debajo.
     · «Hoy damos esta sesión» en grande y en ámbar (08/12/2026, v2 de
       la estética recreativa): la sesión que toca hoy a cada grupo
       según el calendario; al pulsar, se marca como en js/ritmo.js.
     · «Actividad de clase»: entregas sin corregir, notas puestas sin
       enviar y quién ha visto el próximo aviso. No hay «conectados»:
       el campus no lo apunta (decidido con Carles, 03/12/2026).
     · «Desde tu última conexión» (07/12/2026): quién no ha entregado,
       notas bajas que propone la IA, respuestas «⚠ parece IA» y
       sesiones con parte de cuaderno por completar. «Última conexión»
       = la última vez que abrió el escritorio un día anterior
       (marcar_visita(), supabase/13-resumen-errores.sql): el lunes
       sale el viernes y el fin de semana; tras un puente, el puente.
       Si vuelve a entrar el mismo día, el resumen no se vacía.
     · «Se van descolgando» (24/12/2026): por alumno y asignatura,
       quién lleva 2 o más sesiones seguidas sin entregar y quién ha
       bajado de nota (media de sus 2 últimas, 2 puntos o más por
       debajo de la media de las anteriores, hasta 4).
     · Ventana «Errores» (07/12/2026): los errores más frecuentes de
       cada unidad terminada (tabla errores_unidad, los escribe la
       corrección nocturna, supabase/correccion-ia.gs).
     · Dock: Poner notas (revisar.html, con el globo de sin corregir),
       Cuaderno, Errores, Avisos y Fondo (ventana para elegir el fondo
       de la entrada: tabla ajustes, clave fondo_entrada,
       supabase/04-ajustes.sql; lo lee js/entrar-aspecto.js).
   Todo lo que viene de la base de datos se pinta con textContent.
   ============================================================ */

(function () {
  'use strict';
  const $ = (id) => document.getElementById(id);
  const campus = window.campus;
  const yo = campus && campus.activo ? campus.sesion() : null;
  if (!yo || yo.rol !== 'profesor') return;
  const esc = window.escritorio;
  if (esc) esc.rol('profesor');
  const CLASE_ASIG = { operaciones: 'op', instalaciones: 'inst', proyecto: 'proy' };
  const DIAS = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'];
  const MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];

  function el(tag, clase, texto) {
    const n = document.createElement(tag);
    if (clase) n.className = clase;
    if (texto !== undefined && texto !== null) n.textContent = texto;
    return n;
  }
  function avisar(t, tipo) { $('mensaje').textContent = t; $('mensaje').dataset.tipo = tipo || ''; }
  const hoy = new Date();
  const HOY = hoy.getFullYear() + '-' + String(hoy.getMonth() + 1).padStart(2, '0') + '-' + String(hoy.getDate()).padStart(2, '0');
  $('actividad-cuando').textContent = 'Hoy · ' + DIAS[hoy.getDay()] + ' ' + hoy.getDate() + ' de ' + MESES[hoy.getMonth()];

  /* Cuadernos de las asignaturas (08/12/2026, js/cuadernos.js):
     «corregidas / entregas». */
  function carpetas(cuentas) {
    if (!window.cuadernos) return;
    const cal = window.calendarioRitmo;
    window.cuadernos.pintar($('carpetas-profe'), ASIGNATURAS.map(a => {
      const c = cuentas ? cuentas[a.id] || { h: 0, d: 0 } : null;
      const d = cal && cal.datos(a.id);
      return {
        asig: a.id, href: urlPortadaAsignatura(a), nombre: a.corto || a.nombre,
        n: c ? c.h : 0, m: c ? c.d : undefined, que: 'corregidas', sinDatos: 'Sin entregas todavía',
        grupos: d && cal.tieneGrupos(a.id) ? d.grupos.map(g => g.id) : [null]
      };
    }));
  }
  /* «▶ Hoy damos esta sesión», en grande (08/12/2026). Una fila por
     sesión que toca hoy (asignatura y grupo) según el calendario, ya
     recolocado con las marcas. Pulsar = la misma marca que el botón
     pequeño de la sesión (js/ritmo.js); se puede deshacer. */
  function pintarHoy() {
    const caja = $('hoy-profe');
    const cal = window.calendarioRitmo, r = window.ritmo;
    if (!caja || !cal) return;
    caja.textContent = '';
    const lista = [];
    ASIGNATURAS.forEach(a => {
      const d = cal.datos(a.id);
      if (!d || !d.sesiones) return;
      const grupos = cal.tieneGrupos(a.id) ? d.grupos.map(g => g.id) : [null];
      grupos.forEach(g => Object.keys(d.sesiones).forEach(id => {
        if (cal.fechaSesion(a.id, id, g) === HOY) lista.push({ a, g, id, s: d.sesiones[id] });
      }));
    });
    if (!lista.length) {
      caja.appendChild(el('p', 'esc-hoy__nada', 'Hoy no tienes clase según el calendario.'));
      return;
    }
    const ocupado = r ? r.ocupado() : false;
    lista.forEach(x => {
      const rg = x.g || 'unico';
      const m = r ? r.ultima(x.a.id, rg) : null;
      const hecho = !!(m && m.sesion_id === x.id && m.fecha === HOY);
      const fila = el('div', 'esc-hoy__fila');
      const b = el('button', 'esc-hoy' + (hecho ? ' esc-hoy--hecho' : ''));
      b.type = 'button';
      b.appendChild(el('b', '', hecho ? '✓ Hoy la das' : '▶ Hoy damos esta sesión'));
      b.appendChild(el('span', '', (x.a.corto || x.a.nombre) + (x.g ? ' ' + x.g : '') + ' · ' + ((x.s && x.s.titulo) || x.id)));
      b.disabled = !r || hecho || ocupado;
      if (r) b.addEventListener('click', () => r.marcar(x.a.id, rg, x.id));
      fila.appendChild(b);
      const lado = el('span', 'esc-hoy__lado');
      const ir = el('a', 'esc-hoy__ir', 'Abrir la sesión');
      ir.href = urlSesion(x.id) + '&a=' + encodeURIComponent(x.a.id);
      lado.appendChild(ir);
      if (hecho && r) {
        const d = el('button', 'esc-hoy__deshacer', 'Deshacer');
        d.type = 'button'; d.disabled = ocupado;
        d.addEventListener('click', () => r.deshacer(m));
        lado.appendChild(d);
      }
      fila.appendChild(lado);
      caja.appendChild(fila);
    });
    const aviso = r ? r.error() : '';
    if (aviso) caja.appendChild(el('p', 'esc-hoy__nada', aviso));
  }
  if (window.ritmo) window.ritmo.alCambiar(pintarHoy);

  /* Tablón de avisos de corcho (08/12/2026): los avisos en vigor. */
  const nombreDe = id => { const a = ASIGNATURAS.find(x => x.id === id); return a ? a.corto || a.nombre : id; };
  async function tablon(sb) {
    const r = await sb.from('avisos').select('tipo, asignatura_id, titulo, dia, desde').gte('dia', HOY).order('dia');
    if (r.error) throw r.error;
    if (window.cuadernos) window.cuadernos.tablon($('tablon-profe'), r.data, nombreDe);
  }
  if (window.cuadernos) window.cuadernos.tablon($('tablon-profe'), [], nombreDe);
  function cifra(n, texto, href) {
    const c = el(href ? 'a' : 'div', 'esc-cifra');
    if (href) c.href = href;
    c.appendChild(el('b', '', n));
    c.appendChild(el('span', '', texto));
    return c;
  }

  async function cargar() {
    const sb = await campus.cliente();
    const [e, n, av, vi, li, ma] = await Promise.all([
      sb.from('entregas').select('correo, asignatura_id, sesion_id'),
      sb.from('notas').select('correo, sesion_id, nota, enviada'),
      sb.from('avisos').select('*').gte('dia', HOY).order('dia').limit(1),
      sb.from('avisos_vistos').select('aviso_id, correo'),
      sb.from('lista_clase').select('correo, rol, grupo_id'),
      sb.from('matriculas').select('correo, asignatura_id')
    ]);
    if (e.error) throw e.error;
    const conNota = new Set((n.data || []).filter(x => x.nota !== null).map(x => x.correo + '|' + x.sesion_id));
    const cuentas = {};
    let sinCorregir = 0;
    e.data.forEach(x => {
      const c = cuentas[x.asignatura_id] || (cuentas[x.asignatura_id] = { h: 0, d: 0 });
      c.d++;
      if (conNota.has(x.correo + '|' + x.sesion_id)) c.h++; else sinCorregir++;
    });
    carpetas(cuentas);
    if (esc) esc.badge('badge-corregir', sinCorregir);
    const sinEnviar = (n.data || []).filter(x => x.nota !== null && !x.enviada).length;

    const caja = $('cifras');
    caja.textContent = '';
    caja.appendChild(cifra(String(sinCorregir), sinCorregir === 1 ? 'entrega sin corregir' : 'entregas sin corregir', 'revisar.html'));
    caja.appendChild(cifra(String(sinEnviar), sinEnviar === 1 ? 'nota puesta sin enviar' : 'notas puestas sin enviar', 'revisar.html'));
    const a = av && !av.error && av.data[0];
    if (a) {
      /* Post-it solo para algunos (17-avisos-alumnos.sql): cuentan solo esos. */
      let solo = null;
      if (a.personal) {
        const pa = await sb.from('avisos_para').select('correo').eq('aviso_id', a.id);
        if (!pa.error) solo = new Set(pa.data.map(x => x.correo));
      }
      const alumnos = (li.data || []).filter(x => x.rol === 'alumno' && (!solo || solo.has(x.correo)) &&
        (!a.grupo_id || x.grupo_id === a.grupo_id) &&
        (!a.asignatura_id || (ma.data || []).some(m => m.correo === x.correo && m.asignatura_id === a.asignatura_id)));
      const vistos = new Set((vi.data || []).filter(v => v.aviso_id === a.id && alumnos.some(x => x.correo === v.correo)).map(v => v.correo));
      caja.appendChild(cifra(vistos.size + ' de ' + alumnos.length, 'han visto «' + a.titulo + '»', 'avisos.html'));
    } else {
      caja.appendChild(cifra('0', 'avisos pendientes', 'avisos.html'));
    }
    avisar('');
    tablon(sb).catch(err => { console.warn('[campus tablón]', err); });
    resumen(sb).catch(err => { console.warn('[campus resumen]', err); });
  }

  /* El grupo del campus en el calendario de la web. */
  const grupoCal = (g, ids, nombreGrupo, mapa) =>
    campus.grupoWeb(g, ids) || campus.grupoWeb(nombreGrupo[g], ids) || (ids.includes(mapa[g]) ? mapa[g] : null);

  /* ---------- Quién se va descolgando (24/12/2026) ----------
     Cuentan las sesiones del calendario de su grupo con fecha anterior
     a hoy que ha entregado alguien de ese grupo (si nadie, no se hizo).
     · Sin entregar: las SEGUIDAS_MIN últimas, o más. En cuanto entrega
       la última, aunque sea tarde, sale de la lista.
     · Bajando: media de sus 2 últimas notas, CAIDA puntos o más por
       debajo de la media de las anteriores (de 2 a 4). La nota es la
       tuya y, si aún no hay, la que propone la IA. */
  const SEGUIDAS_MIN = 2, CAIDA = 2;
  const media = (l) => l.reduce((s, x) => s + x, 0) / l.length;

  function pintarDescolgados(lista, matriculas, notas, entregada, nombre, nombreGrupo, mapa, titulo) {
    const cal = window.calendarioRitmo;
    if (!cal) return;
    const notaDe = {};
    notas.forEach(x => {
      const v = x.nota !== null ? x.nota : x.nota_ia;
      if (v !== null && v !== undefined) notaDe[x.correo + '|' + x.sesion_id] = Number(v);
    });
    const sin = [], bajan = [];
    cal.asignaturasConCalendario().forEach(asig => {
      const c = cal.datos(asig);
      const conGrupos = cal.tieneGrupos(asig);
      const ids = conGrupos ? c.grupos.map(g => g.id) : [];
      const porGrupo = {};
      lista.filter(a => a.rol === 'alumno' && matriculas.some(m => m.correo === a.correo && m.asignatura_id === asig))
        .forEach(a => (porGrupo[a.grupo_id || ''] || (porGrupo[a.grupo_id || ''] = [])).push(a));
      Object.keys(porGrupo).forEach(g => {
        const gcal = conGrupos ? grupoCal(g, ids, nombreGrupo, mapa) : null;
        if (conGrupos && !gcal) return;
        const alumnos = porGrupo[g];
        const dadas = Object.keys(c.sesiones)
          .map(id => ({ id, f: cal.fechaSesion(asig, id, gcal) }))
          .filter(s => s.f && s.f < HOY && alumnos.some(a => entregada.has(a.correo + '|' + s.id)))
          .sort((x, y) => x.f.localeCompare(y.f));
        const donde = (NOMBRE_ASIG[asig] || asig) + (Object.keys(porGrupo).length > 1 ? ' · ' + (nombreGrupo[g] || g) : '');
        alumnos.forEach(a => {
          let i = dadas.length;
          while (i && !entregada.has(a.correo + '|' + dadas[i - 1].id)) i--;
          const faltan = dadas.slice(i);
          if (faltan.length >= SEGUIDAS_MIN) {
            const ultima = faltan[faltan.length - 1];
            sin.push({ n: faltan.length, fila: fila('revisar.html?s=' + encodeURIComponent(ultima.id), nombre[a.correo],
              donde + ' · la última: ' + titulo(asig, ultima.id) + ' (' + cal.formatearFecha(ultima.f) + ')',
              faltan.length + ' seguidas') });
          }
          const suyas = dadas.filter(s => notaDe[a.correo + '|' + s.id] !== undefined);
          if (suyas.length < 4) return;
          const v = suyas.map(s => notaDe[a.correo + '|' + s.id]);
          const antes = media(v.slice(-6, -2)), ahora = media(v.slice(-2));
          if (antes - ahora < CAIDA - 1e-9) return;
          bajan.push({ n: antes - ahora, fila: fila('revisar.html?s=' + encodeURIComponent(suyas[suyas.length - 1].id), nombre[a.correo],
            donde + ' · media de las 2 últimas, comparada con las anteriores', coma(antes) + ' → ' + coma(ahora)) });
        });
      });
    });
    const orden = (l) => l.sort((a, b) => b.n - a.n).map(x => x.fila);
    $('descolgados-bloques').replaceChildren(
      bloque('entregas', 'Sin entregar ' + SEGUIDAS_MIN + ' o más seguidas', orden(sin), 'Nadie lleva ' + SEGUIDAS_MIN + ' seguidas sin entregar.'),
      bloque('bajas', 'Bajando de nota', orden(bajan), 'Nadie ha bajado ' + CAIDA + ' puntos o más.')
    );
    $('descolgados').hidden = false;
  }

  /* ---------- Desde tu última conexión (07/12/2026) ---------- */
  const NOMBRE_ASIG = { operaciones: 'Operaciones', instalaciones: 'Instalaciones', proyecto: 'Proyecto' };
  const BAJA = 5;          // nota de la IA por debajo de esto = «nota baja»
  const MAX_FILAS = 6;     // filas a la vista en cada bloque; el resto, «y N más»
  const isoDia = (d) => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  const coma = (x) => String(Math.round(Number(x) * 10) / 10).replace('.', ',');

  /* Sin 13-resumen-errores.sql: la misma regla, pero en este navegador. */
  function visitaLocal() {
    const CLAVE = 'ob-campus-visita-profe';
    const ahora = new Date().toISOString();
    let v = null;
    try { v = JSON.parse(localStorage.getItem(CLAVE) || 'null'); } catch (e) { /* nada */ }
    let desde;
    if (!v) desde = new Date(Date.now() - 86400000).toISOString();
    else if (isoDia(new Date(v.ultima)) < HOY) desde = v.ultima;
    else desde = v.desde;
    try { localStorage.setItem(CLAVE, JSON.stringify({ ultima: ahora, desde })); } catch (e) { /* nada */ }
    return desde;
  }
  async function marcarVisita(sb) {
    try {
      const r = await sb.rpc('marcar_visita');
      if (!r.error && r.data) return r.data;
    } catch (e) { /* sin la función */ }
    return visitaLocal();
  }
  function cuandoLargo(iso) {
    const d = new Date(iso);
    const ayer = new Date(); ayer.setDate(ayer.getDate() - 1);
    const hora = d.getHours() + ':' + String(d.getMinutes()).padStart(2, '0');
    if (isoDia(d) === HOY) return 'hoy, ' + hora;
    if (isoDia(d) === isoDia(ayer)) return 'ayer, ' + hora;
    return DIAS[d.getDay()] + ' ' + d.getDate() + ' de ' + MESES[d.getMonth()] + ', ' + hora;
  }

  /* ¿La sesión tiene parte en el cuaderno? Igual que revisar.html. */
  const cacheCurso = {}, cacheCuaderno = {};
  async function conCuaderno(asig, id) {
    if (cacheCuaderno[id] !== undefined) return cacheCuaderno[id];
    try {
      const curso = cacheCurso[asig] || (cacheCurso[asig] = await (await fetch('data/curso-' + encodeURIComponent(asig) + '.json')).json());
      const u = (curso.unidades || []).find(x => (x.sesiones || []).includes(id));
      if (!u) return (cacheCuaderno[id] = false);
      const html = await (await fetch('data/' + encodeURIComponent(asig) + '/' + encodeURIComponent(u.id) + '/' + encodeURIComponent(id) + '.html')).text();
      const doc = new DOMParser().parseFromString(html, 'text/html');
      return (cacheCuaderno[id] = [...doc.querySelectorAll('[data-campus="cuaderno"]')].some(x => !x.closest('.papel--extra')));
    } catch (e) { return (cacheCuaderno[id] = false); }
  }

  function bloque(clase, titulo, filas, vacio) {
    const d = el('details', 'esc-res esc-res--' + clase);
    if (filas.length) d.open = true;
    const s = el('summary');
    s.append(el('span', 'esc-res__t', titulo), el('span', 'esc-res__n', String(filas.length)));
    d.appendChild(s);
    const caja = el('div', 'esc-res__filas');
    if (!filas.length) caja.appendChild(el('p', 'esc-res__vacio', vacio));
    filas.slice(0, MAX_FILAS).forEach(f => caja.appendChild(f));
    if (filas.length > MAX_FILAS) {
      const mas = el('button', 'esc-res__mas', 'Ver ' + (filas.length - MAX_FILAS) + ' más');
      mas.type = 'button';
      mas.addEventListener('click', () => { filas.slice(MAX_FILAS).forEach(f => caja.insertBefore(f, mas)); mas.remove(); });
      caja.appendChild(mas);
    }
    d.appendChild(caja);
    return d;
  }
  function fila(href, principal, detalle, dato) {
    const a = el(href ? 'a' : 'div', 'esc-fila esc-res__fila');
    if (href) a.href = href;
    const t = el('span');
    t.append(el('b', '', principal), el('span', '', detalle));
    a.appendChild(t);
    if (dato) a.appendChild(el('span', 'esc-res__dato', dato));
    return a;
  }

  /* Supabase devuelve como mucho 1000 filas por consulta. */
  async function todo(hacer) {
    const filas = [];
    for (let desde = 0; ; desde += 1000) {
      const r = await hacer().order('correo').order('sesion_id').range(desde, desde + 999);
      if (r.error) return r;
      filas.push(...r.data);
      if (r.data.length < 1000) return { data: filas, error: null };
    }
  }

  async function resumen(sb) {
    const cal = window.calendarioRitmo;
    const desde = await marcarVisita(sb);
    const desdeDia = isoDia(new Date(desde));
    const [e, n, ia, li, ma, gr, aj, er, ej] = await Promise.all([
      todo(() => sb.from('entregas').select('correo, asignatura_id, sesion_id, entregada')),
      todo(() => sb.from('notas').select('correo, asignatura_id, sesion_id, nota, enviada, nota_ia, puntos_profesor, ia_corregida')),
      sb.from('correccion_ia').select('correo, sesion_id, pregunta, corregida, mitad').eq('parece_ia', true).gte('corregida', desde),
      sb.from('lista_clase').select('correo, nombre, rol, grupo_id'),
      sb.from('matriculas').select('correo, asignatura_id'),
      sb.from('grupos').select('id, nombre'),
      sb.from('ajustes').select('valor').eq('clave', 'grupos_calendario').maybeSingle(),
      sb.from('errores_unidad').select('asignatura_id, unidad_id, grupo_id, titulo, generado').gte('generado', desde),
      sb.from('ia_ejecuciones').select('empezada, corregidas, pendientes, motivo, error').order('empezada', { ascending: false }).limit(3)
    ]);
    if (e.error || li.error) throw e.error || li.error;
    const nombre = {};
    li.data.forEach(x => { nombre[x.correo] = x.nombre || x.correo; });
    const nombreGrupo = {};
    (gr.data || []).forEach(g => { nombreGrupo[g.id] = g.nombre; });
    let mapa = {};
    try { if (aj && !aj.error && aj.data) mapa = JSON.parse(aj.data.valor) || {}; } catch (x) { /* sin mapa */ }
    /* Una nota puesta sin entrega en la web (lo hizo en papel) cuenta como entregada. */
    const entregada = new Set(e.data.map(x => x.correo + '|' + x.sesion_id)
      .concat((n.data || []).filter(x => x.nota !== null).map(x => x.correo + '|' + x.sesion_id)));
    const titulo = (asig, id) => { const c = cal && cal.datos(asig); return (c && c.sesiones[id] && c.sesiones[id].titulo) || id; };
    const asigDe = {};
    e.data.forEach(x => { asigDe[x.sesion_id] = x.asignatura_id; });
    (n.data || []).forEach(x => { if (x.asignatura_id) asigDe[x.sesion_id] = x.asignatura_id; });

    pintarDescolgados(li.data, ma.data || [], n.data || [], entregada, nombre, nombreGrupo, mapa, titulo);

    /* 1. No han entregado: sesiones del calendario de cada grupo entre
       el día de la última conexión y ayer (la de hoy aún está a
       tiempo, hasta las 23:59). Si nadie del grupo la ha entregado,
       no sale: o no se hizo o no tenía preguntas (y no cuenta). */
    const faltan = [];
    if (cal) {
      cal.asignaturasConCalendario().forEach(asig => {
        const c = cal.datos(asig);
        const conGrupos = cal.tieneGrupos(asig);
        const ids = conGrupos ? c.grupos.map(g => g.id) : [];
        const porGrupo = {};
        li.data.filter(a => a.rol === 'alumno' && (ma.data || []).some(m => m.correo === a.correo && m.asignatura_id === asig))
          .forEach(a => (porGrupo[a.grupo_id || ''] || (porGrupo[a.grupo_id || ''] = [])).push(a));
        Object.keys(porGrupo).forEach(g => {
          const gcal = conGrupos ? grupoCal(g, ids, nombreGrupo, mapa) : null;
          if (conGrupos && !gcal) return;
          Object.keys(c.sesiones).forEach(sid => {
            const f = conGrupos ? c.sesiones[sid][gcal] : c.sesiones[sid].fecha;
            if (!f || f < desdeDia || f >= HOY) return;
            const alumnos = porGrupo[g];
            const sin = alumnos.filter(a => !entregada.has(a.correo + '|' + sid));
            if (!sin.length || sin.length === alumnos.length) return;
            faltan.push({ f, fila: fila('revisar.html?s=' + encodeURIComponent(sid),
              sin.map(a => nombre[a.correo]).join(', '),
              (NOMBRE_ASIG[asig] || asig) + (Object.keys(porGrupo).length > 1 ? ' · ' + (nombreGrupo[g] || g) : '') + ' · ' + titulo(asig, sid) + ' (' + cal.formatearFecha(f) + ')',
              sin.length + ' de ' + alumnos.length) });
          });
        });
      });
    }
    faltan.sort((a, b) => a.f < b.f ? -1 : 1);

    /* 2. Notas bajas que propone la IA (corregidas desde entonces, sin enviar). */
    const bajas = (n.data || []).filter(x => !x.enviada && x.nota_ia !== null && Number(x.nota_ia) < BAJA && x.ia_corregida && x.ia_corregida >= desde)
      .sort((a, b) => Number(a.nota_ia) - Number(b.nota_ia))
      .map(x => fila('revisar.html?s=' + encodeURIComponent(x.sesion_id), nombre[x.correo] || x.correo,
        titulo(x.asignatura_id || asigDe[x.sesion_id], x.sesion_id), coma(x.nota_ia)));

    /* 3. ⚠ Parece IA, sin aplicar todavía: por alumno y sesión. */
    const sosp = {};
    (ia.error ? [] : ia.data).filter(x => !x.mitad).forEach(x => {
      const k = x.correo + '|' + x.sesion_id;
      (sosp[k] || (sosp[k] = { correo: x.correo, sesion: x.sesion_id, n: 0 })).n++;
    });
    const enviada = new Set((n.data || []).filter(x => x.enviada).map(x => x.correo + '|' + x.sesion_id));
    const parece = Object.values(sosp).filter(x => !enviada.has(x.correo + '|' + x.sesion))
      .map(x => fila('revisar.html?s=' + encodeURIComponent(x.sesion), nombre[x.correo] || x.correo,
        titulo(asigDe[x.sesion], x.sesion), x.n === 1 ? '1 respuesta' : x.n + ' respuestas'));

    /* 4. Cuaderno por completar: corregidas por la IA, sin tus puntos ni
       nota cambiada a mano, sin enviar, en sesiones con parte en papel.
       Esto no depende de la fecha: sale mientras esté pendiente. */
    const porSesion = {};
    (n.data || []).filter(x => !x.enviada && x.nota_ia !== null && x.puntos_profesor === null &&
      (x.nota === null || Math.abs(Number(x.nota) - Number(x.nota_ia)) < 0.005))
      .forEach(x => { (porSesion[x.sesion_id] || (porSesion[x.sesion_id] = [])).push(x); });
    const ids = Object.keys(porSesion).slice(0, 40);
    const tiene = await Promise.all(ids.map(sid => conCuaderno(porSesion[sid][0].asignatura_id || asigDe[sid], sid)));
    const cuaderno = ids.filter((sid, i) => tiene[i]).map(sid => {
      const l = porSesion[sid], asig = l[0].asignatura_id || asigDe[sid];
      return fila('revisar.html?s=' + encodeURIComponent(sid), titulo(asig, sid),
        l.map(x => nombre[x.correo] || x.correo).join(', '), l.length === 1 ? '1 alumno' : l.length + ' alumnos');
    });

    /* 5. Errores frecuentes nuevos. */
    const errores = (er.error ? [] : er.data).map(x => {
      const b = fila(null, (NOMBRE_ASIG[x.asignatura_id] || x.asignatura_id) + ' · ' + (x.titulo || x.unidad_id),
        (nombreGrupo[x.grupo_id] || x.grupo_id || '') + ' · listos para repasar en clase', 'Ver');
      const boton = el('button', b.className);
      boton.type = 'button';
      boton.append(...b.childNodes);
      boton.addEventListener('click', () => { if (esc) esc.abrir('v-errores'); });
      return boton;
    });

    pintarAlerta(e.data, n.data || [], ej && !ej.error ? ej.data : null);

    const caja = $('resumen-bloques');
    caja.textContent = '';
    $('resumen-desde').textContent = 'Desde tu última conexión · ' + cuandoLargo(desde);
    const total = faltan.length + bajas.length + parece.length + cuaderno.length + errores.length;
    $('resumen-titulo').textContent = total ? 'Lo que ha pasado' : 'Nada pendiente';
    caja.append(
      bloque('entregas', 'No han entregado', faltan.map(x => x.fila), 'Todos han entregado lo de estos días.'),
      bloque('bajas', 'Notas bajas de la IA (menos de ' + BAJA + ')', bajas, 'Ninguna nota baja nueva.'),
      bloque('ia', '⚠️ Parece IA, sin aplicar', parece, 'Ninguna respuesta marcada.'),
      bloque('cuaderno', '📒 Cuaderno por completar', cuaderno, 'No hay sesiones con cuaderno pendientes.')
    );
    if (errores.length) caja.append(bloque('errores', '🎯 Errores frecuentes nuevos', errores, ''));
    $('resumen').hidden = false;
    if (esc) esc.badge('badge-errores', errores.length);
  }

  /* ---------- Aviso: la corrección de la noche no ha ido bien (07/12/2026) ----------
     Solo si hay entregas de antes de las últimas 23:00 sin corregir
     (si no, todo está al día y no hace falta avisar). Lee la tabla
     ia_ejecuciones (14-avisos-correccion.sql), que apunta el Apps
     Script cada vez que corre. */
  function pintarAlerta(entregas, notas, ejecuciones) {
    const caja = $('resumen-alerta');
    caja.textContent = '';
    caja.hidden = true;
    if (!ejecuciones) return;                       // sin el SQL 14: sin aviso
    const porNota = {};
    notas.forEach(x => { porNota[x.correo + '|' + x.sesion_id] = x; });
    const esperada = new Date(); esperada.setHours(23, 0, 0, 0);
    if (Date.now() < esperada.getTime() + 20 * 60000) esperada.setDate(esperada.getDate() - 1);
    const viejas = entregas.filter(x => {
      const y = porNota[x.correo + '|' + x.sesion_id];
      if (y && (y.enviada || (y.ia_corregida && y.ia_corregida >= x.entregada))) return false;
      return x.entregada && new Date(x.entregada) < esperada;
    }).length;
    if (!viejas) return;
    const u = ejecuciones[0];
    const cuantas = viejas === 1 ? 'Queda 1 entrega sin corregir' : 'Quedan ' + viejas + ' entregas sin corregir';
    let texto;
    if (!u || new Date(u.empezada) < new Date(esperada.getTime() - 30 * 60000)) {
      texto = 'La corrección de las 23:00 no se ha ejecutado' + (u ? ' desde ' + cuandoLargo(u.empezada) : '') + '. ' + cuantas +
        '. Mira en Apps Script («Copia campus» → Activadores) que siga programada.';
    } else if (u.error) {
      texto = 'La corrección de ' + cuandoLargo(u.empezada) + ' ha fallado: «' + u.error.slice(0, 140) + '». ' + cuantas + '.';
    } else if (u.pendientes > 0) {
      texto = cuantas + ' (' + (u.motivo || 'no ha dado tiempo') + '). Se vuelve a intentar sola esta noche.';
    } else {
      texto = cuantas + ' de antes de anoche, y la corrección no las coge. Mira el registro del Apps Script (puede que no encuentre la sesión en la web).';
    }
    const p = el('p', 'esc-alerta', texto);
    p.prepend(el('b', '', '⚠️ Corrección automática: '));
    caja.appendChild(p);
    caja.hidden = false;
  }

  /* ---------- Errores frecuentes por unidad (07/12/2026) ---------- */
  async function erroresUnidad() {
    const sb = await campus.cliente();
    const caja = $('errores');
    const [r, gr] = await Promise.all([
      sb.from('errores_unidad').select('asignatura_id, unidad_id, grupo_id, titulo, fin, respuestas, contenido, generado').order('fin', { ascending: false }),
      sb.from('grupos').select('id, nombre')
    ]);
    caja.textContent = '';
    if (r.error) { caja.appendChild(el('p', 'panel__vacio', 'Falta ejecutar supabase/13-resumen-errores.sql.')); return; }
    if (!r.data.length) { caja.appendChild(el('p', 'panel__vacio', 'Todavía no ha terminado ninguna unidad con respuestas corregidas.')); return; }
    const nombreGrupo = {};
    (gr.data || []).forEach(g => { nombreGrupo[g.id] = g.nombre; });
    r.data.forEach((u, i) => {
      const c = u.contenido || {};
      const pregs = c.preguntas || [];
      const d = el('details', 'esc-err');
      if (i === 0) d.open = true;
      const s = el('summary');
      const t = el('span', 'esc-err__t');
      t.append(el('b', '', (NOMBRE_ASIG[u.asignatura_id] || u.asignatura_id) + ' · ' + (u.titulo || u.unidad_id)),
        el('span', '', (nombreGrupo[u.grupo_id] || u.grupo_id || '') + (u.fin && window.calendarioRitmo ? ' · terminó el ' + window.calendarioRitmo.formatearFecha(u.fin) : '')));
      s.append(t, el('span', 'esc-res__n', String(pregs.length)));
      d.appendChild(s);
      const cuerpo = el('div', 'esc-err__cuerpo');
      if (c.resumen) {
        const p = el('p', 'esc-err__resumen');
        p.append(el('b', '', 'Para repasar: '), document.createTextNode(c.resumen));
        cuerpo.appendChild(p);
      }
      if (!pregs.length) cuerpo.appendChild(el('p', 'panel__vacio', 'Ninguna pregunta la han fallado dos o más.'));
      pregs.forEach(q => {
        const art = el('article', 'esc-err__preg');
        const cab = el('a', 'esc-err__cab');
        cab.href = 'revisar.html?s=' + encodeURIComponent(q.sesion);
        cab.append(el('span', '', q.titulo + ' · pregunta ' + q.pregunta), el('b', 'esc-err__fallan', 'Fallan ' + q.fallan + ' de ' + q.de + (q.blancos ? ' (' + q.blancos + ' en blanco)' : '')));
        art.appendChild(cab);
        art.appendChild(el('p', 'esc-err__enun', q.enunciado));
        if ((q.errores || []).length) {
          const ul = el('ul', 'esc-err__lista');
          q.errores.forEach(x => {
            const li = el('li', '', x.texto);
            if (x.cuantos) li.appendChild(el('span', 'esc-err__cuantos', x.cuantos === 1 ? '1 alumno' : x.cuantos + ' alumnos'));
            ul.appendChild(li);
          });
          art.appendChild(ul);
        }
        if (q.repaso) {
          const p = el('p', 'esc-err__repaso');
          p.append(el('b', '', 'En clase: '), document.createTextNode(q.repaso));
          art.appendChild(p);
        }
        cuerpo.appendChild(art);
      });
      d.appendChild(cuerpo);
      caja.appendChild(d);
    });
  }

  /* ---------- Fondo de la entrada ---------- */
  /* Las miniaturas, por grupos (lista: js/entrar-temas.js). */
  function miniaturas() {
    const lista = window.TEMAS_ENTRADA;
    lista.grupos.forEach(g => {
      const rejilla = el('div', 'esc-fondos__rejilla');
      rejilla.appendChild(el('h3', '', g.titulo));
      lista.temas.filter(t => t.grupo === g.id).forEach(t => {
        const b = el('button', 'esc-mini');
        b.type = 'button';
        b.setAttribute('aria-pressed', 'false');
        b.dataset.fondo = t.id;
        const img = el('img');
        img.src = 'img/fondos/' + t.id + '.webp';
        img.alt = '';
        img.width = 400; img.height = 225;
        img.loading = 'lazy';
        b.append(img, el('b', '', t.nombre));
        if (t.fechas) b.appendChild(el('span', '', t.fechas));
        const caja = el('div', 'esc-mini__caja');
        caja.dataset.tema = t.id;
        const mandos = el('div', 'esc-mini__mandos');
        const interruptor = (lista) => {
          const i = el('button', 'esc-mini__azar');
          i.type = 'button';
          i.dataset.lista = lista;
          i.dataset.id = t.id;
          i.disabled = true;
          return i;
        };
        /* Las fiestas llevan dos: en su fecha y en el sorteo. */
        const interruptores = t.grupo === 'fiestas' ? [interruptor('fuera'), interruptor('azar')] : [interruptor('fuera')];
        const fuera = el('button', 'esc-mini__quitar', '🗑');
        fuera.type = 'button';
        fuera.dataset.quitar = t.id;
        fuera.disabled = true;
        fuera.title = 'Quitar';
        fuera.setAttribute('aria-label', 'Quitar ' + t.nombre);
        mandos.append(...interruptores, fuera);
        caja.append(b, mandos);
        rejilla.appendChild(caja);
      });
      $('fondos').appendChild(rejilla);
    });
    const papelera = el('div', 'esc-fondos__quitados');
    papelera.id = 'fondos-quitados';
    $('fondos').appendChild(papelera);
  }

  /* Tocar un fondo lo enseña en la vista previa (la entrada de verdad,
     en pequeño); «Poner este fondo» lo guarda. */
  async function fondo() {
    miniaturas();
    const botones = [...document.querySelectorAll('#fondos [data-fondo]')];
    const ventana = $('v-fondo'), marco = $('fondo-marco'), vista = $('fondo-vista'), poner = $('fondo-poner');
    const temas = window.TEMAS_ENTRADA.temas;
    let puesto = null, visto = null, config = window.TEMAS_ENTRADA.config();
    const boton = (v) => botones.find(b => b.dataset.fondo === v) || botones[0];
    const nombre = (v) => boton(v).querySelector('b').textContent;
    function pintar() {
      botones.forEach(b => {
        b.setAttribute('aria-pressed', String(b.dataset.fondo === visto));
        b.toggleAttribute('data-puesto', b.dataset.fondo === puesto);
        b.setAttribute('aria-label', nombre(b.dataset.fondo) + (b.dataset.fondo === puesto ? ' (puesto ahora)' : ''));
      });
      temas.forEach(t => {
        const fiesta = t.grupo === 'fiestas';
        const solo = !config.fuera.includes(t.id), sorteo = config.azar.includes(t.id);
        const caja = document.querySelector('.esc-mini__caja[data-tema="' + t.id + '"]');
        caja.hidden = config.quitados.includes(t.id);
        caja.toggleAttribute('data-fuera', !solo && !(fiesta && sorteo));
        caja.querySelectorAll('[data-lista]').forEach(i => {
          const enFecha = fiesta && i.dataset.lista === 'fuera';
          const si = i.dataset.lista === 'azar' ? sorteo : solo;
          i.textContent = !fiesta ? (si ? '🎲 Sale al azar' : '🚫 No sale')
            : (enFecha ? '📅 En fecha: ' : '🎲 Azar: ') + (si ? 'sí' : 'no');
          i.setAttribute('aria-pressed', String(si));
          i.setAttribute('aria-label', t.nombre + (enFecha ? ': sale en su fecha' : ': entra en el sorteo'));
        });
      });
      document.querySelectorAll('#fondos .esc-fondos__rejilla').forEach(r => {
        r.hidden = !r.querySelector('.esc-mini__caja:not([hidden])');
      });
      const n = temas.filter(t => !config.quitados.includes(t.id) && (t.grupo === 'fiestas' ? config.azar.includes(t.id) : !config.fuera.includes(t.id))).length;
      $('fondo-sorteo').textContent = n ? 'Fiestas en su fecha; el resto, al azar entre ' + n : 'Ninguno en el sorteo: fondo liso';
      const papelera = $('fondos-quitados');
      papelera.replaceChildren();
      const quitados = temas.filter(t => config.quitados.includes(t.id));
      papelera.hidden = !quitados.length;
      if (quitados.length) papelera.appendChild(el('h3', '', 'Quitados'));
      quitados.forEach(t => {
        const b = el('button', 'esc-mini__volver', '↩ Recuperar «' + t.nombre + '»');
        b.type = 'button';
        b.dataset.volver = t.id;
        papelera.appendChild(b);
      });
      if (!visto) return;
      $('fondo-nombre').textContent = nombre(visto);
      $('fondo-nota').textContent = visto === puesto ? 'Es el que está puesto.'
        : visto === 'auto' ? 'Cada visita puede salir uno distinto.' : 'Todavía no está puesto.';
      poner.disabled = !puesto || visto === puesto;
      $('fondo-grande').href = 'entrar.html?fondo=' + encodeURIComponent(visto);
    }
    /* La vista solo se carga con la ventana abierta: cerrada, no anima. */
    function cargar() {
      const url = ventana.hidden || !visto ? 'about:blank' : 'entrar.html?vista=1&fondo=' + encodeURIComponent(visto);
      if (vista.getAttribute('src') !== url) vista.setAttribute('src', url);
    }
    const ver = (v) => { visto = v; pintar(); cargar(); };
    new ResizeObserver(() => marco.style.setProperty('--k', marco.clientWidth / 1280)).observe(marco);
    new MutationObserver(cargar).observe(ventana, { attributes: true, attributeFilter: ['hidden'] });
    botones.forEach(b => b.addEventListener('click', () => ver(b.dataset.fondo)));
    async function guardar(clave, valor) {
      $('fondo-msg').textContent = 'Guardando…';
      const { error } = await sb.from('ajustes').upsert({ clave: clave, valor: valor });
      if (error) $('fondo-msg').textContent = 'No se ha podido guardar. Prueba otra vez.';
      return !error;
    }
    /* Sorteo, quitar y recuperar (clave fondos_config). */
    async function cambiar(lista, id, poniendo, aviso) {
      const nueva = { fuera: config.fuera.slice(), quitados: config.quitados.slice(), azar: config.azar.slice() };
      nueva[lista] = nueva[lista].filter(x => x !== id);
      if (poniendo) nueva[lista].push(id);
      const texto = JSON.stringify(nueva);
      if (!await guardar('fondos_config', texto)) return false;
      config = nueva;
      try { localStorage.setItem('ob-fondos', texto); } catch (e) { /* da igual */ }
      $('fondo-msg').textContent = aviso;
      pintar();
      if (visto === 'auto') { vista.setAttribute('src', 'about:blank'); setTimeout(cargar, 50); }
      return true;
    }
    $('fondos').addEventListener('click', async (e) => {
      const b = e.target.closest('[data-lista], [data-quitar], [data-volver]');
      if (!b || b.disabled) return;
      const id = b.dataset.id || b.dataset.quitar || b.dataset.volver;
      const nom = '«' + temas.find(t => t.id === id).nombre + '»';
      const lista = b.dataset.lista;
      if (lista) {
        const poniendo = !config[lista].includes(id);
        const fiesta = temas.find(t => t.id === id).grupo === 'fiestas';
        const aviso = lista === 'azar' ? (poniendo ? ' entra en el sorteo.' : ' sale del sorteo.')
          : fiesta ? (poniendo ? ' ya no sale en su fecha.' : ' saldrá en su fecha.')
          : (poniendo ? ' sale del sorteo.' : ' entra en el sorteo.');
        await cambiar(lista, id, poniendo, nom + aviso);
      } else if (b.dataset.volver) {
        if (await cambiar('quitados', id, false, nom + ' recuperado.')) boton(id).focus();
      } else if (await cambiar('quitados', id, true, nom + ' quitado.')) {
        if (puesto === id && await guardar('fondo_entrada', 'auto')) {
          puesto = 'auto';
          $('fondo-msg').textContent = nom + ' quitado. Ahora está puesto «Automático».';
        }
        if (visto === id) ver(puesto); else pintar();
        document.querySelector('[data-volver="' + id + '"]').focus();
      }
    });

    const sb = await campus.cliente();
    const r = await sb.from('ajustes').select('clave, valor').in('clave', ['fondo_entrada', 'fondos_config']);
    if (r.error) { $('fondo-msg').textContent = 'No se ha podido leer lo guardado. Recarga la página.'; return; }
    const v = {};
    (r.data || []).forEach(f => { v[f.clave] = f.valor; });
    config = window.TEMAS_ENTRADA.config(v.fondos_config);
    try { localStorage.setItem('ob-fondos', JSON.stringify(config)); } catch (e) { /* da igual */ }
    puesto = v.fondo_entrada && !config.quitados.includes(v.fondo_entrada) ? boton(v.fondo_entrada).dataset.fondo : 'auto';
    document.querySelectorAll('#fondos [data-lista], #fondos [data-quitar]').forEach(b => { b.disabled = false; });
    if (visto) pintar(); else ver(puesto);
    poner.addEventListener('click', async () => {
      const nuevo = visto;
      if (!await guardar('fondo_entrada', nuevo)) return;
      puesto = nuevo;
      pintar();
      $('fondo-msg').textContent = 'Guardado: «' + nombre(nuevo) + '».';
    });
  }

  carpetas(null);
  pintarHoy();
  avisar('Cargando…');
  cargar().catch(err => { console.warn('[campus escritorio]', err); avisar('No se ha podido cargar la actividad. Prueba a recargar.', 'error'); });
  fondo().catch(() => {});
  erroresUnidad().catch(err => { console.warn('[campus errores]', err); });
})();
