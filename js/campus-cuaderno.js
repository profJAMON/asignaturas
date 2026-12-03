/* ============================================================
   Campus — cuaderno de notas del profesor (cuaderno.html, 03/12/2026)
   ============================================================

   Como un Excel que calcula solo, por asignatura, grupo y evaluación.

   Cómo se calcula (lo cambia el profesor; se guarda en
   cuaderno_ajustes, supabase/09-cuaderno.sql):
     · Nota de unidad = examen × E % + trabajos × (100 − E) %   (E = 60)
     · Trabajos = media de las sesiones de la unidad que cuentan, todas
       con el mismo peso. Una sesión cuenta si alguien del grupo la ha
       entregado (si no, es que no se hizo).
     · Cada sesión (Carles, 03/12/2026):
         entregada hasta las 23:59 del día de la sesión → su nota
         entregada después, hasta la hora del examen    → como mucho 5
         después del examen, o sin entregar             → 0
       El día de cada sesión sale del calendario de la web, con el
       grupo; el del examen, de la lista de exámenes de aquí (si no hay,
       del calendario). Entregada y sin nota = «sin corregir»: no cuenta
       hasta que se le pone nota en «Respuestas».
     · Evaluación = media de sus unidades con el peso de cada una.
       GestIB = redondeada de 0,5 hacia arriba, como mínimo 1.
     · Un examen puede ser de varias unidades: la misma nota vale para
       todas.

   Publicar una unidad copia a unidad_alumno sus trabajos y el % del
   examen (el alumno ve qué nota necesita) y, si ya tiene examen, la
   nota de la unidad. La de evaluación no se publica.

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
  /* GestIB: de 0,5 hacia arriba; como mínimo 1. */
  const gestib = (v) => Math.max(1, Math.floor(v + 0.5 + 1e-9));
  function fechaCorta(iso) { return cal ? cal.formatearFecha(iso) : iso; }

  const yo = campus && campus.activo ? campus.sesion() : null;
  if (!campus || !campus.activo) { avisar('El campus no está configurado.', 'error'); return; }
  if (!yo) { avisar('Tienes que entrar primero.', 'error'); return; }
  if (yo.rol !== 'profesor') { avisar('Esta página es solo para el profesor.', 'error'); return; }

  let sb = null;
  const base = { alumnos: [], matriculas: [], grupos: [] };
  let d = null;              // datos de la asignatura y grupo elegidos
  let ajustes = null;        // { examen: 60, unidades: { id: { ev, peso } } }
  let guardarTimer = null;

  /* ---------- Unidades de la asignatura (del calendario de la web) ---------- */
  function unidadesDe(asig) {
    const c = cal && cal.datos(asig);
    return c ? (c.unidades || []).filter(u => (u.sesiones || []).length) : [];
  }
  function grupoCal(asig, grupoCampus) {
    if (!cal || !cal.tieneGrupos(asig)) return null;
    return campus.grupoWeb(grupoCampus, cal.datos(asig).grupos.map(g => g.id));
  }
  function evPorDefecto(asig, u, gcal) {
    if (/antes-de-empezar|evaluacion-inicial|examen-final/.test(u.id)) return 0;
    const f = cal.fechasUnidad(asig, u.id, gcal);
    const fin = f && (f.fin || f.inicio);
    if (!fin || fin <= '2026-12-23') return 1;
    if (fin <= '2027-03-25') return 2;
    return 3;
  }
  function ajustesPorDefecto(asig, gcal) {
    const a = { examen: 60, unidades: {} };
    const unis = unidadesDe(asig);
    unis.forEach(u => { a.unidades[u.id] = { ev: evPorDefecto(asig, u, gcal), peso: 0 }; });
    [1, 2, 3].forEach(ev => {
      const ids = unis.filter(u => a.unidades[u.id].ev === ev).map(u => u.id);
      ids.forEach((id, i) => { a.unidades[id].peso = Math.floor(100 / ids.length) + (i < 100 % ids.length ? 1 : 0); });
    });
    return a;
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
    base.alumnos = li.data.filter(x => x.rol === 'alumno');
    base.matriculas = ma.data;
    base.grupos = gr.data;
    as.data.filter(a => cal && cal.datos(a.id)).forEach(a => $('asig').appendChild(Object.assign(el('option', '', cal.nombreCorto(a.id)), { value: a.id })));
    gr.data.forEach(g => $('grupo').appendChild(Object.assign(el('option', '', g.nombre), { value: g.id })));
    try {
      const prev = JSON.parse(localStorage.getItem('ob-cuaderno') || 'null');
      if (prev) { ['asig', 'grupo', 'ev'].forEach(k => { if (prev[k] && [...$(k).options].some(o => o.value === prev[k])) $(k).value = prev[k]; }); }
    } catch (e) { /* da igual */ }
  }

  async function cargar() {
    const asig = $('asig').value, grupo = $('grupo').value;
    try { localStorage.setItem('ob-cuaderno', JSON.stringify({ asig, grupo, ev: $('ev').value })); } catch (e) { /* da igual */ }
    avisar('Cargando…');
    const gcal = grupoCal(asig, grupo);
    const alumnos = base.alumnos
      .filter(a => a.grupo_id === grupo && base.matriculas.some(m => m.correo === a.correo && m.asignatura_id === asig))
      .sort((a, b) => a.nombre.localeCompare(b.nombre, 'es'));
    const correos = alumnos.map(a => a.correo);
    const [aj, ex, en, no, ua] = await Promise.all([
      sb.from('cuaderno_ajustes').select('datos').eq('asignatura_id', asig).eq('grupo_id', grupo).maybeSingle(),
      sb.from('examenes').select('id, unidades, dia, hora').eq('asignatura_id', asig).eq('grupo_id', grupo).order('dia'),
      sb.from('entregas').select('correo, sesion_id, entregada').eq('asignatura_id', asig),
      sb.from('notas').select('correo, sesion_id, nota').eq('asignatura_id', asig),
      sb.from('unidad_alumno').select('correo, unidad_id, publicada_en').eq('asignatura_id', asig)
    ]);
    [aj, ex, en, no, ua].forEach(r => { if (r.error) throw r.error; });
    const exIds = ex.data.map(e => e.id);
    let exNotas = [];
    if (exIds.length) {
      const r = await sb.from('examen_notas').select('examen_id, correo, nota').in('examen_id', exIds);
      if (r.error) throw r.error;
      exNotas = r.data;
    }
    ajustes = (aj.data && aj.data.datos && aj.data.datos.unidades) ? aj.data.datos : ajustesPorDefecto(asig, gcal);
    unidadesDe(asig).forEach(u => { if (!ajustes.unidades[u.id]) ajustes.unidades[u.id] = { ev: evPorDefecto(asig, u, gcal), peso: 0 }; });

    const entregas = {}, notas = {}, notaEx = {}, publicadas = {};
    en.data.filter(e => correos.includes(e.correo)).forEach(e => { entregas[e.correo + '|' + e.sesion_id] = e.entregada; });
    no.data.forEach(n => { if (n.nota !== null) notas[n.correo + '|' + n.sesion_id] = Number(n.nota); });
    exNotas.forEach(n => { if (n.nota !== null) notaEx[n.examen_id + '|' + n.correo] = Number(n.nota); });
    ua.data.forEach(u => { if (!publicadas[u.unidad_id] || u.publicada_en > publicadas[u.unidad_id]) publicadas[u.unidad_id] = u.publicada_en; });
    d = { asig, grupo, gcal, alumnos, examenes: ex.data, entregas, notas, notaEx, publicadas };
    avisar(alumnos.length ? '' : 'No hay alumnos de este grupo matriculados en esta asignatura.');
    pintarTodo();
  }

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
  function sesionCuenta(sid) { return d.alumnos.some(a => d.entregas[a.correo + '|' + sid]); }

  /* { v, estado } de un alumno en una sesión. estado: ok | tarde | fuera | falta | sincorregir */
  function valorSesion(correo, sid, uid) {
    const ent = d.entregas[correo + '|' + sid];
    const dia = cal.fechaSesion(d.asig, sid, d.gcal);
    const lim = limiteExamen(uid);
    if (!ent) return { v: 0, estado: lim && momentoLocal(Date.now()) >= lim ? 'fuera' : 'falta' };
    const cuando = diaLocal(ent);
    if (lim && momentoLocal(ent) >= lim) return { v: 0, estado: 'fuera' };
    const n = d.notas[correo + '|' + sid];
    if (n === undefined) return { v: null, estado: 'sincorregir' };
    if (!dia || cuando <= dia) return { v: n, estado: 'ok' };
    return { v: Math.min(5, n), estado: 'tarde' };
  }
  function trabajos(correo, u) {
    const vals = u.sesiones.filter(sesionCuenta).map(s => valorSesion(correo, s, u.id)).filter(x => x.v !== null).map(x => x.v);
    return vals.length ? vals.reduce((a, b) => a + b, 0) / vals.length : null;
  }
  function notaExamen(correo, uid) {
    const e = examenDe(uid);
    if (!e) return null;
    const n = d.notaEx[e.id + '|' + correo];
    return n === undefined ? null : n;
  }
  function notaUnidad(correo, u) {
    const ex = notaExamen(correo, u.id), tr = trabajos(correo, u), p = ajustes.examen / 100;
    if (ex === null) return null;
    if (tr === null) return ex;
    return p * ex + (1 - p) * tr;
  }
  function unidadesEv() {
    const ev = Number($('ev').value);
    return unidadesDe(d.asig).filter(u => ajustes.unidades[u.id] && ajustes.unidades[u.id].ev === ev);
  }
  function evaluacion(correo) {
    let suma = 0, pesos = 0, completa = true;
    unidadesEv().forEach(u => {
      const p = Number(ajustes.unidades[u.id].peso) || 0;
      if (!p) return;
      const n = notaUnidad(correo, u);
      if (n === null) { completa = false; return; }
      suma += n * p; pesos += p;
    });
    return { v: pesos ? suma / pesos : null, completa };
  }

  /* ---------- Pintar ---------- */
  function pintarTodo() {
    pintarAjustes();
    pintarExamenes();
    pintarHoja();
    pintarSesiones();
    if (typeof window.retraducir === 'function') window.retraducir();
  }

  function etiquetaU(u) {
    const n = (u.titulo.match(/(?:Unidad|Bloque)\s+(\d+)/i) || [])[1];
    return n ? 'U' + n : u.titulo.slice(0, 14);
  }

  function pintarAjustes() {
    $('peso-examen').value = ajustes.examen;
    $('peso-trabajos').textContent = 100 - ajustes.examen;
    const tb = $('tabla-unidades');
    tb.textContent = '';
    const ev = Number($('ev').value);
    unidadesDe(d.asig).forEach(u => {
      const a = ajustes.unidades[u.id];
      const tr = el('tr');
      tr.appendChild(el('td', '', u.titulo));
      const tdEv = el('td');
      const sel = el('select');
      sel.setAttribute('aria-label', 'Evaluación de ' + u.titulo);
      [['0', 'No cuenta'], ['1', '1.ª'], ['2', '2.ª'], ['3', '3.ª']].forEach(([v, t]) => sel.appendChild(Object.assign(el('option', '', t), { value: v })));
      sel.value = String(a.ev);
      sel.addEventListener('change', () => { a.ev = Number(sel.value); guardarAjustes(); pintarTodo(); });
      tdEv.appendChild(sel);
      tr.appendChild(tdEv);
      const tdP = el('td');
      if (a.ev === ev && ev) {
        const p = el('input');
        p.type = 'number'; p.min = 0; p.max = 100; p.value = a.peso;
        p.setAttribute('aria-label', 'Peso de ' + u.titulo + ' en la evaluación');
        p.addEventListener('change', () => { a.peso = Math.max(0, Math.min(100, Number(p.value) || 0)); guardarAjustes(); pintarHoja(); avisoPesos(); });
        tdP.append(p, ' %');
      } else tdP.textContent = a.ev ? 'en la ' + a.ev + '.ª' : '—';
      tr.appendChild(tdP);
      if (a.ev !== ev) tr.classList.add('cuaderno__otra');
      tb.appendChild(tr);
    });
    avisoPesos();
  }
  function avisoPesos() {
    const suma = unidadesEv().reduce((s, u) => s + (Number(ajustes.unidades[u.id].peso) || 0), 0);
    $('suma-pesos').textContent = suma === 100 || !suma ? '' : 'Los pesos suman ' + suma + ' %: se reparte en proporción.';
  }
  $('peso-examen').addEventListener('change', () => {
    ajustes.examen = Math.max(0, Math.min(100, Number($('peso-examen').value) || 0));
    $('peso-trabajos').textContent = 100 - ajustes.examen;
    guardarAjustes();
    pintarHoja();
  });

  function pintarExamenes() {
    const ul = $('lista-examenes');
    ul.textContent = '';
    const nombres = {};
    unidadesDe(d.asig).forEach(u => { nombres[u.id] = etiquetaU(u); });
    if (!d.examenes.length) ul.appendChild(el('li', 'cuaderno__nota', 'Ninguno todavía. Sin examen, la nota de la unidad no sale.'));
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
    const thead = el('thead');
    const f1 = el('tr'), f2 = el('tr');
    const th0 = el('th', '', 'Alumno'); th0.rowSpan = 2; f1.appendChild(th0);
    unis.forEach(u => {
      const th = el('th', 'cuaderno__u', etiquetaU(u)); th.colSpan = 3; th.title = u.titulo; f1.appendChild(th);
      ['Trab.', 'Examen', 'Unidad'].forEach(x => f2.appendChild(el('th', '', x)));
    });
    const thE = el('th', '', 'Evaluación'); thE.rowSpan = 2; f1.appendChild(thE);
    const thG = el('th', 'cuaderno__gestib', 'GestIB'); thG.rowSpan = 2; f1.appendChild(thG);
    thead.append(f1, f2);
    t.appendChild(thead);
    const tb = el('tbody');
    d.alumnos.forEach(a => {
      const tr = el('tr');
      tr.appendChild(el('th', '', a.nombre));
      const celdasU = [];
      unis.forEach(u => {
        tr.appendChild(el('td', 'cuaderno__num', coma(trabajos(a.correo, u))));
        const tdEx = el('td');
        const e = examenDe(u.id);
        if (e) {
          const inp = el('input', 'cuaderno__ex');
          inp.inputMode = 'decimal';
          inp.dataset.examen = e.id;
          inp.dataset.correo = a.correo;
          inp.setAttribute('aria-label', 'Examen de ' + a.nombre + ', ' + etiquetaU(u));
          const n = notaExamen(a.correo, u.id);
          inp.value = n === null ? '' : String(n).replace('.', ',');
          inp.addEventListener('change', async () => {
            const v = leerNota(inp.value);
            if (Number.isNaN(v)) { inp.setAttribute('aria-invalid', 'true'); avisar('La nota va de 0 a 10.', 'error'); return; }
            inp.removeAttribute('aria-invalid');
            const r = await sb.from('examen_notas').upsert({ examen_id: e.id, correo: a.correo, nota: v });
            if (r.error) { avisar('No se ha guardado: ' + r.error.message, 'error'); return; }
            if (v === null) delete d.notaEx[e.id + '|' + a.correo]; else d.notaEx[e.id + '|' + a.correo] = v;
            avisar('');
            /* Un examen de dos unidades: la misma nota en las dos casillas. */
            t.querySelectorAll(`input[data-examen="${e.id}"]`).forEach(o => { if (o.dataset.correo === a.correo && o !== inp) o.value = inp.value; });
            refrescar();
          });
          tdEx.appendChild(inp);
        } else {
          tdEx.textContent = '—';
          tdEx.title = 'Pon el examen arriba';
        }
        tr.appendChild(tdEx);
        const tdU = el('td', 'cuaderno__num cuaderno__unidad');
        celdasU.push([u, tdU]);
        tr.appendChild(tdU);
      });
      const tdEv = el('td', 'cuaderno__num');
      const tdG = el('td', 'cuaderno__num cuaderno__gestib');
      tr.append(tdEv, tdG);
      function refrescar() {
        celdasU.forEach(([u, td]) => { td.textContent = coma(notaUnidad(a.correo, u)); });
        const ev = evaluacion(a.correo);
        tdEv.textContent = coma(ev.v);
        tdEv.classList.toggle('cuaderno__parcial', !ev.completa);
        tdEv.title = !ev.completa && ev.v !== null ? 'Parcial: falta la nota de alguna unidad' : '';
        tdG.textContent = ev.completa && ev.v !== null ? String(gestib(ev.v)) : '—';
      }
      refrescar();
      tb.appendChild(tr);
    });
    t.appendChild(tb);
    $('copiar').onclick = async () => {
      const valores = d.alumnos.map(a => { const ev = evaluacion(a.correo); return ev.completa && ev.v !== null ? String(gestib(ev.v)) : ''; });
      try {
        await navigator.clipboard.writeText(valores.join('\n'));
        $('estado-copiar').textContent = 'Copiada: pégala en GestIB con los alumnos en el mismo orden (alfabético).';
      } catch (e) { $('estado-copiar').textContent = 'No se ha podido copiar.'; }
    };
    pintarPublicar(unis);
  }

  function pintarPublicar(unis) {
    const caja = $('publicar');
    caja.textContent = '';
    unis.forEach(u => {
      const fila = el('div', 'cuaderno__pub');
      const b = el('button', 'boton', 'Publicar ' + etiquetaU(u));
      b.type = 'button';
      const pub = d.publicadas[u.id];
      const est = el('span', 'cuaderno__nota', pub ? 'Publicada el ' + new Date(pub).toLocaleDateString('es-ES') : 'Sin publicar');
      b.addEventListener('click', async () => {
        b.disabled = true;
        const filas = d.alumnos.map(a => {
          const tr = trabajos(a.correo, u), nu = notaUnidad(a.correo, u);
          return { correo: a.correo, asignatura_id: d.asig, unidad_id: u.id, trabajos: tr === null ? null : Math.round(tr * 100) / 100, peso_examen: ajustes.examen, nota: nu === null ? null : Math.round(nu * 100) / 100, publicada_en: new Date().toISOString() };
        });
        const r = await sb.from('unidad_alumno').upsert(filas);
        b.disabled = false;
        if (r.error) { est.textContent = 'No se ha publicado: ' + r.error.message; return; }
        d.publicadas[u.id] = new Date().toISOString();
        est.textContent = 'Publicada hoy: ' + (filas.some(f => f.nota !== null) ? 'ven su nota de la unidad.' : 'ven qué nota necesitan en el examen.');
      });
      fila.append(b, est);
      caja.appendChild(fila);
    });
  }

  /* Detalle: las sesiones de una unidad, alumno por alumno. */
  const TXT = { ok: 'a tiempo', tarde: 'tarde (máx. 5)', fuera: 'tras el examen', falta: 'sin entregar', sincorregir: 'sin corregir' };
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
    u.sesiones.forEach((s, i) => {
      const th = el('th');
      const cuenta = sesionCuenta(s);
      th.appendChild(el('span', '', 'S' + (i + 1)));
      const dia = cal.fechaSesion(d.asig, s, d.gcal);
      th.appendChild(el('small', '', (dia ? fechaCorta(dia) : '') + (cuenta ? '' : ' · no cuenta')));
      th.title = (info[s] ? info[s].titulo : s) + (cuenta ? '' : ' (nadie la ha entregado: no cuenta)');
      if (!cuenta) th.classList.add('cuaderno__nocuenta');
      f.appendChild(th);
    });
    f.appendChild(el('th', '', 'Trab.'));
    thead.appendChild(f);
    t.appendChild(thead);
    const tb = el('tbody');
    d.alumnos.forEach(a => {
      const tr = el('tr');
      tr.appendChild(el('th', '', a.nombre));
      u.sesiones.forEach(s => {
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
    const ex = diaExamen(u.id), lim = limiteExamen(u.id);
    const conHora = examenDe(u.id) && examenDe(u.id).hora;
    $('sesiones-nota').textContent = ex ? 'Examen: ' + fechaCorta(ex) + (conHora ? ' a las ' + lim.slice(11) + '. Entregas tardías válidas hasta esa hora.' : '. Sin hora apuntada: entregas tardías válidas todo ese día.') : 'Esta unidad aún no tiene examen: las entregas tardías valen como mucho 5, sin límite.';
  }
  $('ver-unidad').addEventListener('change', pintarSesiones);

  ['asig', 'grupo'].forEach(id => $(id).addEventListener('change', () => cargar().catch(fallo)));
  $('ev').addEventListener('change', () => {
    try { localStorage.setItem('ob-cuaderno', JSON.stringify({ asig: $('asig').value, grupo: $('grupo').value, ev: $('ev').value })); } catch (e) { /* da igual */ }
    pintarTodo();
  });

  function fallo(err) {
    console.warn('[campus cuaderno]', err);
    const t = String(err && err.message || err);
    avisar(/cuaderno_ajustes|examenes|unidad_alumno|notas|relation|does not exist|schema cache/i.test(t)
      ? 'Falta ejecutar en Supabase supabase/08-notas.sql y supabase/09-cuaderno.sql.'
      : 'No se han podido cargar los datos: ' + t, 'error');
  }

  cargarBase().then(cargar).then(() => { $('contenido').hidden = false; }).catch(fallo);
})();
