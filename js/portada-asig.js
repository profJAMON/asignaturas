/* ============================================================
   Portada de cada asignatura (index.html?a=…), 08/12/2026, rama campus
   ============================================================
   Modelo de Gemini que trajo Carles: como el menú de la izquierda ya
   lleva todas las unidades y sesiones, la portada deja de ser la
   lista de unidades y pasa a ser un «panel» de la asignatura:
     · Cabecera: el dibujo del cuaderno (img/cuaderno-<asig>.webp), el
       nombre y un anillo «N / M sesiones» (sin %, guia-web §12).
     · «Sigue tu camino»: la última sesión que abrió, si la ha
       entregado y la siguiente. El profesor ve la de hoy o la próxima.
     · «Tus unidades»: hoja de cuaderno con cada unidad hecha (verde ✓),
       en curso (ámbar ●) o por empezar (○). Sin medallas ni estrellas:
       la gamificación se descartó el 18/09/2026.
     · «Herramientas»: calendario, notas, entregas… según quién entra.
     · Avisos de la asignatura en una tira de corcho (si hay campus).
   La lista de unidades de siempre (#indice-portada) solo sale si el
   menú de la izquierda está escondido (css/portada-asig.css).

   Qué cuenta como «hecha»:
     · Alumno con campus: entregada (ob-campus-entregadas) o, si no
       tiene preguntas, abierta (ob-campus-sin-preguntas), igual que
       los círculos del menú (js/campus.js).
     · Sin campus: abierta en este navegador (js/progreso.js).
     · Profesor: dada según el calendario (fecha ≤ hoy, su grupo).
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

  function el(tag, clase, texto) {
    const n = document.createElement(tag);
    if (clase) n.className = clase;
    if (texto !== undefined && texto !== null) n.textContent = texto;
    return n;
  }
  function leerJson(k, def) { try { return JSON.parse(localStorage.getItem(k) || 'null') || def; } catch (e) { return def; } }
  function corta(f) {
    const [a, m, d] = f.split('-').map(Number);
    return DIAS[new Date(a, m - 1, d, 12).getDay()] + ' ' + d + '/' + m;
  }
  const visitada = id => !!(window.progreso && window.progreso.estaVisitada(id));
  const entregadas = (() => {
    const g = leerJson('ob-campus-entregadas', {});
    return new Set(yo && g.correo === yo.correo ? g.ids || [] : []);
  })();
  const sinPreguntas = new Set(leerJson('ob-campus-sin-preguntas', []));
  /* Con grupos (Instalaciones): el elegido; sin elegir, el primero. */
  const grupo = cal && cal.tieneGrupos(asignatura.id)
    ? cal.grupoElegido(asignatura.id) || cal.datos(asignatura.id).grupos[0].id : null;
  const fecha = id => (cal && cal.datos(asignatura.id) ? cal.fechaSesion(asignatura.id, id, grupo) : null);
  const titulo = id => {
    const d = cal && cal.datos(asignatura.id);
    return (d && d.sesiones && d.sesiones[id] && d.sesiones[id].titulo) || id;
  };
  /* hecha: lo que cuenta; abierta: la ha abierto y aún no cuenta. */
  function hecha(id) {
    if (rol === 'profesor') { const f = fecha(id); return !!(f && f <= HOY); }
    if (rol === 'alumno') return entregadas.has(id) || (sinPreguntas.has(id) && visitada(id));
    return visitada(id);
  }
  const queCuenta = rol === 'profesor' ? 'dadas' : rol === 'alumno' ? 'entregadas' : 'abiertas';

  /* La lista de «Continuar» de siempre sobra: va en «Sigue tu camino». */
  const viejo = main.querySelector('.continuar-asig');
  if (viejo) viejo.remove();
  const desc = document.getElementById('portada-descripcion');
  if (desc) desc.textContent = 'Estás dentro del cuaderno de ' + (asignatura.corto || asignatura.nombre) + '. Elige una sesión en el menú para abrirla.';

  /* Dibujo del cuaderno en lugar del icono. */
  const ic = cabecera.querySelector('.card__icono-asig');
  const dib = el('img', 'pa-dibujo');
  dib.src = 'img/cuaderno-' + asignatura.id + '.webp'; dib.alt = ''; dib.decoding = 'async';
  dib.addEventListener('error', () => { dib.remove(); if (ic) ic.hidden = false; });
  if (ic) { ic.hidden = true; ic.after(dib); } else cabecera.prepend(dib);

  /* Anillo N / M (se rellena al tener el curso). */
  const anillo = el('div', 'pa-anillo');
  anillo.setAttribute('role', 'img');
  cabecera.appendChild(anillo);
  function pintarAnillo(n, m) {
    const r = 52, L = 2 * Math.PI * r, f = m ? Math.min(1, n / m) : 0;
    anillo.innerHTML = '<svg viewBox="0 0 124 124" aria-hidden="true"><circle class="fondo" cx="62" cy="62" r="' + r + '"/>' +
      (f > 0 ? '<circle class="valor" cx="62" cy="62" r="' + r + '" stroke-dasharray="' + (L * f).toFixed(1) + ' ' + L.toFixed(1) + '"/>' : '') + '</svg>';
    const t = el('span', 'pa-anillo__t');
    t.appendChild(el('b', '', n + ' / ' + m));
    t.appendChild(el('span', '', 'sesiones'));
    t.appendChild(el('small', '', queCuenta));
    anillo.appendChild(t);
    anillo.setAttribute('aria-label', n + ' de ' + m + ' sesiones ' + queCuenta);
  }

  /* Paneles */
  const zona = el('div', 'pa-zona');
  const pCamino = el('section', 'pa-panel pa-camino');
  const pUnidades = el('section', 'pa-panel pa-unidades');
  const pHerr = el('section', 'pa-panel pa-herr');
  [[pCamino, 'Sigue tu camino'], [pUnidades, rol === 'profesor' ? 'Unidades' : 'Tus unidades'], [pHerr, 'Herramientas']].forEach(([p, t], i) => {
    const h = el('h2', 'pa-panel__t', t); h.id = 'pa-t' + i;
    p.setAttribute('aria-labelledby', h.id);
    p.appendChild(h);
    zona.appendChild(p);
  });
  const corcho = el('section', 'pa-corcho');
  corcho.setAttribute('aria-label', 'Avisos de la asignatura');
  corcho.hidden = true;
  const pista = el('p', 'pa-pista', '← Elige cualquier sesión en el menú de la izquierda para ver su contenido.');
  const ancla = document.getElementById('avisos-mini') || document.getElementById('indice-portada');
  ancla.before(zona, corcho, pista);

  /* Herramientas */
  const herr = [['📅', 'Calendario del curso', 'calendario.html?a=' + encodeURIComponent(asignatura.id)]];
  if (rol === 'alumno') herr.push(['🏅', 'Mis notas', 'panel.html?v=v-notas'], ['📝', 'Entregas pendientes', 'panel.html?v=v-entregas'], ['🖥️', 'Mi escritorio', 'panel.html']);
  else if (rol === 'profesor') herr.push(['✅', 'Poner notas', 'revisar.html'], ['📒', 'Cuaderno de notas', 'cuaderno.html'], ['📣', 'Avisos', 'avisos.html']);
  else herr.push(['🔑', 'Entrar al campus', 'entrar.html']);
  const lista = el('div', 'pa-herr__lista');
  herr.forEach(([i, t, h]) => {
    const a = el('a', 'pa-herr__b'); a.href = h;
    const s = el('span', 'pa-herr__ic', i); s.setAttribute('aria-hidden', 'true');
    a.append(s, el('span', '', t));
    lista.appendChild(a);
  });
  pHerr.appendChild(lista);

  /* Con el curso: anillo, camino y unidades */
  cargarCurso(asignatura).then(curso => {
    const unidades = (curso.unidades || []).filter(u => (u.sesiones || []).length);
    const orden = unidades.flatMap(u => u.sesiones);
    pintarAnillo(orden.filter(hecha).length, orden.length);

    /* Sigue tu camino */
    const caja = el('div', 'pa-camino__caja');
    let foco = null, etiqueta = '';
    const ultima = typeof leerUltimaSesion === 'function' ? leerUltimaSesion(asignatura.id) : null;
    if (rol === 'profesor') {
      const hoy = orden.find(id => fecha(id) === HOY);
      const prox = orden.filter(id => fecha(id) && fecha(id) > HOY).sort((x, y) => fecha(x).localeCompare(fecha(y)))[0];
      foco = hoy || prox || null;
      etiqueta = hoy ? 'Hoy toca' + (grupo ? ' (' + grupo + ')' : '') + ':' : prox ? 'Próxima, ' + corta(fecha(prox)) + (grupo ? ' (' + grupo + ')' : '') + ':' : '';
    } else if (ultima && orden.includes(ultima.id)) {
      foco = ultima.id; etiqueta = 'Última sesión que abriste:';
    } else {
      foco = orden.find(id => !hecha(id)) || orden[0]; etiqueta = 'Empieza por aquí:';
    }
    if (foco) {
      caja.appendChild(el('p', 'pa-camino__etq', etiqueta));
      caja.appendChild(el('p', 'pa-camino__titulo', titulo(foco)));
      if (rol === 'alumno' && (hecha(foco) || visitada(foco))) {
        const ok = hecha(foco);
        caja.appendChild(el('p', 'pa-estado ' + (ok ? 'pa-estado--ok' : 'pa-estado--curso'), ok ? '✓ Entregada' : '● Abierta, sin entregar'));
      }
      const b = el('a', 'pa-camino__boton', rol === 'profesor' ? '[ Abrir la sesión → ]' : etiqueta.startsWith('Empieza') ? '[ Empezar → ]' : '[ Continuar → ]');
      b.href = urlSesion(foco) + '&a=' + encodeURIComponent(asignatura.id);
      caja.appendChild(b);
      const sig = orden[orden.indexOf(foco) + 1];
      if (sig && rol !== 'profesor') {
        const s = el('a', 'pa-camino__sig');
        s.href = urlSesion(sig) + '&a=' + encodeURIComponent(asignatura.id);
        s.append(el('b', '', 'Siguiente: '), document.createTextNode(titulo(sig)));
        caja.appendChild(s);
      }
    } else {
      caja.appendChild(el('p', 'pa-camino__etq', orden.length ? 'No quedan más sesiones en el calendario.' : 'Todavía no hay sesiones publicadas.'));
    }
    pCamino.appendChild(caja);

    /* Unidades en una hoja de cuaderno */
    const hoja = el('div', 'pa-hoja');
    const ul = el('ul', 'pa-hoja__lista');
    let completas = 0;
    unidades.forEach(u => {
      const n = u.sesiones.filter(hecha).length;
      const empezada = n > 0 || u.sesiones.some(visitada);
      const tipo = n === u.sesiones.length ? 'ok' : empezada ? 'curso' : 'nada';
      if (tipo === 'ok') completas++;
      const textos = rol === 'profesor'
        ? { ok: '✓ Dada', curso: '● En curso', nada: '○ Por dar' }
        : { ok: '✓ Completada', curso: '● En curso', nada: '○ Por empezar' };
      const li = el('li', 'pa-hoja__u');
      const a = el('a', '', u.titulo.replace(/^(Unidades|Unidad|Bloque)\s+/, ''));
      a.title = u.titulo;
      a.href = urlSesion(u.sesiones.find(id => !hecha(id)) || u.sesiones[0]) + '&a=' + encodeURIComponent(asignatura.id);
      li.appendChild(a);
      li.appendChild(el('span', 'pa-estado pa-estado--' + tipo, textos[tipo] + ' · ' + n + ' / ' + u.sesiones.length));
      ul.appendChild(li);
    });
    hoja.appendChild(ul);
    pUnidades.appendChild(hoja);
    const pie = el('p', 'pa-hoja__pie');
    pie.appendChild(el('b', '', completas + ' / ' + unidades.length));
    pie.appendChild(document.createTextNode(' unidades ' + (rol === 'profesor' ? 'dadas' : 'completadas')));
    const barra = el('span', 'pa-barra'); barra.setAttribute('aria-hidden', 'true');
    unidades.forEach((u, i) => barra.appendChild(el('i', i < completas ? 'si' : '')));
    pie.appendChild(barra);
    pUnidades.appendChild(pie);
    /* La unidad en curso, a la vista dentro de la hoja. */
    const enCurso = ul.querySelector('.pa-estado--curso');
    if (enCurso) ul.scrollTop = Math.max(0, Math.floor((enCurso.parentElement.offsetTop - ul.offsetTop - 6) / 28) * 28 - 56);
  }).catch(err => console.warn('[portada]', err));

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
