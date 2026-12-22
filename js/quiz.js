/* ============================================================
   Campus — quiz de repaso en directo (quiz.html, 09/12/2026)
   ============================================================
   Reglas de Carles (09/12/2026), también en supabase/16-quiz.sql:
   · Cuenta por ACIERTOS, no por rapidez. Cada pregunta tiene su
     tiempo (V/F 20 s y A-D 30 s por defecto).
   · Nota por puesto: 10, 9, 8… mínimo 4. Empate: misma nota y el
     siguiente salta puesto (10, 9, 8, 8, 6). No contesta nada: 0.
   · Alias libre (16 letras). En el proyector, solo alias; los nombres
     reales, solo en «Notas con nombres» (quita el proyector).
   · La nota va a «notas» con sesion_id 'quiz-<sesión de repaso>' y
     cuenta como una actividad más (js/campus-cuaderno.js).

   Profesor: banco de preguntas por unidad (importa las rondas
   rápidas `.votacion` de las sesiones de la unidad), partida y
   pantalla para proyectar. Alumno: su pantalla de juego.
   Todo va por sondeo (quiz_estado cada segundo): con 10-12 alumnos
   sobra y no depende de Realtime.
   ============================================================ */
(function () {
  'use strict';

  const $ = id => document.getElementById(id);
  const raiz = $('quiz');
  const cal = window.calendarioRitmo;
  const LETRAS = ['A', 'B', 'C', 'D'];
  const FORMAS = ['▲', '◆', '●', '■'];
  const SEG_VF = 20, SEG_ABCD = 30;
  const MAX_PARTIDA = 100;          // lo que admite quiz_partidas.preguntas
  const ASIGS = [['instalaciones', 'Instalaciones'], ['operaciones', 'Operaciones'], ['proyecto', 'Proyecto']];

  let sb = null, yo = null;
  let desfase = 0;               // hora del servidor − hora del navegador (ms)
  let reloj = null, sondeo = null;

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
  function limpiar() { raiz.textContent = ''; raiz.appendChild(el('h1', 'q-oculto', 'Quiz de repaso')); }
  function mensaje(txt, error) {
    let m = $('mensaje');
    if (!m) { m = el('p', 'q-msg'); m.id = 'mensaje'; m.setAttribute('role', 'status'); raiz.appendChild(m); }
    m.textContent = txt || '';
    m.className = 'q-msg' + (error ? ' q-msg--error' : '');
    m.hidden = !txt;
  }
  function parar() { clearInterval(reloj); clearTimeout(sondeo); reloj = sondeo = null; }
  function restante(termina) { return termina ? Math.max(0, Math.ceil((new Date(termina).getTime() - (Date.now() + desfase)) / 1000)) : 0; }
  function unidades(asig) { const d = cal && cal.datos(asig); return d ? (d.unidades || []).filter(u => (u.sesiones || []).length) : []; }
  function unidad(asig, uid) { return unidades(asig).find(u => u.id === uid); }
  function tituloSesion(asig, sid) { const d = cal && cal.datos(asig); return d && d.sesiones && d.sesiones[sid] ? d.sesiones[sid].titulo : sid; }
  /* La sesión de repaso de la unidad (la que tiene «repaso» o «resumen»
     en el id); si no hay, la última. */
  function sesionRepaso(asig, uid) {
    const u = unidad(asig, uid);
    if (!u) return '';
    return u.sesiones.find(s => /repaso|resumen/.test(s)) || u.sesiones[u.sesiones.length - 1];
  }
  /* Solo rutas de imágenes de la propia web. */
  function rutaOk(r) { return typeof r === 'string' && /^data\/[\w\-./]+\.(webp|png|jpe?g|svg|gif)$/i.test(r) && !r.includes('..'); }

  function imagen(ruta, alt) {
    const f = el('div', 'q-foto');
    const i = el('img');
    i.src = ruta; i.alt = alt || 'Imagen de la pregunta'; i.decoding = 'async';
    f.appendChild(i);
    return f;
  }
  function opcion(i, texto, tag) {
    const o = el(tag || 'div', 'q-op q-op--' + i);
    if (tag === 'button') o.type = 'button';
    o.appendChild(el('span', 'q-op__l', LETRAS[i]));
    o.appendChild(el('span', '', texto));
    return o;
  }

  async function rpc(nombre, args) {
    const r = await sb.rpc(nombre, args || {});
    if (r.error) throw r.error;
    return r.data;
  }
  async function estado(id) {
    const e = await rpc('quiz_estado', { p_partida: id });
    if (e && e.ahora) desfase = new Date(e.ahora).getTime() - Date.now();
    return e;
  }

  /* =========================================================
     PROFESOR
     ========================================================= */
  const prof = { asig: 'instalaciones', unidad: '', grupo: '', grupos: [], preguntas: [], editando: null, galeria: null };

  async function iniciarProfesor() {
    try { Object.assign(prof, JSON.parse(localStorage.getItem('ob-quiz-profe') || '{}')); } catch (e) { /* da igual */ }
    const g = await sb.from('grupos').select('id, nombre').order('id');
    if (g.error) throw g.error;
    prof.grupos = g.data;
    if (!prof.grupos.some(x => x.id === prof.grupo)) prof.grupo = (prof.grupos[0] || {}).id || '';
    /* ¿Hay una partida a medias? Se vuelve a ella. */
    const p = await sb.from('quiz_partidas').select('id').neq('estado', 'cerrada').gt('creada', new Date(Date.now() - 4 * 3600e3).toISOString()).order('creada', { ascending: false }).limit(1);
    if (p.error) throw p.error;
    if (p.data.length) return jugarProfesor(p.data[0].id);
    pintarBanco();
  }
  function guardarPrefs() {
    try { localStorage.setItem('ob-quiz-profe', JSON.stringify({ asig: prof.asig, unidad: prof.unidad, grupo: prof.grupo })); } catch (e) { /* da igual */ }
  }

  /* ---------- Banco ---------- */
  function dock(ver) { const d = $('quiz-dock'); if (d) d.hidden = !ver; }
  async function pintarBanco() {
    parar();
    dock(true);
    limpiar();
    const us = unidades(prof.asig);
    if (!us.some(u => u.id === prof.unidad)) prof.unidad = (us.find(u => /repaso|resumen/.test(u.sesiones.join(' '))) || us[0] || {}).id || '';
    guardarPrefs();

    const banco = el('div', 'q-banco');
    const lado = el('div', 'q-lado q-caja');
    lado.appendChild(el('div', 'q-etq', 'Banco de preguntas'));
    const selA = el('select'); ASIGS.forEach(([v, t]) => selA.appendChild(Object.assign(el('option', '', t), { value: v }))); selA.value = prof.asig;
    selA.addEventListener('change', () => { prof.asig = selA.value; prof.unidad = ''; pintarBanco(); });
    const selU = el('select'); us.forEach(u => selU.appendChild(Object.assign(el('option', '', u.titulo), { value: u.id }))); selU.value = prof.unidad;
    selU.addEventListener('change', () => { prof.unidad = selU.value; prof.galeria = null; pintarBanco(); });
    const selG = el('select'); prof.grupos.forEach(x => selG.appendChild(Object.assign(el('option', '', x.nombre), { value: x.id }))); selG.value = prof.grupo;
    selG.addEventListener('change', () => { prof.grupo = selG.value; guardarPrefs(); });
    [['Asignatura', selA], ['Unidad', selU], ['Grupo que juega', selG]].forEach(([t, s]) => { const l = el('label', '', t); l.appendChild(s); lado.appendChild(l); });
    lado.appendChild(el('p', 'q-aviso', 'Las preguntas y sus soluciones solo las ves tú: no están en la web pública.'));
    banco.appendChild(lado);

    const cuerpo = el('section');
    const cab = el('div', 'q-banco-cab');
    const u = unidad(prof.asig, prof.unidad);
    cab.appendChild(el('h2', '', u ? u.titulo : 'Sin unidades'));
    const cuenta = el('span', 'q-tag'); cab.appendChild(cuenta);
    const der = el('div', 'q-der');
    der.appendChild(boton('⇣ Importar rondas rápidas', 'q-btn--cian', importar));
    der.appendChild(boton('⇪ Cargar banco', 'q-btn--violeta', cargarBanco));
    der.appendChild(boton('+ Pregunta', 'q-btn--linea-verde', () => editar(null)));
    const empezar = boton('▶ Empezar quiz', 'q-btn--ambar', crearPartida);
    der.appendChild(empezar);
    cab.appendChild(der);
    cuerpo.appendChild(cab);
    const msg = el('p', 'q-msg'); msg.id = 'mensaje'; msg.setAttribute('role', 'status'); cuerpo.appendChild(msg);
    const editor = el('div'); editor.id = 'editor'; cuerpo.appendChild(editor);
    const filaTodas = el('label', 'q-todas'); filaTodas.hidden = true;
    const todas = el('input'); todas.type = 'checkbox';
    filaTodas.appendChild(todas); filaTodas.appendChild(el('span', '', 'Todas'));
    todas.addEventListener('change', async () => {
      todas.disabled = true;
      const r = await sb.from('quiz_preguntas').update({ marcada: todas.checked }).eq('asignatura_id', prof.asig).eq('unidad_id', prof.unidad);
      if (r.error) { todas.disabled = false; todas.checked = !todas.checked; mensaje(errorTexto(r.error), true); return; }
      await pintarBanco();
    });
    cuerpo.appendChild(filaTodas);
    const lista = el('div', 'q-lista'); cuerpo.appendChild(lista);
    banco.appendChild(cuerpo);
    raiz.appendChild(banco);

    if (!u) return;
    mensaje('Cargando preguntas…');
    const r = await sb.from('quiz_preguntas').select('*').eq('asignatura_id', prof.asig).eq('unidad_id', prof.unidad).order('orden').order('id');
    if (r.error) { mensaje(errorTexto(r.error), true); return; }
    prof.preguntas = r.data;
    mensaje(prof.preguntas.length ? '' : 'Esta unidad aún no tiene preguntas. Pulsa «Importar rondas rápidas» o «+ Pregunta».');
    const contar = () => {
      const n = prof.preguntas.filter(x => x.marcada).length;
      cuenta.textContent = n + ' de ' + prof.preguntas.length + ' marcadas para el quiz' + (n > MAX_PARTIDA ? ' · máximo ' + MAX_PARTIDA + ' por partida' : '');
      cuenta.classList.toggle('q-tag--mal', n > MAX_PARTIDA);
      empezar.disabled = !n || n > MAX_PARTIDA || !prof.grupo;
      filaTodas.hidden = !prof.preguntas.length;
      todas.checked = !!n && n === prof.preguntas.length;
      todas.indeterminate = !!n && n < prof.preguntas.length;
      todas.setAttribute('aria-label', todas.checked ? 'Desmarcar todas' : 'Marcar todas');
    };
    contar();
    prof.preguntas.forEach(q => lista.appendChild(filaPregunta(q, contar)));
    if (prof.editando === 'nueva') editar(null);
  }

  function filaPregunta(q, alCambiar) {
    const f = el('div', 'q-preg');
    const c = el('input'); c.type = 'checkbox'; c.checked = q.marcada; c.setAttribute('aria-label', 'Sale en el quiz');
    c.addEventListener('change', async () => {
      const r = await sb.from('quiz_preguntas').update({ marcada: c.checked }).eq('id', q.id);
      if (r.error) { c.checked = !c.checked; mensaje(errorTexto(r.error), true); return; }
      q.marcada = c.checked; alCambiar();
    });
    f.appendChild(c);
    const m = el('div', 'q-mini');
    if (q.imagen) { const i = el('img'); i.src = q.imagen; i.alt = ''; m.appendChild(i); } else m.textContent = 'texto';
    f.appendChild(m);
    const t = el('div', '', q.texto);
    const sub = el('small');
    sub.appendChild(el('span', 'q-preg__ok', '✓ ' + (q.opciones[q.correcta] || '')));
    sub.appendChild(document.createTextNode(!q.origen ? ' · nueva' : q.origen.startsWith('img:') ? ' · con foto del temario' : q.origen.startsWith('banco:') ? ' · del banco de la unidad' : q.origen.startsWith('control:') ? ' · control de ' + tituloSesion(prof.asig, q.origen.slice(8).split('#')[0]) : ' · de ' + tituloSesion(prof.asig, q.origen.split('#')[0])));
    t.appendChild(sub);
    f.appendChild(t);
    f.appendChild(el('span', 'q-tag ' + (q.imagen ? 'q-tag--img' : q.tipo === 'vf' ? 'q-tag--vf' : 'q-tag--abcd'),
      (q.tipo === 'vf' ? 'V / F' : LETRAS.slice(0, q.opciones.length).join('-')) + (q.imagen ? ' · IMG' : '')));
    f.appendChild(el('span', 'q-mono', q.segundos + ' s'));
    const acc = el('span');
    acc.appendChild(boton('✎', '', () => editar(q)));
    f.appendChild(acc);
    return f;
  }

  /* Pone el banco al día con una lista de preguntas (cada una con su
     origen): añade las nuevas, cambia el texto de las que han cambiado
     (sin tocar si están marcadas ni sus segundos) y quita las que ya no
     están. enAmbito(fila) dice qué preguntas del banco cubre la lista.
     No borra preguntas de una partida que aún no está cerrada. */
  const CAMPOS = ['unidad_id', 'tipo', 'texto', 'imagen', 'opciones', 'correcta', 'porque'];
  async function sincronizar(asig, nuevas, enAmbito) {
    const r = await sb.from('quiz_preguntas').select('id,unidad_id,tipo,texto,imagen,opciones,correcta,porque,origen,orden')
      .eq('asignatura_id', asig).neq('origen', '');
    if (r.error) throw r.error;
    const viejas = new Map(r.data.filter(enAmbito).map(q => [q.origen, q]));
    const meter = [], cambiar = [];
    for (const n of nuevas) {
      const v = viejas.get(n.origen);
      if (!v) { meter.push(n); continue; }
      viejas.delete(n.origen);
      const dif = {};
      CAMPOS.forEach(c => { if (JSON.stringify(v[c]) !== JSON.stringify(n[c])) dif[c] = n[c]; });
      if (Object.keys(dif).length) cambiar.push([v.id, dif]);
    }
    let quitar = [...viejas.values()].map(q => q.id);
    if (quitar.length) {
      const p = await sb.from('quiz_partidas').select('preguntas').eq('asignatura_id', asig).neq('estado', 'cerrada');
      if (p.error) throw p.error;
      const enJuego = new Set(p.data.flatMap(x => x.preguntas || []).map(Number));
      quitar = quitar.filter(id => !enJuego.has(Number(id)));
    }
    if (meter.length) { const x = await sb.from('quiz_preguntas').insert(meter); if (x.error) throw x.error; }
    for (const [id, dif] of cambiar) { const x = await sb.from('quiz_preguntas').update(dif).eq('id', id); if (x.error) throw x.error; }
    if (quitar.length) { const x = await sb.from('quiz_preguntas').delete().in('id', quitar); if (x.error) throw x.error; }
    return { nuevas: meter.length, cambiadas: cambiar.length, quitadas: quitar.length };
  }
  function resumenSinc(c) {
    if (!c.nuevas && !c.cambiadas && !c.quitadas) return 'Ya estaba al día: no hay nada nuevo.';
    const n = (k, uno, varios) => k && k + ' ' + (k === 1 ? uno : varios);
    return [n(c.nuevas, 'nueva', 'nuevas'), n(c.cambiadas, 'cambiada', 'cambiadas'), n(c.quitadas, 'quitada', 'quitadas')]
      .filter(Boolean).join(', ') + '.' + (c.nuevas ? ' Las nuevas salen sin marcar.' : '');
  }

  /* Preguntas `.votacion` de las sesiones de la unidad (rondas rápidas
     de los repasos y de las sesiones de Instalaciones). origen =
     «sesión#n». Si una ronda cambia en la sesión, cambia en el banco;
     si desaparece, se quita. */
  async function importar() {
    const u = unidad(prof.asig, prof.unidad);
    if (!u) return;
    mensaje('Buscando rondas rápidas en las sesiones de la unidad…');
    const nuevas = [], leidas = new Set();
    for (const sid of u.sesiones) {
      let html = '';
      try {
        const r = await fetch('data/' + prof.asig + '/' + u.id + '/' + sid + '.html', { cache: 'no-cache' });
        if (!r.ok) continue;
        html = await r.text();
      } catch (e) { continue; }
      leidas.add(sid);
      const doc = new DOMParser().parseFromString(html, 'text/html');
      doc.querySelectorAll('.votacion').forEach((v, n) => {
        const origen = sid + '#' + (n + 1);
        const texto = ((v.querySelector('.votacion__pregunta') || {}).textContent || '').replace(/\s+/g, ' ').trim();
        const lis = [...v.querySelectorAll('.votacion__opciones > li')];
        const correcta = lis.findIndex(li => li.hasAttribute('data-correcta'));
        if (!texto || lis.length < 2 || lis.length > 4 || correcta < 0) return;
        const opciones = lis.map(li => li.textContent.replace(/\s+/g, ' ').trim());
        const ol = v.querySelector('.votacion__opciones');
        const vf = (ol && ol.dataset.letras === 'VF') || (opciones.length === 2 && /^verdadero$/i.test(opciones[0]) && /^falso$/i.test(opciones[1]));
        const porque = ((v.querySelector('.votacion__porque') || {}).textContent || '').replace(/\s+/g, ' ').trim()
          .replace(/\s*\((Sesión|S)\s*\d+[^)]*\)\s*$/i, '');
        nuevas.push({
          asignatura_id: prof.asig, unidad_id: u.id, tipo: vf ? 'vf' : 'abcd', texto: texto.slice(0, 400), imagen: '',
          opciones: opciones.map(o => o.slice(0, 200)), correcta, porque: porque.slice(0, 600),
          segundos: vf ? SEG_VF : SEG_ABCD, origen, marcada: false, orden: 1000 + nuevas.length
        });
      });
    }
    try {
      const c = await sincronizar(prof.asig, nuevas, q => q.unidad_id === u.id && leidas.has(q.origen.split('#')[0]));
      await pintarBanco();
      mensaje('Rondas rápidas: ' + resumenSinc(c));
    } catch (e) { mensaje(errorTexto(e), true); }
  }

  /* «Cargar banco»: archivo .json que entrego con las preguntas de una o
     varias unidades (origen «banco:<unidad>#n»; desde el 14/12/2026
     también el banco del control de entrada, «control:<sesión>#n»). Sustituye el banco de esas
     unidades: añade, cambia y quita. Las rondas rápidas, las de foto y las
     tuyas no se tocan. */
  function cargarBanco() {
    const inp = el('input'); inp.type = 'file'; inp.accept = '.json,application/json';
    inp.addEventListener('change', async () => {
      const f = inp.files && inp.files[0];
      if (!f) return;
      let d;
      try { d = JSON.parse(await f.text()); } catch (e) { mensaje('Ese archivo no es un banco de preguntas (.json).', true); return; }
      const asig = d && d.asignatura;
      if (!ASIGS.some(([v]) => v === asig) || !Array.isArray(d.preguntas)) { mensaje('Ese archivo no es un banco de preguntas.', true); return; }
      const uids = new Set(unidades(asig).map(u => u.id));
      const nuevas = [], malas = [];
      d.preguntas.forEach((q, n) => {
        const ok = q && uids.has(q.unidad) && (q.tipo === 'vf' || q.tipo === 'abcd') && typeof q.texto === 'string' && q.texto.trim()
          && Array.isArray(q.opciones) && q.opciones.length >= 2 && q.opciones.length <= 4
          && Number.isInteger(q.correcta) && q.correcta >= 0 && q.correcta < q.opciones.length
          && (!q.imagen || rutaOk(q.imagen)) && typeof q.origen === 'string' && /^(banco|control):/.test(q.origen);
        if (!ok) { malas.push(n + 1); return; }
        nuevas.push({
          asignatura_id: asig, unidad_id: q.unidad, tipo: q.tipo, texto: q.texto.trim().slice(0, 400), imagen: q.imagen || '',
          opciones: q.opciones.map(o => String(o).slice(0, 200)), correcta: q.correcta, porque: String(q.porque || '').slice(0, 600),
          segundos: q.tipo === 'vf' ? SEG_VF : SEG_ABCD, origen: q.origen.slice(0, 200), marcada: false, orden: 2000 + n
        });
      });
      if (malas.length) { mensaje('El archivo tiene preguntas que no valen (n.º ' + malas.slice(0, 5).join(', ') + '). No he cargado nada.', true); return; }
      const enArchivo = new Set(nuevas.map(q => q.unidad_id));
      mensaje('Cargando el banco…');
      try {
        const tipos = new Set(nuevas.map(q => q.origen.split(':')[0]));
        const c = await sincronizar(asig, nuevas, q => tipos.has(q.origen.split(':')[0]) && /^(banco|control):/.test(q.origen) && enArchivo.has(q.unidad_id));
        prof.asig = asig;
        if (!enArchivo.has(prof.unidad)) prof.unidad = [...enArchivo][0];
        await pintarBanco();
        mensaje('Banco cargado (' + enArchivo.size + (enArchivo.size === 1 ? ' unidad' : ' unidades') + '): ' + resumenSinc(c));
      } catch (e) { mensaje(errorTexto(e), true); }
    });
    inp.click();
  }

  /* Fotos de las sesiones de la unidad, para las preguntas con imagen. */
  async function galeria() {
    if (prof.galeria && prof.galeria.unidad === prof.asig + '/' + prof.unidad) return prof.galeria.fotos;
    const u = unidad(prof.asig, prof.unidad);
    const fotos = [], vistas = new Set();
    for (const sid of (u ? u.sesiones : [])) {
      try {
        const r = await fetch('data/' + prof.asig + '/' + u.id + '/' + sid + '.html');
        if (!r.ok) continue;
        const doc = new DOMParser().parseFromString(await r.text(), 'text/html');
        doc.querySelectorAll('img[src]').forEach(i => {
          const s = i.getAttribute('src');
          if (rutaOk(s) && !vistas.has(s)) { vistas.add(s); fotos.push({ src: s, alt: i.getAttribute('alt') || '' }); }
        });
      } catch (e) { /* sigue */ }
    }
    prof.galeria = { unidad: prof.asig + '/' + prof.unidad, fotos };
    return fotos;
  }

  async function editar(q) {
    prof.editando = q ? q.id : 'nueva';
    const caja = $('editor');
    caja.textContent = '';
    const datos = q ? JSON.parse(JSON.stringify(q)) : { tipo: 'abcd', texto: '', imagen: '', opciones: ['', '', '', ''], correcta: 0, porque: '', segundos: SEG_ABCD };
    const f = el('form', 'q-editor');
    f.noValidate = true;
    const izq = el('div');
    const lt = el('label', '', 'Pregunta'); const texto = el('textarea', 'q-campo'); texto.rows = 2; texto.maxLength = 400; texto.value = datos.texto;
    lt.appendChild(texto); izq.appendChild(lt);
    const lTipo = el('label', '', 'Tipo');
    const tipo = el('select', 'q-campo');
    [['abcd', 'Opción múltiple (A-D)'], ['vf', 'Verdadero o falso']].forEach(([v, t]) => tipo.appendChild(Object.assign(el('option', '', t), { value: v })));
    tipo.value = datos.tipo; lTipo.appendChild(tipo); izq.appendChild(lTipo);
    izq.appendChild(el('label', '', 'Opciones (marca la buena; deja vacías las que sobren, mínimo 2)'));
    const ops = el('div', 'q-editor__ops');
    izq.appendChild(ops);
    const campos = [];
    function pintarOps() {
      ops.textContent = ''; campos.length = 0;
      const n = tipo.value === 'vf' ? 2 : 4;
      for (let i = 0; i < n; i++) {
        const fila = el('div', 'q-editor__op');
        const r = el('input'); r.type = 'radio'; r.name = 'buena'; r.value = i; r.checked = datos.correcta === i; r.setAttribute('aria-label', 'La buena es la ' + LETRAS[i]);
        r.addEventListener('change', () => { datos.correcta = i; });
        const c = el('input', 'q-campo'); c.maxLength = 200;
        c.value = tipo.value === 'vf' ? ['Verdadero', 'Falso'][i] : (datos.opciones[i] || '');
        c.readOnly = tipo.value === 'vf';
        c.setAttribute('aria-label', 'Opción ' + LETRAS[i]);
        fila.appendChild(el('b', 'q-etq', LETRAS[i])); fila.appendChild(r); fila.appendChild(c);
        ops.appendChild(fila); campos.push(c);
      }
    }
    tipo.addEventListener('change', () => {
      if (tipo.value === 'vf' && datos.correcta > 1) datos.correcta = 0;
      seg.value = tipo.value === 'vf' ? SEG_VF : SEG_ABCD;
      pintarOps();
    });
    pintarOps();
    const lp = el('label', '', 'Por qué (sale al enseñar la solución)'); const porque = el('input', 'q-campo'); porque.maxLength = 600; porque.value = datos.porque;
    lp.appendChild(porque); izq.appendChild(lp);
    const ls = el('label', '', 'Segundos para contestar'); const seg = el('input', 'q-campo'); seg.type = 'number'; seg.min = 5; seg.max = 120; seg.value = datos.segundos;
    ls.appendChild(seg); izq.appendChild(ls);
    const mand = el('div', 'q-mandos'); mand.style.marginTop = '12px';
    const guardar = el('button', 'q-btn q-btn--verde', '✓ Guardar'); guardar.type = 'submit';
    mand.appendChild(guardar);
    mand.appendChild(boton('Cancelar', '', () => { prof.editando = null; caja.textContent = ''; }));
    if (q) mand.appendChild(boton('🗑 Borrar', 'q-btn--mal q-der', async (ev) => {
      const b = ev.currentTarget;
      if (b.dataset.seguro !== '1') { b.dataset.seguro = '1'; b.textContent = '¿Seguro? Pulsa otra vez'; return; }
      const r = await sb.from('quiz_preguntas').delete().eq('id', q.id);
      if (r.error) { mensaje(errorTexto(r.error), true); return; }
      prof.editando = null; pintarBanco();
    }));
    izq.appendChild(mand);
    f.appendChild(izq);

    const der = el('div');
    der.appendChild(el('label', '', 'Imagen: fotos de esta unidad'));
    const gal = el('div', 'q-galeria');
    der.appendChild(gal);
    f.appendChild(der);
    const sin = el('button', '', 'Sin imagen'); sin.type = 'button';
    gal.appendChild(sin);
    function marcarGal() { gal.querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', String((b.dataset.src || '') === datos.imagen))); }
    sin.addEventListener('click', () => { datos.imagen = ''; marcarGal(); });
    gal.appendChild(el('span', 'q-dim', 'Cargando fotos…'));
    galeria().then(fotos => {
      gal.lastChild.remove();
      fotos.forEach(ft => {
        const b = el('button'); b.type = 'button'; b.dataset.src = ft.src; b.title = ft.alt;
        const i = el('img'); i.src = ft.src; i.alt = ft.alt; i.loading = 'lazy'; b.appendChild(i);
        b.addEventListener('click', () => { datos.imagen = ft.src; marcarGal(); });
        gal.appendChild(b);
      });
      if (!fotos.length) gal.appendChild(el('span', 'q-dim', 'Esta unidad no tiene fotos.'));
      marcarGal();
    });
    marcarGal();

    f.addEventListener('submit', async ev => {
      ev.preventDefault();
      const opciones = campos.map(c => c.value.trim());
      const buenas = opciones[datos.correcta];
      const llenas = opciones.filter(Boolean);
      if (!texto.value.trim()) { mensaje('Falta la pregunta.', true); return; }
      if (llenas.length < 2) { mensaje('Hacen falta al menos dos opciones.', true); return; }
      if (!buenas) { mensaje('La opción marcada como buena está vacía.', true); return; }
      const correcta = llenas.indexOf(buenas) >= 0 ? opciones.slice(0, datos.correcta).filter(Boolean).length : 0;
      const fila = {
        tipo: tipo.value, texto: texto.value.trim(), imagen: rutaOk(datos.imagen) ? datos.imagen : '',
        opciones: llenas, correcta, porque: porque.value.trim(),
        segundos: Math.min(120, Math.max(5, Number(seg.value) || SEG_ABCD))
      };
      const r = q
        ? await sb.from('quiz_preguntas').update(fila).eq('id', q.id)
        : await sb.from('quiz_preguntas').insert(Object.assign(fila, { asignatura_id: prof.asig, unidad_id: prof.unidad, marcada: true, orden: prof.preguntas.length }));
      if (r.error) { mensaje(errorTexto(r.error), true); return; }
      prof.editando = null;
      pintarBanco();
    });
    caja.appendChild(f);
    texto.focus();
  }

  async function crearPartida() {
    const ids = prof.preguntas.filter(q => q.marcada).map(q => q.id);
    if (!ids.length || !prof.grupo) return;
    const r = await sb.from('quiz_partidas').insert({
      asignatura_id: prof.asig, unidad_id: prof.unidad, sesion_id: sesionRepaso(prof.asig, prof.unidad),
      grupo_id: prof.grupo, preguntas: ids
    }).select('id').single();
    if (r.error) { mensaje(errorTexto(r.error), true); return; }
    jugarProfesor(r.data.id);
  }

  /* ---------- Partida (pantalla del proyector) ---------- */
  let ultimaVista = '', cerrando = false;
  function jugarProfesor(id) {
    parar();
    dock(false);
    ultimaVista = '';
    const tick = async () => {
      try {
        const e = await estado(id);
        if (!e) { mensaje('No se encuentra la partida.', true); return; }
        pintarProfesor(id, e);
      } catch (err) { console.warn('[quiz]', err); }
      sondeo = setTimeout(tick, 1000);
    };
    tick();
  }
  async function mover(id, accion) {
    try { await rpc('quiz_mover', { p_partida: id, p_accion: accion }); } catch (e) { mensaje(errorTexto(e), true); }
    ultimaVista = '';
  }
  function barraCab(e) {
    const c = el('div', 'q-cab');
    const t = el('div');
    t.appendChild(el('div', 'q-num', e.estado === 'espera' ? 'SALA DE ESPERA' : 'PREGUNTA ' + (e.indice + 1) + ' / ' + e.total + (e.estado === 'solucion' ? ' · SOLUCIÓN' : '')));
    t.appendChild(el('div', 'q-tipo', tituloSesion(e.asignatura, e.sesion)));
    c.appendChild(t);
    return c;
  }

  function pintarProfesor(id, e) {
    const clave = e.estado + '|' + e.indice;
    if (e.estado === 'pregunta') {
      const seg = restante(e.termina);
      /* Se cierra sola al acabar el tiempo o cuando han contestado todos. */
      if (!cerrando && (seg <= 0 || (e.jugadores > 0 && e.contestados >= e.jugadores))) {
        cerrando = true;
        mover(id, 'cerrar').finally(() => { cerrando = false; });
      }
      if (ultimaVista === clave) { actualizarPregunta(e); return; }
    } else if (ultimaVista === clave && e.estado !== 'espera') return;
    ultimaVista = clave;
    if (e.estado === 'espera') return pintarSala(id, e);
    if (e.estado === 'pregunta' || e.estado === 'solucion') return pintarPreguntaProfe(id, e);
    if (e.estado === 'fin' || e.estado === 'cerrada') return pintarFinal(id, e);
  }

  let salaFirma = '';
  async function pintarSala(id, e) {
    const j = await sb.from('quiz_jugadores').select('correo, alias').eq('partida_id', id).order('entro');
    if (j.error) return;
    const firma = JSON.stringify(j.data);
    if (firma === salaFirma && raiz.querySelector('.q-sala')) return;
    if (raiz.querySelector('.q-sala input')) return;   // está cambiando un alias
    salaFirma = firma;
    limpiar();
    raiz.appendChild(barraCab(e));
    const s = el('div', 'q-sala');
    s.appendChild(el('h2', '', '🎮 Quiz de repaso'));
    s.appendChild(el('p', 'q-grande', 'Entra en el campus y pulsa el aviso «Quiz en directo».'));
    s.appendChild(el('p', 'q-dim', 'Ponte el nombre que quieras: sale en la pantalla grande.'));
    s.appendChild(el('div', 'q-num', j.data.length + ' DENTRO'));
    const chips = el('div', 'q-chips');
    j.data.forEach(x => {
      const c = el('span', 'q-chip', x.alias);
      const b = el('button', '', '✎'); b.type = 'button'; b.title = 'Cambiar este alias'; b.setAttribute('aria-label', 'Cambiar el alias ' + x.alias);
      b.addEventListener('click', () => {
        c.textContent = '';
        const inp = el('input', 'q-campo'); inp.maxLength = 16; inp.value = x.alias; inp.setAttribute('aria-label', 'Alias nuevo');
        const ok = el('button', '', '✓'); ok.type = 'button'; ok.setAttribute('aria-label', 'Guardar');
        const fuera = el('button', '', '✕'); fuera.type = 'button'; fuera.title = 'Echarle de la partida'; fuera.setAttribute('aria-label', 'Quitar de la partida');
        ok.addEventListener('click', async () => {
          const v = inp.value.trim().slice(0, 16);
          if (v) await sb.from('quiz_jugadores').update({ alias: v }).eq('partida_id', id).eq('correo', x.correo);
          salaFirma = ''; ultimaVista = '';
          c.remove();
        });
        fuera.addEventListener('click', async () => {
          await sb.from('quiz_jugadores').delete().eq('partida_id', id).eq('correo', x.correo);
          salaFirma = ''; ultimaVista = ''; c.remove();
        });
        c.append(inp, ok, fuera);
        inp.focus();
      });
      c.appendChild(b);
      chips.appendChild(c);
    });
    s.appendChild(chips);
    const m = el('div', 'q-mandos');
    m.appendChild(boton('← Volver al banco', '', async () => { await mover(id, 'cerrada'); parar(); pintarBanco(); }));
    const emp = boton('▶ EMPEZAR', 'q-btn--ambar q-der', () => mover(id, 'siguiente'));
    emp.disabled = !j.data.length;
    m.appendChild(emp);
    s.appendChild(m);
    raiz.appendChild(s);
  }

  function pintarPreguntaProfe(id, e) {
    limpiar();
    const q = e.pregunta;
    const sol = e.estado === 'solucion';
    const cab = barraCab(e);
    if (!sol) {
      const ct = el('div', 'q-contestados');
      const b = el('b', 'js-cont'); ct.appendChild(b);
      ct.appendChild(el('div', '', 'han contestado'));
      const p = el('div', 'q-puntos js-puntos'); ct.appendChild(p);
      cab.appendChild(ct);
      const an = el('div', 'q-anillo js-anillo'); an.appendChild(el('span')); an.setAttribute('role', 'timer'); cab.appendChild(an);
    } else {
      const ac = (e.votos || [])[e.correcta] || 0;
      cab.appendChild(el('div', 'q-contestados', ac + ' de ' + e.contestados + ' aciertan'));
    }
    raiz.appendChild(cab);
    const en = el('div', 'q-enun' + (q.imagen ? '' : ' q-enun--sin-img'));
    en.appendChild(el('h2', '', q.texto));
    if (q.imagen) en.appendChild(imagen(q.imagen));
    raiz.appendChild(en);
    const ops = el('div', 'q-ops');
    q.opciones.forEach((t, i) => {
      const o = opcion(i, t);
      if (sol) {
        o.classList.add(i === e.correcta ? 'q-op--buena' : 'q-op--apagada');
        o.appendChild(el('span', 'q-op__v', String((e.votos || [])[i] || 0)));
      } else o.appendChild(el('span', 'q-op__f', FORMAS[i]));
      ops.appendChild(o);
    });
    raiz.appendChild(ops);
    if (sol && e.porque) raiz.appendChild(el('p', 'q-porque', e.porque));
    const m = el('div', 'q-mandos');
    if (!sol) {
      m.appendChild(boton('+10 s', '', () => mover(id, 'mas10')));
      m.appendChild(el('span', '', 'Sin nombres: solo cuántos han contestado.'));
      m.appendChild(boton('CERRAR YA ▶', 'q-btn--ambar q-der', () => mover(id, 'cerrar')));
    } else {
      m.appendChild(el('span', '', 'La clasificación solo se ve al final.'));
      m.appendChild(boton(e.indice + 1 >= e.total ? 'VER RESULTADOS ▶' : 'SIGUIENTE ▶', 'q-btn--ambar q-der', () => mover(id, 'siguiente')));
    }
    raiz.appendChild(m);
    actualizarPregunta(e);
  }
  function actualizarPregunta(e) {
    const seg = restante(e.termina);
    const an = raiz.querySelector('.js-anillo');
    if (an) {
      an.firstChild.textContent = seg;
      an.style.setProperty('--p', Math.round(100 * seg / (e.pregunta.segundos || 30)) + '%');
    }
    const c = raiz.querySelector('.js-cont');
    if (c) { c.textContent = e.contestados; const s = el('small', '', ' / ' + e.jugadores); c.appendChild(s); }
    const p = raiz.querySelector('.js-puntos');
    if (p && (p.children.length !== e.jugadores || p.dataset.n !== String(e.contestados))) {
      p.textContent = ''; p.dataset.n = e.contestados;
      for (let i = 0; i < e.jugadores; i++) p.appendChild(el('i', i < e.contestados ? 'si' : ''));
    }
  }

  function pintarFinal(id, e) {
    limpiar();
    const tabla = e.tabla || [];
    const cab = barraCab(e);
    cab.firstChild.firstChild.textContent = 'FIN DEL REPASO';
    raiz.appendChild(cab);
    /* Podio: puestos 1, 2 y 3 (con empates, varios alias en el mismo escalón). */
    const podio = el('div', 'q-podio');
    [2, 1, 3].forEach(n => {
      const de = tabla.filter(x => x.puesto === n);
      if (!de.length) return;
      const s = el('div', 'q-esc q-esc--' + n);
      s.appendChild(el('div', 'q-esc__n', de.map(x => x.alias).join(' · ')));
      s.appendChild(el('div', 'q-esc__a', de[0].aciertos + ' de ' + e.total + (de.length > 1 ? ' · empate' : '')));
      s.appendChild(el('div', 'q-esc__b', String(n)));
      podio.appendChild(s);
    });
    raiz.appendChild(podio);
    const caja = el('div', 'q-caja');
    const t = el('table', 'q-tabla');
    const h = el('tr'); ['Puesto', 'Alias', 'Aciertos'].forEach(x => h.appendChild(el('th', '', x)));
    t.appendChild(h);
    tabla.forEach(x => {
      const f = el('tr');
      f.appendChild(el('td', 'n', x.puesto ? x.puesto + '.º' : '—'));
      f.appendChild(el('td', '', x.alias));
      f.appendChild(el('td', 'n', x.contestadas ? x.aciertos + ' / ' + e.total : 'no ha contestado'));
      t.appendChild(f);
    });
    caja.appendChild(t);
    raiz.appendChild(caja);
    const m = el('div', 'q-mandos');
    m.appendChild(boton('👁 Notas con nombres', '', () => notasPrivadas(id, e)));
    m.appendChild(el('span', '', 'Quita el proyector antes: salen los nombres y las notas.'));
    m.appendChild(boton('Cerrar y volver al banco', 'q-der', async () => { await mover(id, 'cerrada'); parar(); pintarBanco(); }));
    raiz.appendChild(m);
    const priv = el('div'); priv.id = 'privado'; raiz.appendChild(priv);
    const msg = el('p', 'q-msg'); msg.id = 'mensaje'; raiz.appendChild(msg);
  }

  async function notasPrivadas(id, e) {
    const caja = $('privado');
    if (caja.childNodes.length) { caja.textContent = ''; return; }
    let filas;
    try { filas = await rpc('quiz_notas', { p_partida: id }); } catch (err) { mensaje(errorTexto(err), true); return; }
    const c = el('div', 'q-caja q-caja--privada');
    c.appendChild(el('div', 'q-etq', 'Solo lo ves tú'));
    const t = el('table', 'q-tabla');
    const h = el('tr'); ['Puesto', 'Alumno', 'Alias', 'Aciertos', 'Nota'].forEach(x => h.appendChild(el('th', '', x)));
    t.appendChild(h);
    filas.forEach(x => {
      const f = el('tr');
      f.appendChild(el('td', 'n', x.puesto ? x.puesto + '.º' : '—'));
      f.appendChild(el('td', '', x.nombre));
      f.appendChild(el('td', '', x.alias));
      f.appendChild(el('td', 'n', x.contestadas ? String(x.aciertos) : 'nada'));
      f.appendChild(el('td', 'n', String(x.nota)));
      t.appendChild(f);
    });
    c.appendChild(t);
    c.appendChild(el('p', 'q-aviso', 'Empate: misma nota y el siguiente salta puesto. Sin ninguna respuesta: 0. Quien no entró en la partida no sale aquí: su nota la pones tú. La nota cuenta como una actividad más («Quiz · ' + tituloSesion(e.asignatura, e.sesion) + '» en el cuaderno).'));
    const m = el('div', 'q-mandos');
    const est = el('span', '', '');
    const guardar = async (enviar) => {
      const sid = 'quiz-' + e.sesion;
      const filasNota = filas.map(x => ({
        correo: x.correo, asignatura_id: e.asignatura, sesion_id: sid, nota: x.nota, enviada: !!enviar,
        comentario: 'Quiz en directo: ' + x.aciertos + ' aciertos de ' + e.total + (x.puesto ? ' · ' + x.puesto + '.º puesto' : ' · no contestó ninguna')
      }));
      const r = await sb.from('notas').upsert(filasNota, { onConflict: 'correo,sesion_id' });
      est.textContent = r.error ? errorTexto(r.error) : (enviar ? '✓ Guardadas y enviadas a los alumnos.' : '✓ Guardadas sin enviar. Cuando quieras, pulsa «Guardar y enviar».');
    };
    m.appendChild(boton('Guardar notas', '', () => guardar(false)));
    m.appendChild(boton('Guardar y enviar', 'q-btn--verde', () => guardar(true)));
    m.appendChild(est);
    c.appendChild(m);
    caja.appendChild(c);
  }

  /* =========================================================
     ALUMNO
     ========================================================= */
  const alu = { partida: null, vista: '', marcando: false };

  async function iniciarAlumno() {
    parar();
    let a;
    try { a = await rpc('quiz_activa'); } catch (e) { mensaje(errorTexto(e), true); return; }
    const p = (a || [])[0];
    if (!p) {
      limpiar();
      const c = el('div', 'q-centro');
      c.appendChild(el('p', 'q-grande', 'Ahora no hay ningún quiz'));
      c.appendChild(el('p', 'q-dim', 'Cuando el profe lo abra, sale aquí solo. No hace falta recargar.'));
      raiz.appendChild(c);
      sondeo = setTimeout(iniciarAlumno, 4000);
      return;
    }
    alu.partida = p.id;
    jugarAlumno();
  }

  function jugarAlumno() {
    parar();
    alu.vista = '';
    const tick = async () => {
      try {
        const e = await estado(alu.partida);
        if (!e) return iniciarAlumno();
        /* El profe ha cerrado la partida: si ya estaba viendo su
           resultado, se queda en pantalla un rato. */
        if (e.estado === 'cerrada') {
          if (alu.vista.startsWith('fin')) { parar(); sondeo = setTimeout(iniciarAlumno, 60000); return; }
          alu.vista = ''; return iniciarAlumno();
        }
        pintarAlumno(e);
      } catch (err) { console.warn('[quiz]', err); }
      sondeo = setTimeout(tick, 1000);
    };
    tick();
    reloj = setInterval(() => {
      const b = raiz.querySelector('.js-seg');
      if (b && b.dataset.termina) {
        const s = restante(b.dataset.termina);
        b.textContent = s + ' s';
        const barra = raiz.querySelector('.q-tiempo i');
        if (barra) barra.style.setProperty('--w', Math.round(100 * s / Number(b.dataset.total || 30)) + '%');
      }
    }, 250);
  }

  function cabAlumno(e, txt) {
    const c = el('div', 'q-cab');
    c.appendChild(el('span', 'q-etq', 'Pregunta ' + (e.indice + 1) + ' / ' + e.total));
    c.appendChild(el('span', 'q-tipo', txt));
    const s = el('span', 'q-mono js-seg'); s.style.marginLeft = 'auto'; s.style.fontSize = '26px'; s.style.fontWeight = '700';
    s.dataset.termina = e.termina; s.dataset.total = e.pregunta.segundos;
    s.textContent = restante(e.termina) + ' s';
    c.appendChild(s);
    return c;
  }
  function marcador(e) {
    const m = el('div', 'q-marcador');
    for (let i = 0; i < e.total; i++) {
      const v = (e.marcador || [])[i];
      m.appendChild(el('i', v === true ? 'ok' : v === false ? 'no' : '', String(i + 1)));
    }
    return m;
  }

  function pintarAlumno(e) {
    if (!e.alias && e.estado !== 'fin') {
      if (alu.vista === 'alias') return;
      alu.vista = 'alias';
      return pintarAlias();
    }
    const clave = e.estado + '|' + e.indice + '|' + (e.estado === 'pregunta' ? e.mia : '') + '|' + e.alias;
    if (clave === alu.vista) return;
    alu.vista = clave;
    limpiar();
    if (e.estado === 'espera') {
      const c = el('div', 'q-centro');
      c.appendChild(el('div', 'q-etq', 'Estás dentro como'));
      c.appendChild(el('p', 'q-grande', e.alias));
      c.appendChild(el('p', 'q-dim', 'Espera a que el profe empiece. Mira la pantalla grande.'));
      c.appendChild(boton('Cambiar mi nombre', '', () => { alu.vista = 'alias'; pintarAlias(e.alias); }));
      raiz.appendChild(c);
      return;
    }
    if (e.estado === 'pregunta') {
      const q = e.pregunta;
      raiz.appendChild(cabAlumno(e, q.tipo === 'vf' ? 'Verdadero o falso' : 'Elige una'));
      const tb = el('div', 'q-tiempo'); tb.appendChild(el('i')); raiz.appendChild(tb);
      raiz.appendChild(el('h2', 'q-grande', q.texto));
      const responder = async (i) => {
        if (alu.marcando) return;
        alu.marcando = true;
        try {
          const r = await rpc('quiz_responder', { p_partida: alu.partida, p_opcion: i });
          if (r === 'tarde') mensaje('Se ha acabado el tiempo.', true);
          else { alu.vista = ''; raiz.querySelectorAll('[data-op]').forEach(b => b.classList.toggle('q-op--elegida', Number(b.dataset.op) === i)); }
        } catch (err) { mensaje('No se ha guardado. Vuelve a pulsar.', true); }
        alu.marcando = false;
      };
      let zona;
      if (q.tipo === 'vf' && !q.imagen) {
        zona = el('div', 'q-vf');
        [['q-v', '✓', 'Verdadero'], ['q-f', '✗', 'Falso']].forEach(([c, s, t], i) => {
          const b = el('button', c); b.type = 'button'; b.dataset.op = i;
          b.appendChild(el('span', '', s)); b.appendChild(document.createTextNode(t));
          if (e.mia === i) b.classList.add('q-op--elegida');
          b.addEventListener('click', () => responder(i));
          zona.appendChild(b);
        });
      } else {
        const ops = el('div', 'q-ops');
        q.opciones.forEach((t, i) => {
          const b = opcion(i, t, 'button'); b.dataset.op = i;
          b.appendChild(el('span', 'q-op__f', FORMAS[i]));
          if (e.mia === i) b.classList.add('q-op--elegida');
          b.addEventListener('click', () => responder(i));
          ops.appendChild(b);
        });
        if (q.imagen) { zona = el('div', 'q-alu-img'); zona.appendChild(imagen(q.imagen)); zona.appendChild(ops); }
        else zona = ops;
      }
      raiz.appendChild(zona);
      raiz.appendChild(el('p', 'q-dim', e.mia === null || e.mia === undefined ? 'Pulsa tu respuesta.' : 'Respuesta guardada. Puedes cambiarla hasta que se acabe el tiempo.'));
      mensaje('');
      return;
    }
    if (e.estado === 'solucion') {
      const c = el('div', 'q-centro');
      const ok = e.mia === e.correcta;
      c.appendChild(el('span', 'q-sello ' + (e.mia === null || e.mia === undefined ? 'q-sello--nada' : ok ? 'q-sello--ok' : 'q-sello--no'),
        e.mia === null || e.mia === undefined ? 'Sin contestar' : ok ? '✓ ¡Acierto!' : '✗ Fallo'));
      const aciertos = (e.marcador || []).filter(x => x === true).length;
      c.appendChild(el('p', 'q-grande', 'Llevas ' + aciertos + ' de ' + (e.indice + 1)));
      c.appendChild(el('p', 'q-dim', 'Mira la pantalla grande: el profe explica la respuesta.'));
      c.appendChild(marcador(e));
      raiz.appendChild(c);
      return;
    }
    if (e.estado === 'fin') {
      const c = el('div', 'q-centro');
      c.appendChild(el('div', 'q-etq', 'Fin del repaso'));
      const y = e.yo || {};
      if (y.puesto) {
        c.appendChild(el('div', 'q-puesto', y.puesto + '.º'));
        c.appendChild(el('p', 'q-dim', y.aciertos + ' aciertos de ' + e.total));
      } else c.appendChild(el('p', 'q-grande', 'No has contestado ninguna'));
      const n = el('div', 'q-notabox'); n.appendChild(el('span', 'q-etq', 'Nota propuesta')); n.appendChild(el('b', '', String(y.nota !== undefined ? y.nota : '—')));
      c.appendChild(n);
      c.appendChild(el('p', 'q-dim', 'La nota es definitiva cuando el profe la envía.'));
      c.appendChild(marcador(e));
      raiz.appendChild(c);
    }
  }

  function pintarAlias(actual) {
    limpiar();
    const c = el('div', 'q-centro');
    c.appendChild(el('p', 'q-grande', '🎮 Quiz de repaso'));
    c.appendChild(el('p', 'q-dim', 'Ponte el nombre que quieras (máximo 16 letras). Sale en la pantalla grande.'));
    const f = el('form', 'q-form');
    const inp = el('input', 'q-campo'); inp.maxLength = 16; inp.value = actual || ''; inp.setAttribute('aria-label', 'Tu nombre en el quiz'); inp.autocomplete = 'off';
    const b = el('button', 'q-btn q-btn--ambar', 'ENTRAR ▶'); b.type = 'submit';
    f.append(inp, b);
    c.appendChild(f);
    const m = el('p', 'q-msg'); m.id = 'mensaje'; m.setAttribute('role', 'status'); c.appendChild(m);
    f.addEventListener('submit', async ev => {
      ev.preventDefault();
      const v = inp.value.trim();
      if (!v) { mensaje('Escribe un nombre.', true); return; }
      const r = await rpc('quiz_unirse', { p_partida: alu.partida, p_alias: v }).catch(() => 'error');
      const txt = { repetido: 'Ese nombre ya lo tiene otro. Elige otro.', largo: 'Como mucho 16 letras.', acabada: 'Este quiz ya ha acabado.', no: 'No puedes jugar este quiz.', error: 'No se ha podido entrar. Prueba otra vez.' };
      if (r !== 'ok') { mensaje(txt[r] || txt.error, true); return; }
      alu.vista = '';
    });
    raiz.appendChild(c);
    inp.focus();
  }

  function errorTexto(e) {
    const t = String((e && (e.message || e.details)) || e || '');
    if (/quiz_|relation|does not exist|schema cache|function/i.test(t)) return 'Falta ejecutar en Supabase supabase/16-quiz.sql.';
    return 'Ha fallado algo: ' + t;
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
      c.appendChild(el('p', 'q-grande', 'Entra en el campus para jugar'));
      const a = el('a', 'q-btn q-btn--ambar', 'ENTRAR ▶'); a.href = 'entrar.html'; c.appendChild(a);
      raiz.appendChild(c);
      return;
    }
    try {
      sb = await campus.cliente();
      if (yo.rol === 'profesor') await iniciarProfesor();
      else await iniciarAlumno();
    } catch (e) {
      console.warn('[quiz]', e);
      mensaje(errorTexto(e), true);
    }
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', arrancar);
  else arrancar();
})();
