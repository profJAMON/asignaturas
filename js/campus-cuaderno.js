/* ============================================================
   Campus — cuaderno de notas del profesor (cuaderno.html, 03/12/2026)
   ============================================================

   Solo la media de los TRABAJOS de las sesiones (Carles, 03/12/2026:
   «que la nota que calcule el servidor sea únicamente la de los
   trabajos; el examen y la ponderación, en mi Excel»). Nada de nota
   de examen, ni de unidad, ni de evaluación, ni GestIB.

   Cómo se calcula (ajustes en cuaderno_ajustes, supabase/09-cuaderno.sql):
     · Cada sesión:
         entregada hasta las 23:59 del día de la sesión → su nota
         entregada después, hasta la hora del examen    → como mucho 5
         después del examen, o sin entregar             → 0
       El día de cada sesión sale del calendario de la web, con el
       grupo; el del examen, de la lista de exámenes de aquí. Entregada
       y sin nota = «sin corregir»: no cuenta hasta que tiene nota.
       Una sesión cuenta si alguien del grupo la ha entregado.
     · Trabajos de una unidad = media de sus sesiones que cuentan.
     · Media de la evaluación = media de TODAS las sesiones que cuentan
       de las unidades de esa evaluación, cada sesión con el mismo peso.
     · Cada unidad va a la evaluación en la que cae su examen; sin
       examen, la de su última sesión (provisional); se puede fijar a mano.
     · «Copiar para Excel»: la hoja entera (alumno, cada unidad y media),
       separada por tabuladores y con coma decimal.
     · «⭐ Sube nota» (Carles, 03/12/2026: para valorar el interés en la
       nota de la evaluación, en su Excel): de las sesiones de la
       evaluación que ha entregado, cuántas «Sube nota» ha respondido de
       las que había y, si la IA las ha corregido, cuántas tienen 5 o más.
       Las preguntas «Sube nota» salen del HTML de cada sesión, con la
       misma regla que js/campus-actividades.js.
   Los exámenes se apuntan aquí solo por la fecha y la hora (límite de
   las entregas tardías, evaluación de la unidad y post-it).
   Al alumno no se le publica ninguna media.

   Ventana estilo Numbers (04/12/2026, css/ventana-mac.css): barra
   lateral con asignatura y grupo, barra con «Evaluación / Unidad» y
   la evaluación, hoja con cabecera fija e inspector (Alumno ·
   Exámenes · Cálculo). Al pulsar un alumno, el inspector enseña su
   media, sus unidades y el estado de cada sesión.

   Nombres y correos solo los ve el profesor (RLS); todo con textContent.
   ============================================================ */

