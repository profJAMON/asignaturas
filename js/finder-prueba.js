/* ============================================================
   PRUEBA (04/12/2026): menú lateral «estilo Finder» en unas pocas
   sesiones, para que Carles vea cómo queda antes de decidir.
   ============================================================
   Solo se enciende en las sesiones de SESIONES_PRUEBA (y en cualquier
   página con ?finder=1). En las demás no hace nada: la web queda igual.
   Va en el <head> de tema.html, sin defer, para poner el atributo
   antes de pintar (si no, se vería un fogonazo del menú de siempre).

   Qué cambia (css/finder-prueba.css, todo bajo :root[data-finder]):
     · Arriba, «Mis asignaturas»: las tres como carpetas de su color;
       la tuya abierta, las otras dos son enlaces a su portada.
     · Cada unidad es una carpeta (subcarpeta) con su triángulo.
     · Cada sesión es un archivo; ✓ si ya la has abierto.
     · El menú, con los tres botones de ventana y fondo de barra lateral.
   Para quitar la prueba: borrar este archivo, css/finder-prueba.css
   y sus dos líneas en tema.html.
   ============================================================ */

(function () {
  'use strict';
  const SESIONES_PRUEBA = [
    /* Instalaciones, unidad 3 entera (para moverse dentro de ella) */
    'inst-u3-medios', 'inst-u3-topologias-bus-anillo', 'inst-u3-topologias-estrella-malla',
    'inst-u3-mapa-de-red', 'inst-u3-par-trenzado', 'inst-u3-categorias-ethernet',
    'inst-u3-conectores', 'inst-u3-t568', 'inst-u3-directo-cruzado',
    'inst-u3-tarjeta-y-enlace', 'inst-u3-coaxial', 'inst-u3-repaso',
    /* Una de Operaciones y una de Proyecto */
    'sesion-1-teclado-explorador',
    'proy-s03-listas-imagenes'
  ];
  const q = new URLSearchParams(location.search);
  if (!(q.get('finder') === '1' || SESIONES_PRUEBA.includes(q.get('id')))) return;
  document.documentElement.setAttribute('data-finder', '');

  const CORTOS = { operaciones: 'Operaciones', instalaciones: 'Instalaciones', proyecto: 'Proyecto' };
  const CARPETA = '<svg viewBox="0 0 20 16" aria-hidden="true" focusable="false"><path class="f-atras" d="M1 3.2C1 2 2 1 3.2 1h4.2c.6 0 1.1.2 1.5.7L10 3h6.8C18 3 19 4 19 5.2V6H1z"/><rect class="f-delante" x="1" y="4.6" width="18" height="10.4" rx="2"/></svg>';

  function arreglar() {
    const caja = document.getElementById('indice-temas');
    if (!caja || caja.querySelector('.finder-arbol') || !caja.querySelector(':scope > .unidad')) return false;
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
    lista.forEach((a, i) => {
      const fila = document.createElement(a === actual ? 'p' : 'a');
      fila.className = 'finder-asig finder-asig--' + i + (a === actual ? ' finder-asig--abierta' : '');
      if (a !== actual) fila.href = typeof urlAsignatura === 'function' ? urlAsignatura(a) : 'index.html?a=' + encodeURIComponent(a.id);
      const flecha = document.createElement('span');
      flecha.className = 'finder-flecha';
      flecha.setAttribute('aria-hidden', 'true');
      flecha.textContent = a === actual ? '▾' : '▸';
      const ic = document.createElement('span');
      ic.className = 'finder-carpeta';
      ic.innerHTML = CARPETA;
      const t = document.createElement('span');
      t.textContent = CORTOS[a.id] || a.nombre;
      fila.title = a.nombre;
      fila.append(flecha, ic, t);
      arbol.appendChild(fila);
      if (a === actual) {
        /* Las unidades de siempre, dentro de su asignatura */
        const dentro = document.createElement('div');
        dentro.className = 'finder-dentro finder-asig--' + i;
        caja.querySelectorAll(':scope > .unidad').forEach(u => dentro.appendChild(u));
        arbol.appendChild(dentro);
      }
    });
    const cab = caja.querySelector('.sidebar__asignatura');
    caja.insertBefore(semaforo, caja.firstChild);
    caja.insertBefore(titulo, cab ? cab.nextSibling : null);
    caja.insertBefore(arbol, titulo.nextSibling);

    /* Cada unidad, una carpeta */
    arbol.querySelectorAll('.unidad__chip').forEach(ch => { ch.innerHTML = CARPETA; ch.classList.add('finder-carpeta'); });
    if (typeof retraducir === 'function') retraducir();
    return true;
  }

  /* El menú se pinta unidad a unidad (js/sidebar.js, con fetch entre
     medias): se espera a que deje de cambiar y entonces se arregla. Si
     se vuelve a pintar (cambio de grupo), se arregla otra vez. */
  function vigilar() {
    const caja = document.getElementById('indice-temas');
    if (!caja) return;
    let t = null;
    new MutationObserver(() => { clearTimeout(t); t = setTimeout(arreglar, 250); }).observe(caja, { childList: true });
    t = setTimeout(arreglar, 250);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', vigilar);
  else vigilar();
})();
