/* ============================================================
   Campus — poner avisos (avisos.html, solo profesor, 03/12/2026)
   ============================================================
   · Formulario: examen o aviso, asignatura y grupo (vacío = todos),
     el día, desde cuándo sale, qué entra / qué pasa y detalles.
     Vista previa en pequeño y botón para ver el post-it grande.
   · Ventana estilo Mail (04/12/2026): buzones «Próximos», «Ya
     pasados» y por asignatura; lista; y el aviso abierto con «Visto
     por 7 de 9», quién lo ha visto y quién no. Se pueden borrar.
   · Para quién (12/12/2026): «Todo el grupo» o «Algunos alumnos»,
     marcados en un desplegable con los alumnos de la asignatura y
     el grupo elegidos. Tabla avisos_para (supabase/17-avisos-
     alumnos.sql): cada alumno solo ve los post-its que le tocan.
   · Tablas en supabase/06-avisos.sql. Nombres de alumnos: solo los
     ve el profesor (RLS) y se pintan con textContent.
   ============================================================ */

(function () {
  'use strict';
  const $ = (id) => document.getElementById(id);
  const campus = window.campus;
  const postits = window.campusAvisos;

  function el(tag, clase, texto) {
    const n = document.createElement(tag);
    if (clase) n.className = clase;
    if (texto !== undefined && texto !== null) n.textContent = texto;
    return n;
  }
  function avisar(t, tipo) { $('mensaje').textContent = t; $('mensaje').dataset.tipo = tipo || ''; }
  function iso(d) { return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); }
  const HOY = iso(new Date());

  const yo = campus && campus.activo ? campus.sesion() : null;
  if (!campus || !campus.activo) { avisar('El campus no está configurado.', 'error'); return; }
  if (!yo) { avisar('Tienes que entrar primero.', 'error'); return; }
  if (yo.rol !== 'profesor') { avisar('Esta página es solo para el profesor.', 'error'); return; }

  let sb = null;
  let datos = { asignaturas: [], grupos: [], alumnos: [], matriculas: [] };
  const nombreAsig = {}, nombreGrupo = {};

  /* ---------- Formulario ---------- */
  function tipo() { return document.querySelector('input[name="tipo"]:checked').value; }
  function algunos() { return document.querySelector('input[name="para"]:checked').value === 'algunos'; }
  const marcados = new Set();   // correos marcados en «Algunos alumnos»
  let hayTablaPara = true;      // false si falta ejecutar 17-avisos-alumnos.sql

  /* Alumnos que puede elegir: los de la asignatura y el grupo del formulario. */
  function candidatos() {
    return destinatarios({ asignatura_id: $('asignatura').value || null, grupo_id: $('grupo').value || null })
      .slice().sort((x, y) => (x.grupo_id || '').localeCompare(y.grupo_id || '') || x.nombre.localeCompare(y.nombre, 'es'));
  }
  function pintarAlumnos() {
    $('alumnos-caja').hidden = !algunos();
    const lista = candidatos();
    const validos = new Set(lista.map(a => a.correo));
    [...marcados].forEach(c => { if (!validos.has(c)) marcados.delete(c); });
    const caja = $('alumnos-lista');
    caja.textContent = '';
    if (!lista.length) caja.appendChild(el('p', '', 'No hay alumnos en esa asignatura y grupo.'));
    let grupo = null;
    const varios = !$('grupo').value;
    lista.forEach(al => {
      if (varios && al.grupo_id !== grupo) { grupo = al.grupo_id; caja.appendChild(el('h3', '', nombreGrupo[grupo] || grupo || 'Sin grupo')); }
      const l = el('label');
      const c = el('input');
      c.type = 'checkbox';
      c.value = al.correo;
      c.checked = marcados.has(al.correo);
      c.addEventListener('change', () => { if (c.checked) marcados.add(al.correo); else marcados.delete(al.correo); resumenAlumnos(); });
      l.append(c, el('span', '', al.nombre));
      caja.appendChild(l);
    });
    resumenAlumnos();
  }
  function resumenAlumnos() {
    const n = marcados.size;
    $('alumnos-resumen').textContent = n ? (n === 1 ? '1 alumno marcado' : n + ' alumnos marcados') : 'Elige los alumnos';
  }
  document.querySelectorAll('input[name="para"]').forEach(r => r.addEventListener('change', pintarAlumnos));
  $('asignatura').addEventListener('change', pintarAlumnos);
  $('grupo').addEventListener('change', pintarAlumnos);

  function leerForm() {
    return {
      id: 'prueba',
      tipo: tipo(),
      asignatura_id: $('asignatura').value || null,
      grupo_id: $('grupo').value || null,
      dia: $('dia').value || HOY,
      desde: $('desde').value || HOY,
      titulo: $('titulo').value.trim() || ($('titulo').placeholder),
      texto: $('texto').value.trim(),
      personal: algunos()
    };
  }
  function previa() {
    const ex = tipo() === 'examen';
    $('etq-dia').textContent = ex ? 'Día del examen' : 'Día';
    $('etq-titulo').textContent = ex ? 'Qué entra' : 'Qué pasa';
    $('titulo').placeholder = ex ? 'Unidad 4: dispositivos de red' : 'Mañana no hay clase';
    $('vista-previa').textContent = '';
    $('vista-previa').appendChild(postits.mini(leerForm()));
  }
  $('form-aviso').addEventListener('input', previa);
  $('form-aviso').addEventListener('change', previa);
  $('probar').addEventListener('click', () => postits.probar(leerForm()));

  $('form-aviso').addEventListener('submit', async (e) => {
    e.preventDefault();
    const a = leerForm();
    if (!$('titulo').value.trim()) { avisar(a.tipo === 'examen' ? 'Falta qué entra.' : 'Falta qué pasa.', 'error'); $('titulo').focus(); return; }
    if (!$('dia').value) { avisar('Falta el día.', 'error'); $('dia').focus(); return; }
    if (a.dia < HOY) { avisar('Ese día ya ha pasado.', 'error'); $('dia').focus(); return; }
    if (a.desde > a.dia) { avisar('«Sale a partir del» no puede ser después del día.', 'error'); $('desde').focus(); return; }
    if (a.personal && !hayTablaPara) { avisar('Para elegir alumnos, falta ejecutar supabase/17-avisos-alumnos.sql en Supabase.', 'error'); return; }
    if (a.personal && !marcados.size) { avisar('Marca al menos un alumno.', 'error'); $('alumnos-caja').open = true; return; }
    $('publicar').disabled = true;
    try {
      delete a.id;
      if (!a.personal) delete a.personal;   // así funciona aunque no se haya ejecutado el 17
      const r = await sb.from('avisos').insert(a).select('id').single();
      if (r.error) throw r.error;
      if (a.personal) {
        /* Mientras no hay filas en avisos_para, nadie lo ve: es seguro hacerlo en dos pasos. */
        const p = await sb.from('avisos_para').insert([...marcados].map(correo => ({ aviso_id: r.data.id, correo })));
        if (p.error) { await sb.from('avisos').delete().eq('id', r.data.id); throw p.error; }
      }
      $('titulo').value = ''; $('texto').value = '';
      marcados.clear();
      document.querySelector('input[name="para"][value="todos"]').checked = true;
      pintarAlumnos();
      previa();
      avisar('Aviso publicado.', 'ok');
      abierto = null; buzon = 'proximos';
      await pintarLista();
    } catch (err) {
      avisar('No se ha podido publicar: ' + (err.message || err), 'error');
    } finally {
      $('publicar').disabled = false;
    }
  });

  /* ---------- Para quién es ---------- */
  function destinatarios(a) {
    if (a.personal && a.id !== undefined && paraDe[a.id]) return datos.alumnos.filter(al => paraDe[a.id].has(al.correo));
    return datos.alumnos.filter(al =>
      (!a.grupo_id || al.grupo_id === a.grupo_id) &&
      (!a.asignatura_id || datos.matriculas.some(m => m.correo === al.correo && m.asignatura_id === a.asignatura_id))
    );
  }

  /* ---------- Ventana estilo Mail (04/12/2026, css/ventana-mac.css) ----------
     Buzones a la izquierda (próximos, ya pasados y por asignatura),
     la lista en medio y, a la derecha, el aviso abierto con
     «Visto por N de M» y quién lo ha visto, o el formulario. */
  const COLOR = { instalaciones: 'mac-c-instalaciones', operaciones: 'mac-c-operaciones', proyecto: 'mac-c-proyecto' };
  let todos = [], vistos = {}, paraDe = {}, buzon = 'proximos', abierto = null;

  async function pintarLista() {
    const [av, vi, pa] = await Promise.all([
      sb.from('avisos').select('*').order('dia'),
      sb.from('avisos_vistos').select('aviso_id, correo'),
      sb.from('avisos_para').select('aviso_id, correo')
    ]);
    if (av.error) throw av.error;
    if (vi.error) throw vi.error;
    hayTablaPara = !pa.error;
    paraDe = {};
    (pa.data || []).forEach(p => { (paraDe[p.aviso_id] = paraDe[p.aviso_id] || new Set()).add(p.correo); });
    vistos = {};
    vi.data.forEach(v => { (vistos[v.aviso_id] = vistos[v.aviso_id] || new Set()).add(v.correo); });
    todos = av.data;
    if (abierto !== null && abierto !== 'nuevo' && !todos.some(a => a.id === abierto)) abierto = null;
    pintarBuzones();
    pintarMensajes();
  }

  function deBuzon(nombre) {
    if (nombre === 'proximos') return todos.filter(a => a.dia >= HOY);
    if (nombre === 'pasados') return todos.filter(a => a.dia < HOY).reverse();
    const id = nombre.slice(5);
    return todos.filter(a => a.dia >= HOY && (a.asignatura_id === id || !a.asignatura_id));
  }
  function pintarBuzones() {
    const caja = $('buzones');
    caja.textContent = '';
    const boton = (nombre, icono, texto, clase) => {
      const b = el('button', 'mac-item' + (clase ? ' ' + clase : ''));
      b.type = 'button';
      b.dataset.buzon = nombre;
      if (icono) b.appendChild(el('span', '', icono)); else b.appendChild(el('span', 'mac-punto'));
      b.append(el('span', '', texto), el('span', 'mac-item__n', String(deBuzon(nombre).length)));
      if (nombre === buzon) b.setAttribute('aria-current', 'true');
      b.addEventListener('click', () => { buzon = nombre; abierto = null; pintarBuzones(); pintarMensajes(); });
      caja.appendChild(b);
    };
    boton('proximos', '📥', 'Próximos');
    boton('pasados', '🗂', 'Ya pasados');
    caja.appendChild(el('p', 'mac-seccion', 'Asignaturas'));
    datos.asignaturas.forEach(a => boton('asig:' + a.id, '', nombreAsig[a.id], COLOR[a.id]));
  }
  function tituloBuzon() {
    if (buzon === 'proximos') return 'Próximos';
    if (buzon === 'pasados') return 'Ya pasados';
    return nombreAsig[buzon.slice(5)] || '';
  }
  function fechaCorta(iso) { return new Date(iso + 'T12:00').toLocaleDateString('es-ES', { weekday: 'short', day: 'numeric', month: 'short' }); }
  function contar(a) {
    const quien = destinatarios(a);
    const vis = vistos[a.id] || new Set();
    return { quien, vis, n: quien.filter(al => vis.has(al.correo)).length };
  }
  function paraQuien(a) {
    if (a.personal) {
      const n = destinatarios(a).map(al => String(al.nombre).split(/\s+/)[0]);
      return (a.asignatura_id ? (nombreAsig[a.asignatura_id] || a.asignatura_id) + ' · ' : '') +
        'Solo para ' + (n.length > 3 ? n.slice(0, 3).join(', ') + ' y ' + (n.length - 3) + ' más' : n.join(', ') || 'nadie');
    }
    return [a.asignatura_id ? (nombreAsig[a.asignatura_id] || a.asignatura_id) : 'Todas las asignaturas',
      a.grupo_id ? (nombreGrupo[a.grupo_id] || a.grupo_id) : 'todos los grupos'].join(' · ');
  }

  function pintarMensajes() {
    $('titulo-lista').textContent = tituloBuzon();
    const ul = $('lista');
    ul.textContent = '';
    const lista = deBuzon(buzon);
    if (!lista.length) ul.appendChild(el('li', 'mac-msj__vacio', buzon === 'pasados' ? 'Ningún aviso ha pasado todavía.' : 'No hay avisos pendientes.'));
    if (abierto === null) abierto = lista.length ? lista[0].id : 'nuevo';
    lista.forEach(a => {
      const li = el('li');
      const b = el('button', 'mac-msj' + (a.tipo === 'examen' ? ' mac-msj--examen' : '') + ' ' + (COLOR[a.asignatura_id] || ''));
      b.type = 'button';
      if (a.id === abierto) b.setAttribute('aria-current', 'true');
      const c = contar(a);
      b.append(
        el('span', 'mac-msj__t', (a.tipo === 'examen' ? 'Examen: ' : '') + a.titulo),
        el('span', 'mac-msj__dia', fechaCorta(a.dia)),
        el('span', 'mac-msj__pre', a.texto || paraQuien(a)),
        el('span', 'mac-msj__meta', paraQuien(a) + ' · Visto por ' + c.n + ' de ' + c.quien.length)
      );
      b.addEventListener('click', () => { abierto = a.id; pintarMensajes(); });
      li.appendChild(b);
      ul.appendChild(li);
    });
    pintarAbierto();
  }

  function pintarAbierto() {
    const nuevo = abierto === 'nuevo';
    $('panel-nuevo').hidden = !nuevo;
    $('leer').hidden = nuevo;
    $('nuevo').setAttribute('aria-pressed', String(nuevo));
    if (nuevo) return;
    const a = todos.find(x => x.id === abierto);
    const caja = $('leer');
    caja.textContent = '';
    if (!a) return;
    caja.className = 'mac-leer ' + (COLOR[a.asignatura_id] || '');
    caja.appendChild(el('p', 'mac-leer__cab', paraQuien(a)));
    caja.appendChild(el('h2', '', (a.tipo === 'examen' ? 'Examen: ' : '') + a.titulo));
    let meta = (a.tipo === 'examen' ? 'Examen el ' : 'Día: ') + new Date(a.dia + 'T12:00').toLocaleDateString('es-ES', { weekday: 'long', day: 'numeric', month: 'long' });
    if (a.desde > HOY) meta += ' · sale a partir del ' + new Date(a.desde + 'T12:00').toLocaleDateString('es-ES');
    meta += a.dia < HOY ? ' · ya ha pasado' : ' · se quita solo al pasar ese día';
    caja.appendChild(el('p', 'mac-leer__meta', meta));
    caja.appendChild(postits.mini(a));

    const c = contar(a);
    const v = el('div', 'mac-visto');
    v.appendChild(el('p', 'mac-visto__t', 'Visto por ' + c.n + ' de ' + c.quien.length));
    const barra = el('div', 'mac-visto__barra');
    const i = el('i');
    i.style.width = (c.quien.length ? Math.round(100 * c.n / c.quien.length) : 0) + '%';
    barra.appendChild(i);
    v.appendChild(barra);
    const chips = el('ul', 'mac-chips');
    c.quien.slice().sort((x, y) => (c.vis.has(y.correo) - c.vis.has(x.correo)) || x.nombre.localeCompare(y.nombre, 'es')).forEach(al => {
      const visto = c.vis.has(al.correo);
      chips.appendChild(el('li', visto ? 'si' : '', (visto ? '✓ ' : '') + String(al.nombre).split(/\s+/)[0] + (visto ? '' : ' · sin ver')));
    });
    v.appendChild(chips);
    caja.appendChild(v);

    const acc = el('div', 'mac-acciones');
    const ver = el('button', 'mac-boton mac-boton--suave', 'Ver grande');
    ver.type = 'button';
    ver.addEventListener('click', () => postits.probar(a));
    const borrar = el('button', 'mac-boton borrar', 'Borrar');
    borrar.type = 'button';
    borrar.addEventListener('click', async () => {
      if (borrar.dataset.seguro !== '1') {
        borrar.dataset.seguro = '1';
        borrar.textContent = '¿Seguro? Pulsa otra vez';
        setTimeout(() => { borrar.dataset.seguro = ''; borrar.textContent = 'Borrar'; }, 4000);
        return;
      }
      borrar.disabled = true;
      const r = await sb.from('avisos').delete().eq('id', a.id);
      if (r.error) { borrar.disabled = false; avisar('No se ha podido borrar: ' + r.error.message, 'error'); return; }
      avisar('Aviso borrado.', 'ok');
      abierto = null;
      pintarLista().catch(() => {});
    });
    acc.append(ver, borrar);
    caja.appendChild(acc);
  }
  $('nuevo').addEventListener('click', () => { abierto = 'nuevo'; pintarMensajes(); $('titulo').focus(); });

  /* ---------- Arranque ---------- */
  (async function () {
    sb = await campus.cliente();
    const [as, gr, li, ma] = await Promise.all([
      sb.from('asignaturas').select('id, nombre').order('id'),
      sb.from('grupos').select('id, nombre').order('id'),
      sb.from('lista_clase').select('correo, nombre, rol, grupo_id'),
      sb.from('matriculas').select('correo, asignatura_id')
    ]);
    [as, gr, li, ma].forEach(r => { if (r.error) throw r.error; });
    datos = { asignaturas: as.data, grupos: gr.data, alumnos: li.data.filter(x => x.rol === 'alumno'), matriculas: ma.data };
    const CORTOS = { operaciones: 'Operaciones', instalaciones: 'Instalaciones', proyecto: 'Proyecto' };
    as.data.forEach(a => { nombreAsig[a.id] = CORTOS[a.id] || a.nombre; $('asignatura').appendChild(Object.assign(el('option', '', nombreAsig[a.id]), { value: a.id })); });
    gr.data.forEach(g => { nombreGrupo[g.id] = g.nombre; $('grupo').appendChild(Object.assign(el('option', '', g.nombre), { value: g.id })); });
    $('desde').value = HOY;
    previa();
    pintarAlumnos();
    await pintarLista();
    $('contenido').hidden = false;
    avisar('');
  })().catch(err => {
    console.warn('[campus avisos]', err);
    const t = String(err && err.message || err);
    avisar(/avisos|relation|does not exist|schema cache/i.test(t)
      ? 'Falta ejecutar supabase/06-avisos.sql en Supabase.'
      : 'No se han podido cargar los datos: ' + t, 'error');
  });
})();
