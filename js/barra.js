/* ============================================================
   Barra superior
   ============================================================

   Para qué
   --------
   Da dos cosas que antes no estaban en ningún sitio fijo: dónde estás
   (la marca de la izquierda, que es la ruta de la asignatura abierta)
   y a dónde puedes ir sin volver atrás dos veces (asignaturas,
   unidades y calendario).

   Los selectores de idioma y aspecto también viven en esta barra, pero
   no los pinta este archivo: los siguen pintando js/idioma.js y
   js/aspecto.js en sus contenedores de siempre (#selector-idioma y
   #selector-aspecto). Aquí solo cambiaron de sitio en el HTML.

   Cómo se usa
   -----------
   El archivo no sabe en qué asignatura estás: se lo dicen.

     - index.html y calendario.html lo saben desde el principio (viene
       en la URL), así que basta con la pasada automática de abajo.
     - tema.html NO lo sabe hasta que ha buscado la sesión en todas las
       asignaturas, así que js/tema.js llama a pintarBarra(asignatura)
       cuando ya la tiene. Mientras tanto la barra enseña la versión
       neutra ("~/asignaturas"), no se queda vacía.

   Llamarla dos veces no rompe nada: cada pasada vuelve a pintar la
   navegación desde cero.
   ============================================================ */

