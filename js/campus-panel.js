/* ============================================================
   Campus — el panel del alumno (panel.html, 03/12/2026)
   ============================================================

   Lo que ve el alumno que ha entrado, de arriba abajo:
     1. Sus avisos en pequeño (js/campus-avisos.js los pinta en
        #avisos-mini; el grande le sale igual que en la portada).
     2. «Sigue donde lo dejaste»: la última sesión que abrió de cada
        asignatura (ob-ultimas-sesiones, en SU navegador; ver
        js/asignaturas.js).
     3. «Te falta entregar»: sesiones que alguien de su grupo ya ha
        entregado (o que él empezó a contestar) y él no. Una sesión que
        no ha entregado nadie es que no se hizo, y no sale (regla de
        Carles, 03/12/2026). Al lado, cómo puntúa: a tiempo hasta las
        23:59 del día; después, como mucho un 5 hasta el examen.
        Función sesiones_hechas() en supabase/07-panel.sql.
     4. «Tus notas»: cada actividad con la nota que ha ENVIADO el
        profesor, sin medias. Al abrirla, su respuesta y el comentario
        en cada pregunta (supabase/08-notas.sql).
     5. «Tu mes»: lunes a viernes, con las sesiones de sus asignaturas
        (del calendario de la web, con su grupo), los exámenes y los
        avisos. Cada sesión abre sus apuntes.

   Desde el 03/12/2026 todo esto va en un ESCRITORIO (panel.html,
   js/escritorio.js): las carpetas de sus asignaturas con un anillo
   «entregadas de las que se han hecho» (un dato real, no un % de
   avance), «Tu misión de hoy» (la sesión de hoy según el calendario
   de su grupo, si no la última que abrió) con el próximo examen en un
   post-it, y un dock que abre cada bloque en una ventana: Mis notas
   (globo = notas nuevas, nunca una media), Avisos, Calendario,
   Entregas (globo = lo que le falta) y Ajustes.

   Grupo: el del campus (lista_clase.grupo_id, p. ej. «fpb2») se
   traduce al del calendario («2n») con campus.grupoWeb(). Si no se
   puede, se usa el que eligió en el selector de grupo.

   Todo lo que viene de la base de datos se pinta con textContent.
   ============================================================ */

