/* ============================================================
   Campus — control de entrada (control.html, 14/12/2026)
   ============================================================
   Reglas de Carles (14/12/2026), también en supabase/18-control.sql:
   · Al empezar la clase, sin apuntes, de la SESIÓN ANTERIOR.
   · A cada alumno, 6 preguntas al azar (V/F y A-D) del banco de esa
     sesión: no todos tienen las mismas y no se pueden copiar.
   · Nota del control = aciertos sobre 10, en «notas» con sesion_id
     'control-<sesión>'. La nota de esa sesión pasa a ser
     70 % cuaderno + 30 % control (js/campus-cuaderno.js y
     js/campus-panel.js).
   · Al cerrar, el profesor marca quién faltó (sin nota de control);
     quien estaba y no lo hizo, 0.

   Profesor: elige asignatura, grupo y sesión (propone la anterior a
   hoy según el calendario del grupo, con las marcas «▶ Hoy»), abre el
   control, ve cómo va cada uno y lo cierra. Al elegir la sesión se
   importan solas sus rondas rápidas (.votacion) al banco del quiz.
   Alumno: pantalla de una pregunta cada vez, con su tiempo; al final,
   solo cuántas ha acertado (sin soluciones: el banco no se destapa).
   ============================================================ */
(function () {
  'use strict';

  const $ = id => document.getElementById(id);
  const raiz = $('quiz');
  const cal = window.calendarioRitmo;
  const LETRAS = ['A', 'B', 'C', 'D'];
  const FORMAS = ['▲', '◆', '●', '■'];
  const SEG_VF = 20, SEG_ABCD = 30;
  const N_POR_ALUMNO = 6;
  const MINIMO_RECOMENDADO = 12;   // con menos, muchos repiten preguntas
  const ASIGS = [['instalaciones', 'Instalaciones'], ['operaciones', 'Operaciones']];
  const SIN_CONTROL = /repaso|resumen|glosario|formas-de-evaluar|como-se-evalua|prueba-inicial/;

  let sb = null, yo = null, desfase = 0, reloj = null, sondeo = null;

  function el(tag, cls, txt) {
    const e = document.createElement(tag);
    if (cls) e.className = cls;
    if (txt !== undefined && txt !== null) e.textContent = txt;
    return e;
  }
  function boton(txt, cls, fn) {
    const b = el('button', 'q-btn' + (cls ? ' ' + cls : ''), txt);
    b.type = 'button';
    if (fn) b.addEventListener('click', fn);
    return b;
  }
  function limpiar() { raiz.textContent = ''; raiz.appendChild(el('h1', 'q-oculto', 'Control de entrada')); }
  function mensaje(txt, error) {
    let m = $('mensaje');
    if (!m) { m = el('p', 'q-msg'); m.id = 'mensaje'; m.setAttribute('role', 'status'); raiz.appendChild(m); }
    m.textContent = txt || '';
    m.className = 'q-msg' + (error ? ' q-msg--error' : '');
    m.hidden = !txt;
  }
  function parar() { clearInterval(reloj); clearTimeout(sondeo); reloj = sondeo = null; }
  function restante(termina) { return termina ? Math.max(0, Math.ceil((new Date(termina).getTime() - (Date.now() + desfase)) / 1000)) : 0; }
  function coma(n) { return String(Math.round(Number(n) * 100) / 100).replace('.', ','); }
  async function rpc(nombre, args) {
    const r = await sb.rpc(nombre, args || {});
    if (r.error) throw r.error;
    return r.data;
  }
  function errorTexto(e) {
    const t = String((e && (e.message || e.details)) || e || '');
    if (/control_|quiz_|relation|does not exist|schema cache|function/i.test(t)) return 'Falta ejecutar en Supabase supabase/16-quiz.sql y supabase/18-control.sql.';
    return 'Ha fallado algo: ' + t;
  }
  function unidades(asig) { const d = cal && cal.datos(asig); return d ? (d.unidades || []).filter(u => (u.sesiones || []).length) : []; }
  function unidadDe(asig, sid) { return unidades(asig).find(u => u.sesiones.includes(sid)); }
  function tituloSesion(asig, sid) { const d = cal && cal.datos(asig); return d && d.sesiones && d.sesiones[sid] ? d.sesiones[sid].titulo : sid; }
  function rutaOk(r) { return typeof r === 'string' && /^data\/[\w\-./]+\.(webp|png|jpe?g|svg|gif)$/i.test(r) && !r.includes('..'); }

  /* =========================================================
     PROFESOR
     ========================================================= */
  const prof = { asig: 'instalaciones', grupo: '', sesion: '', grupos: [], partida: null, faltan: new Set(), cuantas: null };

  function guardarPrefs() {
    try { localStorage.setItem('ob-control-profe', JSON.stringify({ asig: prof.asig, grupo: prof.grupo })); } catch (e) { /* da igual */ }
  }
  /* Grupo del campus («fpb2») → grupo del calendario («2n»). */
  function grupoCal(asig, grupoId) {
    if (!cal || !cal.tieneGrupos(asig)) return null;
    const ids = (cal.datos(asig).grupos || []).map(g => g.id);
    const g = prof.grupos.find(x => x.id === grupoId);
    return campus.grupoWeb(grupoId, ids) || (g && campus.grupoWeb(g.nombre, ids)) || null;
  }
  /* La sesión anterior a hoy para ese grupo (con las marcas «▶ Hoy»). */
  function sesionAnterior(asig, grupoId) {
    const hoy = cal.hoyIso(), gc = grupoCal(asig, grupoId);
    let mejor = '', fecha = '';
    unidades(asig).forEach(u => u.sesiones.forEach(s => {
      if (SIN_CONTROL.test(s)) return;
      const f = cal.fechaSesion(asig, s, gc);
      if (f && f < hoy && f >= fecha) { mejor = s; fecha = f; }
    }));
    return mejor;
  }

  async function iniciarProfesor() {
    try { Object.assign(prof, JSON.parse(localStorage.getItem('ob-control-profe') || '{}')); } catch (e) { /* da igual */ }
    if (!ASIGS.some(([v]) => v === prof.asig)) prof.asig = 'instalaciones';
    const g = await sb.from('grupos').select('id, nombre').order('id');
    if (g.error) throw g.error;
    prof.grupos = g.data;
    if (!prof.grupos.some(x => x.id === prof.grupo)) prof.grupo = (prof.grupos[0] || {}).id || '';
    const p = await sb.from('control_partidas').select('*').eq('estado', 'abierto')
      .gt('creada', new Date(Date.now() - 4 * 3600e3).toISOString()).order('creada', { ascending: false }).limit(1);
    if (p.error) throw p.error;
    if (p.data.length) { prof.partida = p.data[0]; return seguir(); }
    prof.sesion = '';
    pintarPreparar();
  }

  function dock(ver) { const d = $('quiz-dock'); if (d) d.hidden = !ver; }

  async function pintarPreparar() {
    parar(); dock(true); limpiar();
    if (!prof.sesion || !unidadDe(prof.asig, prof.sesion)) prof.sesion = sesionAnterior(prof.asig, prof.grupo);
    guardarPrefs();
    const caja = el('div', 'q-banco');
    const lado = el('div', 'q-lado q-caja');
    lado.appendChild(el('div', 'q-etq', 'Control de entrada'));
    const selA = el('select'); ASIGS.forEach(([v, t]) => selA.appendChild(Object.assign(el('option', '', t), { value: v }))); selA.value = prof.asig;
    selA.addEventListener('change', () => { prof.asig = selA.value; prof.sesion = ''; pintarPreparar(); });
    const selG = el('select'); prof.grupos.forEach(x => selG.appendChild(Object.assign(el('option', '', x.nombre), { value: x.id }))); selG.value = prof.grupo;
    selG.addEventListener('change', () => { prof.grupo = selG.value; prof.sesion = ''; pintarPreparar(); });
    const selS = el('select');
    unidades(prof.asig).forEach(u => {
      const og = el('optgroup'); og.label = u.titulo;
      u.sesiones.filter(s => !SIN_CONTROL.test(s)).forEach(s => og.appendChild(Object.assign(el('option', '', tituloSesion(prof.asig, s)), { value: s })));
      if (og.children.length) selS.appendChild(og);
    });
    selS.value = prof.sesion;
    selS.addEventListener('change', () => { prof.sesion = selS.value; pintarPreparar(); });
    [['Asignatura', selA], ['Grupo', selG], ['Sesión del control', selS]].forEach(([t, s]) => { const l = el('label', '', t); l.appendChild(s); lado.appendChild(l); });
    lado.appendChild(el('p', 'q-aviso', 'Te propongo la sesión anterior a hoy según el calendario de ese grupo. Las preguntas y sus soluciones solo las ves tú.'));
    caja.appendChild(lado);

    const cuerpo = el('section', 'q-caja c-preparar');
    cuerpo.appendChild(el('h2', '', prof.sesion ? tituloSesion(prof.asig, prof.sesion) : 'Elige una sesión'));
    const u = prof.sesion && unidadDe(prof.asig, prof.sesion);
    if (u) cuerpo.appendChild(el('p', 'q-dim', u.titulo));
    const info = el('p', 'c-banco', 'Mirando el banco de preguntas de esta sesión…');
    cuerpo.appendChild(info);
    cuerpo.appendChild(el('p', 'q-dim', 'Cada alumno recibe ' + N_POR_ALUMNO + ' preguntas al azar, de 20 a 30 segundos cada una, sin apuntes. ' +
      'Nota = aciertos sobre 10. Cuenta el 30 % de la nota de esta sesión (el cuaderno, el 70 %).'));
    const abrir = boton('▶ Abrir el control', 'q-btn--ambar', abrirControl);
    abrir.disabled = true;
    cuerpo.appendChild(abrir);
    const msg = el('p', 'q-msg'); msg.id = 'mensaje'; msg.setAttribute('role', 'status'); msg.hidden = true; cuerpo.appendChild(msg);
    caja.appendChild(cuerpo);
    raiz.appendChild(caja);
    if (!prof.sesion) { info.textContent = 'No encuentro una sesión anterior a hoy para este grupo: elígela en la lista.'; return; }

    try {
      await importarRondas(prof.asig, prof.sesion);
      prof.cuantas = await rpc('control_cuantas', { p_asignatura: prof.asig, p_sesion: prof.sesion });
    } catch (e) { info.textContent = errorTexto(e); info.classList.add('q-msg--error'); return; }
    const n = prof.cuantas || 0;
    info.textContent = n ? 'Banco de esta sesión: ' + n + (n === 1 ? ' pregunta.' : ' preguntas.') : 'Esta sesión no tiene preguntas en el banco: no se puede hacer el control.';
    if (n && n < MINIMO_RECOMENDADO) {
      info.appendChild(el('span', 'c-ojo', ' Ojo: con menos de ' + MINIMO_RECOMENDADO + ', a muchos les tocarán las mismas.'));
    }
    abrir.disabled = !n || !prof.grupo;
  }

  /* Rondas rápidas (.votacion) de la sesión → banco (origen «sesión#n»).
     Solo añade las que faltan; para cambiar o quitar, «Importar rondas
     rápidas» de quiz.html. */
  async function importarRondas(asig, sid) {
    const u = unidadDe(asig, sid);
    if (!u) return;
    let html = '';
    try {
      const r = await fetch('data/' + asig + '/' + u.id + '/' + sid + '.html', { cache: 'no-cache' });
      if (!r.ok) return;
      html = await r.text();
    } catch (e) { return; }
    const doc = new DOMParser().parseFromString(html, 'text/html');
    const nuevas = [];
    doc.querySelectorAll('.votacion').forEach((v, n) => {
      const texto = ((v.querySelector('.votacion__pregunta') || {}).textContent || '').replace(/\s+/g, ' ').trim();
      const lis = [...v.querySelectorAll('.votacion__opciones > li')];
      const correcta = lis.findIndex(li => li.hasAttribute('data-correcta'));
      if (!texto || lis.length < 2 || lis.length > 4 || correcta < 0) return;
      /* Las rondas con dibujo o foto (p. ej. «¿Qué indica esta señal?») no
         van al control: el banco no se lleva el dibujo y sin él no se entienden. */
      if (v.querySelector('svg, img')) return;
      const opciones = lis.map(li => li.textContent.replace(/\s+/g, ' ').trim().slice(0, 200));
      const ol = v.querySelector('.votacion__opciones');
      const vf = (ol && ol.dataset.letras === 'VF') || (opciones.length === 2 && /^verdadero$/i.test(opciones[0]) && /^falso$/i.test(opciones[1]));
      const porque = ((v.querySelector('.votacion__porque') || {}).textContent || '').replace(/\s+/g, ' ').trim().replace(/\s*\((Sesión|S)\s*\d+[^)]*\)\s*$/i, '');
      nuevas.push({
        asignatura_id: asig, unidad_id: u.id, tipo: vf ? 'vf' : 'abcd', texto: texto.slice(0, 400), imagen: '',
        opciones, correcta, porque: porque.slice(0, 600), segundos: vf ? SEG_VF : SEG_ABCD,
        origen: sid + '#' + (n + 1), marcada: false, orden: 1000 + n
      });
    });
    if (!nuevas.length) return;
    const r = await sb.from('quiz_preguntas').select('origen').eq('asignatura_id', asig).like('origen', sid + '#%');
    if (r.error) throw r.error;
    const ya = new Set(r.data.map(x => x.origen));
    const meter = nuevas.filter(q => !ya.has(q.origen));
    if (meter.length) { const x = await sb.from('quiz_preguntas').insert(meter); if (x.error) throw x.error; }
  }

  async function abrirControl() {
    const u = unidadDe(prof.asig, prof.sesion);
    if (!u || !prof.grupo) return;
    const r = await sb.from('control_partidas').insert({
      asignatura_id: prof.asig, unidad_id: u.id, sesion_id: prof.sesion, grupo_id: prof.grupo, n: N_POR_ALUMNO
    }).select('*').single();
    if (r.error) { mensaje(errorTexto(r.error), true); return; }
    prof.partida = r.data; prof.faltan = new Set();
    seguir();
  }

  /* ---------- Seguimiento: cómo va cada uno ---------- */
  function seguir() {
    parar(); dock(false); limpiar();
    const p = prof.partida;
    const g = prof.grupos.find(x => x.id === p.grupo_id);
    const cab = el('div', 'q-cab');
    cab.appendChild(el('span', 'q-etq', 'Control abierto'));
    cab.appendChild(el('span', 'q-tipo', tituloSesion(p.asignatura_id, p.sesion_id) + ' · ' + (g ? g.nombre : p.grupo_id)));
    raiz.appendChild(cab);
    const caja = el('section', 'q-caja q-caja--privada');
    caja.appendChild(el('p', 'q-dim', 'Solo para tu portátil: salen los nombres. No lo proyectes. Antes de cerrar, marca quién ha faltado: a ellos no se les pone nota de control.'));
    const resumen = el('p', 'c-cuenta'); caja.appendChild(resumen);
    const tabla = el('table', 'q-tabla c-tabla');
    const th = el('tr'); ['Alumno', 'Cómo va', 'Aciertos', 'Faltó'].forEach(t => th.appendChild(el('th', '', t)));
    const thead = el('thead'); thead.appendChild(th); tabla.appendChild(thead);
    const tb = el('tbody'); tabla.appendChild(tb);
    caja.appendChild(tabla);
    const m = el('div', 'q-mandos'); m.style.marginTop = '14px';
    const cerrar = boton('■ Cerrar y poner notas', 'q-btn--verde', async ev => {
      const b = ev.currentTarget;
      if (b.dataset.seguro !== '1') { b.dataset.seguro = '1'; b.textContent = '¿Seguro? Pulsa otra vez'; return; }
      b.disabled = true;
      try {
        const n = await rpc('control_cerrar', { p_partida: p.id, p_faltaron: [...prof.faltan] });
        parar();
        pintarCerrado(n);
      } catch (e) { b.disabled = false; mensaje(errorTexto(e), true); }
    });
    m.appendChild(cerrar);
    /* Por si se abrió sin querer: se borra el control entero (hojas y
       respuestas incluidas) y no se pone ninguna nota. */
    const anular = boton('✕ Cancelar sin poner notas', 'q-btn--linea-mal', async ev => {
      const b = ev.currentTarget;
      if (b.dataset.seguro !== '1') { b.dataset.seguro = '1'; b.textContent = '¿Seguro? Se borra sin notas. Pulsa otra vez'; return; }
      b.disabled = true;
      const r = await sb.from('control_partidas').delete().eq('id', p.id);
      if (r.error) { b.disabled = false; mensaje(errorTexto(r.error), true); return; }
      parar(); prof.partida = null; prof.faltan = new Set();
      await pintarPreparar();
      mensaje('Control cancelado. No se ha puesto ninguna nota.');
    });
    m.appendChild(anular);
    const msg = el('p', 'q-msg'); msg.id = 'mensaje'; msg.setAttribute('role', 'status'); msg.hidden = true; m.appendChild(msg);
    caja.appendChild(m);
    raiz.appendChild(caja);

    const pintar = filas => {
      const fin = filas.filter(x => x.estado === 'fin').length, sin = filas.filter(x => x.estado === 'sin').length;
      resumen.textContent = fin + ' de ' + filas.length + ' han terminado · ' + (filas.length - fin - sin) + ' lo están haciendo · ' + sin + ' sin empezar';
      tb.textContent = '';
      filas.forEach(x => {
        const tr = el('tr');
        tr.appendChild(el('td', '', x.nombre));
        tr.appendChild(el('td', 'c-estado c-estado--' + x.estado,
          x.estado === 'sin' ? 'Sin empezar' : x.estado === 'fin' ? '✓ Terminado' : 'Haciéndolo (' + x.contestadas + ' de ' + x.total + ')'));
        tr.appendChild(el('td', 'n', x.estado === 'sin' ? '—' : x.aciertos + ' / ' + x.total + (x.estado === 'fin' ? ' · ' + coma(10 * x.aciertos / x.total) : '')));
        const td = el('td');
        if (x.estado === 'sin') {
          const c = el('input'); c.type = 'checkbox'; c.checked = prof.faltan.has(x.correo);
          c.setAttribute('aria-label', x.nombre + ' ha faltado');
          c.addEventListener('change', () => { if (c.checked) prof.faltan.add(x.correo); else prof.faltan.delete(x.correo); });
          td.appendChild(c);
        } else prof.faltan.delete(x.correo);
        tr.appendChild(td);
        tb.appendChild(tr);
      });
    };
    const tick = async () => {
      try { pintar(await rpc('control_resumen', { p_partida: p.id }) || []); } catch (e) { console.warn('[control]', e); }
      sondeo = setTimeout(tick, 3000);
    };
    tick();
  }

  function pintarCerrado(n) {
    limpiar(); dock(true);
    const c = el('div', 'q-centro');
    c.appendChild(el('div', 'q-etq', 'Control cerrado'));
    c.appendChild(el('p', 'q-grande', '✓ ' + n + (n === 1 ? ' nota puesta' : ' notas puestas')));
    c.appendChild(el('p', 'q-dim', 'Ya las ven en «Mis notas». En el cuaderno, la nota de la sesión es 70 % cuaderno + 30 % control.'));
    c.appendChild(boton('Nuevo control', 'q-btn--ambar', () => { prof.partida = null; prof.sesion = ''; pintarPreparar(); }));
    raiz.appendChild(c);
  }

  /* =========================================================
     ALUMNO
     ========================================================= */
  const alu = { partida: null, vista: '', enviando: false, pidiendo: false };

  async function iniciarAlumno() {
    parar();
    let a;
    try { a = await rpc('control_activo'); } catch (e) { mensaje(errorTexto(e), true); return; }
    const p = (a || [])[0];
    if (!p) {
      if (alu.vista === 'nada') { sondeo = setTimeout(iniciarAlumno, 4000); return; }
      alu.vista = 'nada';
      limpiar();
      const c = el('div', 'q-centro');
      c.appendChild(el('p', 'q-grande', 'Ahora no hay ningún control'));
      c.appendChild(el('p', 'q-dim', 'Cuando lo abra, sale aquí solo. No hace falta recargar.'));
      raiz.appendChild(c);
      sondeo = setTimeout(iniciarAlumno, 4000);
      return;
    }
    alu.partida = p.id;
    if (p.hechas === 0) return pintarEntrada(p);
    siguiente();
  }

  function pintarEntrada(p) {
    alu.vista = 'entrada';
    limpiar();
    const c = el('div', 'q-centro');
    c.appendChild(el('div', 'q-etq', '📝 Control de entrada'));
    c.appendChild(el('p', 'q-grande', tituloSesion(p.asignatura_id, p.sesion_id)));
    const l = el('ul', 'c-reglas');
    [p.total + ' preguntas de esta sesión. A cada uno le tocan otras.',
     'Tienes 20 o 30 segundos para cada una.',
     'Sin apuntes: cierra las otras pestañas.',
     'Cuenta el 30 % de la nota de esa sesión.'].forEach(t => l.appendChild(el('li', '', t)));
    c.appendChild(l);
    c.appendChild(boton('EMPEZAR ▶', 'q-btn--ambar', siguiente));
    raiz.appendChild(c);
  }

  async function siguiente() {
    if (alu.pidiendo) return;
    alu.pidiendo = true;
    parar();
    let e;
    try { e = await rpc('control_siguiente', { p_partida: alu.partida }); }
    catch (err) { alu.pidiendo = false; mensaje('No se ha podido cargar. Vuelve a intentarlo en un momento.', true); sondeo = setTimeout(siguiente, 3000); return; }
    alu.pidiendo = false;
    if (e && e.ahora) desfase = new Date(e.ahora).getTime() - Date.now();
    if (!e || e.estado === 'no') { alu.vista = ''; return iniciarAlumno(); }
    if (e.estado === 'sinpreguntas') { limpiar(); mensaje('Este control no tiene preguntas. Avísame.', true); return; }
    if (e.estado === 'cerrado') { limpiar(); const c = el('div', 'q-centro'); c.appendChild(el('p', 'q-grande', 'El control ya está cerrado')); raiz.appendChild(c); return; }
    if (e.estado === 'fin') return pintarFin(e);
    pintarPregunta(e);
  }

  function pintarPregunta(e) {
    const q = e.pregunta;
    alu.vista = 'p' + q.id;
    limpiar();
    const cab = el('div', 'q-cab');
    cab.appendChild(el('span', 'q-etq', 'Pregunta ' + (e.indice + 1) + ' / ' + e.total));
    cab.appendChild(el('span', 'q-tipo', q.tipo === 'vf' ? 'Verdadero o falso' : 'Elige una'));
    const s = el('span', 'q-mono js-seg'); s.style.marginLeft = 'auto'; s.style.fontSize = '26px'; s.style.fontWeight = '700';
    s.textContent = restante(e.termina) + ' s';
    cab.appendChild(s);
    raiz.appendChild(cab);
    const tb = el('div', 'q-tiempo'); const barra = el('i'); tb.appendChild(barra); raiz.appendChild(tb);
    raiz.appendChild(el('h2', 'q-grande', q.texto));
    const responder = async i => {
      if (alu.enviando) return;
      alu.enviando = true;
      raiz.querySelectorAll('[data-op]').forEach(b => { b.disabled = true; b.classList.toggle('q-op--elegida', Number(b.dataset.op) === i); });
      try {
        const r = await rpc('control_responder', { p_partida: alu.partida, p_pregunta: q.id, p_opcion: i });
        if (r === 'tarde') mensaje('Se había acabado el tiempo.', true);
      } catch (err) { /* el servidor decide; seguimos */ }
      alu.enviando = false;
      siguiente();
    };
    let zona;
    if (q.tipo === 'vf' && !q.imagen) {
      zona = el('div', 'q-vf');
      [['q-v', '✓', 'Verdadero'], ['q-f', '✗', 'Falso']].forEach(([c, sim, t], i) => {
        const b = el('button', c); b.type = 'button'; b.dataset.op = i;
        b.appendChild(el('span', '', sim)); b.appendChild(document.createTextNode(t));
        b.addEventListener('click', () => responder(i));
        zona.appendChild(b);
      });
    } else {
      const ops = el('div', 'q-ops');
      /* Opciones barajadas para cada alumno (en el banco la correcta suele
         ser la primera). El botón manda el número de la opción original. */
      const orden = q.opciones.map((_, i) => i);
      for (let k = orden.length - 1; k > 0; k--) { const j = Math.floor(Math.random() * (k + 1)); [orden[k], orden[j]] = [orden[j], orden[k]]; }
      orden.forEach((i, k) => {
        const t = q.opciones[i];
        const b = el('button', 'q-op q-op--' + k); b.type = 'button'; b.dataset.op = i;
        b.appendChild(el('span', 'q-op__l', LETRAS[k])); b.appendChild(el('span', '', t)); b.appendChild(el('span', 'q-op__f', FORMAS[k]));
        b.addEventListener('click', () => responder(i));
        ops.appendChild(b);
      });
      if (q.imagen && rutaOk(q.imagen)) {
        zona = el('div', 'q-alu-img');
        const f = el('div', 'q-foto'); const im = el('img'); im.src = q.imagen; im.alt = 'Imagen de la pregunta'; f.appendChild(im);
        zona.appendChild(f); zona.appendChild(ops);
      } else zona = ops;
    }
    raiz.appendChild(zona);
    raiz.appendChild(el('p', 'q-dim', 'Pulsa tu respuesta. Al pulsar pasas a la siguiente: no se puede cambiar.'));
    const tot = q.segundos || 30;
    reloj = setInterval(() => {
      const r = restante(e.termina);
      s.textContent = r + ' s';
      barra.style.setProperty('--w', Math.round(100 * r / tot) + '%');
      /* Se acabó el tiempo (con el margen del servidor): a la siguiente. */
      if (r === 0 && Date.now() + desfase > new Date(e.termina).getTime() + 2500 && !alu.enviando) siguiente();
    }, 250);
  }

  function pintarFin(e) {
    alu.vista = 'fin';
    limpiar();
    const c = el('div', 'q-centro');
    c.appendChild(el('div', 'q-etq', 'Control terminado'));
    c.appendChild(el('p', 'q-grande', 'Has acertado ' + e.aciertos + ' de ' + e.total));
    const n = el('div', 'q-notabox'); n.appendChild(el('span', 'q-etq', 'Nota del control')); n.appendChild(el('b', '', coma(e.nota)));
    c.appendChild(n);
    c.appendChild(el('p', 'q-dim', 'Cuenta el 30 % de la nota de «' + tituloSesion(e.asignatura, e.sesion) + '». Ya puedes seguir con la sesión de hoy.'));
    const a = el('a', 'q-btn', 'Ir al escritorio'); a.href = 'panel.html'; c.appendChild(a);
    raiz.appendChild(c);
  }

  /* =========================================================
     Arranque
     ========================================================= */
  async function arrancar() {
    if (!window.campus || !campus.activo) { mensaje('El campus no está activado.', true); return; }
    yo = campus.sesion();
    if (!yo) {
      limpiar();
      const c = el('div', 'q-centro');
      c.appendChild(el('p', 'q-grande', 'Entra en el campus para hacer el control'));
      const a = el('a', 'q-btn q-btn--ambar', 'ENTRAR ▶'); a.href = 'entrar.html'; c.appendChild(a);
      raiz.appendChild(c);
      return;
    }
    try {
      sb = await campus.cliente();
      if (yo.rol === 'profesor') await iniciarProfesor();
      else await iniciarAlumno();
    } catch (e) {
      console.warn('[control]', e);
      mensaje(errorTexto(e), true);
    }
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', arrancar);
  else arrancar();
})();
