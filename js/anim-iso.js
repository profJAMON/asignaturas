/* ============================================================
   Estilo isométrico para las animaciones — js/anim-iso.js
   (09/11/2026). Cargado DESPUÉS de js/animaciones.js y ANTES de los
   js/anim-<tema>.js que lo usan.

   Aparatos con volumen (caras de arriba, izquierda y derecha), cables
   que se encienden al pasar un paquete y paquetes que son una bola de
   luz con sus etiquetas encima. Colores: variables --iso-* (iguales
   en los dos temas, como la pizarra). Escena: viewBox 0 0 640 360.

   Una animación isométrica se declara con ISO.animacion(nombre, def):
     ISO.animacion('arp', {
       titulo: '…',
       msMovimiento: 1300,            // opcional
       dibujar(k) { … }               // dibuja lo fijo con el kit k
                                      // (k.pc, k.switch_, k.router…) y
                                      // pone nombre a lo que cambia:
                                      // k.nombre('tabla1', elemento)
       pasos: [
         { texto: 'frase del paso (html corto)',
           ver: ['tabla1', …],        // lo que se ve en este paso
                                      // (lo nuevo aparece poco a poco;
                                      // lo que deja de estar, se va)
           luz: ['cable-A'],          // cables encendidos al moverse
           textos: { tabla1: '…' },   // cambia el texto de un nombre
                                      // (se queda hasta que otro paso
                                      // lo cambie)
           paq: [ { id: 'p1', ruta: [[x,y], [x,y], …],
                    color: 'azul' | 'rosa' | 'lima' | 'ambar',
                    chips: ['IP A → B', {t: 'MAC', c: 'rosa'}],  // encima
                    cae: true,        // se pierde a mitad (sale ✕)
                    va: true } ]      // desaparece al llegar
         }, … ]
     });
   Opcional (17/11/2026, ideas de Protocol Explorer):
     capas: ['Ethernet', 'IP', 'UDP', 'DHCP'],   // nombres de las capas
     textoCapas: 'por dentro',                  // en vez de «por capas»
     pasos: [ { …,
           camara: [x, y, ancho],     // la cámara se acerca a esa zona
                                      // (alto = ancho × 360 / 640); sin
                                      // camara, la escena entera
           registro: { de, a, msg, color: 'azul' | 'rosa', capas: [4 textos] },
                                      // el paquete se apunta en la lista
                                      // de debajo; al tocarlo, sus capas
           registroNuevo: true        // la lista empieza de cero aquí
         } ]
   Con algún «registro» sale debajo de los mandos la lista «Paquetes
   que han pasado por la red» y la barra de capas; debajo de la frase,
   la ficha del paso (envía, a, mensaje); y encima del dibujo, los
   botones Red / Secuencia (la vista Secuencia dibuja los mismos
   mensajes como columnas y flechas, como en un examen en papel).
   Lo que no sale en «ver» de un paso no se ve en ese paso (salvo lo
   dibujado sin nombre, que está siempre). Un paquete solo se ve en
   los pasos donde aparece en «paq»; con una ruta de un solo punto se
   queda quieto ahí.
   ============================================================ */

