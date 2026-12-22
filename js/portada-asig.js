/* ============================================================
   Portada de cada asignatura (index.html?a=…), rama campus
   ============================================================
   19/12/2026, Carles eligió la maqueta D: «ventana Finder».
     · Cabecera de siempre (dibujo del cuaderno, nombre, grupo).
     · Ventana con la lista de unidades (columnas: nombre, entregadas,
       estado, fechas del grupo) y, a la derecha, un inspector: anillo
       «N / M entregadas hasta hoy» (sin %, guia-web §12), lo que le
       falta y la clase que toca.
     · Avisos de la asignatura en una tira de corcho (si hay campus).
   La lista de unidades de siempre (#indice-portada) solo sale si el
   menú de la izquierda está escondido (css/portada-asig.css).

   «Hasta hoy» (Carles, 19/12/2026): el alumno no cuenta contra todo el
   curso, sino contra las sesiones YA DADAS en su grupo, para ver qué
   le queda por entregar:
     · Dadas: las que alguien de su grupo ha entregado (campus.
       sesionesDadas(), regla del 03/12) más la de hoy en el calendario
       de su grupo (que ya corre con «▶ Hoy damos», js/ritmo.js).
     · Hecha: entregada (ob-campus-entregadas) o, si no tiene
       preguntas, abierta (ob-campus-sin-preguntas), igual que los
       círculos del menú (js/campus.js).
   Profesor: dadas según el calendario (fecha ≤ hoy, su grupo).
   Sin campus: abiertas en este navegador, contra el total.
   Lo llama arrancarPortada() de js/main.js. Todo con textContent.
   ============================================================ */

