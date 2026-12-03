/* ============================================================
   Campus — la entrada es la portada (03/12/2026)
   ============================================================

   Decisión de Carles: al abrir la web sale primero la pantalla de
   entrar (entrar.html) y, una vez dentro, su escritorio (panel.html;
   03/12/2026). Las asignaturas, con «Asignaturas» en la barra. Los
   apuntes siguen siendo públicos: en la entrada hay un enlace
   «Ver los apuntes sin entrar», que deja ver la web el resto de la
   visita (sessionStorage: al cerrar el navegador, otra vez la entrada).

   Va en el <head> de index.html, sin defer, DESPUÉS de
   campus-config.js, para redirigir antes de pintar nada.
   Solo actúa en la portada general (index.html sin ?a=), con el
   campus encendido y sin nadie dentro. Los enlaces directos a una
   asignatura o a una sesión se abren sin pasar por la entrada.
   ============================================================ */

(function () {
  'use strict';
  const c = window.CAMPUS_CONFIG || {};
  if (!(c.url && c.claveAnon)) return;                       // campus apagado
  if (new URLSearchParams(location.search).has('a')) return;  // portada de una asignatura
  try {
    /* Ya ha entrado: al llegar a la portada desde fuera (escribiendo la
       dirección, un marcador…), a su escritorio (Carles, 03/12/2026).
       Desde dentro de la web («Asignaturas» en la barra), la portada. */
    if (localStorage.getItem('ob-campus')) {
      let deFuera = true;
      try { deFuera = !document.referrer || new URL(document.referrer).origin !== location.origin; } catch (e) { /* referrer raro: de fuera */ }
      if (deFuera) location.replace('panel.html');
      return;
    }
    if (sessionStorage.getItem('ob-campus-invitado')) return; // «Ver sin entrar»
  } catch (e) { return; }                                     // sin almacenamiento: la web de siempre
  location.replace('entrar.html');
})();