(function () {
  'use strict';
  if (!window.ANIM || typeof registrarAnimacion !== 'function') return;

  const A = window.ANIM;
  const el = A.el;
  let contador = 0;

  /* ---------- piezas de dibujo ---------- */

  function puntos(a) { return a.map(p => p[0] + ',' + p[1]).join(' '); }

  /* Caja isométrica. (cx, cy) = centro de la base; w = medio ancho del
     rombo; h = medio alto; alto = altura de la caja. */
  function caja(g, cx, cy, w, h, alto, clases) {
    const c = clases || {};
    const arriba = [[cx, cy - alto - h], [cx + w, cy - alto], [cx, cy - alto + h], [cx - w, cy - alto]];
    const izq = [[cx - w, cy - alto], [cx, cy - alto + h], [cx, cy + h], [cx - w, cy]];
    const der = [[cx + w, cy - alto], [cx, cy - alto + h], [cx, cy + h], [cx + w, cy]];
    const grupo = el('g', {}, g);
    el('polygon', { points: puntos(izq), class: c.izq || 'i-cara-izq' }, grupo);
    el('polygon', { points: puntos(der), class: c.der || 'i-cara-der' }, grupo);
    const tapa = el('polygon', { points: puntos(arriba), class: c.arriba || 'i-cara-sup' }, grupo);
    return { grupo, tapa };
  }

  function sombra(g, x, y, rx, ry) {
    return el('ellipse', { cx: x, cy: y, rx, ry, class: 'i-sombra' }, g);
  }

  function texto(g, x, y, t, clase, ancla) {
    const e = el('text', { x, y, 'text-anchor': ancla || 'middle', class: clase || 'i-t' }, g);
    e.textContent = t;
    return e;
  }

  /* Pastilla de cristal con texto (rótulos de los aparatos). */
  function pastilla(g, x, y, t, opc) {
    const o = opc || {};
    const grupo = el('g', {}, g);
    const ancho = o.ancho || Math.max(46, String(t).length * 11.2 + 24);
    const r = el('rect', { x: x - ancho / 2, y: y - 16, width: ancho, height: 32, rx: 16, class: o.clase || 'i-cristal' }, grupo);
    const tx = texto(grupo, x, y + 7, t, o.claseTexto || 'i-t');
    grupo.ajustar = nuevo => {
      tx.textContent = nuevo;
      const an = o.ancho || Math.max(46, String(nuevo).length * 11.2 + 24);
      r.setAttribute('x', x - an / 2);
      r.setAttribute('width', an);
    };
    return grupo;
  }

  /* Aparatos dibujados con Canva (17/12/2026): ilustraciones recortadas
     en img/anim/*.webp, mismas posiciones y rótulos que los antiguos de
     cajas isométricas, para que todas las animaciones sigan cuadrando.
     foto(g, nombre, x, y, ancho, alto) pone la imagen con su esquina
     arriba-izquierda en (x, y). */
  const RUTA_FOTOS = 'img/anim/';
  function foto(g, nombre, x, y, ancho, alto) {
    return el('image', { href: RUTA_FOTOS + nombre + '.webp', x, y, width: ancho, height: alto, class: 'i-foto' }, g);
  }

  /* Ordenador con rótulo debajo. tipo (opcional): 'movil', 'portatil'
     o 'consola' cambia el dibujo y deja el sitio y el rótulo igual. */
  const TIPOS_PC = {
    pc: [-31, -48, 62, 80],
    movil: [-15, -50, 30, 82],
    portatil: [-38, -40, 76, 72],
    consola: [-38, -30, 76, 50]
  };
  function pc(g, x, y, rotulo, tipo) {
    const grupo = el('g', {}, g);
    const t = TIPOS_PC[tipo] ? tipo : 'pc';
    const [dx, dy, an, al] = TIPOS_PC[t];
    foto(grupo, t, x + dx, y + dy, an, al);
    const r = rotulo ? pastilla(grupo, x, y + 52, rotulo) : null;
    return { grupo, rotulo: r };
  }

  /* Switch. (bocas se conserva por compatibilidad: la foto ya las lleva.) */
  function switch_(g, x, y, bocas, rotulo) {
    const grupo = el('g', {}, g);
    foto(grupo, 'switch', x - 75, y - 24, 150, 58);
    texto(grupo, x, y + 58, rotulo || 'Switch', 'i-t i-negrita');
    return { grupo };
  }

  /* Router con antenas. */
  function router(g, x, y, rotulo) {
    const grupo = el('g', {}, g);
    foto(grupo, 'router', x - 47, y - 50, 93, 90);
    if (rotulo) texto(grupo, x, y + 56, rotulo, 'i-t i-negrita');
    return { grupo };
  }

  /* Servidor: torre. */
  function servidor(g, x, y, rotulo) {
    const grupo = el('g', {}, g);
    foto(grupo, 'servidor', x - 28, y - 68, 56, 100);
    if (rotulo) texto(grupo, x, y + 50, rotulo, 'i-t i-negrita');
    return { grupo };
  }

  /* Nube de Internet (con el rótulo en una pastilla encima). */
  function nube(g, x, y, rotulo) {
    const grupo = el('g', {}, g);
    foto(grupo, 'nube', x - 66, y - 46, 140, 97);
    pastilla(grupo, x + 4, y + 30, rotulo || 'Internet', { claseTexto: 'i-t i-negrita' });
    return { grupo };
  }

  /* Cable: trazo grueso apagado y, encima, la luz que se enciende. */
  function cable(g, a, b, curva) {
    const d = curva
      ? `M${a[0]},${a[1]} Q${curva[0]},${curva[1]} ${b[0]},${b[1]}`
      : `M${a[0]},${a[1]} L${b[0]},${b[1]}`;
    const base = el('path', { d, class: 'i-cable' }, g);
    const luz = el('path', { d, class: 'i-cable-luz' }, g);
    return { base, luz };
  }

  /* Cartel de cristal con título y filas (tablas que se van llenando). */
  function cartel(g, x, y, ancho, alto, titulo) {
    const grupo = el('g', {}, g);
    el('rect', { x, y, width: ancho, height: alto, rx: 14, class: 'i-cristal' }, grupo);
    if (titulo) {
      texto(grupo, x + ancho / 2, y + 26, titulo, 'i-t i-titulo');
      el('line', { x1: x + 14, y1: y + 36, x2: x + ancho - 14, y2: y + 36, class: 'i-raya' }, grupo);
    }
    return grupo;
  }

  /* Marca ✓ o ✕ en un círculo. */
  function marca(g, x, y, bien) {
    const grupo = el('g', { class: bien ? 'i-marca i-marca--si' : 'i-marca i-marca--no' }, g);
    el('circle', { cx: x, cy: y, r: 15 }, grupo);
    el('path', { d: bien ? `M${x - 7},${y} l5,5 l9,-10` : `M${x - 6},${y - 6} l12,12 M${x + 6},${y - 6} l-12,12` }, grupo);
    return grupo;
  }

  /* Bocadillo (lo que «dice» un aparato). cola: punto al que apunta. */
  function bocadillo(g, x, y, t, cola) {
    const grupo = el('g', {}, g);
    const ancho = String(t).length * 10.8 + 30;
    const r = el('rect', { x: x - ancho / 2, y: y - 18, width: ancho, height: 36, rx: 18, class: 'i-bocadillo' }, grupo);
    if (cola) el('path', { d: `M${x - 8},${y + 16} L${cola[0]},${cola[1]} L${x + 8},${y + 16}`, class: 'i-bocadillo' }, grupo);
    const tx = texto(grupo, x, y + 6, t, 'i-t i-bocadillo-texto');
    grupo.ajustar = nuevo => {
      tx.textContent = nuevo;
      const an = String(nuevo).length * 10.8 + 30;
      r.setAttribute('x', x - an / 2);
      r.setAttribute('width', an);
    };
    return grupo;
  }

  /* Paquete: bola de luz con etiquetas (chips) encima. */
  function paquete(g, ids, color, chips) {
    const grupo = el('g', { class: 'i-paq i-paq--' + (color || 'azul') }, g);
    el('circle', { r: 17, fill: `url(#${ids}-orbe-${color || 'azul'})` }, grupo);
    el('circle', { r: 5.5, class: 'i-paq-nucleo' }, grupo);
    const listaChips = (chips || []).map((c, i) => {
      /* Un chip es un texto o {t: texto, c: 'rosa'} para darle otro color. */
      const t = typeof c === 'string' ? c : c.t;
      const cg = el('g', {}, grupo);
      const y = -30 - (chips.length - 1 - i) * 30;
      const r = el('rect', { y: y - 14, height: 28, rx: 14, class: 'i-chip' + (c.c ? ' i-chip-' + c.c : '') }, cg);
      const tx = texto(cg, 0, y + 6, t, 'i-chip-texto');
      cg.ajustar = nuevo => {
        tx.textContent = nuevo;
        const an = String(nuevo).length * 10.4 + 22;
        r.setAttribute('x', -an / 2);
        r.setAttribute('width', an);
      };
      cg.ajustar(t);
      return cg;
    });
    const cruz = marca(grupo, 0, 0, false);
    cruz.style.display = 'none';
    return { grupo, chips: listaChips, cruz };
  }

  /* El filtro va en coordenadas de la escena (userSpaceOnUse): con las
     de cada objeto, una línea recta (alto 0) desaparecería. */
  function defs(svg, ids) {
    const d = el('defs', {}, svg);
    d.innerHTML =
      `<filter id="${ids}-brillo" filterUnits="userSpaceOnUse" x="-40" y="-40" width="720" height="440"><feGaussianBlur stdDeviation="5" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter>` +
      ['azul', 'rosa', 'lima', 'ambar'].map(c =>
        `<radialGradient id="${ids}-orbe-${c}"><stop offset="0" stop-color="var(--iso-nucleo)"/><stop offset=".45" stop-color="var(--iso-${c})"/><stop offset="1" stop-color="var(--iso-${c})" stop-opacity="0"/></radialGradient>`).join('');
    svg.style.setProperty('--iso-filtro', `url(#${ids}-brillo)`);
  }

  /* ---------- recorrer una ruta ---------- */

  function enRuta(ruta, u) {
    if (ruta.length === 1) return ruta[0];
    const tramos = [];
    let total = 0;
    for (let i = 1; i < ruta.length; i++) {
      const l = Math.hypot(ruta[i][0] - ruta[i - 1][0], ruta[i][1] - ruta[i - 1][1]);
      tramos.push(l);
      total += l;
    }
    let falta = u * total;
    for (let i = 0; i < tramos.length; i++) {
      if (falta <= tramos[i] || i === tramos.length - 1) {
        const v = tramos[i] ? Math.min(1, falta / tramos[i]) : 1;
        return [A.mezcla(ruta[i][0], ruta[i + 1][0], v), A.mezcla(ruta[i][1], ruta[i + 1][1], v)];
      }
      falta -= tramos[i];
    }
    return ruta[ruta.length - 1];
  }

  /* ---------- animación declarada ---------- */

  function animacion(nombre, def) {
    registrarAnimacion(nombre, {
      titulo: def.titulo,
      estilo: 'iso',
      msMovimiento: def.msMovimiento || 1300,
      pasos: def.pasos,
      crear(svg) {
        const ids = 'iso' + (++contador);
        svg.setAttribute('viewBox', '0 0 640 360');
        svg.classList.add('i-svg');
        defs(svg, ids);
        const fondo = el('g', {}, svg);
        const nombres = {};
        const cables = {};
        const k = {
          svg: fondo,
          caja, sombra, texto, pastilla, foto, pc, switch_, router, servidor, nube, cartel, marca, bocadillo,
          cable(nombreCable, a, b, curva) { const c = cable(fondo, a, b, curva); cables[nombreCable] = c; return c; },
          nombre(n, e) { nombres[n] = e; return e; }
        };
        def.dibujar(k);

        /* Paquetes: uno por id, en una capa encima de todo. */
        const capaPaq = el('g', {}, svg);
        const paqs = {};
        def.pasos.forEach(p => (p.paq || []).forEach(q => {
          if (!paqs[q.id]) {
            const primero = def.pasos.map(x => (x.paq || []).find(y => y.id === q.id)).find(Boolean);
            paqs[q.id] = paquete(capaPaq, ids, q.color || primero.color, q.chips || primero.chips);
            nombres[q.id] = paqs[q.id].grupo;
            (paqs[q.id].chips).forEach((c, i) => { nombres[q.id + '.' + i] = c; });
          }
        }));

        /* Textos acumulados: los de cada paso valen hasta que otro los cambie. */
        const textosHasta = [];
        let acum = {};
        def.pasos.forEach((p, i) => { acum = Object.assign({}, acum, p.textos || {}); textosHasta[i] = acum; });
        const textosIniciales = {};
        Object.keys(nombres).forEach(n => {
          const t = nombres[n].querySelector && nombres[n].querySelector('text');
          if (t) textosIniciales[n] = t.textContent;
        });

        /* Cámara (17/11/2026): solo si algún paso la pide. */
        const usaCamara = def.pasos.some(x => x.camara);
        const TODO = [0, 0, 640, 360];
        function cam(j) {
          const c = def.pasos[Math.max(0, j)].camara;
          return c ? [c[0], c[1], c[2], c[2] * 360 / 640] : TODO;
        }

        /* Lista de paquetes y barra de capas (17/11/2026). */
        const usaRegistro = def.pasos.some(x => x.registro);
        let pintarRegistro = null;
        const cajaAnim = svg.closest('.anim');
        if (usaRegistro && cajaAnim) {
          const nombresCapas = def.capas || ['Ethernet', 'IP', 'Transporte', 'Aplicación'];
          const reg = document.createElement('div');
          reg.className = 'anim__registro';
          reg.innerHTML = '<p class="anim__registro-titulo">Paquetes que han pasado por la red</p>' +
            '<table class="anim__lista"><thead><tr><th scope="col">Nº</th><th scope="col">De</th><th scope="col">A</th><th scope="col">Mensaje</th></tr></thead><tbody></tbody></table>' +
            '<div class="anim__capas" aria-live="polite"></div>';
          cajaAnim.appendChild(reg);

          /* Ficha del paso (17/11/2026): quién envía, a quién y qué,
             debajo de la frase, sacada del registro del paso. */
          const ficha = document.createElement('p');
          ficha.className = 'anim__ficha';
          const frase = cajaAnim.querySelector('.anim__texto');
          if (frase) frase.after(ficha);

          /* Vista Secuencia (17/11/2026): los mismos mensajes como
             columnas (uno por aparato) y flechas que bajan en orden. */
          const escenaDiv = svg.parentNode;
          const vistas = document.createElement('div');
          vistas.className = 'anim__vistas';
          vistas.setAttribute('role', 'group');
          vistas.setAttribute('aria-label', 'Cómo verlo');
          const bRed = document.createElement('button');
          const bSeq = document.createElement('button');
          [[bRed, 'Red'], [bSeq, 'Secuencia']].forEach(([b, t]) => {
            b.type = 'button'; b.className = 'anim__vista'; b.textContent = t; vistas.appendChild(b);
          });
          escenaDiv.before(vistas);
          const seq = document.createElement('div');
          seq.className = 'anim__secuencia';
          seq.hidden = true;
          escenaDiv.after(seq);
          function vista(secuencia) {
            bRed.setAttribute('aria-pressed', String(!secuencia));
            bSeq.setAttribute('aria-pressed', String(secuencia));
            escenaDiv.hidden = secuencia;
            seq.hidden = !secuencia;
          }
          bRed.addEventListener('click', () => vista(false));
          bSeq.addEventListener('click', () => vista(true));
          vista(false);
          const NSs = 'http://www.w3.org/2000/svg';
          function pintarSecuencia(filas, todas) {
            const cols = [];
            todas.forEach(r => [r.de, r.a].forEach(n => { if (!cols.includes(n)) cols.push(n); }));
            const CW = 150, X0 = 75, Y0 = 58, FH = 50;
            const ancho = Math.max(2, cols.length) * CW;
            const alto = Y0 + Math.max(1, todas.length) * FH + 16;
            const x = n => X0 + cols.indexOf(n) * CW;
            const e = (t, a, padre, txt) => { const n = document.createElementNS(NSs, t); Object.keys(a).forEach(k => n.setAttribute(k, a[k])); if (txt != null) n.textContent = txt; padre.appendChild(n); return n; };
            const sv = document.createElementNS(NSs, 'svg');
            sv.setAttribute('viewBox', '0 0 ' + ancho + ' ' + alto);
            sv.setAttribute('role', 'img');
            sv.setAttribute('translate', 'no');
            sv.style.maxWidth = Math.round(ancho * 1.15) + 'px';
            sv.style.minWidth = Math.min(ancho, cols.length * 105) + 'px';
            sv.setAttribute('aria-label', filas.length
              ? filas.map((r, k) => (k + 1) + ': ' + r.de + ' a ' + r.a + ', ' + r.msg).join('. ')
              : 'Todavía no ha pasado ningún paquete');
            cols.forEach(n => {
              e('line', { x1: x(n), y1: Y0 - 18, x2: x(n), y2: alto - 6, class: 'sq-vida' }, sv);
              const w = Math.min(CW - 10, String(n).length * 8.6 + 22);
              e('rect', { x: x(n) - w / 2, y: 6, width: w, height: 30, rx: 8, class: 'sq-caja' }, sv);
              e('text', { x: x(n), y: 26, 'text-anchor': 'middle', class: 'sq-nombre' }, sv, n);
            });
            filas.forEach((r, k) => {
              const y = Y0 + k * FH + 26;
              const a = x(r.de), b = x(r.a);
              const c = 'sq-' + (r.color || 'azul') + (k === filas.length - 1 ? ' sq-actual' : '');
              const g = e('g', { class: c }, sv);
              if (a === b) {
                e('path', { d: `M${a},${y - 12} h34 v18 h-28`, class: 'sq-flecha' }, g);
                e('path', { d: `M${a + 6},${y + 6} l7,-4 v8 z`, class: 'sq-punta' }, g);
                e('text', { x: a + 42, y: y - 2, class: 'sq-msg' }, g, r.msg + (r.dato ? ' · ' + r.dato : ''));
              } else {
                const dir = b > a ? 1 : -1;
                e('line', { x1: a, y1: y, x2: b - dir * 8, y2: y, class: 'sq-flecha' }, g);
                e('path', { d: `M${b},${y} l${-dir * 10},-6 v12 z`, class: 'sq-punta' }, g);
                const t = r.msg + (r.dato ? ' · ' + r.dato : '');
                e('text', { x: (a + b) / 2, y: y - 8, 'text-anchor': 'middle', class: 'sq-msg' }, g, t);
              }
              e('text', { x: 8, y: y + 5, class: 'sq-num' }, g, String(k + 1));
            });
            seq.innerHTML = '';
            seq.appendChild(sv);
            if (!filas.length) {
              const p0 = document.createElement('p');
              p0.className = 'anim__secuencia-vacia';
              p0.textContent = 'Todavía no ha pasado ningún paquete. Pasa los pasos con ‹ ›.';
              seq.appendChild(p0);
            }
          }
          const cuerpo = reg.querySelector('tbody');
          const zonaCapas = reg.querySelector('.anim__capas');
          const tecnico = t => /\d|ff:/.test(t);
          const esc = t => String(t).replace(/&/g, '&amp;').replace(/</g, '&lt;');
          function verCapas(num, r) {
            zonaCapas.innerHTML = '<p class="anim__capas-titulo">Paquete ' + num + ' ' + (def.textoCapas || 'por capas') + ' (toca otro de la lista para verlo):</p>' +
              '<div class="anim__barra">' + nombresCapas.map((n, k) =>
                '<div class="anim__capa anim__capa--' + (k + 1) + '"><b translate="no">' + esc(n) + '</b><span' +
                (tecnico(r.capas[k] || '') ? ' translate="no"' : '') + '>' + esc(r.capas[k] || '') + '</span></div>').join('') + '</div>';
          }
          let ultimo = -1;
          pintarRegistro = function (i) {
            if (i === ultimo) return;
            ultimo = i;
            let ini = i;
            while (ini > 0 && !def.pasos[ini].registroNuevo) ini--;
            let fin = i;
            while (fin < def.pasos.length - 1 && !def.pasos[fin + 1].registroNuevo) fin++;
            const filas = [], todas = [];
            for (let j = ini; j <= fin; j++) if (def.pasos[j].registro) { todas.push(def.pasos[j].registro); if (j <= i) filas.push(def.pasos[j].registro); }
            pintarSecuencia(filas, todas);
            const rp = def.pasos[i].registro;
            ficha.innerHTML = rp
              ? '<span><b>Envía</b> ' + esc(rp.de) + '</span><span><b>A</b> ' + esc(rp.a) + '</span><span><b>Mensaje</b> <span class="anim__punto anim__punto--' + (rp.color || 'azul') + '" aria-hidden="true"></span>' + esc(rp.msg) + (rp.dato ? ' · ' + esc(rp.dato) : '') + '</span>'
              : '';
            cuerpo.innerHTML = '';
            zonaCapas.innerHTML = '';
            if (!filas.length) {
              cuerpo.innerHTML = '<tr class="anim__lista-vacia"><td colspan="4">Todavía no ha pasado ningún paquete.</td></tr>';
              return;
            }
            const botones = [];
            filas.forEach((r, k) => {
              const tr = document.createElement('tr');
              tr.innerHTML = '<td translate="no">' + (k + 1) + '</td><td>' + esc(r.de) + '</td><td>' + esc(r.a) + '</td>' +
                '<td><button type="button" class="anim__ver" aria-pressed="false"><span class="anim__punto anim__punto--' +
                (r.color || 'azul') + '" aria-hidden="true"></span><span translate="no">' + esc(r.msg) + '</span>' +
                (r.dato ? ' · ' + esc(r.dato) : '') + '</button></td>';
              const b = tr.querySelector('button');
              botones.push(b);
              b.addEventListener('click', () => {
                botones.forEach(x => { x.setAttribute('aria-pressed', 'false'); x.closest('tr').classList.remove('es-elegida'); });
                b.setAttribute('aria-pressed', 'true');
                tr.classList.add('es-elegida');
                verCapas(k + 1, r);
              });
              cuerpo.appendChild(tr);
            });
            const b = botones[botones.length - 1];
            b.setAttribute('aria-pressed', 'true');
            b.closest('tr').classList.add('es-elegida');
            verCapas(filas.length, filas[filas.length - 1]);
          };
        }

        function opacidad(n, i, p) {
          const ahora = (def.pasos[i].ver || []).includes(n);
          const antes = i > 0 && (def.pasos[i - 1].ver || []).includes(n);
          if (ahora && antes) return 1;
          if (ahora) return p;
          if (antes) return 1 - p;
          return 0;
        }

        return function pintar(i, p) {
          const paso = def.pasos[i];
          /* elementos con nombre que se encienden y apagan */
          Object.keys(nombres).forEach(n => {
            if (paqs[n] || n.includes('.')) return;
            /* Lo que tiene nombre se ve solo en los pasos que lo ponen en
               «ver». Excepción: lo que solo se nombra para cambiarle el
               texto (filas de una tabla), que se ve siempre. */
            const enVer = def.pasos.some(x => (x.ver || []).includes(n));
            const enTextos = def.pasos.some(x => x.textos && x.textos[n] !== undefined);
            if (!enVer && enTextos) return;
            nombres[n].style.opacity = opacidad(n, i, p);
          });
          /* textos */
          const t = textosHasta[i];
          Object.keys(nombres).forEach(n => {
            const nuevo = t[n] !== undefined ? t[n] : textosIniciales[n];
            if (nuevo === undefined) return;
            const e = nombres[n];
            if (e.ajustar) e.ajustar(nuevo);
            else { const tx = e.tagName === 'text' ? e : e.querySelector('text'); if (tx) tx.textContent = nuevo; }
          });
          /* cables */
          Object.keys(cables).forEach(c => {
            const on = (paso.luz || []).includes(c) && p < 1;
            cables[c].luz.classList.toggle('es-on', on);
          });
          /* paquetes */
          Object.keys(paqs).forEach(id => {
            const q = (paso.paq || []).find(x => x.id === id);
            const pq = paqs[id];
            if (!q) { pq.grupo.style.opacity = 0; return; }
            let u = p;
            let op = 1;
            if (q.cae) {
              u = Math.min(p, 0.55);
              op = p < 0.7 ? 1 : 1 - (p - 0.7) / 0.6;
            } else if (q.va) {
              op = p < 0.85 ? 1 : Math.max(0, 1 - (p - 0.85) / 0.15);
            }
            const pos = enRuta(q.ruta, u);
            pq.grupo.setAttribute('transform', `translate(${pos[0].toFixed(1)},${pos[1].toFixed(1)})`);
            pq.grupo.style.opacity = Math.max(0, op);
            pq.cruz.style.display = q.cae && p > 0.5 ? '' : 'none';
          });
          /* cámara */
          if (usaCamara) {
            const a = cam(i === 0 ? 0 : i - 1), b = cam(i);
            svg.setAttribute('viewBox', a.map((v, k) => A.mezcla(v, b[k], p).toFixed(1)).join(' '));
          }
          if (pintarRegistro) pintarRegistro(i);
          if (def.pintar) def.pintar(i, p, nombres);
        };
      }
    });
  }

  window.ISO = { animacion, caja, enRuta };
})();