(function () {
  'use strict';
  const $ = (id) => document.getElementById(id);
  const campus = window.campus;
  const cal = window.calendarioRitmo;

  function el(tag, clase, texto) {
    const n = document.createElement(tag);
    if (clase) n.className = clase;
    if (texto !== undefined && texto !== null) n.textContent = texto;
    return n;
  }
  function avisar(t, tipo) { $('mensaje').textContent = t; $('mensaje').dataset.tipo = tipo || ''; }
  const coma = (v, d = 2) => (v === null || v === undefined || Number.isNaN(v) ? '—' : (Math.round(v * 10 ** d) / 10 ** d).toFixed(d).replace(/\.?0+$/, '').replace('.', ','));
  function leerNota(txt) {
    const t = String(txt).trim().replace(',', '.');
    if (!t) return null;
    const v = Number(t);
    return Number.isFinite(v) && v >= 0 && v <= 10 ? Math.round(v * 100) / 100 : NaN;
  }
  /* Fecha (día) de un instante, en hora de Mallorca. */
  const diaLocal = (() => {
    const f = new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Madrid', year: 'numeric', month: '2-digit', day: '2-digit' });
    return (ts) => f.format(new Date(ts));
  })();
  const HOY = diaLocal(Date.now());
  /* Día y hora de un instante, en hora de Mallorca: «2026-12-10 09:30». */
  const momentoLocal = (() => {
    const f = new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Madrid', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' });
    return (ts) => { const p = {}; f.formatToParts(new Date(ts)).forEach(x => { p[x.type] = x.value; }); return `${p.year}-${p.month}-${p.day} ${p.hour}:${p.minute}`; };
  })();
  function fechaCorta(iso) { return cal ? cal.formatearFecha(iso) : iso; }

  const yo = campus && campus.activo ? campus.sesion() : null;
  if (!campus || !campus.activo) { avisar('El campus no está configurado.', 'error'); return; }
  if (!yo) { avisar('Tienes que entrar primero.', 'error'); return; }
  if (yo.rol !== 'profesor') { avisar('Esta página es solo para el profesor.', 'error'); return; }

  let sb = null;
  const base = { alumnos: [], matriculas: [], grupos: [] };
  let d = null;              // datos de la asignatura y grupo elegidos
  let ajustes = null;        // { unidades: { id: { ev, manual } }, fin1, fin2 }
  let guardarTimer = null;

  /* ---------- Unidades de la asignatura (del calendario de la web) ---------- */
  function unidadesDe(asig) {
    const c = cal && cal.datos(asig);
    return c ? (c.unidades || []).filter(u => (u.sesiones || []).length) : [];
  }
  /* Sesiones de una unidad que cuentan para la media: las del
     calendario y, detrás de cada una, su quiz de repaso en directo si
     alguien tiene nota en él (sesion_id 'quiz-<sesión>', quiz.html,
     09/12/2026: cuenta como una actividad más). */
  function sesionesNota(u) {
    const q = (d && d.quizSids) || new Set();
    return u.sesiones.flatMap(s => (q.has('quiz-' + s) ? [s, 'quiz-' + s] : [s]));
  }
  function etiquetaS(sid, i) { return sid.startsWith('quiz-') ? '🎮 Quiz' : 'S' + (i + 1); }
  /* Grupo del campus → grupo del calendario («2n»): por el id, por el
     nombre o, si no, el que el profesor elija aquí (se guarda en la
     tabla ajustes, clave grupos_calendario, y lo usa también el panel
     del alumno). */
  let mapaGrupos = {};
  function grupoCal(asig, grupoCampus) {
    if (!cal || !cal.tieneGrupos(asig)) return null;
    const ids = cal.datos(asig).grupos.map(g => g.id);
    const g = base.grupos.find(x => x.id === grupoCampus);
    return campus.grupoWeb(grupoCampus, ids) || (g && campus.grupoWeb(g.nombre, ids)) ||
      (ids.includes(mapaGrupos[grupoCampus]) ? mapaGrupos[grupoCampus] : null);
  }
  /* ¿En qué evaluación cuenta una unidad? (Carles, 03/12/2026) En la
     que cae su EXAMEN, aunque alguna sesión sea de antes. Sin examen
     todavía, provisionalmente la de su última sesión. El profesor la
     puede fijar a mano. Los límites de cada evaluación (día en que se
     cierran las notas) se cambian en «Cómo se calcula». */
  const FIN_POR_DEFECTO = { fin1: '2026-12-15', fin2: '2027-03-24' };
  function evDeFecha(f) {
    if (!f || f <= (ajustes.fin1 || FIN_POR_DEFECTO.fin1)) return 1;
    if (f <= (ajustes.fin2 || FIN_POR_DEFECTO.fin2)) return 2;
    return 3;
  }
  /* { ev, como } — como: 'examen' | 'provisional' | 'mano' | 'fuera' */
  function evDe(u) {
    const a = ajustes.unidades[u.id] || {};
    if (a.manual) return { ev: Number(a.ev) || 0, como: 'mano' };
    if (/antes-de-empezar|evaluacion-inicial|examen-final/.test(u.id)) return { ev: 0, como: 'fuera' };
    const ex = diaExamen(u.id);
    if (ex) return { ev: evDeFecha(ex), como: 'examen' };
    const f = cal.fechasUnidad(d.asig, u.id, d.gcal);
    return { ev: evDeFecha(f && (f.fin || f.inicio)), como: 'provisional' };
  }
  /* ---------- Cargar ---------- */
  async function cargarBase() {
    sb = await campus.cliente();
    const [as, gr, li, ma] = await Promise.all([
      sb.from('asignaturas').select('id, nombre').order('id'),
      sb.from('grupos').select('id, nombre').order('id'),
      sb.from('lista_clase').select('correo, nombre, rol, grupo_id'),
      sb.from('matriculas').select('correo, asignatura_id')
    ]);
    [as, gr, li, ma].forEach(r => { if (r.error) throw r.error; });
    try {
      const m = await sb.from('ajustes').select('valor').eq('clave', 'grupos_calendario').maybeSingle();
      if (!m.error && m.data) mapaGrupos = JSON.parse(m.data.valor) || {};
    } catch (e) { /* sin mapa */ }
    base.alumnos = li.data.filter(x => x.rol === 'alumno');
    base.matriculas = ma.data;
    base.grupos = gr.data;
    as.data.filter(a => cal && cal.datos(a.id)).forEach(a => $('asig').appendChild(Object.assign(el('option', '', cal.nombreCorto(a.id)), { value: a.id })));
    gr.data.forEach(g => $('grupo').appendChild(Object.assign(el('option', '', g.nombre), { value: g.id })));
    try {
      const prev = JSON.parse(localStorage.getItem('ob-cuaderno') || 'null');
      if (prev) { ['asig', 'grupo', 'ev'].forEach(k => { if (prev[k] && [...$(k).options].some(o => o.value === prev[k])) $(k).value = prev[k]; }); }
    } catch (e) { /* da igual */ }
    pintarLado();
    marcarSeg('seg-ev', 'ev', $('ev').value);
  }

  /* ---------- Ventana estilo Numbers (04/12/2026) ----------
     Barra lateral: cada asignatura con sus grupos (los que tienen
     alumnos matriculados en ella). Pulsar uno cambia los <select>
     ocultos de siempre, así que el resto del código no cambia. */
  const CLASE_ASIG = { instalaciones: 'mac-c-instalaciones', operaciones: 'mac-c-operaciones', proyecto: 'mac-c-proyecto' };
  function alumnosDe(asig, grupo) {
    return base.alumnos.filter(a => a.grupo_id === grupo && base.matriculas.some(m => m.correo === a.correo && m.asignatura_id === asig)).length;
  }
  function pintarLado() {
    const lado = $('lado');
    lado.textContent = '';
    [...$('asig').options].forEach(oa => {
      lado.appendChild(el('p', 'mac-seccion', oa.textContent));
      let grupos = base.grupos.filter(g => alumnosDe(oa.value, g.id) > 0);
      if (!grupos.length) grupos = base.grupos;
      grupos.forEach(g => {
        const b = el('button', 'mac-item ' + (CLASE_ASIG[oa.value] || ''));
        b.type = 'button';
        b.dataset.asig = oa.value; b.dataset.grupo = g.id;
        b.append(el('span', 'mac-punto'), el('span', 'mac-item__asig', oa.textContent + ' · '), el('span', '', g.nombre), el('span', 'mac-item__n', String(alumnosDe(oa.value, g.id))));
        b.setAttribute('aria-label', oa.textContent + ', ' + g.nombre);
        b.addEventListener('click', () => {
          $('asig').value = oa.value; $('grupo').value = g.id;
          alumnoSel = null;
          cargar().catch(fallo);
        });
        lado.appendChild(b);
      });
    });
    marcarLado();
  }
  function marcarLado() {
    $('lado').querySelectorAll('.mac-item').forEach(b => {
      const si = b.dataset.asig === $('asig').value && b.dataset.grupo === $('grupo').value;
      if (si) b.setAttribute('aria-current', 'true'); else b.removeAttribute('aria-current');
    });
    const og = $('grupo').selectedOptions[0];
    $('titulo-hoja').textContent = $('asig').selectedOptions[0].textContent + (og ? ' · ' + og.textContent : '');
  }
  function marcarSeg(id, attr, valor) {
    $(id).querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', String(b.dataset[attr] === String(valor))));
  }
  $('seg-vista').addEventListener('click', (e) => {
    const b = e.target.closest('button'); if (!b) return;
    marcarSeg('seg-vista', 'vista', b.dataset.vista);
    $('vista-ev').hidden = b.dataset.vista !== 'ev';
    $('vista-unidad').hidden = b.dataset.vista !== 'unidad';
  });
  $('seg-ev').addEventListener('click', (e) => {
    const b = e.target.closest('button'); if (!b) return;
    $('ev').value = b.dataset.ev;
    marcarSeg('seg-ev', 'ev', b.dataset.ev);
    $('ev').dispatchEvent(new Event('change'));
  });
  function verPanel(nombre) {
    marcarSeg('seg-insp', 'panel', nombre);
    ['alumno', 'examenes', 'calculo'].forEach(n => { $('panel-' + n).hidden = n !== nombre; });
  }
  $('seg-insp').addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) verPanel(b.dataset.panel); });
  $('buscar').addEventListener('input', filtrar);
  function filtrar() {
    const q = $('buscar').value.trim().toLowerCase();
    document.querySelectorAll('#hoja tbody tr, #sesiones tbody tr').forEach(tr => {
      tr.hidden = !!q && !tr.dataset.nombre.toLowerCase().includes(q);
    });
  }

  /* Filas: se pulsan (o Intro) para ver al alumno en el inspector. */
  let alumnoSel = null;
  function filaAlumno(tr, a) {
    tr.dataset.correo = a.correo;
    tr.dataset.nombre = a.nombre;
    tr.tabIndex = 0;
    tr.setAttribute('aria-selected', String(a.correo === alumnoSel));
    const elegir = () => { alumnoSel = a.correo; marcarFilas(); pintarAlumno(); verPanel('alumno'); };
    tr.addEventListener('click', elegir);
    tr.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); elegir(); } });
  }
  function marcarFilas() {
    document.querySelectorAll('#hoja tbody tr, #sesiones tbody tr').forEach(tr => tr.setAttribute('aria-selected', String(tr.dataset.correo === alumnoSel)));
  }
  const TXT_CORTO = { papel: 'papel', ok: 'a tiempo', tarde: 'tarde', fuera: 'tras examen', falta: 'sin entregar', sincorregir: 'sin corregir' };
  function pintarAlumno() {
    const p = $('panel-alumno');
    p.textContent = '';
    const a = d && d.alumnos.find(x => x.correo === alumnoSel);
    if (!a) { p.appendChild(el('p', 'mac-vacio', 'Pulsa un alumno de la hoja para ver sus sesiones.')); return; }
    const quien = el('div', 'mac-quien');
    const txt = el('div');
    txt.append(el('b', '', a.nombre), el('span', '', $('titulo-hoja').textContent));
    quien.append(el('span', 'mac-quien__ini', a.nombre.trim().charAt(0).toUpperCase()), txt);
    p.appendChild(quien);
    const media = el('div', 'mac-caja');
    media.style.textAlign = 'center';
    media.append(el('span', 'mac-nota', 'Media de trabajos · ' + $('ev').value + '.ª evaluación'), el('span', 'mac-grande', coma(mediaEv(a.correo))));
    p.appendChild(media);
    if (d.subeNota) {
      const x = subeNotaDe(a.correo);
      const c = el('div', 'mac-caja');
      const f = el('div', 'mac-fila');
      f.append(el('span', '', '⭐ Sube nota hechas'), el('b', '', x.de ? x.hechas + ' de ' + x.de : '—'));
      c.appendChild(f);
      if (d.subeNota.conIa) { const f2 = el('div', 'mac-fila'); f2.append(el('span', '', '⭐ bien según la IA'), el('b', '', x.de ? String(x.bien) : '—')); c.appendChild(f2); }
      p.appendChild(c);
    }
    const unis = unidadesEv();
    if (!unis.length) p.appendChild(el('p', 'mac-nota', 'Esta evaluación aún no tiene unidades.'));
    unis.forEach(u => {
      const c = el('div', 'mac-caja');
      const f = el('div', 'mac-fila');
      f.append(el('span', '', u.titulo), el('b', '', coma(trabajos(a.correo, u))));
      c.appendChild(f);
      const s = el('div', 'mac-sesiones');
      sesionesNota(u).forEach((sid, i, todas) => {
        if (!sesionCuenta(sid)) return;
        const x = valorSesion(a.correo, sid, u.id);
        const chip = el('span', 'cuaderno__s cuaderno__s--' + x.estado, etiquetaS(sid, todas.slice(0, i).filter(t => !t.startsWith('quiz-')).length) + ' · ' + (x.v === null ? '?' : coma(x.v, 1)));
        chip.appendChild(el('small', '', TXT_CORTO[x.estado]));
        chip.title = TXT[x.estado];
        s.appendChild(chip);
      });
      if (!s.children.length) s.appendChild(el('span', 'mac-nota', 'Nadie ha entregado aún.'));
      c.appendChild(s);
      p.appendChild(c);
    });
    const ver = el('a', 'mac-boton', 'Ver sus respuestas');
    ver.href = 'revisar.html';
    ver.style.textAlign = 'center'; ver.style.textDecoration = 'none';
    p.appendChild(ver);
  }

  async function cargar() {
    const asig = $('asig').value, grupo = $('grupo').value;
    try { localStorage.setItem('ob-cuaderno', JSON.stringify({ asig, grupo, ev: $('ev').value })); } catch (e) { /* da igual */ }
    avisar('Cargando…');
    const gcal = grupoCal(asig, grupo);
    const conGrupos = cal.tieneGrupos(asig);
    const campoG = $('grupo-cal');
    campoG.textContent = '';
    campoG.appendChild(Object.assign(el('option', '', '¿Cuál?'), { value: '' }));
    if (conGrupos) cal.datos(asig).grupos.forEach(g => campoG.appendChild(Object.assign(el('option', '', g.nombre), { value: g.id })));
    campoG.value = gcal || '';
    $('caja-grupo-cal').hidden = !conGrupos;
    const alumnos = base.alumnos
      .filter(a => a.grupo_id === grupo && base.matriculas.some(m => m.correo === a.correo && m.asignatura_id === asig))
      .sort((a, b) => a.nombre.localeCompare(b.nombre, 'es'));
    const correos = alumnos.map(a => a.correo);
    const [aj, ex, en, no] = await Promise.all([
      sb.from('cuaderno_ajustes').select('datos').eq('asignatura_id', asig).eq('grupo_id', grupo).maybeSingle(),
      sb.from('examenes').select('id, unidades, dia, hora').eq('asignatura_id', asig).eq('grupo_id', grupo).order('dia'),
      sb.from('entregas').select('correo, sesion_id, entregada').eq('asignatura_id', asig),
      sb.from('notas').select('correo, sesion_id, nota').eq('asignatura_id', asig)
    ]);
    [aj, ex, en, no].forEach(r => { if (r.error) throw r.error; });
    ajustes = (aj.data && aj.data.datos && aj.data.datos.unidades) ? aj.data.datos : { unidades: {} };
    unidadesDe(asig).forEach(u => { if (!ajustes.unidades[u.id]) ajustes.unidades[u.id] = {}; });

    const entregas = {}, notas = {};
    en.data.filter(e => correos.includes(e.correo)).forEach(e => { entregas[e.correo + '|' + e.sesion_id] = e.entregada; });
    no.data.forEach(n => { if (n.nota !== null) notas[n.correo + '|' + n.sesion_id] = Number(n.nota); });
    /* Control de entrada (control.html, 14/12/2026, decisión de Carles):
       la nota de la sesión es 70 % cuaderno + 30 % control
       ('control-<sesión>'). Sin nota de cuaderno, no se toca (la no
       entregada sigue contando 0, como antes). */
    Object.keys(notas).filter(k => k.includes('|control-')).forEach(k => {
      const [c, sid] = k.split('|');
      const ses = c + '|' + sid.slice(8);
      if (notas[ses] !== undefined) notas[ses] = Math.round((0.7 * notas[ses] + 0.3 * notas[k]) * 100) / 100;
    });
    const quizSids = new Set(no.data.filter(n => n.nota !== null && String(n.sesion_id).startsWith('quiz-')).map(n => n.sesion_id));
    d = { asig, grupo, gcal, alumnos, examenes: ex.data, entregas, notas, quizSids };
    if (!alumnos.some(a => a.correo === alumnoSel)) alumnoSel = null;
    marcarLado();
    if (!alumnos.length) avisar('No hay alumnos de este grupo matriculados en esta asignatura.');
    else if (cal.tieneGrupos(asig) && !gcal) avisar('Elige en «En el calendario es» qué grupo de la web es este: sin eso no hay fechas de sesión ni de examen.', 'error');
    else avisar('');
    pintarTodo();
    cargarSubeNota(d).then(() => { if (d && d.subeNota) pintarHoja(); }).catch(e => console.warn('[cuaderno] Sube nota', e));
  }

  /* ---------- «⭐ Sube nota» ---------- */
  /* Claves de las preguntas «Sube nota» de una sesión (misma regla que
     buscarPreguntas de js/campus-actividades.js). */
  const _extraCache = {};
  async function clavesExtra(asig, uid, sid) {
    const k = asig + '|' + sid;
    if (_extraCache[k]) return _extraCache[k];
    const r = await fetch('data/' + encodeURIComponent(asig) + '/' + encodeURIComponent(uid) + '/' + encodeURIComponent(sid) + '.html');
    if (!r.ok) return (_extraCache[k] = []);
    const raiz = new DOMParser().parseFromString(await r.text(), 'text/html').body;
    const lista = [];
    raiz.querySelectorAll('.papel').forEach((papel, iBloque) => {
      if (papel.classList.contains('pregunta') || papel.classList.contains('papel--lista')) return;
      papel.querySelectorAll(':scope > ol').forEach(ol => {
        const inicio = ol.start || 1;
        Array.from(ol.children).filter(li => li.tagName === 'LI').forEach((li, i) => {
          if (li.querySelector(':scope > details.respuesta')) return;
          lista.push({ n: String(li.value || (inicio + i)), bloque: iBloque + 1, extra: papel.classList.contains('papel--extra'), cuaderno: !!li.closest('[data-campus="cuaderno"]') });
        });
      });
    });
    raiz.querySelectorAll('.pregunta[data-n]').forEach(q => lista.push({ n: String(q.dataset.n), bloque: 0, extra: false, cuaderno: false }));
    const vistos = {};
    lista.forEach(q => { vistos[q.n] = (vistos[q.n] || 0) + 1; });
    return (_extraCache[k] = lista.filter(q => q.extra && !q.cuaderno).map(q => (vistos[q.n] > 1 ? q.bloque + '.' + q.n : q.n)));
  }
  /* Lee todas las páginas de una consulta (la Data API da 1000 filas por vez). */
  async function todasLasFilas(hacer) {
    const filas = [];
    for (let desde = 0; ; desde += 1000) {
      const r = await hacer().range(desde, desde + 999);
      if (r.error) throw r.error;
      filas.push(...r.data);
      if (r.data.length < 1000) return filas;
    }
  }
  async function cargarSubeNota(dd) {
    const extras = {};   // sid → [claves]
    await Promise.all(unidadesDe(dd.asig).flatMap(u => u.sesiones.map(async sid => { extras[sid] = await clavesExtra(dd.asig, u.id, sid); })));
    if (!Object.values(extras).some(x => x.length)) return;
    const resp = await todasLasFilas(() => sb.from('respuestas').select('correo, sesion_id, pregunta').eq('asignatura_id', dd.asig).neq('texto', ''));
    const hechas = new Set(resp.map(x => x.correo + '|' + x.sesion_id + '|' + x.pregunta));
    const ia = {};
    try {
      const filas = await todasLasFilas(() => sb.from('correccion_ia').select('correo, sesion_id, pregunta, puntos, mitad').eq('extra', true));
      filas.forEach(x => { ia[x.correo + '|' + x.sesion_id + '|' + x.pregunta] = Number(x.puntos) * (x.mitad ? 0.5 : 1); });
    } catch (e) { /* sin 11-correccion-ia.sql: solo las hechas */ }
    if (d !== dd) return;   // ha cambiado de asignatura o grupo mientras tanto
    dd.subeNota = { extras, hechas, ia, conIa: Object.keys(ia).length > 0 };
  }
  /* { hechas, de, bien } de un alumno en la evaluación elegida, solo en
     sesiones que ha entregado (o con nota puesta). */
  function subeNotaDe(correo) {
    const sn = d.subeNota;
    let hechas = 0, de = 0, bien = 0;
    unidadesEv().forEach(u => u.sesiones.forEach(sid => {
      const claves = sn.extras[sid] || [];
      if (!claves.length || !d.entregas[correo + '|' + sid]) return;
      de += claves.length;
      claves.forEach(c => {
        const k = correo + '|' + sid + '|' + c;
        if (sn.hechas.has(k)) hechas++;
        if (ia_ok(sn.ia[k])) bien++;
      });
    }));
    return { hechas, de, bien };
  }
  const ia_ok = v => v !== undefined && v >= 5;

  function guardarAjustes() {
    clearTimeout(guardarTimer);
    guardarTimer = setTimeout(async () => {
      const r = await sb.from('cuaderno_ajustes').upsert({ asignatura_id: d.asig, grupo_id: d.grupo, datos: ajustes, cambiado: new Date().toISOString() });
      $('estado-ajustes').textContent = r.error ? 'No se ha guardado: ' + r.error.message : 'Guardado';
    }, 600);
  }

  /* ---------- Cálculo ---------- */
  function examenDe(uid) { return d.examenes.find(e => e.unidades.includes(uid)) || null; }
  function diaExamen(uid) {
    const e = examenDe(uid);
    return e ? e.dia : cal.fechaExamen(d.asig, uid, d.gcal);
  }
  /* Hasta cuándo vale una entrega tarde (Carles, 03/12/2026): hasta la
     HORA del examen. Sin hora apuntada, todo ese día. «dia HH:MM». */
  function limiteExamen(uid) {
    const e = examenDe(uid);
    const dia = diaExamen(uid);
    if (!dia) return null;
    return dia + ' ' + (e && e.hora ? String(e.hora).slice(0, 5) : '23:59');
  }
  /* Cuenta si alguien del grupo la entregó en la web o tiene nota en ella
     (hecha en papel y puntuada a mano en «Respuestas»). */
  function sesionCuenta(sid) { return d.alumnos.some(a => d.entregas[a.correo + '|' + sid] || d.notas[a.correo + '|' + sid] !== undefined); }

  /* { v, estado } de un alumno en una sesión. estado: ok | tarde | fuera | falta | sincorregir | papel */
  function valorSesion(correo, sid, uid) {
    const ent = d.entregas[correo + '|' + sid];
    const dia = cal.fechaSesion(d.asig, sid, d.gcal);
    const lim = limiteExamen(uid);
    /* Sin entrega en la web pero con nota: la hizo en papel y la nota ya
       la ha puesto el profesor tal cual. */
    if (!ent && d.notas[correo + '|' + sid] !== undefined) return { v: d.notas[correo + '|' + sid], estado: 'papel' };
    if (!ent) return { v: 0, estado: lim && momentoLocal(Date.now()) >= lim ? 'fuera' : 'falta' };
    const cuando = diaLocal(ent);
    if (lim && momentoLocal(ent) >= lim) return { v: 0, estado: 'fuera' };
    const n = d.notas[correo + '|' + sid];
    if (n === undefined) return { v: null, estado: 'sincorregir' };
    if (!dia || cuando <= dia) return { v: n, estado: 'ok' };
    return { v: Math.min(5, n), estado: 'tarde' };
  }
  function trabajos(correo, u) {
    const vals = sesionesNota(u).filter(sesionCuenta).map(s => valorSesion(correo, s, u.id)).filter(x => x.v !== null).map(x => x.v);
    return vals.length ? vals.reduce((a, b) => a + b, 0) / vals.length : null;
  }
  function unidadesEv() {
    const ev = Number($('ev').value);
    return unidadesDe(d.asig).filter(u => evDe(u).ev === ev);
  }
  /* Media de la evaluación: todas las sesiones que cuentan, mismo peso. */
  function mediaEv(correo) {
    const vals = [];
    unidadesEv().forEach(u => sesionesNota(u).filter(sesionCuenta).forEach(s => {
      const x = valorSesion(correo, s, u.id);
      if (x.v !== null) vals.push(x.v);
    }));
    return vals.length ? vals.reduce((a, b) => a + b, 0) / vals.length : null;
  }

  /* ---------- Pintar ---------- */
  function pintarTodo() {
    pintarAjustes();
    pintarExamenes();
    pintarHoja();
    pintarSesiones();
    pintarAlumno();
    $('titulo-ev').textContent = 'La hoja · ' + $('ev').value + '.ª evaluación';
    if (typeof window.retraducir === 'function') window.retraducir();
  }

  function etiquetaU(u) {
    const n = (u.titulo.match(/(?:Unidad|Bloque)\s+(\d+)/i) || [])[1];
    return n ? 'U' + n : u.titulo.slice(0, 14);
  }

  function pintarAjustes() {
    $('fin1').value = ajustes.fin1 || FIN_POR_DEFECTO.fin1;
    $('fin2').value = ajustes.fin2 || FIN_POR_DEFECTO.fin2;
    const tb = $('tabla-unidades');
    tb.textContent = '';
    const ev = Number($('ev').value);
    const COMO = { examen: 'por su examen', provisional: 'provisional: aún sin examen', mano: 'puesta a mano', fuera: 'no cuenta' };
    unidadesDe(d.asig).forEach(u => {
      const a = ajustes.unidades[u.id];
      const e = evDe(u);
      const tr = el('tr');
      tr.appendChild(el('td', '', u.titulo));
      const tdEv = el('td');
      const sel = el('select');
      sel.setAttribute('aria-label', 'Evaluación de ' + u.titulo);
      sel.appendChild(Object.assign(el('option', '', 'Automática'), { value: 'auto' }));
      [['0', 'No cuenta'], ['1', '1.ª'], ['2', '2.ª'], ['3', '3.ª']].forEach(([v, t]) => sel.appendChild(Object.assign(el('option', '', t), { value: v })));
      sel.value = a.manual ? String(a.ev) : 'auto';
      sel.addEventListener('change', () => {
        if (sel.value === 'auto') { delete a.manual; delete a.ev; } else { a.manual = true; a.ev = Number(sel.value); }
        guardarAjustes(); pintarTodo();
      });
      tdEv.appendChild(sel);
      const info = el('small', 'cuaderno__como' + (e.como === 'provisional' ? ' cuaderno__como--prov' : ''), (e.ev ? e.ev + '.ª · ' : '') + COMO[e.como]);
      tdEv.appendChild(info);
      tr.appendChild(tdEv);
      if (e.ev !== ev) tr.classList.add('cuaderno__otra');
      tb.appendChild(tr);
    });
  }
  ['fin1', 'fin2'].forEach(id => $(id).addEventListener('change', () => {
    if ($(id).value) ajustes[id] = $(id).value; else delete ajustes[id];
    guardarAjustes(); pintarTodo();
  }));
  $('grupo-cal').addEventListener('change', async () => {
    const v = $('grupo-cal').value;
    if (v) mapaGrupos[$('grupo').value] = v; else delete mapaGrupos[$('grupo').value];
    const r = await sb.from('ajustes').upsert({ clave: 'grupos_calendario', valor: JSON.stringify(mapaGrupos), cambiado: new Date().toISOString() });
    if (r.error) avisar('No se ha guardado el grupo: ' + r.error.message, 'error');
    await cargar();
  });

  function pintarExamenes() {
    const ul = $('lista-examenes');
    ul.textContent = '';
    const nombres = {};
    unidadesDe(d.asig).forEach(u => { nombres[u.id] = etiquetaU(u); });
    if (!d.examenes.length) ul.appendChild(el('li', 'cuaderno__nota', 'Ninguno todavía. Sin examen, las entregas tardías valen como mucho 5, sin límite.'));
    d.examenes.forEach(e => {
      const li = el('li');
      li.appendChild(el('span', '', fechaCorta(e.dia) + ' · ' + e.unidades.map(u => nombres[u] || u).join(' + ')));
      const hora = el('input', 'cuaderno__hora');
      hora.type = 'time';
      hora.value = e.hora ? String(e.hora).slice(0, 5) : '';
      hora.setAttribute('aria-label', 'Hora del examen del ' + fechaCorta(e.dia));
      if (!e.hora) hora.title = 'Sin hora: las entregas tarde valen todo ese día';
      hora.addEventListener('change', async () => {
        const r = await sb.from('examenes').update({ hora: hora.value || null }).eq('id', e.id);
        if (r.error) { avisar('No se ha guardado la hora: ' + r.error.message, 'error'); return; }
        e.hora = hora.value || null;
        avisar('Hora guardada.', 'ok');
        pintarHoja(); pintarSesiones();
      });
      li.appendChild(hora);
      const b = el('button', 'cuaderno__borrar', 'Borrar');
      b.type = 'button';
      b.addEventListener('click', async () => {
        if (b.dataset.seguro !== '1') { b.dataset.seguro = '1'; b.textContent = '¿Seguro? Se borran sus notas'; return; }
        const r = await sb.from('examenes').delete().eq('id', e.id);
        if (r.error) { avisar('No se ha podido borrar: ' + r.error.message, 'error'); return; }
        await cargar();
      });
      li.appendChild(b);
      ul.appendChild(li);
    });
    const caja = $('nuevo-unidades');
    caja.textContent = '';
    unidadesEv().forEach(u => {
      const l = el('label');
      const c = el('input');
      c.type = 'checkbox'; c.value = u.id;
      l.append(c, ' ' + etiquetaU(u));
      l.title = u.titulo;
      caja.appendChild(l);
    });
  }

  $('nuevo-examen').addEventListener('submit', async (ev) => {
    ev.preventDefault();
    const dia = $('nuevo-dia').value;
    const hora = $('nuevo-hora').value;
    const unidades = [...$('nuevo-unidades').querySelectorAll('input:checked')].map(c => c.value);
    if (!dia || !hora || !unidades.length) { avisar('Pon el día, la hora y al menos una unidad.', 'error'); return; }
    const r = await sb.from('examenes').insert({ asignatura_id: d.asig, grupo_id: d.grupo, unidades, dia, hora });
    if (r.error) { avisar('No se ha podido guardar: ' + r.error.message, 'error'); return; }
    if ($('nuevo-aviso').checked && dia >= HOY) {
      const nombres = unidadesDe(d.asig).filter(u => unidades.includes(u.id)).map(u => u.titulo.replace(/^(Unidad|Bloque)\s+(\d+)\.\s*/i, '$1 $2: '));
      await sb.from('avisos').insert({ tipo: 'examen', asignatura_id: d.asig, grupo_id: d.grupo, titulo: nombres.join(' y ').slice(0, 120), texto: 'A las ' + hora + '.', dia });
    }
    $('nuevo-dia').value = '';
    $('nuevo-hora').value = '';
    avisar('Examen guardado.' + ($('nuevo-aviso').checked && dia >= HOY ? ' Y su post-it, en «Avisos».' : ''), 'ok');
    await cargar();
  });

  function pintarHoja() {
    const t = $('hoja');
    t.textContent = '';
    const unis = unidadesEv();
    const thead = el('thead'), f1 = el('tr');
    f1.appendChild(el('th', '', 'Alumno'));
    unis.forEach(u => { const th = el('th', 'cuaderno__u', etiquetaU(u)); th.title = u.titulo + ': media de sus trabajos'; f1.appendChild(th); });
    const thM = el('th', 'cuaderno__gestib', 'Media de trabajos'); thM.title = 'Todas las sesiones de la evaluación, cada una con el mismo peso'; f1.appendChild(thM);
    const sn = d.subeNota;
    if (sn) {
      const thS = el('th', 'cuaderno__u', '⭐ Sube nota'); thS.title = 'De las sesiones que ha entregado: «Sube nota» respondidas de las que había'; f1.appendChild(thS);
      if (sn.conIa) { const thB = el('th', '', '⭐ bien (IA)'); thB.title = 'Sube nota con 5 o más según la IA'; f1.appendChild(thB); }
    }
    thead.appendChild(f1);
    t.appendChild(thead);
    const tb = el('tbody');
    const filas = [['Alumno', ...unis.map(etiquetaU), 'Media de trabajos', ...(sn ? ['Sube nota hechas', 'Sube nota de', ...(sn.conIa ? ['Sube nota bien (IA)'] : [])] : [])]];
    d.alumnos.forEach(a => {
      const tr = el('tr');
      filaAlumno(tr, a);
      tr.appendChild(el('th', '', a.nombre));
      const fila = [a.nombre];
      unis.forEach(u => { const v = trabajos(a.correo, u); tr.appendChild(el('td', 'cuaderno__num', coma(v))); fila.push(v === null ? '' : coma(v)); });
      const m = mediaEv(a.correo);
      tr.appendChild(el('td', 'cuaderno__num cuaderno__gestib', coma(m)));
      fila.push(m === null ? '' : coma(m));
      if (sn) {
        const x = subeNotaDe(a.correo);
        const td = el('td', 'cuaderno__num cuaderno__u', x.de ? `${x.hechas} de ${x.de}` : '—');
        tr.appendChild(td);
        fila.push(String(x.hechas), String(x.de));
        if (sn.conIa) { tr.appendChild(el('td', 'cuaderno__num', x.de ? String(x.bien) : '—')); fila.push(String(x.bien)); }
      }
      filas.push(fila);
      tb.appendChild(tr);
    });
    t.appendChild(tb);
    filtrar();
    $('copiar').onclick = async () => {
      try {
        await navigator.clipboard.writeText(filas.map(f => f.join('\t')).join('\n'));
        $('estado-copiar').textContent = 'Copiada: pégala en tu Excel (una fila por alumno, por orden alfabético).';
      } catch (e) { $('estado-copiar').textContent = 'No se ha podido copiar.'; }
    };
  }

  /* Detalle: las sesiones de una unidad, alumno por alumno. */
  const TXT = { papel: 'nota puesta a mano (papel)', ok: 'a tiempo', tarde: 'tarde (máx. 5)', fuera: 'tras el examen', falta: 'sin entregar', sincorregir: 'sin corregir' };
  function pintarSesiones() {
    const sel = $('ver-unidad');
    const antes = sel.value;
    sel.textContent = '';
    unidadesEv().forEach(u => sel.appendChild(Object.assign(el('option', '', u.titulo), { value: u.id })));
    if ([...sel.options].some(o => o.value === antes)) sel.value = antes;
    const u = unidadesDe(d.asig).find(x => x.id === sel.value);
    const t = $('sesiones');
    t.textContent = '';
    if (!u) return;
    const info = cal.datos(d.asig).sesiones;
    const thead = el('thead'), f = el('tr');
    f.appendChild(el('th', '', 'Alumno'));
    const lista = sesionesNota(u);
    lista.forEach((s, i) => {
      const th = el('th');
      const cuenta = sesionCuenta(s);
      th.appendChild(el('span', '', etiquetaS(s, lista.slice(0, i).filter(t => !t.startsWith('quiz-')).length)));
      const dia = cal.fechaSesion(d.asig, s, d.gcal);
      th.appendChild(el('small', '', (dia ? fechaCorta(dia) : '') + (cuenta ? '' : ' · no cuenta')));
      th.title = (s.startsWith('quiz-') ? 'Quiz en directo · ' + (info[s.slice(5)] ? info[s.slice(5)].titulo : s) : info[s] ? info[s].titulo : s) + (cuenta ? '' : ' (nadie la ha entregado: no cuenta)');
      if (!cuenta) th.classList.add('cuaderno__nocuenta');
      f.appendChild(th);
    });
    f.appendChild(el('th', '', 'Trab.'));
    thead.appendChild(f);
    t.appendChild(thead);
    const tb = el('tbody');
    d.alumnos.forEach(a => {
      const tr = el('tr');
      filaAlumno(tr, a);
      tr.appendChild(el('th', '', a.nombre));
      lista.forEach(s => {
        if (!sesionCuenta(s)) { tr.appendChild(el('td', 'cuaderno__nocuenta', '·')); return; }
        const x = valorSesion(a.correo, s, u.id);
        const td = el('td', 'cuaderno__s cuaderno__s--' + x.estado, x.v === null ? '?' : coma(x.v, 1));
        td.title = TXT[x.estado];
        tr.appendChild(td);
      });
      tr.appendChild(el('td', 'cuaderno__num', coma(trabajos(a.correo, u))));
      tb.appendChild(tr);
    });
    t.appendChild(tb);
    filtrar();
    const ex = diaExamen(u.id), lim = limiteExamen(u.id);
    const conHora = examenDe(u.id) && examenDe(u.id).hora;
    $('sesiones-nota').textContent = ex ? 'Examen: ' + fechaCorta(ex) + (conHora ? ' a las ' + lim.slice(11) + '. Entregas tardías válidas hasta esa hora.' : '. Sin hora apuntada: entregas tardías válidas todo ese día.') : 'Esta unidad aún no tiene examen: las entregas tardías valen como mucho 5, sin límite.';
  }
  $('ver-unidad').addEventListener('change', pintarSesiones);

  ['asig', 'grupo'].forEach(id => $(id).addEventListener('change', () => cargar().catch(fallo)));
  $('ev').addEventListener('change', () => {
    marcarSeg('seg-ev', 'ev', $('ev').value);
    try { localStorage.setItem('ob-cuaderno', JSON.stringify({ asig: $('asig').value, grupo: $('grupo').value, ev: $('ev').value })); } catch (e) { /* da igual */ }
    pintarTodo();
  });

  function fallo(err) {
    console.warn('[campus cuaderno]', err);
    const t = String(err && err.message || err);
    avisar(/cuaderno_ajustes|examenes|notas|relation|does not exist|schema cache/i.test(t)
      ? 'Falta ejecutar en Supabase supabase/08-notas.sql y supabase/09-cuaderno.sql.'
      : 'No se han podido cargar los datos: ' + t, 'error');
  }

  cargarBase().then(cargar).then(() => { $('contenido').hidden = false; }).catch(fallo);
})();
