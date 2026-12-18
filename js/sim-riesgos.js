/* ============================================================
   Simulaciones de la Unidad 2 de Instalaciones (prevención de
   riesgos laborales), 29/10/2026. Usan el marco de js/simulador.js
   y van en tema.html después de él.

   evalua-riesgos  S3 «Evalúa y baja el riesgo»: tres peligros del
                   taller con la probabilidad y la consecuencia que
                   ha estimado el técnico; el alumno saca la
                   valoración con la matriz, elige la medida que baja
                   el riesgo y vuelve a valorarlo.
   ordena-taller   S4 «Ordena el taller»: siete cosas del taller; cinco
                   son peligros (uno de cada riesgo del lugar de
                   trabajo, la caída de objetos dos veces) y dos están
                   bien y no hay que tocarlas.
   coloca-puesto   S6 «Coloca el puesto»: silla, respaldo, pantalla,
                   ventana y teclado, con el dibujo del puesto y lo
                   que notarías con cada cosa mal colocada.

   Cada una va enlazada a una pregunta obligatoria («(Actividad 1)»).
   El dibujo del puesto (18/12/2026) usa imágenes de Canva recortadas
   y las variables --puesto-* (iguales en los dos temas).
   ============================================================ */

(function () {
  'use strict';
  if (typeof window.registrarSimulacion !== 'function') return;

  function select(opciones, valor, etiqueta) {
    const s = document.createElement('select');
    s.className = 'lab__entrada sim__select';
    if (etiqueta) s.setAttribute('aria-label', etiqueta);
    opciones.forEach(([v, t]) => {
      const o = document.createElement('option');
      o.value = v;
      o.textContent = t;
      if (v === '') { o.disabled = true; o.hidden = true; } /* «Elige…»: rótulo, no opción (09/11/2026) */
      if (v === valor) o.selected = true;
      s.appendChild(o);
    });
    return s;
  }

  /* ============================================================
     S3 · Evalúa y baja el riesgo
     ============================================================ */
  const P = { B: 'Baja', M: 'Media', A: 'Alta' };
  const CO = { LD: 'Ligeramente dañino', D: 'Dañino', ED: 'Extremadamente dañino' };
  const MATRIZ = {
    B: { LD: 'T', D: 'TO', ED: 'M' },
    M: { LD: 'TO', D: 'M', ED: 'I' },
    A: { LD: 'M', D: 'I', ED: 'IN' },
  };
  const NOMBRE = { T: 'Trivial', TO: 'Tolerable', M: 'Moderado', I: 'Importante', IN: 'Intolerable' };

  const PELIGROS = [
    {
      nombre: 'Una regleta enchufada a otra regleta, llena de aparatos',
      riesgo: 'incendio por sobrecarga',
      p: 'M', c: 'ED',
      medidas: [
        { t: 'Poner un extintor al lado', mal: 'El extintor sirve cuando ya hay fuego. Aquí hay que conseguir que no empiece.' },
        { t: 'Quitar la segunda regleta y repartir los aparatos en los enchufes de la pared', ok: true, p: 'B', c: 'ED', por: 'Sin sobrecarga, es muy difícil que se caliente y arda: baja la probabilidad. Si ardiera, el daño seguiría siendo igual de grave.' },
        { t: 'Tapar la regleta con una caja para que no estorbe', mal: '¡Peor! Si se calienta, el cartón es combustible. Y lo que está tapado nadie lo revisa.' },
      ],
    },
    {
      nombre: 'Cajas de material apiladas hasta lo alto de la estantería',
      riesgo: 'caída de objetos',
      p: 'M', c: 'D',
      medidas: [
        { t: 'Que todos lleven casco en el taller', mal: 'El EPI va lo último. Antes hay que quitar el peligro: que no haya cajas que se puedan caer.' },
        { t: 'Bajar lo pesado a las baldas de abajo y no apilar más alto de lo que alcanzas', ok: true, p: 'B', c: 'D', por: 'Con lo pesado abajo y nada apilado de más, casi nunca se cae nada: baja la probabilidad.' },
        { t: 'Poner una señal de «cuidado» en la estantería', mal: 'La señal avisa, pero las cajas siguen ahí arriba. Si un peligro se puede quitar, se quita.' },
      ],
    },
    {
      nombre: 'Cortar canaleta sin gafas',
      riesgo: 'virutas que saltan a los ojos',
      p: 'A', c: 'D',
      medidas: [
        { t: 'Cortar con guantes', mal: 'Las virutas saltan a los ojos, no a las manos: los guantes no protegen de este riesgo.' },
        { t: 'Cortar más deprisa para acabar antes', mal: 'Con prisas saltan las mismas virutas o más. No baja nada.' },
        { t: 'Ponerse gafas de protección al cortar', ok: true, p: 'A', c: 'LD', por: 'Las virutas seguirán saltando (la probabilidad no cambia), pero ya no llegan al ojo: baja la consecuencia.' },
      ],
    },
  ];

  registrarSimulacion('evalua-riesgos', {
    ventana: 'Evaluación de riesgos · Taller de redes',
    mision: [
      'Valora los tres riesgos con la matriz.',
      'Elige para cada uno una medida que lo baje.',
      'Vuelve a valorar los tres después de la medida.',
    ],
    final: 'Los tres peligros han bajado de valoración. Fíjate en cada uno: ¿la medida bajó la probabilidad o la consecuencia? Y los guantes no valían al cortar canaleta: el peligro eran las virutas en los ojos.',
    crear(ctx) {
      const { el, boton, pantalla } = ctx;
      const est = PELIGROS.map(() => ({ fase: 0, medida: null }));

      function revisar() {
        const f = n => est.every(e => e.fase >= n);
        if (f(1)) ctx.cumple(0); else ctx.deshace(0);
        if (f(2)) ctx.cumple(1); else ctx.deshace(1);
        if (f(3)) ctx.cumple(2); else ctx.deshace(2);
      }

      function botonesValoracion(caja, p, c, alAcertar, quien) {
        const fila = el('div', 'lab__fila');
        fila.setAttribute('role', 'group');
        fila.setAttribute('aria-label', 'Valoración');
        const msg = el('div');
        msg.setAttribute('aria-live', 'polite');
        Object.keys(NOMBRE).forEach(k => {
          const b = boton(NOMBRE[k]);
          b.addEventListener('click', () => {
            msg.innerHTML = '';
            if (k === MATRIZ[p][c]) {
              alAcertar(k);
            } else {
              ctx.falla(`${quien}: «${NOMBRE[k]}» no es.`);
              msg.appendChild(ctx.aviso(`Busca en la matriz la fila «${P[p]}» y la columna «${CO[c]}». Donde se cruzan está la valoración.`));
            }
          });
          fila.appendChild(b);
        });
        caja.appendChild(fila);
        caja.appendChild(msg);
      }

      function pintar() {
        pantalla.innerHTML = '';
        pantalla.appendChild(el('p', 'sim__ayuda', 'El técnico de prevención ya ha estimado la probabilidad y la consecuencia de cada riesgo. Tú sacas la valoración con la matriz de la sesión y decides la medida.'));
        PELIGROS.forEach((pe, i) => {
          const e = est[i];
          const caja = el('div', 'sim__mensaje');
          caja.appendChild(el('p', 'sim__h', `${i + 1}. ${pe.nombre}`));
          caja.appendChild(el('p', null, `Riesgo: ${pe.riesgo}.`));
          caja.appendChild(el('p', 'sim__etiqueta', `Probabilidad: ${P[pe.p]} · Consecuencia: ${CO[pe.c]}`));
          if (e.fase === 0) {
            caja.appendChild(el('p', null, '¿Qué valoración tiene?'));
            botonesValoracion(caja, pe.p, pe.c, k => {
              e.fase = 1;
              ctx.apunta(`${pe.nombre}: ${P[pe.p]} × ${CO[pe.c]} = ${NOMBRE[k]}.`);
              revisar();
              pintar();
            }, pe.nombre);
          } else {
            caja.appendChild(el('p', null, `Valoración: ${NOMBRE[MATRIZ[pe.p][pe.c]]}.`));
          }
          if (e.fase === 1) {
            caja.appendChild(el('p', null, '¿Qué medida lo baja?'));
            const fila = el('div', 'lab__fila');
            const msg = el('div');
            msg.setAttribute('aria-live', 'polite');
            pe.medidas.forEach(m => {
              const b = boton(m.t);
              b.addEventListener('click', () => {
                msg.innerHTML = '';
                if (m.ok) {
                  e.fase = 2;
                  e.medida = m;
                  ctx.apunta(`${pe.nombre}: medida «${m.t}».`);
                  revisar();
                  pintar();
                } else {
                  ctx.falla(`${pe.nombre}: «${m.t}».`);
                  msg.appendChild(ctx.aviso(m.mal));
                }
              });
              fila.appendChild(b);
            });
            caja.appendChild(fila);
            caja.appendChild(msg);
          }
          if (e.fase >= 2) {
            const m = e.medida;
            caja.appendChild(el('p', null, `Medida: ${m.t}.`));
            caja.appendChild(el('p', 'sim__ayuda', m.por));
            caja.appendChild(el('p', 'sim__etiqueta', `Ahora: probabilidad ${P[m.p]} · consecuencia ${CO[m.c]}`));
          }
          if (e.fase === 2) {
            caja.appendChild(el('p', null, '¿Qué valoración tiene ahora?'));
            botonesValoracion(caja, e.medida.p, e.medida.c, k => {
              e.fase = 3;
              ctx.apunta(`${pe.nombre}: después, ${P[e.medida.p]} × ${CO[e.medida.c]} = ${NOMBRE[k]}.`);
              revisar();
              pintar();
            }, pe.nombre + ' (después)');
          }
          if (e.fase === 3) {
            caja.appendChild(ctx.aviso(`De ${NOMBRE[MATRIZ[pe.p][pe.c]]} a ${NOMBRE[MATRIZ[e.medida.p][e.medida.c]]}.`, 'ok'));
          }
          pantalla.appendChild(caja);
        });
      }
      pintar();
    },
  });

  /* ============================================================
     S4 · Ordena el taller
     ============================================================ */
  const COSAS = [
    {
      id: 'latiguillo', icono: '〰️', nombre: 'Un latiguillo cruzando el pasillo', arreglado: 'Latiguillo guardado en su estantería',
      opciones: [
        { t: 'Pasar por encima con cuidado', mal: 'Tú tendrás cuidado, pero el siguiente que pase con una caja en brazos no lo verá.' },
        { t: 'Recogerlo y guardarlo en su estantería', ok: 0, hecho: 'Latiguillo recogido: evita una caída al mismo nivel.' },
      ],
    },
    {
      id: 'silla', icono: '🪑', nombre: 'Un compañero subido a una silla con ruedas para llegar a la pared', arreglado: 'El compañero usa la escalera de tijera, abierta del todo',
      opciones: [
        { t: 'Que alguien le sujete la silla', mal: 'Una silla con ruedas se escapa aunque la sujeten. Para subir, solo escaleras homologadas.' },
        { t: 'Que baje y use la escalera de tijera, abierta del todo', ok: 1, hecho: 'Silla cambiada por la escalera: evita una caída a distinto nivel.' },
      ],
    },
    {
      id: 'herramientas', icono: '🪜', nombre: 'Herramientas dejadas en el último peldaño de la escalera', arreglado: 'Herramientas en el cinturón portaherramientas',
      opciones: [
        { t: 'Llevarlas en el cinturón portaherramientas', ok: 2, hecho: 'Herramientas al cinturón: evita una caída de objetos.' },
        { t: 'Dejarlas, que luego hacen falta', mal: 'Al mover la escalera caen encima del que sujeta. Y arriba tienes que tener las manos libres.' },
      ],
    },
    {
      id: 'bobina', icono: '📦', nombre: 'Una bobina de cable de 10 kg en la balda de arriba', arreglado: 'Bobina en la balda de abajo',
      opciones: [
        { t: 'Bajarla a la balda de abajo', ok: 2, hecho: 'Bobina abajo: evita una caída de objetos (y cogerla por encima de la cabeza).' },
        { t: 'Ponerle las cajas de conectores encima para que no se mueva', mal: 'Así hay todavía más peso arriba. Lo pesado va abajo.' },
      ],
    },
    {
      id: 'rack', icono: '🚪', nombre: 'La puerta del rack abierta en medio del paso', arreglado: 'Puerta del rack cerrada',
      opciones: [
        { t: 'Dejarla abierta, que vuelvo en cinco minutos', mal: 'En cinco minutos alguien se da con la esquina. Se cierra aunque vayas a volver.' },
        { t: 'Cerrarla', ok: 3, hecho: 'Puerta del rack cerrada: evita golpes contra objetos.' },
      ],
    },
    {
      id: 'extintor', icono: '🧯', nombre: 'El extintor, colgado en la pared y sin nada delante', bien: 'Está bien así: a la vista y sin nada que lo tape. No hay que tocarlo.',
      opciones: [
        { t: 'Guardarlo en el armario para que no estorbe', mal: 'Un extintor guardado no se encuentra cuando hace falta. Tiene que estar a la vista y sin nada delante.' },
        { t: 'Dejarlo como está', bueno: true },
      ],
    },
    {
      id: 'conectores', icono: '🗃️', nombre: 'Cajas de conectores RJ-45 en la balda de arriba', bien: 'Está bien: lo ligero puede ir arriba.',
      opciones: [
        { t: 'Bajarlas al suelo', mal: 'En el suelo estorban y hacen tropezar. Lo ligero puede ir arriba; lo pesado, abajo.' },
        { t: 'Dejarlas como están', bueno: true },
      ],
    },
  ];

  registrarSimulacion('ordena-taller', {
    ventana: 'Taller de redes · antes de empezar la clase',
    mision: [
      'Quita lo que puede hacer tropezar a alguien.',
      'Arregla lo que puede hacer caer a alguien desde una altura.',
      'Arregla las dos cosas que pueden caer encima de alguien.',
      'Arregla lo que puede golpear a alguien que pasa.',
    ],
    final: 'Taller en orden: cinco peligros arreglados, uno o dos de cada riesgo del lugar de trabajo. Y lo que ya estaba bien, se queda como estaba.',
    crear(ctx) {
      const { el, boton, pantalla } = ctx;
      const hecho = {};
      let sel = null;

      function revisar() {
        const ok = idx => COSAS.filter(c => c.opciones.some(o => o.ok === idx)).every(c => hecho[c.id]);
        [0, 1, 2, 3].forEach(i => (ok(i) ? ctx.cumple(i) : ctx.deshace(i)));
      }

      function pintar(aviso) {
        pantalla.innerHTML = '';
        pantalla.appendChild(el('p', 'sim__ayuda', 'Toca cada cosa del taller y decide qué haces. Cuidado: no todo está mal.'));
        const lista = el('div', 'lab__fila');
        COSAS.forEach(c => {
          const t = hecho[c.id] ? '✓ ' + c.arreglado : `${c.icono} ${c.nombre}`;
          const b = boton(t, 'lab__boton' + (sel === c ? ' lab__boton--activo' : ''));
          b.setAttribute('aria-pressed', String(sel === c));
          if (hecho[c.id]) b.disabled = true;
          b.addEventListener('click', () => { sel = c; pintar(); });
          lista.appendChild(b);
        });
        pantalla.appendChild(lista);
        if (sel && !hecho[sel.id]) {
          const caja = el('div', 'sim__mensaje');
          caja.appendChild(el('p', 'sim__h', `${sel.icono} ${sel.nombre}`));
          caja.appendChild(el('p', null, '¿Qué haces?'));
          const fila = el('div', 'lab__fila');
          sel.opciones.forEach(o => {
            const b = boton(o.t);
            b.addEventListener('click', () => {
              const c = sel;
              if (o.mal) {
                ctx.falla(`${c.nombre}: «${o.t}».`);
                pintar(ctx.aviso(o.mal));
              } else if (o.bueno) {
                ctx.apunta(`${c.nombre}: ${c.bien}`);
                sel = null;
                pintar(ctx.aviso(c.bien, 'ok'));
              } else {
                hecho[c.id] = true;
                sel = null;
                ctx.apunta(o.hecho);
                revisar();
                pintar(ctx.aviso(o.hecho, 'ok'));
              }
            });
            fila.appendChild(b);
          });
          caja.appendChild(fila);
          pantalla.appendChild(caja);
        }
        if (aviso) pantalla.appendChild(aviso);
      }
      pintar();
    },
  });

  /* ============================================================
     S6 · Coloca el puesto
     ============================================================ */
  /* Dibujo del puesto (18/12/2026, Carles: «se ve muy pobre»). Capas de
     Canva recortadas (img/u2/puesto/*.webp: persona en 6 posturas, silla,
     mesa, monitor, teclado, ventana y libros) colocadas en un SVG de 900×506
     según los ajustes. Encima, en SVG: la luz de la ventana, la línea de la
     vista con los centímetros y un punto rojo en cada parte del cuerpo que
     molesta. Colores en variables --puesto-* (iguales en los dos temas). */
  const RUTA_PUESTO = 'data/instalaciones/prevencion-riesgos/img/u2/puesto/';
  /* Posturas: archivo, tamaño en px del recorte, cadera (apoyo en el asiento),
     ojo, cuello, espalda, piernas y manos, en px del recorte. */
  const POSTURA = {
    'encorvado-bien':  { w: 411, h: 641, cadera: [10, 370], ojo: [280, 96], cuello: [225, 150], espalda: [45, 170], piernas: [320, 470], manos: [370, 240] },
    'encorvado-alta':  { w: 399, h: 657, cadera: [20, 370], ojo: [270, 100], cuello: [215, 150], espalda: [45, 170], piernas: [330, 560], manos: [360, 245] },
    'encorvado-baja':  { w: 669, h: 953, k: 0.27, cadera: [80, 636], ojo: [430, 190], cuello: [330, 215], espalda: [60, 300], piernas: [500, 520], manos: [640, 350] },
    'recto-bien':      { w: 401, h: 693, cadera: [10, 430], ojo: [120, 66], cuello: [90, 130], espalda: [20, 300], piernas: [310, 560], manos: [330, 310] },
    'recto-alta':      { w: 374, h: 691, cadera: [10, 430], ojo: [120, 64], cuello: [90, 128], espalda: [20, 300], piernas: [320, 600], manos: [330, 305] },
    'recto-baja':      { w: 618, h: 1062, k: 0.27, cadera: [30, 710], ojo: [180, 130], cuello: [100, 220], espalda: [30, 450], piernas: [470, 600], manos: [590, 430] },
  };
  const K = 0.49;          // px del recorte → px del dibujo
  const SUELO = 470, MESA = 290, BORDE = 440, CADERA_X = 300;
  const ASIENTO = { bien: 343, alta: 300 };

  function dibujoPuesto(s) {
    const pos = POSTURA[`${s.respaldo ? 'recto' : 'encorvado'}-${s.silla}`];
    const k = pos.k || K;
    // con la silla muy baja, el asiento queda donde los pies tocan el suelo
    const asiento = s.silla === 'baja' ? SUELO - (pos.h - pos.cadera[1]) * k : ASIENTO[s.silla];
    const px = ([x, y]) => [CADERA_X + (x - pos.cadera[0]) * k, asiento + (y - pos.cadera[1]) * k];
    const ojo = px(pos.ojo);
    const img = (n, x, y, w, h, extra) => `<image href="${RUTA_PUESTO}${n}.webp" x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${w.toFixed(1)}" height="${h.toFixed(1)}"${extra || ''}/>`;
    let g = '';
    // pared y suelo
    g += `<rect width="900" height="${SUELO}" class="pu-pared"/><rect y="${SUELO}" width="900" height="36" class="pu-suelo"/><rect y="${SUELO - 10}" width="900" height="10" class="pu-zocalo"/>`;
    // ventana
    const VEN = { 'detras-pantalla': [735, 60], 'detras-ti': [135, 60], lado: [395, 30] }[s.ventana];
    g += img('ventana', VEN[0], VEN[1], 130, 127);
    // mesa (632×419 px → 0,43)
    g += img('mesa', BORDE - 4, MESA - 3, 272, SUELO - MESA + 3);
    // pantalla: x según la distancia, alto según el ajuste (panel 102×447 px)
    const PH = 82, PW = 102 * PH / 447;
    const pX = BORDE + 6 + s.distancia * 2.2;                     // cara de la pantalla
    let pTop = s.altura === 'bien' ? ojo[1] - 6 : s.altura === 'arriba' ? ojo[1] - 82 : MESA - PH - 8;
    pTop = Math.min(pTop, MESA - PH - 8);
    const pBot = pTop + PH;
    let pieY = MESA;
    if (MESA - pBot > 45) {                                       // libros debajo del pie
      g += img('libros', pX - 14, MESA - 46, 70, 46);
      pieY = MESA - 46;
    }
    g += `<rect x="${(pX + PW - 4).toFixed(1)}" y="${(pBot - 30).toFixed(1)}" width="7" height="${Math.max(pieY - pBot + 30, 0).toFixed(1)}" class="pu-pie"/>`;
    g += `<rect x="${(pX - 6).toFixed(1)}" y="${(pieY - 5).toFixed(1)}" width="44" height="5" rx="2" class="pu-pie"/>`;
    g += img('monitor', pX, pTop, PW, PH);
    // luz de la ventana
    const pCen = [pX + 2, pTop + PH / 2];
    if (s.ventana === 'detras-pantalla') {
      g += `<polygon points="${VEN[0] + 4},${VEN[1] + 15} ${VEN[0] + 4},${VEN[1] + 115} ${ojo[0] + 4},${ojo[1] + 8} ${ojo[0] + 4},${ojo[1] - 8}" class="pu-luz"/>`;
      g += `<circle cx="${(ojo[0] + 4).toFixed(1)}" cy="${ojo[1].toFixed(1)}" r="16" class="pu-destello"/>`;
    } else if (s.ventana === 'detras-ti') {
      g += `<polygon points="${VEN[0] + 126},${VEN[1] + 15} ${VEN[0] + 126},${VEN[1] + 115} ${pX + 2},${pBot.toFixed(1)} ${pX + 2},${pTop.toFixed(1)}" class="pu-luz"/>`;
      g += `<circle cx="${pCen[0].toFixed(1)}" cy="${pCen[1].toFixed(1)}" r="16" class="pu-destello"/>`;
    } else {
      g += `<polygon points="${VEN[0] + 8},${VEN[1] + 122} ${VEN[0] + 122},${VEN[1] + 122} ${VEN[0] + 200},${MESA} ${VEN[0] - 40},${MESA}" class="pu-luz pu-luz--suave"/>`;
    }
    // teclado
    g += img('teclado', BORDE + (s.teclado ? 24 : -8), MESA - 9, 64, 10);
    // silla (363 px de ancho; asiento en y 288, respaldo hasta x 100, columna en x 177-206):
    // la base se queda en el suelo y el asiento sube o baja
    const C = 0.48, sx = CADERA_X - 100 * C;
    const baseY = SUELO - 152 * C;
    g += `<rect x="${(sx + 179 * C).toFixed(1)}" y="${(asiento + 80 * C).toFixed(1)}" width="${(26 * C).toFixed(1)}" height="${Math.max(baseY - asiento - 70 * C, 0).toFixed(1)}" class="pu-pie"/>`;
    g += img('silla-base', sx, baseY, 363 * C, 152 * C);
    g += img('silla-arriba', sx, asiento - 288 * C, 363 * C, 372 * C);
    // persona
    g += img(`persona-${s.respaldo ? 'recto' : 'encorvado'}-${s.silla}`, CADERA_X - pos.cadera[0] * k, asiento - pos.cadera[1] * k, pos.w * k, pos.h * k);
    // la vista: de los ojos al centro de la pantalla, con los cm
    g += `<line x1="${ojo[0].toFixed(1)}" y1="${ojo[1].toFixed(1)}" x2="${pX.toFixed(1)}" y2="${pCen[1].toFixed(1)}" class="pu-vista"/>`;
    const mx = ojo[0] + (pX - ojo[0]) * 0.62, my = ojo[1] + (pCen[1] - ojo[1]) * 0.62 - 24;
    g += `<g class="pu-cm"><rect x="${(mx - 40).toFixed(1)}" y="${(my - 16).toFixed(1)}" width="80" height="28" rx="14"/><text x="${mx.toFixed(1)}" y="${(my + 5).toFixed(1)}" text-anchor="middle" translate="no">${s.distancia} cm</text></g>`;
    // puntos rojos donde molesta
    const marcas = [];   // [punto, texto, dx, dy, ancla]: cada rótulo hacia su lado para que no se pisen
    if (s.silla !== 'bien') marcas.push([px(pos.piernas), 'piernas', 22, 30, 'start']);
    if (!s.respaldo) marcas.push([px(pos.espalda), 'espalda', -22, 8, 'end']);
    if (s.altura !== 'bien' || !s.respaldo) marcas.push([px(pos.cuello), 'cuello', -14, -22, 'end']);
    if (s.distancia < 40 || s.distancia > 80 || s.ventana !== 'lado') marcas.push([ojo, 'ojos', 6, -24, 'start']);
    if (!s.teclado) marcas.push([px(pos.manos), 'muñecas', 10, 40, 'start']);
    marcas.forEach(([[x, y], t, dx, dy, ancla]) => {
      g += `<g class="pu-marca"><circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="17" class="pu-marca__aro"/><circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="6" class="pu-marca__punto"/>`;
      g += `<text x="${(x + dx).toFixed(1)}" y="${(y + dy).toFixed(1)}" text-anchor="${ancla}">${t}</text></g>`;
    });
    if (!marcas.length) g += `<g class="pu-ok"><rect x="380" y="16" width="260" height="44" rx="22"/><text x="510" y="45" text-anchor="middle">✓ Estás cómodo</text></g>`;
    return `<svg viewBox="120 0 780 506" class="pu-svg" role="img" aria-hidden="true" focusable="false">${g}</svg>`;
  }

  registrarSimulacion('coloca-puesto', {
    ventana: 'Tu puesto con ordenador',
    mision: [
      'Ajusta la silla: muslos horizontales, pies apoyados y espalda apoyada.',
      'Pon la pantalla a buena distancia y a buena altura.',
      'Colócala bien respecto a la ventana.',
      'Deja sitio delante del teclado para las muñecas.',
    ],
    final: 'Así queda bien: espalda apoyada y pies en el suelo, pantalla a 40 cm o más con el borde de arriba a la altura de los ojos, ventana de lado y teclado a la altura de los codos.',
    crear(ctx) {
      const { el, pantalla } = ctx;
      const s = { silla: 'alta', respaldo: false, distancia: 30, altura: 'abajo', ventana: 'detras-pantalla', teclado: false };
      const dibujo = el('div', 'sim__vista');
      const notas = el('ul');
      notas.setAttribute('aria-live', 'polite');

      function sintomas() {
        const n = [];
        if (s.silla === 'alta') n.push('Los pies te cuelgan y se te duermen las piernas.');
        if (s.silla === 'baja') n.push('Las rodillas te quedan por encima de las caderas y te duele la espalda.');
        if (!s.respaldo) n.push('Estás echado hacia delante, sin apoyar la espalda: al rato te duele.');
        if (s.distancia < 40) n.push('La pantalla está demasiado cerca: te escuecen los ojos.');
        if (s.distancia > 80) n.push('La pantalla está tan lejos que te inclinas para leer.');
        if (s.altura === 'abajo') n.push('Miras hacia abajo todo el rato: te duele el cuello.');
        if (s.altura === 'arriba') n.push('Levantas la barbilla para mirar: te duele la nuca.');
        if (s.ventana === 'detras-pantalla') n.push('La luz de la ventana te da de cara y te deslumbra.');
        if (s.ventana === 'detras-ti') n.push('La ventana se refleja en la pantalla y no ves bien.');
        if (!s.teclado) n.push('El teclado está en el borde: las muñecas quedan en el aire.');
        return n;
      }

      function actualizar(texto) {
        dibujo.innerHTML = dibujoPuesto(s);
        notas.innerHTML = '';
        const n = sintomas();
        if (n.length === 0) notas.appendChild(el('li', null, 'Estás cómodo: no notas nada raro.'));
        n.forEach(t => notas.appendChild(el('li', 'sim__peligro', t)));
        const ok = [
          s.silla === 'bien' && s.respaldo,
          s.distancia >= 40 && s.distancia <= 80 && s.altura === 'bien',
          s.ventana === 'lado',
          s.teclado,
        ];
        ok.forEach((v, i) => (v ? ctx.cumple(i) : ctx.deshace(i)));
        if (texto) ctx.apunta(texto);
      }

      pantalla.appendChild(el('p', 'sim__ayuda', 'Así está el puesto ahora. Cambia cada cosa y mira el dibujo y «Lo que notas».'));
      pantalla.appendChild(dibujo);
      pantalla.appendChild(el('p', 'sim__h', 'Lo que notas'));
      pantalla.appendChild(notas);

      const ajustes = el('div', 'sim__dos');
      function campo(texto, control) {
        const l = el('label', 'sim__campo');
        l.appendChild(el('span', 'sim__ayuda', texto));
        l.appendChild(control);
        ajustes.appendChild(l);
      }
      const sSilla = select([['baja', 'Muy baja'], ['bien', 'A la altura justa'], ['alta', 'Muy alta']], s.silla, 'Altura de la silla');
      sSilla.addEventListener('change', () => { s.silla = sSilla.value; actualizar(`Silla: ${sSilla.selectedOptions[0].textContent.toLowerCase()}.`); });
      campo('Altura de la silla', sSilla);
      const sResp = select([['no', 'Echado hacia delante'], ['si', 'Espalda apoyada']], 'no', 'Respaldo');
      sResp.addEventListener('change', () => { s.respaldo = sResp.value === 'si'; actualizar(`Respaldo: ${sResp.selectedOptions[0].textContent.toLowerCase()}.`); });
      campo('Respaldo', sResp);

      const dist = document.createElement('input');
      dist.type = 'range';
      dist.min = '20';
      dist.max = '100';
      dist.step = '5';
      dist.value = String(s.distancia);
      dist.style.width = '100%';
      dist.style.accentColor = 'var(--accent)';
      const dTexto = el('span', 'sim__etiqueta', `${s.distancia} cm`);
      dist.setAttribute('aria-valuetext', `${s.distancia} centímetros`);
      dist.addEventListener('input', () => {
        s.distancia = Number(dist.value);
        dTexto.textContent = `${s.distancia} cm`;
        dist.setAttribute('aria-valuetext', `${s.distancia} centímetros`);
        actualizar();
      });
      dist.addEventListener('change', () => ctx.apunta(`Pantalla a ${s.distancia} cm.`));
      const lDist = el('label', 'sim__campo');
      lDist.appendChild(el('span', 'sim__ayuda', 'Distancia de los ojos a la pantalla'));
      lDist.appendChild(dist);
      lDist.appendChild(dTexto);
      ajustes.appendChild(lDist);

      const sAlt = select([['abajo', 'Muy baja'], ['bien', 'Borde a la altura de los ojos'], ['arriba', 'Muy alta']], s.altura, 'Altura de la pantalla');
      sAlt.addEventListener('change', () => { s.altura = sAlt.value; actualizar(`Pantalla: ${sAlt.selectedOptions[0].textContent.toLowerCase()}.`); });
      campo('Altura de la pantalla', sAlt);
      const sVen = select([['detras-pantalla', 'Detrás de la pantalla'], ['detras-ti', 'Detrás de mí'], ['lado', 'A un lado']], s.ventana, 'Dónde queda la ventana');
      sVen.addEventListener('change', () => { s.ventana = sVen.value; actualizar(`Ventana: ${sVen.selectedOptions[0].textContent.toLowerCase()}.`); });
      campo('Dónde queda la ventana', sVen);
      const sTec = select([['borde', 'En el borde de la mesa'], ['sitio', 'Con 10 cm delante']], 'borde', 'Teclado');
      sTec.addEventListener('change', () => { s.teclado = sTec.value === 'sitio'; actualizar(`Teclado: ${sTec.selectedOptions[0].textContent.toLowerCase()}.`); });
      campo('Teclado', sTec);

      pantalla.appendChild(el('p', 'sim__h', 'Ajustes'));
      pantalla.appendChild(ajustes);
      actualizar();
    },
  });
})();
