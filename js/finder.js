/* ============================================================
   Apuntes con estética Mac (04/12/2026, rama campus)
   ============================================================
   Empezó como prueba en unas pocas sesiones; Carles pidió el
   04/12/2026 pasarlo a TODAS: tema.html (todas las sesiones de las
   tres asignaturas), la portada de cada asignatura (index.html?a=…)
   y el calendario. La portada general (index.html sin ?a=) se queda
   como estaba. Va en el <head>, sin defer, para poner data-finder
   antes de pintar (si no, se vería un fogonazo del menú de siempre).

   Qué cambia (css/finder.css, todo bajo :root[data-finder]):
     · Menú lateral como Finder: «Mis asignaturas», las tres como
       carpetas de su color (la tuya abierta, las otras son enlaces);
       cada unidad, una subcarpeta con su dibujo; cada sesión, un archivo
       (círculo verde si ya la has abierto). «Accesos»: Unidades y
       Calendario. 08/12/2026: ver VARIANTE más abajo.
     · Barra de arriba como la del escritorio: en el centro, nombre
       corto de la asignatura, «Escritorio» (o «Entrar») y la lupa; a
       la derecha, 🌐 idioma (plegado), aspecto, nombre, Salir y hora.
   ============================================================ */

(function () {
  'use strict';
  /* Portada general (index.html sin asignatura): sin cambios. */
  const q = new URLSearchParams(location.search);
  const pagina = (location.pathname.split('/').pop() || 'index.html').toLowerCase();
  if ((pagina === 'index.html' || pagina === '') && !q.get('a')) return;
  document.documentElement.setAttribute('data-finder', '');

  const CORTOS = { operaciones: 'Operaciones', instalaciones: 'Instalaciones', proyecto: 'Proyecto' };
  const CARPETA = '<svg viewBox="0 0 20 16" aria-hidden="true" focusable="false"><path class="f-atras" d="M1 3.2C1 2 2 1 3.2 1h4.2c.6 0 1.1.2 1.5.7L10 3h6.8C18 3 19 4 19 5.2V6H1z"/><rect class="f-delante" x="1" y="4.6" width="18" height="10.4" rx="2"/></svg>';

  /* Menú (08/12/2026, Carles): «Mis asignaturas» con la asignatura
     abierta y TODAS sus unidades dentro, de «Antes de empezar» a la
     última, cada una como carpeta de su color con el dibujo de la
     unidad encima (js/iconos.js). Antes las unidades que llegaban tarde
     (se cargan una a una) caían sueltas debajo de «Accesos».
     Dos variantes (se elige con VARIANTE o ?menu=a / ?menu=b):
       'a' → las tres asignaturas en «Mis asignaturas»; Accesos: Unidades y Calendario.
       'b' → solo la abierta en «Mis asignaturas»; las otras dos, en Accesos
             debajo de Unidades y Calendario. */
  const VARIANTE = (['a', 'b'].includes(q.get('menu')) ? q.get('menu') : 'b');

  function carpetaConDibujo(svgDibujo) {
    return '<span class="finder-carpeta finder-carpeta--unidad">' + CARPETA +
      '<span class="finder-emblema">' + (svgDibujo || '') + '</span></span>';
  }

  function filaAsignatura(a, i, abierta) {
    const fila = document.createElement(abierta ? 'p' : 'a');
    fila.className = 'finder-asig finder-asig--' + i + (abierta ? ' finder-asig--abierta' : '');
    if (!abierta) fila.href = typeof urlAsignatura === 'function' ? urlAsignatura(a) : 'index.html?a=' + encodeURIComponent(a.id);
    const flecha = document.createElement('span');
    flecha.className = 'finder-flecha';
    flecha.setAttribute('aria-hidden', 'true');
    flecha.textContent = abierta ? '▾' : '▸';
    const ic = document.createElement('span');
    ic.className = 'finder-carpeta';
    ic.innerHTML = CARPETA;
    const t = document.createElement('span');
    t.textContent = CORTOS[a.id] || a.nombre;
    fila.title = a.nombre;
    fila.append(flecha, ic, t);
    return fila;
  }

  /* Mete en la carpeta de la asignatura las unidades que haya sueltas
     y les pone su carpeta con dibujo. Se llama cada vez que el menú
     cambia, porque las unidades llegan de una en una. */
  function recoger(caja) {
    const dentro = caja.querySelector('.finder-dentro');
    if (!dentro) return;
    caja.querySelectorAll(':scope > .unidad').forEach(u => dentro.appendChild(u));
    dentro.querySelectorAll('.unidad__chip:not(.finder-hecho)').forEach(ch => {
      ch.innerHTML = carpetaConDibujo(ch.querySelector('svg') ? ch.innerHTML : '');
      ch.classList.remove('unidad__chip--icono');
      ch.classList.add('finder-hecho');
    });
  }

  function arreglar() {
    const caja = document.getElementById('indice-temas');
    if (!caja) return false;
    if (caja.querySelector('.finder-arbol')) { recoger(caja); return true; }
    if (!caja.querySelector(':scope > .unidad')) return false;
    const lista = typeof ASIGNATURAS !== 'undefined' ? ASIGNATURAS : [];
    const nombreActual = (caja.querySelector('.sidebar__asignatura-nombre') || {}).textContent || '';
    const actual = lista.find(a => a.nombre === nombreActual) || null;

    /* Botones de ventana */
    const semaforo = document.createElement('div');
    semaforo.className = 'finder-semaforo';
    semaforo.setAttribute('aria-hidden', 'true');
    semaforo.innerHTML = '<i></i><i></i><i></i>';

    const titulo = document.createElement('p');
    titulo.className = 'finder-seccion';
    titulo.textContent = 'Mis asignaturas';

    const arbol = document.createElement('div');
    arbol.className = 'finder-arbol';
    const otras = [];
    lista.forEach((a, i) => {
      if (a !== actual && VARIANTE === 'b' && actual) { otras.push([a, i]); return; }
      arbol.appendChild(filaAsignatura(a, i, a === actual));
      if (a === actual) {
        const dentro = document.createElement('div');
        dentro.className = 'finder-dentro finder-asig--' + i;
        arbol.appendChild(dentro);
      }
    });
    const cab = caja.querySelector('.sidebar__asignatura');
    caja.insertBefore(semaforo, caja.firstChild);
    caja.insertBefore(titulo, cab ? cab.nextSibling : null);
    caja.insertBefore(arbol, titulo.nextSibling);

    /* «Accesos»: Unidades y Calendario (y, en la variante b, las otras dos asignaturas). */
    if (actual) {
      const accesos = document.createElement('div');
      accesos.className = 'finder-accesos';
      const acc = document.createElement('p');
      acc.className = 'finder-seccion finder-seccion--accesos';
      acc.textContent = 'Accesos';
      accesos.appendChild(acc);
      const enlaces = [['📂', 'Unidades', typeof urlPortadaAsignatura === 'function' ? urlPortadaAsignatura(actual) : 'index.html?a=' + encodeURIComponent(actual.id)]];
      const cal = window.calendarioRitmo;
      if (cal && cal.datos && cal.datos(actual.id)) enlaces.push(['📅', 'Calendario', 'calendario.html?a=' + encodeURIComponent(actual.id)]);
      enlaces.forEach(([ic, txt, href]) => {
        const l = document.createElement('a');
        l.className = 'finder-acceso';
        l.href = href;
        const i = document.createElement('span');
        i.setAttribute('aria-hidden', 'true');
        i.textContent = ic;
        l.append(i, ' ' + txt);
        accesos.appendChild(l);
      });
      otras.forEach(([a, i]) => accesos.appendChild(filaAsignatura(a, i, false)));
      arbol.after(accesos);
    }

    recoger(caja);
    if (typeof retraducir === 'function') retraducir();
    return true;
  }

  /* ---------- La barra de arriba, como la del escritorio (04/12/2026) ----------
     Carles: «que solo salga el nombre de la asignatura y el botón de
     escritorio; el resto, parecido a la barra del escritorio». Por CSS
     se esconden los enlaces (menos Escritorio o Entrar), el buscador
     queda en lupa y el nombre es el corto. Aquí se añaden, a la
     derecha: el idioma plegado en un botón 🌐, tu nombre, Salir y la
     hora. Unidades y Calendario pasan al menú de la izquierda; Respuestas,
     Avisos y Cuaderno están en el dock del escritorio. */
  function barra() {
    const cab = document.querySelector('header.barra');
    if (!cab || cab.querySelector('.finder-derecha')) return;
    const mk = (tag, cls, txt) => { const n = document.createElement(tag); if (cls) n.className = cls; if (txt) n.textContent = txt; return n; };
    const der = mk('div', 'finder-derecha');
    const idi = document.getElementById('selector-idioma');
    if (idi) {
      const plegable = mk('details', 'finder-idioma');
      const sum = mk('summary', '');
      sum.setAttribute('translate', 'no');
      const activo = idi.querySelector('.idioma--activo');
      const cod = mk('span', 'finder-idioma__cod', activo ? activo.textContent : 'ES');
      sum.append(mk('span', '', '🌐'), cod);
      setTimeout(() => { const x = idi.querySelector('.idioma--activo'); const s = idi.querySelector('.idioma-extra'); cod.textContent = x ? x.textContent : (s && s.value ? s.value.toUpperCase() : 'ES'); }, 600);
      sum.title = 'Idioma · Language';
      plegable.append(sum);
      idi.before(plegable);
      plegable.appendChild(idi);
      document.addEventListener('click', (e) => { if (!plegable.contains(e.target)) plegable.open = false; });
      der.appendChild(plegable);
    }
    const asp = document.getElementById('selector-aspecto');
    if (asp) der.appendChild(asp);
    const c = window.campus;
    const yo = c && c.activo ? c.sesion() : null;
    if (yo) {
      const nombre = String(yo.nombre || '').trim().split(/\s+/)[0];
      if (nombre) der.appendChild(mk('span', 'finder-yo', nombre));
      const salir = mk('a', 'finder-salir', 'Salir');
      salir.href = 'entrar.html?salir=1';
      der.appendChild(salir);
    }
    const reloj = mk('span', 'finder-reloj');
    reloj.setAttribute('aria-hidden', 'true');
    const hora = () => { const d = new Date(); reloj.textContent = String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0'); };
    hora(); setInterval(hora, 15000);
    der.appendChild(reloj);
    cab.appendChild(der);
  }

  /* El menú se pinta unidad a unidad (js/sidebar.js, con fetch entre
     medias): se espera a que deje de cambiar y entonces se arregla. Si
     se vuelve a pintar (cambio de grupo), se arregla otra vez. */
  function vigilar() {
    const caja = document.getElementById('indice-temas');
    if (!caja) return;
    let t = null;
    new MutationObserver(() => {
      /* Ya montado: cada unidad nueva entra en su carpeta al momento. */
      if (caja.querySelector('.finder-arbol')) { recoger(caja); return; }
      clearTimeout(t); t = setTimeout(arreglar, 250);
    }).observe(caja, { childList: true });
    t = setTimeout(arreglar, 250);
    barra();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', vigilar);
  else vigilar();
})();
