/* ============================================================
   Simulaciones «arréglalo / hazlo tú» (27/10/2026)
   ============================================================
   Marco común para las simulaciones de las sesiones teóricas: una
   pantalla de mentira (una red social, un Drive, un foro, un
   navegador, una BIOS…) en la que el alumno tiene una MISIÓN que
   cumplir tocando lo que ha visto en el temario. Al lado, la
   misión con sus casillas y «Lo que has hecho». Cuando cumple
   todo, sale «Misión cumplida» y lo que tiene que apuntar en el
   cuaderno (cada simulación va enlazada a una pregunta).

   Va en tema.html DESPUÉS de js/laboratorios.js (usa registrarLab
   y window.LAB). Las simulaciones de cada unidad, en su archivo
   (js/sim-servicios.js…), cargado después de este.

     <div class="lab" data-lab="simulacion" data-sim="perfil"
          aria-label="Arregla este perfil"></div>

   Registrar una:
     registrarSimulacion('perfil', {
       ventana: 'Fotogram',              // título de la barra
       mision: ['Haz la cuenta privada', '…'],
       final: 'Apunta en tu cuaderno…',  // al cumplirlo todo
       etiqueta: 'Web de ejemplo',       // opcional (29/10/2026); si no, «Simulación»
       crear(ctx) { … },                 // monta la pantalla
       dato: {                           // opcional (06/12/2026), ver abajo
         pregunta: '¿Cómo se llamaba…?',
         generar: () => 'fotos-k7',
         alFinal: true                   // opcional (19/12/2026): se enseña en «Misión cumplida»
       }
     });

   Dato al azar (campus, 06/12/2026): cada alumno ve en la simulación
   un dato suyo (ctx.dato) en un sitio al que solo llega haciendo la
   misión, y lo escribe debajo de la pregunta enlazada. Lo compara el
   servidor, sin IA. generar() propone uno; si el alumno ya tenía uno
   guardado, el campus lo cambia por ese y la simulación empieza otra
   vez (antes de que toque nada). Sin campus, uno al azar cada vez.

   ctx (lo que recibe crear):
     ctx.pantalla       el div donde se dibuja
     ctx.barra(t)       cambia el título de la ventana
     ctx.dato           el dato al azar de este alumno (si hay def.dato)
     ctx.cumple(i, t)   marca la misión i (y apunta t, si se da)
     ctx.deshace(i)     la desmarca (si el alumno lo vuelve a romper)
     ctx.apunta(t)      una línea en «Lo que has hecho»
     ctx.falla(t)       una línea en rojo
     ctx.aviso(t, tipo) un aviso ('cuidado', 'ok' o error)
     ctx.el, ctx.boton  las ayudas de laboratorios.js

   Sin colores nuevos: variables de siempre (ver css/estilos.css,
   «Simulaciones»). No guarda nada en el navegador.

   Campus (06/12/2026): cada paso que se marca lanza el evento
   «simulacion-paso» { sim, paso, total }. Si la caja lleva
   data-pregunta="N", js/campus-actividades.js lo guarda en Supabase
   y la pregunta N se puntúa sola (pasos hechos / total), sin IA.
   ============================================================ */