(function () {
  'use strict';

  /* ----------------------------------------------------------
     En qué página estamos
     ----------------------------------------------------------
     Se mira el nombre del archivo, no la ruta entera: el sitio se
     publica también en GitHub Pages colgando de /asignaturas/, donde
     la ruta lleva delante un trozo que aquí no interesa. */

  function paginaActual() {
    const ruta = window.location.pathname;
    const archivo = ruta.substring(ruta.lastIndexOf('/') + 1);
    /* Una URL que acaba en "/" es la portada. */
    return archivo === '' ? 'index.html' : archivo;
  }

  /* ¿Esta asignatura tiene calendario de ritmo cargado?
     Si js/calendario.js no está en esta página, la respuesta es no y
     el enlace simplemente no se pinta. */
  function tieneCalendario(asignatura) {
    if (!asignatura) return false;
    return !!(window.calendarioRitmo && window.calendarioRitmo.datos(asignatura.id));
  }

  /* ----------------------------------------------------------
     La marca de la izquierda
     ---------------------------------------------------------- */

  /* Con asignatura, la marca enseña su icono y su NOMBRE ENTERO
     ("Proyecto Intermodular"), no el id ("~/proyecto"): los primeros
     días los alumnos no sabían en cuál estaban, y el id en letra
     pequeña no se lee de un vistazo. El id se queda en un span aparte
     porque en el móvil no cabe el nombre y el CSS enseña ese.
     Sin asignatura (portada general) sigue la ruta de terminal. */
  function pintarMarca(asignatura) {
    const enlace = document.getElementById('barra-marca');
    if (!enlace) return;
    enlace.textContent = '';

    if (asignatura) {
      if (typeof iconoDeAsignatura === 'function') {
        const icono = document.createElement('span');
        icono.className = 'barra__icono';
        icono.innerHTML = iconoDeAsignatura(asignatura.id);
        enlace.appendChild(icono);
      }
      const largo = document.createElement('span');
      largo.className = 'barra__nombre';
      largo.textContent = asignatura.nombre;
      const corto = document.createElement('span');
      corto.className = 'barra__nombre-corto';
      corto.setAttribute('aria-hidden', 'true');
      corto.textContent = asignatura.id;
      enlace.appendChild(largo);
      enlace.appendChild(corto);
      enlace.href = urlPortadaAsignatura(asignatura);
      enlace.title = `Estás en ${asignatura.nombre}`;
      enlace.classList.add('barra__marca--asignatura');
    } else {
      enlace.innerHTML = '<span class="barra__prompt">~/</span><span>asignaturas</span><span class="barra__cursor" aria-hidden="true">_</span>';
      enlace.href = 'index.html';
      enlace.title = 'Todas las asignaturas';
      enlace.classList.remove('barra__marca--asignatura');
    }
  }

  /* ----------------------------------------------------------
     La navegación
     ---------------------------------------------------------- */

  function crearEnlace(texto, href, esActual) {
    const a = document.createElement('a');
    a.className = 'barra__enlace';
    a.href = href;
    a.textContent = texto;
    /* aria-current es lo que le dice al lector de pantalla cuál de los
       enlaces es la página en la que ya estás; el subrayado en cian
       cuelga de este mismo atributo (ver css/estilos.css). */
    if (esActual) a.setAttribute('aria-current', 'page');
    return a;
  }

  function pintarNavegacion(asignatura) {
    const nav = document.getElementById('barra-nav');
    if (!nav) return;

    const pagina = paginaActual();
    const enPortada = pagina === 'index.html';
    nav.textContent = '';

    /* 1. Siempre: el listado de asignaturas. Es "la página actual" solo
          en la portada sin asignatura elegida. */
    /*    Con el campus y alguien dentro no hay portada: la portada es su
          escritorio (Carles, 03/12/2026), que va en el punto 4. */
    const conEscritorio = !!(window.campus && window.campus.activo && window.campus.sesion());
    if (!conEscritorio) nav.appendChild(crearEnlace('Asignaturas', 'index.html', enPortada && !asignatura));

    /* 2. Las unidades de la asignatura abierta. No existe si todavía no
          hay ninguna elegida. */
    if (asignatura) {
      nav.appendChild(crearEnlace(
        'Unidades',
        urlPortadaAsignatura(asignatura),
        enPortada
      ));
    }

    /* 3. El calendario, solo en las asignaturas que tienen fechas. */
    if (tieneCalendario(asignatura)) {
      nav.appendChild(crearEnlace(
        'Calendario',
        `calendario.html?a=${encodeURIComponent(asignatura.id)}`,
        pagina === 'calendario.html'
      ));
    }

    /* 4. Campus (js/campus.js): Entrar o Salir (y, dentro, «Tu imagen»;
          «Tu escritorio» (panel.html; el profesor, «Escritorio», y además «Respuestas», «Avisos», «Cuaderno» e «Imágenes»). Solo si el campus está
          configurado; si no, la barra queda como siempre. */
    if (window.campus && window.campus.activo) {
      const dentro = window.campus.sesion();
      if (dentro) nav.insertBefore(crearEnlace(dentro.rol === 'profesor' ? 'Escritorio' : 'Tu escritorio', 'panel.html', pagina === 'panel.html'), nav.firstChild);
      if (dentro && dentro.rol === 'profesor') nav.appendChild(crearEnlace('Respuestas', 'revisar.html', false));
      if (dentro && dentro.rol === 'profesor') nav.appendChild(crearEnlace('Avisos', 'avisos.html', pagina === 'avisos.html'));
      if (dentro && dentro.rol === 'profesor') nav.appendChild(crearEnlace('Cuaderno', 'cuaderno.html', false));
      if (dentro) nav.appendChild(crearEnlace(dentro.rol === 'profesor' ? 'Imágenes' : 'Tu imagen', 'imagen.html', false));
      nav.appendChild(dentro
        ? crearEnlace('Salir', 'entrar.html?salir=1', false)
        : crearEnlace('Entrar', 'entrar.html', false));
    }

    /* Texto nuevo en pantalla: hay que avisar al traductor, igual que
       hacen el resto de los archivos que pintan cosas. */
    if (typeof retraducir === 'function') retraducir();
  }

  function pintarBarra(asignatura) {
    pintarMarca(asignatura || null);
    pintarNavegacion(asignatura || null);

    /* En qué asignatura está el alumno, apuntado en el <html> para que
       lo vea cualquiera sin volver a averiguarlo. Lo usa el buscador
       (js/buscador.js), que empieza buscando por la asignatura abierta:
       en tema.html la asignatura no se sabe hasta que se ha localizado
       la sesión, y esta es la única llamada que lo sabe seguro. */
    /* data-color-asig tiñe la página del color de la asignatura
       (franja de arriba, marca, cabecera de sesión, menú). Ver
       "Color de la asignatura abierta" en css/estilos.css. */
    if (asignatura) {
      document.documentElement.dataset.asignatura = asignatura.id;
      document.documentElement.dataset.colorAsig = colorDeAsignatura(asignatura);
    } else {
      delete document.documentElement.dataset.asignatura;
      delete document.documentElement.dataset.colorAsig;
    }

    /* El buscador pinta su botón dentro de la barra; si la barra se
       vuelve a pintar, hay que volver a ponerlo. */
    if (typeof window.pintarBotonBuscar === 'function') window.pintarBotonBuscar();
  }

  /* Lo usa js/tema.js cuando ya sabe de qué asignatura es la sesión. */
  window.pintarBarra = pintarBarra;

  /* ----------------------------------------------------------
     Primera pasada
     ----------------------------------------------------------
     Con lo que se sepa por la URL. En tema.html eso es null casi
     siempre (los enlaces de sesión no llevan ?a=), y por eso tema.js
     vuelve a llamar después. */

  function arrancar() {
    pintarBarra(typeof asignaturaDeLaUrl === 'function' ? asignaturaDeLaUrl() : null);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', arrancar);
  } else {
    arrancar();
  }
})();
