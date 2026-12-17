/* ============================================================
   Animaciones de prevención de riesgos (Instalaciones UT2)
   js/anim-riesgos.js — cargado DESPUÉS de js/anim-iso.js.
   Estilo isométrico (ISO.animacion), desde el 09/11/2026.

   diferencial     UT2 riesgo eléctrico · sale = vuelve; la fuga por
                   una persona hace saltar el diferencial; con toma de
                   tierra, la fuga va por el cable de tierra.
   triangulo-fuego UT2 incendios · los tres lados y las cuatro formas
                   de apagar un fuego.
   ============================================================ */

(function () {
  'use strict';
  if (!window.ISO || !window.ANIM) return;
  const ISO = window.ISO;
  const el = window.ANIM.el;
  const ruta = (...p) => p;

  /* ============================================================
     diferencial (17/12/2026, rehecha con Canva): ilustración de Canva
     de fondo (cuadro y lavadora, sin texto) y una persona recortada. Lo que se mueve (corriente,
     rótulos, palanca) se dibuja encima en SVG, como siempre.
     ============================================================ */
  (function () {
    const IMG = 'data/instalaciones/prevencion-riesgos/img/u2/';
    const fase = ruta([110, 192], [110, 214], [428, 214]);
    const neutro = ruta([428, 244], [123, 244], [123, 192]);
    const fuga = ruta([428, 214], [432, 150], [400, 152], [384, 210], [380, 328], [380, 346]);
    const tierra = ruta([428, 214], [440, 300], [440, 336], [560, 336], [560, 346]);

    ISO.animacion('diferencial', {
      titulo: 'El diferencial compara la corriente que sale y la que vuelve y salta si se escapa por una persona',
      msMovimiento: 1500,
      dibujar(k) {
        const caja = k.svg.closest('.anim');
        if (caja) caja.classList.add('anim--foto');
        el('image', { href: IMG + 'diferencial-fondo.webp', x: 0, y: 0, width: 640, height: 360, preserveAspectRatio: 'xMidYMid slice' }, k.svg);
        /* cables con sus colores reales */
        k.cable('fase', fase[0], fase[1]).base.classList.add('i-hilo', 'i-hilo--fase');
        const f2 = k.cable('fase2', fase[1], fase[2]); f2.base.classList.add('i-hilo', 'i-hilo--fase');
        const n1 = k.cable('neutro', neutro[0], neutro[1]); n1.base.classList.add('i-hilo', 'i-hilo--neutro');
        const n2 = k.cable('neutro2', neutro[1], neutro[2]); n2.base.classList.add('i-hilo', 'i-hilo--neutro');
        const gt = k.nombre('cableTierra', el('g', {}, k.svg));
        el('path', { d: 'M440,300 L440,336 L560,336 L560,346', class: 'i-cable i-hilo i-hilo--tierra' }, gt);
        el('path', { d: 'M440,300 L440,336 L560,336 L560,346', class: 'i-hilo-raya' }, gt);
        [[544, 576], [550, 570], [555, 565]].forEach(([a, b], i) =>
          el('line', { x1: a, y1: 346 + i * 5, x2: b, y2: 346 + i * 5, class: 'i-antena' }, gt));
        k.pastilla(gt, 384, 340, 'Tierra', { claseTexto: 'i-t i-negrita' });
        /* palanca del diferencial: abajo = ha saltado */
        const abajo = k.nombre('palAbajo', el('g', {}, k.svg));
        el('rect', { x: 111, y: 148, width: 16, height: 22, rx: 2, class: 'i-palanca-caja' }, abajo);
        el('rect', { x: 113.5, y: 160, width: 11, height: 9, rx: 1.5, class: 'i-palanca' }, abajo);
        k.pastilla(k.svg, 116, 20, 'Diferencial', { claseTexto: 'i-t i-negrita' });
        el('path', { d: 'M116,36 L116,104', class: 'i-cable-ambar' }, k.svg);
        /* avería dentro de la lavadora */
        const fallo = k.nombre('fallo', el('g', {}, k.svg));
        el('circle', { cx: 436, cy: 214, r: 9, class: 'i-chispa' }, fallo);
        k.bocadillo(fallo, 522, 24, 'Cable pelado dentro', [470, 70]);
        /* lo que sale y lo que vuelve */
        k.nombre('sale', k.pastilla(k.svg, 240, 192, 'Sale: 10 A', { claseTexto: 'i-mono-a' }));
        k.nombre('vuelve', k.pastilla(k.svg, 240, 268, 'Vuelve: 10 A', { claseTexto: 'i-mono-a' }));
        /* persona (recorte de Canva): la mano toca la lavadora */
        k.nombre('persona', el('image', { href: IMG + 'diferencial-persona.webp', x: 340, y: 100, width: 91, height: 231 }, k.svg));
        k.nombre('salvada', k.marca(k.svg, 330, 92, true));
        k.nombre('corta', k.marca(k.svg, 152, 126, false));
        k.nombre('salta', k.pastilla(k.svg, 196, 160, '¡Salta!', { claseTexto: 'i-t i-negrita' }));
      },
      pasos: [
        { texto: 'El <strong>diferencial</strong> compara la corriente que sale por un cable con la que vuelve por el otro. Si todo va bien, son iguales.',
          ver: ['sale', 'vuelve'], luz: ['fase', 'fase2', 'neutro', 'neutro2'],
          paq: [{ id: 'i1', ruta: fase, color: 'ambar' }, { id: 'v1', ruta: neutro, color: 'azul' }] },
        { texto: 'Dentro de la lavadora se pela un cable y toca la carcasa metálica. Por fuera <strong>no se nota nada</strong>.',
          ver: ['sale', 'vuelve', 'fallo'] },
        { texto: 'Alguien toca la carcasa: parte de la corriente <strong>se escapa por su cuerpo</strong> hasta el suelo. Ya no vuelve toda.',
          ver: ['sale', 'vuelve', 'fallo', 'persona'], luz: ['fase', 'fase2'],
          textos: { vuelve: 'Vuelve: 9,97 A' },
          paq: [{ id: 'f1', ruta: fuga, color: 'rosa', chips: ['30 mA'] }] },
        { texto: 'Faltan unos <strong>30 mA</strong>: el diferencial salta y corta la corriente en milisegundos.',
          ver: ['palAbajo', 'salta', 'fallo', 'persona', 'salvada', 'corta'], textos: { vuelve: 'Vuelve: 9,97 A' } },
        { texto: 'Con <strong>toma de tierra</strong>, la fuga se va por el cable de tierra y no por ti. El diferencial salta aunque nadie toque el aparato.',
          ver: ['palAbajo', 'salta', 'fallo', 'cableTierra', 'corta'], luz: ['fase', 'fase2'],
          paq: [{ id: 't1', ruta: tierra, color: 'lima', chips: ['fuga'] }] }
      ]
    });
  })();

  /* ============================================================
     triangulo-fuego
     ============================================================ */
  (function () {
    const V = { calor: [320, 58], comb: [150, 300], oxi: [490, 300] };
    const LLAMA = [320, 222];
    const LADOS = { sQ: ['comb', 'calor'], sO: ['calor', 'oxi'], sC: ['oxi', 'comb'] };
    const todos = ['sQ', 'sO', 'sC', 'llama'];

    function llama(g, x, y) {
      const f = el('g', {}, g);
      el('path', { d: `M${x},${y - 70} C${x + 34},${y - 30} ${x + 40},${y + 6} ${x},${y + 18} C${x - 40},${y + 6} ${x - 34},${y - 30} ${x},${y - 70}Z`, class: 'i-llama-fuera' }, f);
      el('path', { d: `M${x},${y - 32} C${x + 18},${y - 10} ${x + 20},${y + 8} ${x},${y + 14} C${x - 20},${y + 8} ${x - 18},${y - 10} ${x},${y - 32}Z`, class: 'i-llama-dentro' }, f);
      return f;
    }

    ISO.animacion('triangulo-fuego', {
      titulo: 'El triángulo del fuego: combustible, oxígeno y calor, y las cuatro formas de apagarlo',
      msMovimiento: 1200,
      dibujar(k) {
        Object.keys(LADOS).forEach(n => {
          const [a, b] = LADOS[n].map(v => V[v]);
          el('line', { x1: a[0], y1: a[1], x2: b[0], y2: b[1], class: 'i-cable' }, k.svg);
          const g = k.nombre(n, el('g', {}, k.svg));
          el('line', { x1: a[0], y1: a[1], x2: b[0], y2: b[1], class: 'i-cable-luz es-on i-luz-ambar' }, g);
        });
        k.nombre('llama', llama(k.svg, LLAMA[0], LLAMA[1]));
        /* vértices */
        k.foto(k.svg, 'lena', V.comb[0] - 35, V.comb[1] - 40, 70, 69);
        k.pastilla(k.svg, V.comb[0], V.comb[1] + 46, 'Combustible');
        el('circle', { cx: V.oxi[0], cy: V.oxi[1] - 2, r: 22, class: 'i-cristal' }, k.svg);
        k.texto(k.svg, V.oxi[0], V.oxi[1] + 5, 'O₂', 'i-t i-negrita');
        k.pastilla(k.svg, V.oxi[0], V.oxi[1] + 46, 'Oxígeno');
        el('circle', { cx: V.calor[0], cy: V.calor[1], r: 22, class: 'i-cristal' }, k.svg);
        k.texto(k.svg, V.calor[0], V.calor[1] + 7, '°C', 'i-t i-negrita');
        k.pastilla(k.svg, V.calor[0] + 92, V.calor[1], 'Calor');
        k.nombre('xC', k.marca(k.svg, V.comb[0] + 46, V.comb[1] - 30, false));
        k.nombre('xO', k.marca(k.svg, V.oxi[0] - 46, V.oxi[1] - 30, false));
        k.nombre('xQ', k.marca(k.svg, V.calor[0] - 46, V.calor[1] + 6, false));
        /* manta ignífuga */
        const m = k.nombre('manta', el('g', {}, k.svg));
        el('path', { d: `M${LLAMA[0] - 56},${LLAMA[1] + 22} Q${LLAMA[0]},${LLAMA[1] - 84} ${LLAMA[0] + 56},${LLAMA[1] + 22}Z`, class: 'i-manta' }, m);
        k.texto(m, LLAMA[0], LLAMA[1] - 6, 'Manta', 'i-t i-negrita');
        k.nombre('noAgua', k.bocadillo(k.svg, 466, 150, 'Nunca en un fuego eléctrico', [372, 196]));
      },
      pasos: [
        { texto: 'Para que haya fuego hacen falta <strong>tres cosas a la vez</strong>: combustible, oxígeno y calor.',
          ver: todos },
        { texto: '<strong>Eliminación</strong>: quitas el combustible. Apartas las cajas de cartón de lo que arde.',
          ver: ['sO', 'xC'] },
        { texto: '<strong>Sofocación</strong>: quitas el oxígeno. Tapas con una manta ignífuga o usas el extintor.',
          ver: ['sQ', 'manta', 'xO'] },
        { texto: '<strong>Enfriamiento</strong>: quitas el calor, con agua. Nunca en un fuego eléctrico: el agua conduce la corriente.',
          ver: ['sC', 'xQ', 'noAgua'],
          paq: [{ id: 'agua', ruta: ruta([600, 110], [LLAMA[0] + 10, LLAMA[1] - 20]), chips: ['agua'], color: 'azul' }] }
      ]
    });
  })();
})();
