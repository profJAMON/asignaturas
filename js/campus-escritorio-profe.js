/* ============================================================
   Campus — el escritorio del profesor (panel.html, 03/12/2026)
   ============================================================
   «Modo profesor» del mismo escritorio que ve el alumno:
     · Carpetas de las asignaturas con un anillo «corregidas de las
       entregadas» (entregas con nota puesta / entregas).
     · «Actividad de clase»: entregas sin corregir, notas puestas sin
       enviar y quién ha visto el próximo aviso. No hay «conectados»:
       el campus no lo apunta (decidido con Carles, 03/12/2026).
     · Dock: Poner notas (revisar.html, con el globo de sin corregir),
       Cuaderno, Avisos, Imágenes y Fondo (ventana para elegir el fondo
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
  function carpetas(cuentas) {
    const nav = $('carpetas-profe');
    nav.textContent = '';
    ASIGNATURAS.forEach(a => {
      const x = el('a', 'esc-carpeta panel-asig--' + (CLASE_ASIG[a.id] || 'op'));
      x.href = urlPortadaAsignatura(a);
      const ic = el('span', 'esc-carpeta__ic');
      ic.setAttribute('aria-hidden', 'true');
      if (typeof iconoDeAsignatura === 'function') ic.innerHTML = iconoDeAsignatura(a.id);   // SVG propio de la web
      x.appendChild(ic);
      x.appendChild(el('span', 'esc-carpeta__t', a.corto || a.nombre));
      const c = cuentas ? cuentas[a.id] || { h: 0, d: 0 } : null;
      x.appendChild(anillo(c ? c.h : 0, c ? c.d : undefined));
      x.setAttribute('aria-label', (a.corto || a.nombre) + (c ? ': ' + c.h + ' corregidas de ' + c.d + ' entregas' : ''));
      nav.appendChild(x);
    });
  }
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
      sb.from('avisos').select('id, tipo, asignatura_id, grupo_id, titulo, dia').gte('dia', HOY).order('dia').limit(1),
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
      const alumnos = (li.data || []).filter(x => x.rol === 'alumno' &&
        (!a.grupo_id || x.grupo_id === a.grupo_id) &&
        (!a.asignatura_id || (ma.data || []).some(m => m.correo === x.correo && m.asignatura_id === a.asignatura_id)));
      const vistos = new Set((vi.data || []).filter(v => v.aviso_id === a.id && alumnos.some(x => x.correo === v.correo)).map(v => v.correo));
      caja.appendChild(cifra(vistos.size + ' de ' + alumnos.length, 'han visto «' + a.titulo + '»', 'avisos.html'));
    } else {
      caja.appendChild(cifra('0', 'avisos pendientes', 'avisos.html'));
    }
    avisar('');
  }

  /* ---------- Fondo de la entrada ---------- */
  async function fondo() {
    const sb = await campus.cliente();
    const botones = [...document.querySelectorAll('#fondos [data-fondo]')];
    const marcar = (v) => {
      botones.forEach(b => b.setAttribute('aria-checked', String(b.dataset.fondo === v)));
      document.querySelector('#v-fondo .esc-enlace').href = 'entrar.html?fondo=' + encodeURIComponent(v === 'auto' ? '' : v);
    };
    const r = await sb.from('ajustes').select('valor').eq('clave', 'fondo_entrada').maybeSingle();
    marcar(r && r.data ? r.data.valor : 'auto');
    botones.forEach(b => b.addEventListener('click', async () => {
      $('fondo-msg').textContent = 'Guardando…';
      const { error } = await sb.from('ajustes').upsert({ clave: 'fondo_entrada', valor: b.dataset.fondo });
      if (error) { $('fondo-msg').textContent = 'No se ha podido guardar. Prueba otra vez.'; return; }
      marcar(b.dataset.fondo);
      $('fondo-msg').textContent = 'Guardado: «' + b.querySelector('b').textContent + '».';
    }));
  }

  carpetas(null);
  avisar('Cargando…');
  cargar().catch(err => { console.warn('[campus escritorio]', err); avisar('No se ha podido cargar la actividad. Prueba a recargar.', 'error'); });
  fondo().catch(() => {});
})();