(function () {
  'use strict';
  const $ = (id) => document.getElementById(id);
  const campus = window.campus;
  const cal = window.calendarioRitmo;

  const DIAS = ['lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado', 'domingo'];
  const DIAS_CORTO = ['lun', 'mar', 'mié', 'jue', 'vie'];
  const MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
  const CLASE_ASIG = { operaciones: 'op', instalaciones: 'inst', proyecto: 'proy' };

  function el(tag, clase, texto) {
    const n = document.createElement(tag);
    if (clase) n.className = clase;
    if (texto !== undefined && texto !== null) n.textContent = texto;
    return n;
  }
  function iso(a, m, d) { return a + '-' + String(m + 1).padStart(2, '0') + '-' + String(d).padStart(2, '0'); }
  const HOY = (() => { const d = new Date(); return iso(d.getFullYear(), d.getMonth(), d.getDate()); })();
  function partes(f) { const [a, m, d] = f.split('-').map(Number); return { a, m: m - 1, d }; }
  function diaSemana(f) { const p = partes(f); return (new Date(p.a, p.m, p.d).getDay() + 6) % 7; }
  function largo(f) { const p = partes(f); return DIAS[diaSemana(f)] + ' ' + p.d + ' de ' + MESES[p.m]; }
  function retraducir() { if (typeof window.retraducir === 'function') window.retraducir(); }
  function avisar(t, tipo) { $('mensaje').textContent = t; $('mensaje').dataset.tipo = tipo || ''; }

  const yo = campus && campus.activo ? campus.sesion() : null;
  if (!campus || !campus.activo) { avisar('El campus no está configurado.', 'error'); return; }
  if (!yo) { location.replace('entrar.html'); return; }
  /* El profesor tiene su propio escritorio (js/campus-escritorio-profe.js). */
  if (yo.rol === 'profesor') return;
  const esc = window.escritorio;
  if (esc) esc.rol('alumno');

  const nombre = String(yo.nombre || '').trim().split(/\s+/)[0];
  $('hola').textContent = nombre ? 'Hola, ' + nombre + ' · tu misión de hoy' : 'Tu misión de hoy';
  const misAsignaturas = (yo.rol === 'profesor' ? ASIGNATURAS.map(a => a.id) : (yo.asignaturas || []))
    .filter(id => asignaturaPorId(id));

  /* Su grupo en el calendario: por el id o el nombre del grupo del
     campus, o por lo que el profesor eligió en el cuaderno (ajustes,
     grupos_calendario). Si no, el que él eligió en el selector. */
  let nombreGrupo = null, mapaGrupos = {};
  function grupoDe(asig) {
    if (!cal || !cal.tieneGrupos(asig)) return null;
    const ids = cal.datos(asig).grupos.map(g => g.id);
    return campus.grupoWeb(yo.grupo, ids) || campus.grupoWeb(nombreGrupo, ids) ||
      (ids.includes(mapaGrupos[yo.grupo]) ? mapaGrupos[yo.grupo] : null) || cal.grupoElegido(asig);
  }
  function fechaDe(asig, sesionId) {
    if (!cal || !cal.datos(asig)) return null;
    return cal.fechaSesion(asig, sesionId, grupoDe(asig));
  }
  function sesionInfo(asig, sesionId) {
    const d = cal && cal.datos(asig);
    return d && d.sesiones ? d.sesiones[sesionId] || null : null;
  }
  /* El examen de la unidad de una sesión: { dia, hora } o null. Primero
     el que ha puesto el profesor en el cuaderno (examenes, con su hora;
     supabase/10-hora-examen.sql); si no, el del calendario de la web. */
  let examenesBD = [];
  function examenDe(asig, sesionId) {
    const s = sesionInfo(asig, sesionId);
    if (!s || !s.unidad) return null;
    const e = examenesBD.find(x => x.asignatura_id === asig && (x.unidades || []).includes(s.unidad));
    if (e) return { dia: e.dia, hora: e.hora ? String(e.hora).slice(0, 5) : null };
    const dia = cal.fechaExamen(asig, s.unidad, grupoDe(asig));
    return dia ? { dia, hora: null } : null;
  }
  function ahoraLocal() {
    const d = new Date();
    return iso(d.getFullYear(), d.getMonth(), d.getDate()) + ' ' + String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0');
  }
  function enlace(asig, sesionId) { return urlSesion(sesionId) + '&a=' + encodeURIComponent(asig); }
  function nombreCorto(asig) { const a = asignaturaPorId(asig); return a ? (a.corto || a.nombre) : asig; }

  /* ---------- 1. Carpetas de sus asignaturas, con su anillo ----------
     anillos[asig] = { h: entregadas, d: hechas } (de pintarPendientes). */
  const anillos = {};
  function anillo(h, d) {
    const r = 24, L = 2 * Math.PI * r, f = d ? Math.min(1, h / d) : 0;
    const ns = 'http://www.w3.org/2000/svg';
    const svg = document.createElementNS(ns, 'svg');
    svg.setAttribute('class', 'esc-anillo'); svg.setAttribute('viewBox', '0 0 62 62'); svg.setAttribute('aria-hidden', 'true');
    const c1 = document.createElementNS(ns, 'circle'), c2 = document.createElementNS(ns, 'circle'), t = document.createElementNS(ns, 'text');
    [c1, c2].forEach(c => { c.setAttribute('cx', '31'); c.setAttribute('cy', '31'); c.setAttribute('r', String(r)); });
    c1.setAttribute('class', 'fondo'); c2.setAttribute('class', 'valor');
    c2.setAttribute('stroke-dasharray', (L * f).toFixed(1) + ' ' + L.toFixed(1));
    t.setAttribute('x', '31'); t.setAttribute('y', '31');
    t.textContent = d === undefined ? '…' : d ? h + '/' + d : '—';
    if (f > 0) svg.append(c1, c2, t); else svg.append(c1, t);
    return svg;
  }
  function pintarCarpetas() {
    const nav = $('carpetas');
    nav.textContent = '';
    misAsignaturas.forEach(asig => {
      const a = asignaturaPorId(asig);
      const x = el('a', 'esc-carpeta panel-asig--' + (CLASE_ASIG[asig] || 'op'));
      x.href = urlPortadaAsignatura(a);
      const ic = el('span', 'esc-carpeta__ic');
      ic.setAttribute('aria-hidden', 'true');
      if (typeof iconoDeAsignatura === 'function') ic.innerHTML = iconoDeAsignatura(asig);   // SVG propio de la web, no datos
      x.appendChild(ic);
      x.appendChild(el('span', 'esc-carpeta__t', nombreCorto(asig)));
      const n = anillos[asig];
      x.appendChild(anillo(n ? n.h : 0, n ? n.d : undefined));
      x.setAttribute('aria-label', nombreCorto(asig) + (n ? (n.d ? ': has entregado ' + n.h + ' de las ' + n.d + ' sesiones que se han hecho' : ': todavía no hay sesiones hechas') : ''));
      nav.appendChild(x);
    });
  }

  /* ---------- 1 bis. Tu misión de hoy ----------
     La sesión de hoy (calendario de su grupo); si hoy no hay clase, la
     última que abrió; si no, la próxima. Debajo, el próximo examen. */
  function sesionesDelDia(f) {
    const r = [];
    misAsignaturas.forEach(asig => {
      const d = cal && cal.datos(asig);
      if (!d) return;
      const g = grupoDe(asig);
      if (cal.tieneGrupos(asig) && !g) return;
      Object.keys(d.sesiones || {}).forEach(id => { if (cal.fechaSesion(asig, id, g) === f) r.push({ asig, id, s: d.sesiones[id] }); });
    });
    return r;
  }
  function proximaSesion() {
    let mejor = null;
    misAsignaturas.forEach(asig => {
      const d = cal && cal.datos(asig);
      if (!d) return;
      const g = grupoDe(asig);
      if (cal.tieneGrupos(asig) && !g) return;
      Object.keys(d.sesiones || {}).forEach(id => {
        const f = cal.fechaSesion(asig, id, g);
        if (f && f > HOY && (!mejor || f < mejor.f)) mejor = { asig, id, s: d.sesiones[id], f };
      });
    });
    return mejor;
  }
  function pintarMision() {
    const t = $('mision-titulo'), p = $('mision-texto'), ir = $('mision-ir');
    const hoy = sesionesDelDia(HOY);
    const ultimas = leerUltimasSesiones().filter(u => misAsignaturas.includes(u.asignatura));
    ir.hidden = false;
    if (hoy.length) {
      const h = hoy[0];
      t.textContent = nombreCorto(h.asig) + ' · ' + h.s.titulo;
      p.textContent = hoy.length > 1 ? 'Hoy también: ' + hoy.slice(1).map(x => nombreCorto(x.asig) + ' · ' + x.s.titulo).join('; ') + '.' : 'Es la sesión de hoy. Haz las actividades y entrega las preguntas del final.';
      ir.href = enlace(h.asig, h.id); ir.textContent = 'Empezar →';
    } else if (ultimas.length) {
      const u = ultimas[0];
      t.textContent = nombreCorto(u.asignatura) + ' · ' + u.titulo;
      p.textContent = 'Hoy no tienes clase de tus asignaturas. Puedes seguir donde lo dejaste.';
      ir.href = urlUltimaSesion(u); ir.textContent = 'Seguir →';
    } else {
      const n = proximaSesion();
      if (n) {
        t.textContent = nombreCorto(n.asig) + ' · ' + n.s.titulo;
        p.textContent = 'Es la próxima clase: el ' + largo(n.f) + '.';
        ir.href = enlace(n.asig, n.id); ir.textContent = 'Echar un vistazo →';
      } else {
        t.textContent = 'Hoy no hay nada que hacer';
        p.textContent = 'Cuando quieras, repasa tus asignaturas.';
        ir.href = 'index.html'; ir.textContent = 'Tus asignaturas →';
      }
    }
    /* El próximo examen, en un post-it pequeño. */
    const caja = $('mision-postit');
    caja.textContent = '';
    const mapa = eventos();
    const dia = Object.keys(mapa).filter(f => f >= HOY && mapa[f].some(e => e.tipo === 'examen')).sort()[0];
    if (dia) {
      const ev = mapa[dia].find(e => e.tipo === 'examen');
      const cuenta = window.campusAvisos && window.campusAvisos.cuenta ? window.campusAvisos.cuenta(dia) : '';
      caja.appendChild(el('span', 'esc-mini-postit', ev.texto + ': ' + largo(dia) + (cuenta ? ' · ' + cuenta : '')));
    }
    retraducir();
  }

  /* ---------- 2. Sigue donde lo dejaste ---------- */
  function pintarSeguir() {
    const lista = $('seguir');
    lista.textContent = '';
    const ultimas = leerUltimasSesiones().filter(u => misAsignaturas.includes(u.asignatura));
    if (!ultimas.length) {
      lista.appendChild(el('p', 'panel__vacio', 'Todavía no has abierto ninguna sesión. Empieza por tus asignaturas.'));
      return;
    }
    ultimas.forEach(u => {
      const a = el('a', 'panel-seguir panel-asig--' + (CLASE_ASIG[u.asignatura] || 'op'));
      a.href = urlUltimaSesion(u);
      a.appendChild(el('span', 'panel-seguir__asig', nombreCorto(u.asignatura)));
      a.appendChild(el('span', 'panel-seguir__titulo', u.titulo));
      a.appendChild(el('span', 'panel-seguir__ir', 'Seguir →'));
      lista.appendChild(a);
    });
  }

  /* ---------- 3. Te falta entregar ---------- */
  async function pintarPendientes() {
    const caja = $('pendientes');
    const sb = await campus.cliente();
    try {
      const ex = await sb.from('examenes').select('asignatura_id, unidades, dia, hora');
      if (!ex.error) examenesBD = ex.data;
    } catch (e) { /* sin la tabla: el del calendario */ }
    const [mias, resp] = await Promise.all([
      sb.from('entregas').select('sesion_id').eq('correo', yo.correo),
      sb.from('respuestas').select('sesion_id, asignatura_id').eq('correo', yo.correo)
    ]);
    if (mias.error) throw mias.error;
    const entregadas = new Set(mias.data.map(e => e.sesion_id));
    const pendientes = new Map();   // sesion_id → asignatura
    (resp.data || []).forEach(r => pendientes.set(r.sesion_id, r.asignatura_id));
    let sinFuncion = false;
    for (const asig of misAsignaturas) {
      const r = await sb.rpc('sesiones_hechas', { asig });
      if (r.error) { sinFuncion = true; continue; }
      r.data.forEach(s => pendientes.set(s.sesion_id, asig));
      anillos[asig] = { d: r.data.length, h: r.data.filter(s => entregadas.has(s.sesion_id)).length };
    }
    pintarCarpetas();
    const lista = [...pendientes].filter(([id]) => !entregadas.has(id))
      .map(([id, asig]) => ({ id, asig, fecha: fechaDe(asig, id), examen: examenDe(asig, id), info: sesionInfo(asig, id) }))
      .sort((x, y) => (x.fecha || '9').localeCompare(y.fecha || '9'));

    caja.textContent = '';
    if (esc) esc.badge('badge-entregas', lista.length);
    if (!lista.length) {
      caja.appendChild(el('p', 'panel__vacio', sinFuncion
        ? 'Nada pendiente de lo que has empezado.'
        : '¡Nada pendiente! Lo tienes todo entregado.'));
      return;
    }
    const ul = el('ul', 'panel-pend');
    lista.forEach(p => {
      const li = el('li', 'panel-pend__item');
      const a = el('a', 'panel-pend__titulo', p.info ? p.info.titulo : p.id);
      a.href = enlace(p.asig, p.id);
      li.appendChild(a);
      const meta = [nombreCorto(p.asig)];
      if (p.fecha) meta.push((p.fecha < HOY ? 'era el ' : 'es el ') + largo(p.fecha));
      li.appendChild(el('span', 'panel-pend__meta', meta.join(' · ')));
      let estado, tipo;
      const lim = p.examen ? p.examen.dia + ' ' + (p.examen.hora || '23:59') : null;
      if (lim && ahoraLocal() >= lim) { estado = 'Pasado el examen: ya cuenta como 0'; tipo = 'cero'; }
      else if (!p.fecha || HOY <= p.fecha) { estado = 'A tiempo: hasta ' + (!p.fecha || p.fecha === HOY ? 'hoy' : 'el ' + largo(p.fecha)) + ' a las 23:59'; tipo = 'ok'; }
      else { estado = 'Tarde: como mucho un 5' + (p.examen ? ', hasta el examen del ' + largo(p.examen.dia) + (p.examen.hora ? ' a las ' + p.examen.hora : '') : ''); tipo = 'tarde'; }
      li.appendChild(el('span', 'panel-pend__estado panel-pend__estado--' + tipo, estado));
      ul.appendChild(li);
    });
    caja.appendChild(ul);
  }

  /* ---------- 4. Tus notas ---------- */
  async function pintarNotas() {
    const caja = $('notas');
    const sb = await campus.cliente();
    const [n, c, r] = await Promise.all([
      sb.from('notas').select('asignatura_id, sesion_id, nota, comentario, enviada_en').eq('correo', yo.correo).eq('enviada', true).order('enviada_en', { ascending: false }),
      sb.from('comentarios').select('sesion_id, pregunta, texto').eq('correo', yo.correo),
      sb.from('respuestas').select('sesion_id, pregunta, enunciado, texto').eq('correo', yo.correo)
    ]);
    caja.textContent = '';
    if (n.error) { caja.appendChild(el('p', 'panel__vacio', 'Todavía no hay notas.')); return; }
    if (!n.data.length) { caja.appendChild(el('p', 'panel__vacio', 'Todavía no te he enviado ninguna nota.')); return; }
    const coms = {};
    (c.data || []).forEach(x => { if (x.texto) coms[x.sesion_id + '|' + x.pregunta] = x.texto; });
    const resp = {};
    (r.data || []).forEach(x => { (resp[x.sesion_id] = resp[x.sesion_id] || []).push(x); });
    const semana = Date.now() - 7 * 86400000;
    if (esc) esc.badge('badge-notas', n.data.filter(x => x.enviada_en && new Date(x.enviada_en).getTime() > semana).length);
    const lista = el('div', 'panel-notas');
    n.data.forEach(x => {
      const info = sesionInfo(x.asignatura_id, x.sesion_id);
      const det = el('details', 'panel-nota');
      const sum = el('summary', 'panel-nota__fila');
      const txt = el('span', 'panel-nota__texto');
      const t = el('span', 'panel-nota__titulo', info ? info.titulo : x.sesion_id);
      if (x.enviada_en && new Date(x.enviada_en).getTime() > semana) t.appendChild(el('span', 'panel-nota__nueva', 'Nueva'));
      txt.appendChild(t);
      txt.appendChild(el('span', 'panel-nota__meta', nombreCorto(x.asignatura_id)));
      if (x.comentario) txt.appendChild(el('span', 'panel-nota__coment', x.comentario));
      sum.appendChild(txt);
      sum.appendChild(el('span', 'panel-nota__sello', String(x.nota).replace('.', ',')));
      det.appendChild(sum);
      const filas = (resp[x.sesion_id] || []).sort((p, q) => String(p.pregunta).localeCompare(String(q.pregunta), 'es', { numeric: true }));
      const cuerpo = el('div', 'panel-nota__cuerpo');
      if (!filas.length) cuerpo.appendChild(el('p', 'panel__vacio', 'Esta la hiciste en papel.'));
      filas.forEach(f => {
        const b = el('div', 'panel-nota__preg');
        b.appendChild(el('p', 'panel-nota__enun', f.pregunta + '. ' + f.enunciado));
        b.appendChild(el('p', 'panel-nota__resp', f.texto || '(vacía)'));
        const cm = coms[x.sesion_id + '|' + f.pregunta];
        if (cm) b.appendChild(el('p', 'panel-nota__coment', cm));
        cuerpo.appendChild(b);
      });
      const ir = el('a', 'panel-nota__ir', 'Abrir la sesión →');
      ir.href = enlace(x.asignatura_id, x.sesion_id);
      cuerpo.appendChild(ir);
      det.appendChild(cuerpo);
      lista.appendChild(det);
    });
    caja.appendChild(lista);
    retraducir();
  }

  /* ---------- 4 bis. Tus unidades ----------
     Lo que el profesor ha publicado en el cuaderno (unidad_alumno,
     supabase/09-cuaderno.sql): la nota de la unidad cerrada o, antes
     del examen, qué nota necesita para 5, 7 y 9. Nunca la de evaluación. */
  async function pintarUnidades() {
    const sb = await campus.cliente();
    const r = await sb.from('unidad_alumno').select('asignatura_id, unidad_id, trabajos, peso_examen, nota').eq('correo', yo.correo);
    if (r.error || !r.data.length) return;
    const caja = $('unidades');
    caja.textContent = '';
    const lista = el('div', 'panel-unis');
    r.data.forEach(x => {
      const d = cal && cal.datos(x.asignatura_id);
      const u = d && (d.unidades || []).find(y => y.id === x.unidad_id);
      const f = el('div', 'panel-uni');
      const txt = el('div', 'panel-uni__texto');
      txt.appendChild(el('span', 'panel-uni__titulo', u ? u.titulo : x.unidad_id));
      txt.appendChild(el('span', 'panel-nota__meta', nombreCorto(x.asignatura_id)));
      f.appendChild(txt);
      if (x.nota !== null) {
        f.appendChild(el('span', 'panel-nota__sello', String(Number(x.nota)).replace('.', ',')));
      } else if (x.trabajos !== null && x.peso_examen > 0) {
        const p = x.peso_examen / 100, tr = Number(x.trabajos);
        const nec = el('ul', 'panel-uni__nec');
        [[5, 'Aprobar'], [7, 'Notable'], [9, 'Sobresaliente']].forEach(([meta, nom]) => {
          const n = Math.max(0, Math.ceil(((meta - (1 - p) * tr) / p) * 10) / 10);
          nec.appendChild(el('li', '', nom + ': ' + (n > 10 ? 'no llega con el examen' : n === 0 ? 'ya lo tienes' : 'un ' + String(n).replace('.', ',') + ' en el examen')));
        });
        txt.appendChild(el('span', 'panel-uni__pista', 'Con tus trabajos (' + String(tr).replace('.', ',') + '), necesitas:'));
        txt.appendChild(nec);
      }
      lista.appendChild(f);
    });
    caja.appendChild(lista);
    $('bloque-unidades').hidden = false;
    retraducir();
  }

  /* ---------- 5. Tu mes ---------- */
  let avisos = [];
  let mesVisto = (() => { const p = partes(HOY); return { a: p.a, m: p.m }; })();

  function eventos() {
    const mapa = {};
    const poner = (f, ev) => { (mapa[f] = mapa[f] || []).push(ev); };
    misAsignaturas.forEach(asig => {
      const d = cal && cal.datos(asig);
      if (!d) return;
      const g = grupoDe(asig);
      if (cal.tieneGrupos(asig) && !g) return;
      Object.keys(d.sesiones || {}).forEach(id => {
        const f = cal.fechaSesion(asig, id, g);
        if (f) poner(f, { tipo: 'sesion', asig, id, texto: etiquetaSesion(asig, id, d.sesiones[id]) });
      });
      (d.unidades || []).forEach(u => {
        const f = cal.fechaExamen(asig, u.id, g);
        if (f) poner(f, { tipo: 'examen', asig, texto: 'Examen ' + nombreCorto(asig) });
      });
    });
    avisos.forEach(a => poner(a.dia, { tipo: a.tipo === 'examen' ? 'examen' : 'aviso', asig: a.asignatura_id, texto: a.tipo === 'examen' ? 'Examen' + (a.asignatura_id ? ' ' + nombreCorto(a.asignatura_id) : '') : a.titulo }));
    return mapa;
  }
  /* «U4 S3» si se puede sacar del título; si no, el título corto. */
  function etiquetaSesion(asig, id, s) {
    const d = cal.datos(asig);
    const u = (d.unidades || []).find(x => x.id === s.unidad);
    const nU = u && (u.titulo.match(/(?:Unidad|Bloque)\s+(\d+)/i) || [])[1];
    const nS = (s.titulo.match(/Sesi[oó]n\s+(\d+[a-z]?)/i) || [])[1];
    const pre = nombreCorto(asig).slice(0, 4) + ' ';
    if (nU && nS) return pre + 'U' + nU + ' S' + nS;
    if (nS) return pre + 'S' + nS;
    return pre + s.titulo.replace(/^Sesi[oó]n\s+\d+\s+[—-]\s+/, '');
  }
  function noLectivo(f) {
    if (typeof NO_LECTIVO === 'undefined') return null;
    return NO_LECTIVO.find(n => n.desde <= f && f <= n.hasta) || null;
  }

  function pintarMes() {
    const { a, m } = mesVisto;
    $('mes-titulo').textContent = MESES[m].charAt(0).toUpperCase() + MESES[m].slice(1) + ' ' + a;
    const mapa = eventos();
    const rej = $('mes');
    rej.textContent = '';
    DIAS_CORTO.forEach(d => rej.appendChild(el('div', 'panel-mes__dsem', d)));
    const total = new Date(a, m + 1, 0).getDate();
    let primero = true;
    for (let d = 1; d <= total; d++) {
      const f = iso(a, m, d);
      const ds = diaSemana(f);
      if (ds > 4) continue;
      const celda = el('div', 'panel-mes__dia');
      if (primero) { celda.style.gridColumnStart = ds + 1; primero = false; }
      if (f === HOY) { celda.classList.add('panel-mes__dia--hoy'); celda.setAttribute('aria-current', 'date'); }
      if (f < HOY) celda.classList.add('panel-mes__dia--pasado');
      const num = el('span', 'panel-mes__num', String(d));
      num.appendChild(el('span', 'panel-mes__ds', ' ' + DIAS[ds]));
      celda.appendChild(num);
      const nl = noLectivo(f);
      if (nl) { celda.classList.add('panel-mes__dia--libre'); celda.appendChild(el('span', 'panel-mes__libre', nl.titulo)); }
      (mapa[f] || []).forEach(ev => {
        let chip;
        if (ev.tipo === 'sesion') {
          chip = el('a', 'panel-chip panel-chip--' + (CLASE_ASIG[ev.asig] || 'op'), ev.texto);
          chip.href = enlace(ev.asig, ev.id);
        } else {
          chip = el('span', 'panel-chip panel-chip--' + ev.tipo, ev.texto);
        }
        celda.appendChild(chip);
      });
      if (!nl && !(mapa[f] || []).length) celda.classList.add('panel-mes__dia--vacio');
      rej.appendChild(celda);
    }
    retraducir();
  }
  $('mes-antes').addEventListener('click', () => { mesVisto.m--; if (mesVisto.m < 0) { mesVisto.m = 11; mesVisto.a--; } pintarMes(); });
  $('mes-despues').addEventListener('click', () => { mesVisto.m++; if (mesVisto.m > 11) { mesVisto.m = 0; mesVisto.a++; } pintarMes(); });

  /* Leyenda: solo sus asignaturas. */
  misAsignaturas.forEach(asig => {
    const s = el('span', 'panel-mes__ley');
    s.appendChild(el('i', 'panel-chip--' + (CLASE_ASIG[asig] || 'op')));
    s.appendChild(document.createTextNode(nombreCorto(asig)));
    $('leyenda').appendChild(s);
  });

  /* Globo de «Avisos»: los que siguen pegados en #avisos-mini (los
     pinta js/campus-avisos.js cuando le llegan). */
  function contarAvisos() {
    const n = $('avisos-mini').children.length;
    if (esc) esc.badge('badge-avisos', n);
    $('avisos-vacio').hidden = n > 0;
  }
  new MutationObserver(contarAvisos).observe($('avisos-mini'), { childList: true });
  contarAvisos();

  /* ---------- Arranque ---------- */
  pintarCarpetas();
  pintarSeguir();
  pintarMes();
  pintarMision();
  avisar('');
  const listoGrupo = campus.cliente().then(async sb => {
    const [g, m] = await Promise.all([
      yo.grupo ? sb.from('grupos').select('nombre').eq('id', yo.grupo).maybeSingle() : Promise.resolve({}),
      sb.from('ajustes').select('valor').eq('clave', 'grupos_calendario').maybeSingle()
    ]);
    if (g && g.data) nombreGrupo = g.data.nombre;
    try { if (m && m.data) mapaGrupos = JSON.parse(m.data.valor) || {}; } catch (e) { /* sin mapa */ }
    pintarMes();
    pintarMision();
  }).catch(() => {});
  campus.cliente()
    .then(sb => sb.from('avisos').select('id, tipo, asignatura_id, titulo, dia').order('dia'))
    .then(r => {
      if (r && !r.error) { avisos = r.data; pintarMes(); pintarMision(); }
    })
    .catch(() => {});
  pintarUnidades().catch(() => {});
  pintarNotas().catch(err => {
    console.warn('[campus panel]', err);
    $('notas').textContent = '';
    $('notas').appendChild(el('p', 'panel__vacio', 'No se han podido mirar las notas. Prueba a recargar.'));
  });
  listoGrupo.then(pintarPendientes).catch(err => {
    console.warn('[campus panel]', err);
    $('pendientes').textContent = '';
    $('pendientes').appendChild(el('p', 'panel__vacio', 'No se ha podido mirar lo pendiente. Prueba a recargar.'));
  });
  retraducir();
})();
