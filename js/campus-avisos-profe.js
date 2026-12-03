/* ============================================================
   Campus — poner avisos (avisos.html, solo profesor, 03/12/2026)
   ============================================================
   · Formulario: examen o aviso, asignatura y grupo (vacío = todos),
     el día, desde cuándo sale, qué entra / qué pasa y detalles.
     Vista previa en pequeño y botón para ver el post-it grande.
   · Lista: los que vienen (con «lo han visto 7 de 9» y quién falta)
     y, plegados, los que ya han pasado. Se pueden borrar.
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
  function leerForm() {
    return {
      id: 'prueba',
      tipo: tipo(),
      asignatura_id: $('asignatura').value || null,
      grupo_id: $('grupo').value || null,
      dia: $('dia').value || HOY,
      desde: $('desde').value || HOY,
      titulo: $('titulo').value.trim() || ($('titulo').placeholder),
      texto: $('texto').value.trim()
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
    $('publicar').disabled = true;
    try {
      delete a.id;
      const r = await sb.from('avisos').insert(a);
      if (r.error) throw r.error;
      $('titulo').value = ''; $('texto').value = '';
      previa();
      avisar('Aviso publicado.', 'ok');
      await pintarLista();
    } catch (err) {
      avisar('No se ha podido publicar: ' + (err.message || err), 'error');
    } finally {
      $('publicar').disabled = false;
    }
  });

  /* ---------- Para quién es ---------- */
  function destinatarios(a) {
    return datos.alumnos.filter(al =>
      (!a.grupo_id || al.grupo_id === a.grupo_id) &&
      (!a.asignatura_id || datos.matriculas.some(m => m.correo === al.correo && m.asignatura_id === a.asignatura_id))
    );
  }

  /* ---------- Lista ---------- */
  async function pintarLista() {
    const [av, vi] = await Promise.all([
      sb.from('avisos').select('*').order('dia'),
      sb.from('avisos_vistos').select('aviso_id, correo')
    ]);
    if (av.error) throw av.error;
    if (vi.error) throw vi.error;
    const vistos = {};
    vi.data.forEach(v => { (vistos[v.aviso_id] = vistos[v.aviso_id] || new Set()).add(v.correo); });

    const futuros = av.data.filter(a => a.dia >= HOY);
    const pasados = av.data.filter(a => a.dia < HOY).reverse();
    $('lista').textContent = '';
    $('lista-pasados').textContent = '';
    if (!futuros.length) $('lista').appendChild(el('li', 'campus-avisos__visto', 'No hay avisos pendientes.'));
    futuros.forEach(a => $('lista').appendChild(item(a, vistos[a.id] || new Set())));
    pasados.forEach(a => $('lista-pasados').appendChild(item(a, vistos[a.id] || new Set())));
    $('pasados').hidden = !pasados.length;
  }

  function item(a, vistos) {
    const li = el('li', 'campus-avisos__item');
    li.appendChild(postits.mini(a));
    const para = [a.asignatura_id ? (nombreAsig[a.asignatura_id] || a.asignatura_id) : 'Todas las asignaturas',
      a.grupo_id ? (nombreGrupo[a.grupo_id] || a.grupo_id) : 'todos los grupos'];
    if (a.desde > HOY) para.push('sale a partir del ' + new Date(a.desde + 'T12:00').toLocaleDateString('es-ES'));
    li.appendChild(el('p', 'campus-avisos__visto', 'Para: ' + para.join(' · ')));
    const quien = destinatarios(a);
    const faltan = quien.filter(al => !vistos.has(al.correo));
    let txt = 'Lo han visto ' + (quien.length - faltan.length) + ' de ' + quien.length + '.';
    if (faltan.length && faltan.length < quien.length) txt += ' Falta: ' + faltan.map(f => String(f.nombre).split(/\s+/)[0]).join(', ') + '.';
    li.appendChild(el('p', 'campus-avisos__visto', txt));

    const acc = el('div', 'campus-avisos__acciones');
    const ver = el('button', '', 'Ver grande');
    ver.type = 'button';
    ver.addEventListener('click', () => postits.probar(a));
    const borrar = el('button', 'borrar', 'Borrar');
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
      pintarLista().catch(() => {});
    });
    acc.append(ver, borrar);
    li.appendChild(acc);
    return li;
  }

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