(function () {
  'use strict';
  if (typeof window === 'undefined' || typeof window.registrarLab !== 'function') return;
  const { el, boton } = window.LAB;
  const SIMS = {};

  function cabecera(caja, etiqueta) {
    const cab = el('div', 'probador__cabecera');
    cab.appendChild(el('span', 'probador__etiqueta', etiqueta || 'Simulación'));
    const t = caja.getAttribute('aria-label');
    if (t) cab.appendChild(el('span', 'probador__titulo', t));
    caja.appendChild(cab);
  }

  function labSimulacion(caja) {
    const def = SIMS[caja.dataset.sim];
    if (!def) { caja.remove(); return; }
    cabecera(caja, def.etiqueta);

    const cuerpo = el('div', 'sim');
    const ventana = el('div', 'sim__ventana');
    const barra = el('div', 'sim__barra');
    const puntos = el('span', 'sim__puntos');
    puntos.setAttribute('aria-hidden', 'true');
    const tituloVentana = el('span', 'sim__barra-titulo');
    barra.appendChild(puntos);
    barra.appendChild(tituloVentana);
    ventana.appendChild(barra);
    const pantalla = el('div', 'sim__pantalla');
    ventana.appendChild(pantalla);

    const mision = el('div', 'sim__mision');
    mision.appendChild(el('p', 'sim__lado-titulo', '🎯 Tu misión'));
    const listaMision = el('ul', 'sim__casillas');
    mision.appendChild(listaMision);
    const registro = el('div', 'sim__registro');
    registro.tabIndex = 0;
    registro.setAttribute('role', 'region');
    registro.setAttribute('aria-label', 'Lo que has hecho');
    registro.appendChild(el('p', 'sim__lado-titulo', 'Lo que has hecho'));
    const hechos = el('ol', 'sim__lista');
    hechos.setAttribute('aria-live', 'polite');
    registro.appendChild(hechos);

    cuerpo.appendChild(mision);
    cuerpo.appendChild(ventana);
    cuerpo.appendChild(registro);
    caja.appendChild(cuerpo);

    const fin = el('div', 'sim__fin');
    fin.setAttribute('aria-live', 'polite');
    caja.appendChild(fin);

    const pie = el('div', 'lab__fila');
    const otra = boton('↺ Empezar otra vez');
    pie.appendChild(otra);
    caja.appendChild(pie);

    let hecho = [];
    const casillas = def.mision.map(t => {
      const li = el('li', 'sim__casilla');
      li.estado = el('span', 'solo-lector', 'Pendiente: ');
      li.appendChild(li.estado);
      li.appendChild(document.createTextNode(t));
      listaMision.appendChild(li);
      return li;
    });

    function apunta(t, mal) {
      hechos.appendChild(el('li', mal ? 'sim__mal' : null, t));
      registro.scrollTop = registro.scrollHeight;
    }
    function pintarFin() {
      fin.innerHTML = '';
      if (hecho.every(Boolean)) {
        const a = el('div', 'sim__cumplida');
        a.appendChild(el('p', 'sim__cumplida-titulo', '✓ ¡Misión cumplida!'));
        if (def.final) a.appendChild(el('p', null, def.final));
        /* Clave al final (19/12/2026): las simulaciones que no esconden
           el dato dentro de la pantalla lo enseñan aquí, al acabar. */
        if (def.dato && def.dato.alFinal && datoActual) {
          const p = el('p', 'sim__clave');
          p.appendChild(document.createTextNode('🔑 Tu clave: '));
          const d = el('strong', 'simd-dato', datoActual);
          d.setAttribute('translate', 'no');
          p.appendChild(d);
          const n = caja.dataset.pregunta;
          p.appendChild(document.createTextNode(n ? `. Escríbela debajo de la pregunta ${n}: cada uno tiene la suya.` : '. Cada uno tiene la suya.'));
          a.appendChild(p);
        }
        fin.appendChild(a);
      }
    }
    function marcar(i, si) {
      if (hecho[i] === si) return;
      hecho[i] = si;
      casillas[i].classList.toggle('sim__casilla--hecha', si);
      casillas[i].estado.textContent = si ? 'Hecho: ' : 'Pendiente: ';
      pintarFin();
      /* Para el campus (06/12/2026): cada paso hecho se guarda con la
         hora y puntúa la pregunta enlazada (js/campus-actividades.js). */
      if (si) caja.dispatchEvent(new CustomEvent('simulacion-paso', {
        bubbles: true,
        detail: { sim: caja.dataset.sim, paso: i, total: hecho.length }
      }));
    }

    /* Dato al azar: solo vive aquí y en la pantalla de la simulación. */
    let datoActual = def.dato ? String(def.dato.generar()) : null;
    if (def.dato) {
      Object.defineProperty(caja, '_simDato', {
        enumerable: false,
        value: {
          pregunta: def.dato.pregunta,
          propuesta: () => datoActual,
          fijar(v) { if (v && v !== datoActual) { datoActual = String(v); empezar(); } }
        }
      });
    }

    function empezar() {
      hecho = def.mision.map(() => false);
      casillas.forEach((li, i) => {
        li.classList.remove('sim__casilla--hecha');
        li.estado.textContent = 'Pendiente: ';
      });
      hechos.innerHTML = '';
      fin.innerHTML = '';
      pantalla.innerHTML = '';
      tituloVentana.textContent = def.ventana || '';
      const ctx = {
        pantalla,
        el,
        boton,
        dato: datoActual,
        barra: t => { tituloVentana.textContent = t; },
        cumple: (i, t) => { if (!hecho[i] && t) apunta(t); marcar(i, true); },
        deshace: i => marcar(i, false),
        hecho: i => hecho[i],
        apunta: t => apunta(t),
        falla: t => apunta(t, true),
        aviso(t, tipo) {
          const p = el('p', 'sim__aviso' + (tipo ? ' sim__aviso--' + tipo : ''), t);
          p.setAttribute('role', tipo === 'ok' ? 'status' : 'alert');
          return p;
        },
      };
      def.crear(ctx);
    }
    otra.addEventListener('click', empezar);
    empezar();
  }

  window.registrarSimulacion = (nombre, def) => { SIMS[nombre] = def; };

  /* Ayudas para los datos al azar (06/12/2026). Sin letras ni cifras
     que se confunden (0/o, 1/l/i). */
  window.SIM_AZAR = {
    entre: (a, b) => a + Math.floor(Math.random() * (b - a + 1)),
    elige: lista => lista[Math.floor(Math.random() * lista.length)],
    codigo(n) {
      const c = 'abcdefghjkmnpqrstuvwxyz23456789';
      let t = '';
      for (let i = 0; i < (n || 3); i++) t += c[Math.floor(Math.random() * c.length)];
      return t;
    },
  };
  /* Arrastrar y soltar (07/12/2026, simulaciones de montar: UT6 S10
     y UT8 S1 y S3 de Instalaciones). Dentro de «raiz», las piezas
     llevan data-arrastra="clave" y los sitios data-suelta="clave".
     Con ratón o con el dedo se arrastran; también vale tocar la pieza
     y luego su sitio (y con el teclado: Tab, Intro, Tab, Intro).
     alSoltar(pieza, sitio, elSitio) decide qué pasa. Un sitio con
     .quitar (una función) se vacía al tocarlo sin pieza elegida.
     Clases simd-* en css/estilos.css («Simulaciones de arrastrar»). */
  function arrastre(raiz, alSoltar) {
    let elegida = null, recien = false;
    function elige(p) {
      if (elegida) { elegida.classList.remove('simd--elegida'); elegida.setAttribute('aria-pressed', 'false'); }
      elegida = p;
      if (p) { p.classList.add('simd--elegida'); p.setAttribute('aria-pressed', 'true'); }
    }
    function sitio(x, y) {
      const e = document.elementFromPoint(x, y);
      const h = e && e.closest('[data-suelta]');
      return h && raiz.contains(h) ? h : null;
    }
    raiz.addEventListener('pointerdown', ev => {
      const p = ev.target.closest('[data-arrastra]');
      if (!p || p.disabled || ev.button > 0) return;
      const x0 = ev.clientX, y0 = ev.clientY;
      let fantasma = null, sobre = null;
      function mueve(e) {
        if (!fantasma) {
          if (Math.hypot(e.clientX - x0, e.clientY - y0) < 8) return;
          fantasma = p.cloneNode(true);
          fantasma.removeAttribute('id');
          fantasma.classList.add('simd-fantasma');
          fantasma.setAttribute('aria-hidden', 'true');
          fantasma.style.width = p.offsetWidth + 'px';
          document.body.appendChild(fantasma);
        }
        fantasma.style.left = e.clientX + 'px';
        fantasma.style.top = e.clientY + 'px';
        if (e.clientY < 60) window.scrollBy(0, -12);
        else if (e.clientY > window.innerHeight - 60) window.scrollBy(0, 12);
        const h = sitio(e.clientX, e.clientY);
        if (h !== sobre) {
          if (sobre) sobre.classList.remove('simd--sobre');
          if (h) h.classList.add('simd--sobre');
          sobre = h;
        }
      }
      function fin(e) {
        window.removeEventListener('pointermove', mueve);
        window.removeEventListener('pointerup', fin);
        window.removeEventListener('pointercancel', fin);
        if (sobre) sobre.classList.remove('simd--sobre');
        if (!fantasma) return;
        fantasma.remove();
        recien = true;
        setTimeout(() => { recien = false; }, 0);
        elige(null);
        const h = e.type === 'pointerup' ? sitio(e.clientX, e.clientY) : null;
        if (h) alSoltar(p.dataset.arrastra, h.dataset.suelta, h);
      }
      window.addEventListener('pointermove', mueve);
      window.addEventListener('pointerup', fin);
      window.addEventListener('pointercancel', fin);
    });
    raiz.addEventListener('click', ev => {
      if (recien) return;
      const p = ev.target.closest('[data-arrastra]');
      if (p) { if (!p.disabled) elige(elegida === p ? null : p); return; }
      const h = ev.target.closest('[data-suelta]');
      if (!h) return;
      if (elegida) { const k = elegida.dataset.arrastra; elige(null); alSoltar(k, h.dataset.suelta, h); }
      else if (typeof h.quitar === 'function') h.quitar();
    });
  }

  /* Dibujos de trazo para las piezas (currentColor, 64 × 44). */
  const RANURAS = n => Array.from({ length: n }, (_, i) => `<rect x="${8 + i * (48 / n)}" y="19" width="${48 / n - 1.6}" height="6"/>`).join('');
  const DIBUJOS = {
    router: '<path d="M18 20 14 6M46 20l4-14" stroke="currentColor" stroke-width="2.5"/><rect x="6" y="20" width="52" height="16" rx="4" fill="none" stroke="currentColor" stroke-width="2.5"/><circle cx="16" cy="28" r="2" fill="currentColor"/><circle cx="24" cy="28" r="2" fill="currentColor"/>',
    switch: '<rect x="3" y="14" width="58" height="16" rx="3" fill="none" stroke="currentColor" stroke-width="2.5"/><g fill="currentColor">' + RANURAS(8) + '</g>',
    hub: '<rect x="10" y="14" width="44" height="16" rx="3" fill="none" stroke="currentColor" stroke-width="2.5" stroke-dasharray="4 3"/><g fill="currentColor"><rect x="16" y="19" width="5" height="6"/><rect x="25" y="19" width="5" height="6"/><rect x="34" y="19" width="5" height="6"/><rect x="43" y="19" width="5" height="6"/></g>',
    ap: '<ellipse cx="32" cy="30" rx="20" ry="7" fill="none" stroke="currentColor" stroke-width="2.5"/><path d="M22 16q10-9 20 0M26 20q6-5 12 0" fill="none" stroke="currentColor" stroke-width="2.5"/>',
    pc: '<rect x="12" y="4" width="40" height="26" rx="2" fill="none" stroke="currentColor" stroke-width="2.5"/><path d="M26 36h12M32 30v6" stroke="currentColor" stroke-width="2.5"/>',
    portatil: '<rect x="14" y="8" width="36" height="22" rx="2" fill="none" stroke="currentColor" stroke-width="2.5"/><path d="M6 36h52l-4-6H10z" fill="none" stroke="currentColor" stroke-width="2.5"/>',
    fibra: '<path d="M2 22h16" stroke="currentColor" stroke-width="2" stroke-dasharray="3 2"/><rect x="18" y="8" width="28" height="28" rx="3" fill="none" stroke="currentColor" stroke-width="2.5"/><circle cx="32" cy="22" r="3" fill="currentColor"/>',
    latiguillo: '<path d="M10 22c14-18 30 18 44 0" fill="none" stroke="currentColor" stroke-width="3"/><rect x="2" y="17" width="10" height="10" rx="2" fill="currentColor"/><rect x="52" y="17" width="10" height="10" rx="2" fill="currentColor"/>',
    roseta: '<rect x="16" y="4" width="32" height="36" rx="4" fill="none" stroke="currentColor" stroke-width="2.5"/><rect x="25" y="15" width="14" height="12" rx="1" fill="currentColor"/>',
    fijo: '<circle cx="20" cy="22" r="14" fill="none" stroke="currentColor" stroke-width="2.5"/><circle cx="20" cy="22" r="5" fill="none" stroke="currentColor" stroke-width="2.5"/><path d="M34 22h26" stroke="currentColor" stroke-width="3"/>',
    panel: '<rect x="3" y="14" width="58" height="16" rx="2" fill="none" stroke="currentColor" stroke-width="2.5"/><g fill="none" stroke="currentColor" stroke-width="1.6">' + RANURAS(8).replace(/height="6"/g, 'height="7"') + '</g>',
    pasa: '<rect x="3" y="14" width="58" height="16" rx="2" fill="none" stroke="currentColor" stroke-width="2.5"/><path d="M14 14v8M26 14v8M38 14v8M50 14v8" stroke="currentColor" stroke-width="2"/><path d="M8 26h48" stroke="currentColor" stroke-width="1.6" stroke-dasharray="3 3"/>',
    switch48: '<rect x="3" y="12" width="58" height="20" rx="3" fill="none" stroke="currentColor" stroke-width="2.5"/><g fill="currentColor">' + RANURAS(12).replace(/y="19"/g, 'y="15"').replace(/height="6"/g, 'height="5"') + RANURAS(12).replace(/y="19"/g, 'y="23"').replace(/height="6"/g, 'height="5"') + '</g>',
    bandeja: '<path d="M3 30h58M3 30v-4M61 30v-4" fill="none" stroke="currentColor" stroke-width="2.5"/><rect x="18" y="16" width="28" height="10" rx="3" fill="none" stroke="currentColor" stroke-width="2"/>',
    coaxial: '<path d="M4 22h40" stroke="currentColor" stroke-width="5"/><rect x="44" y="15" width="14" height="14" rx="2" fill="none" stroke="currentColor" stroke-width="2.5"/><path d="M58 22h4" stroke="currentColor" stroke-width="2"/>',
    regleta: '<rect x="4" y="15" width="56" height="14" rx="4" fill="none" stroke="currentColor" stroke-width="2.5"/><g fill="currentColor"><circle cx="16" cy="22" r="3"/><circle cx="30" cy="22" r="3"/><circle cx="44" cy="22" r="3"/></g>'
  };
  function dibujo(k) {
    const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    s.setAttribute('viewBox', '0 0 64 44');
    s.setAttribute('aria-hidden', 'true');
    s.setAttribute('class', 'simd-dibujo');
    s.innerHTML = DIBUJOS[k] || '';
    return s;
  }
  function pieza(clave, nombre, dib) {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'simd-pieza';
    b.dataset.arrastra = clave;
    b.setAttribute('aria-pressed', 'false');
    b.appendChild(dibujo(dib || clave));
    const t = document.createElement('span');
    t.textContent = nombre;
    b.appendChild(t);
    return b;
  }
  window.SIM_ARRASTRE = { activa: arrastre, dibujo, pieza };

  window.registrarLab('simulacion', labSimulacion);
})();