function pintarPortadaRetro(asignatura) {
  'use strict';
  const main = document.querySelector('.main-content');
  const cabecera = main && main.querySelector(':scope > .card');
  if (!cabecera) return;
  document.documentElement.dataset.portadaRetro = '';

  const cal = window.calendarioRitmo;
  const campus = window.campus;
  const yo = campus && campus.activo ? campus.sesion() : null;
  const rol = yo ? yo.rol : null;
  const hoyD = new Date();
  const HOY = hoyD.getFullYear() + '-' + String(hoyD.getMonth() + 1).padStart(2, '0') + '-' + String(hoyD.getDate()).padStart(2, '0');
  const DIAS = ['dom', 'lun', 'mar', 'mié', 'jue', 'vie', 'sáb'];
  const MESES = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];

  function el(tag, clase, texto) {
    const n = document.createElement(tag);
    if (clase) n.className = clase;
    if (texto !== undefined && texto !== null) n.textContent = texto;
    return n;
  }
  function corta(f) {
    const [a, m, d] = f.split('-').map(Number);
    return DIAS[new Date(a, m - 1, d, 12).getDay()] + ' ' + d + '/' + m;
  }
  const visitada = id => !!(window.progreso && window.progreso.estaVisitada(id));
  let entregadas = yo && campus.entregadasGuardadas ? campus.entregadasGuardadas() : new Set();
  const sinPreguntas = campus && campus.sinPreguntasGuardadas ? campus.sinPreguntasGuardadas() : new Set();
  /* Con grupos (Instalaciones): el elegido; sin elegir, el primero. */
  const grupo = cal && cal.tieneGrupos(asignatura.id)
    ? cal.grupoElegido(asignatura.id) || cal.datos(asignatura.id).grupos[0].id : null;
  const fecha = id => (cal && cal.datos(asignatura.id) ? cal.fechaSesion(asignatura.id, id, grupo) : null);
  const datosCal = () => (cal && cal.datos(asignatura.id)) || {};
  const titulo = id => { const d = datosCal(); return (d.sesiones && d.sesiones[id] && d.sesiones[id].titulo) || id; };
  const enlace = id => urlSesion(id) + '&a=' + encodeURIComponent(asignatura.id);

  function hecha(id) {
    if (rol === 'profesor') { const f = fecha(id); return !!(f && f <= HOY); }
    if (rol === 'alumno') return entregadas.has(id) || (sinPreguntas.has(id) && visitada(id));
    return visitada(id);
  }
  /* Qué sesiones cuentan (el denominador). null = todas. */
  let dadasBD = rol === 'alumno' && campus.dadasGuardadas ? campus.dadasGuardadas(asignatura.id) : null;
  function dada(id) {
    if (rol === 'profesor') return hecha(id);
    if (rol !== 'alumno') return true;
    const f = fecha(id);
    if (f === HOY) return true;
    /* Sin datos del servidor todavía: lo que el calendario ya ha pasado. */
    return dadasBD ? dadasBD.has(id) : !!(f && f < HOY);
  }
  const queCuenta = rol === 'profesor' ? 'dadas' : rol === 'alumno' ? 'entregadas hasta hoy' : 'abiertas';

  /* «U3 · sesión 5» a partir de los títulos. */
  function corto(u, id) {
    const nU = (u.titulo.match(/^(?:Unidades|Unidad|Bloque)\s+([\dy ]+?)(?:\.|$)/) || [])[1];
    const nS = (titulo(id).match(/Sesi[oó]n\s+(\d+[a-z]?)/i) || [])[1];
    const pre = nU ? 'U' + nU.replace(/\s+/g, '') : u.titulo;
    return nS ? pre + ' · sesión ' + nS : pre + ' · ' + titulo(id);
  }
  /* «U3 S5 · Aparatos de medida» para la lista de lo que falta. */
  function etiqueta(u, id) {
    const nU = u && (u.titulo.match(/^(?:Unidades|Unidad|Bloque)\s+([\dy ]+?)(?:\.|$)/) || [])[1];
    const nS = (titulo(id).match(/Sesi[oó]n\s+(\d+[a-z]?)/i) || [])[1];
    const t = titulo(id).replace(/^Sesi[oó]n\s+\d+[a-z]?\s*[—–:.-]\s*/i, '');
    return (nU ? 'U' + nU.replace(/\s+/g, '') + (nS ? ' S' + nS : '') + ' · ' : '') + t;
  }
  function meses(ids) {
    const fs = ids.map(fecha).filter(Boolean).sort();
    if (!fs.length) return '';
    const a = MESES[Number(fs[0].slice(5, 7)) - 1], b = MESES[Number(fs[fs.length - 1].slice(5, 7)) - 1];
    return a === b ? a : a + '–' + b;
  }

  /* La lista de «Continuar» de siempre sobra: va en el inspector. */
  const viejo = main.querySelector('.continuar-asig');
  if (viejo) viejo.remove();
  const desc = document.getElementById('portada-descripcion');
  if (desc) desc.textContent = rol === 'alumno'
    ? 'Aquí ves qué llevas entregado de lo que ya hemos dado y qué te falta.'
    : 'Elige una unidad de la lista o una sesión en el menú.';

  /* Dibujo del cuaderno en lugar del icono. */
  const ic = cabecera.querySelector('.card__icono-asig');
  const dib = el('img', 'pa-dibujo');
  dib.src = 'img/cuaderno-' + asignatura.id + '.webp'; dib.alt = ''; dib.decoding = 'async';
  dib.addEventListener('error', () => { dib.remove(); if (ic) ic.hidden = false; });
  if (ic) { ic.hidden = true; ic.after(dib); } else cabecera.prepend(dib);

  /* Anillo N / M (SVG, sin %). */
  function anillo(n, m, pie) {
    const caja = el('div', 'pa-anillo');
    caja.setAttribute('role', 'img');
    const r = 52, L = 2 * Math.PI * r, f = m ? Math.min(1, n / m) : 0;
    caja.innerHTML = '<svg viewBox="0 0 124 124" aria-hidden="true"><circle class="fondo" cx="62" cy="62" r="' + r + '"/>' +
      (f > 0 ? '<circle class="valor" cx="62" cy="62" r="' + r + '" stroke-dasharray="' + (L * f).toFixed(1) + ' ' + L.toFixed(1) + '"/>' : '') + '</svg>';
    const t = el('span', 'pa-anillo__t');
    t.appendChild(el('b', '', n + ' / ' + m));
    if (pie) t.appendChild(el('small', '', pie));
    caja.appendChild(t);
    caja.setAttribute('aria-label', n + ' de ' + m + ' sesiones ' + queCuenta);
    return caja;
  }

  /* Ventana Finder: barra, lista e inspector */
  const ven = el('section', 'pa-ven');
  ven.setAttribute('aria-labelledby', 'pa-ven-t');
  const barra = el('div', 'pa-ven__barra');
  const sem = el('span', 'pa-ven__semaforo'); sem.setAttribute('aria-hidden', 'true');
  sem.append(el('i'), el('i'), el('i'));
  const vt = el('h2', 'pa-ven__t', rol === 'profesor' ? 'Unidades' : 'Tus unidades'); vt.id = 'pa-ven-t';
  const vInfo = el('span', 'pa-ven__info');
  barra.append(sem, vt, vInfo);
  const cuerpo = el('div', 'pa-ven__cuerpo');
  const lista = el('div', 'pa-lista');
  const insp = el('aside', 'pa-insp');
  insp.setAttribute('aria-label', rol === 'alumno' ? 'Lo que llevas y lo que te falta' : 'Resumen');
  cuerpo.append(lista, insp);
  ven.append(barra, cuerpo);

  const corcho = el('section', 'pa-corcho');
  corcho.setAttribute('aria-label', 'Avisos de la asignatura');
  corcho.hidden = true;
  const ancla = document.getElementById('avisos-mini') || document.getElementById('indice-portada');
  ancla.before(ven, corcho);

  /* Herramientas (debajo del inspector) */
  const herr = [['📅', 'Calendario', 'calendario.html?a=' + encodeURIComponent(asignatura.id)]];
  if (rol === 'alumno') herr.push(['🏅', 'Mis notas', 'panel.html?v=v-notas'], ['📝', 'Entregas', 'panel.html?v=v-entregas'], ['🖥️', 'Escritorio', 'panel.html']);
  else if (rol === 'profesor') herr.push(['✅', 'Poner notas', 'revisar.html'], ['📒', 'Cuaderno', 'cuaderno.html'], ['📣', 'Avisos', 'avisos.html']);
  else herr.push(['🔑', 'Entrar al campus', 'entrar.html']);
  function herramientas() {
    const caja = el('nav', 'pa-herr');
    caja.setAttribute('aria-label', 'Herramientas');
    herr.forEach(([i, t, h]) => {
      const a = el('a', 'pa-herr__b'); a.href = h;
      const s = el('span', 'pa-herr__ic', i); s.setAttribute('aria-hidden', 'true');
      a.append(s, el('span', '', t));
      caja.appendChild(a);
    });
    return caja;
  }

  let curso = null;
  function pintar() {
    if (!curso) return;
    const unidades = (curso.unidades || []).filter(u => (u.sesiones || []).length);
    const orden = unidades.flatMap(u => u.sesiones);
    const cuentan = orden.filter(dada);
    const hechas = cuentan.filter(hecha);
    const faltan = rol === 'alumno' ? cuentan.filter(id => !hecha(id)) : [];
    /* Por dónde vamos: la última dada según el orden del curso. */
    const ultimaDada = rol === 'anon' || !rol ? null : [...orden].reverse().find(dada);
    const uVamos = ultimaDada ? unidades.find(u => u.sesiones.includes(ultimaDada)) : null;

    vInfo.textContent = rol === 'alumno' && uVamos ? 'Vamos por ' + corto(uVamos, ultimaDada) + (grupo ? ' (' + grupo + ')' : '')
      : rol === 'profesor' && uVamos ? 'Dada hasta ' + corto(uVamos, ultimaDada) + (grupo ? ' (' + grupo + ')' : '') : '';

    /* Lista de unidades */
    lista.textContent = '';
    const tabla = el('table', 'pa-tabla');
    const cab = el('tr');
    [['Nombre', ''], [rol === 'profesor' ? 'Dadas' : rol === 'alumno' ? 'Entregadas' : 'Abiertas', ''], ['Estado', ''], ['Fechas' + (grupo ? ' (' + grupo + ')' : ''), 'pa-tabla__fechas']].forEach(([t, c]) => {
      const th = el('th', c, t); th.scope = 'col'; cab.appendChild(th);
    });
    const thead = el('thead'); thead.appendChild(cab);
    const tbody = el('tbody');
    unidades.forEach(u => {
      const ds = u.sesiones.filter(dada), n = ds.filter(hecha).length, f = ds.length - n;
      const total = u.sesiones.length;
      const esVamos = u === uVamos;
      let est, tipo;
      if (rol === 'profesor') {
        if (n === total) { est = 'Dada'; tipo = 'ok'; } else if (n) { est = 'En curso'; tipo = 'curso'; } else { est = 'Por dar'; tipo = 'nada'; }
      } else if (rol === 'alumno') {
        if (!ds.length) { est = 'Aún no'; tipo = 'nada'; }
        else if (f) { est = f === 1 ? 'Te falta 1' : 'Te faltan ' + f; tipo = 'falta'; }
        else if (ds.length < total) { est = 'En curso, al día'; tipo = 'curso'; }
        else { est = 'Al día'; tipo = 'ok'; }
      } else {
        if (n === total) { est = 'Vista'; tipo = 'ok'; } else if (n) { est = 'Empezada'; tipo = 'curso'; } else { est = 'Sin abrir'; tipo = 'nada'; }
      }
      const tr = el('tr', 'pa-fila pa-fila--' + tipo + (esVamos ? ' pa-fila--vamos' : ''));
      const td1 = el('td', 'pa-tabla__nombre');
      const a = el('a', '');
      a.href = enlace(u.sesiones.find(id => dada(id) && !hecha(id)) || u.sesiones.find(id => !hecha(id)) || u.sesiones[0]);
      const carp = el('span', 'pa-carpeta'); carp.setAttribute('aria-hidden', 'true');
      a.append(carp, el('span', '', u.titulo.replace(/\.\s+/, ' · ')));
      td1.appendChild(a);
      const td2 = el('td', 'pa-tabla__n');
      if (rol === 'alumno' && !ds.length) td2.textContent = '—';
      else if (rol === 'alumno') {
        td2.textContent = n + ' / ' + ds.length;
        if (ds.length < total) td2.appendChild(el('span', 'pa-tabla__de', ' (de ' + total + ')'));
      } else td2.textContent = n + ' / ' + total;
      const td3 = el('td', 'pa-tabla__estado');
      const pe = el('span', 'pa-estado pa-estado--' + tipo);
      pe.append(el('i', '', ''), document.createTextNode(est));
      td3.appendChild(pe);
      const td4 = el('td', 'pa-tabla__fechas', meses(u.sesiones));
      tr.append(td1, td2, td3, td4);
      tbody.appendChild(tr);
    });
    tabla.append(thead, tbody);
    lista.appendChild(tabla);

    /* Inspector */
    insp.textContent = '';
    const res = el('div', 'pa-insp__res');
    res.appendChild(anillo(hechas.length, cuentan.length, ''));
    const rt = el('div', '');
    rt.appendChild(el('p', 'pa-insp__t', rol === 'profesor' ? 'Sesiones dadas' : rol === 'alumno' ? 'Entregadas hasta hoy' : 'Sesiones abiertas'));
    if (rol === 'alumno') rt.appendChild(el('p', 'pa-insp__dim', 'Solo cuentan las sesiones que ya hemos dado' + (uVamos ? ': vamos por ' + corto(uVamos, ultimaDada) + '.' : '.')));
    else if (rol === 'profesor') rt.appendChild(el('p', 'pa-insp__dim', 'Según el calendario' + (grupo ? ' de ' + grupo : '') + ' (con «▶ Hoy damos»).'));
    else rt.appendChild(el('p', 'pa-insp__dim', 'En este navegador. Entra al campus para ver lo entregado.'));
    res.appendChild(rt);
    insp.appendChild(res);

    if (rol === 'alumno') {
      const h = el('h3', 'pa-insp__h', faltan.length ? (faltan.length === 1 ? 'Te falta 1' : 'Te faltan ' + faltan.length) : 'Lo llevas al día ✓');
      h.classList.toggle('pa-insp__h--ok', !faltan.length);
      insp.appendChild(h);
      if (faltan.length) {
        const ul = el('ul', 'pa-faltan');
        faltan.forEach(id => {
          const hoy = fecha(id) === HOY;
          const li = el('li', 'pa-faltan__i pa-faltan__i--' + (hoy ? 'hoy' : 'falta'));
          const a = el('a', ''); a.href = enlace(id);
          const u = unidades.find(x => x.sesiones.includes(id));
          a.append(el('span', 'pa-faltan__c'), el('span', 'pa-faltan__t', etiqueta(u, id)), el('span', 'pa-faltan__e', hoy ? 'hoy' : 'te falta'));
          li.appendChild(a);
          ul.appendChild(li);
        });
        insp.appendChild(ul);
      }
    }

    /* La clase que toca: hoy o la próxima de su grupo. Sin campus, la
       última que abrió. */
    const hoyId = orden.find(id => fecha(id) === HOY);
    const prox = orden.filter(id => fecha(id) && fecha(id) > HOY).sort((x, y) => fecha(x).localeCompare(fecha(y)))[0];
    const ultima = typeof leerUltimaSesion === 'function' ? leerUltimaSesion(asignatura.id) : null;
    let foco = null, etq = '', boton = 'Empezar';
    if (rol) {
      foco = hoyId || prox || null;
      etq = hoyId ? 'Hoy toca' : prox ? 'Próxima clase, ' + corta(fecha(prox)) : '';
      boton = rol === 'profesor' ? 'Abrir la sesión' : hoyId ? 'Empezar' : 'Echar un vistazo';
    } else if (ultima && orden.includes(ultima.id)) {
      foco = ultima.id; etq = 'Última sesión que abriste'; boton = 'Continuar';
    } else {
      foco = orden.find(id => !hecha(id)) || orden[0]; etq = 'Empieza por aquí';
    }
    if (foco) {
      const toca = el('div', 'pa-toca');
      toca.appendChild(el('p', 'pa-insp__dim', etq + (grupo && rol ? ' (' + grupo + ')' : '')));
      toca.appendChild(el('p', 'pa-toca__t', titulo(foco)));
      const b = el('a', 'pa-boton', boton); b.href = enlace(foco);
      toca.appendChild(b);
      insp.appendChild(toca);
    }
    insp.appendChild(herramientas());
  }

  cargarCurso(asignatura).then(c => { curso = c; pintar(); }).catch(err => console.warn('[portada]', err));
  /* Lo del servidor: sesiones dadas en su grupo y sus entregas. */
  if (rol === 'alumno' && campus.sesionesDadas) {
    Promise.all([
      campus.sesionesDadas(asignatura.id),
      campus.cliente().then(sb => sb.from('entregas').select('sesion_id').eq('correo', yo.correo))
    ]).then(([s, e]) => {
      dadasBD = s;
      if (e && !e.error) entregadas = new Set(e.data.map(x => x.sesion_id));
      pintar();
    }).catch(() => {});
  }

  /* Avisos de la asignatura (campus) */
  if (yo && campus.cliente) {
    campus.cliente()
      .then(sb => sb.from('avisos').select('tipo, asignatura_id, titulo, dia, desde').gte('dia', HOY).order('dia'))
      .then(r => {
        if (!r || r.error) return;
        const vivos = r.data.filter(a => (!a.asignatura_id || a.asignatura_id === asignatura.id) && (!a.desde || a.desde <= HOY)).slice(0, 4);
        if (!vivos.length) return;
        corcho.appendChild(el('h2', 'pa-corcho__t', 'Avisos de la asignatura'));
        const p = el('p', 'pa-corcho__texto');
        vivos.forEach((a, i) => {
          if (i) p.appendChild(document.createTextNode(' · '));
          p.appendChild(el('span', a.tipo === 'examen' ? 'pa-corcho__examen' : '', (a.tipo === 'examen' ? 'Examen' : a.titulo) + ' (' + (a.dia === HOY ? 'hoy' : corta(a.dia)) + ')'));
        });
        corcho.appendChild(p);
        corcho.hidden = false;
      })
      .catch(() => {});
  }
}
