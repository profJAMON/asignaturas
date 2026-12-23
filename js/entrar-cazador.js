/* ============================================================
   Entrada del campus: calle gótica, estética Bloodborne. Tema sin
   fecha. Calle y cazador: imágenes de Carles (23/12/2026). El
   abrigo ondea, el farol late, de vez en cuando da un tajo y cada
   rato cruza de un salto al otro lado, por detrás de la máquina.
   Faroles rojos, nubes ante la luna, niebla, cuervos y brasas.

   Lo llama js/entrar-aspecto.js (fondo «cazador»).
   Colores: variables --caz-* de css/entrar.css.
   ============================================================ */

(function () {
  'use strict';
  /* Fondo de 1344 × 756. */
  const FAROLES = [[259, 326, 66], [400, 382, 38], [949, 422, 46], [1263, 332, 76], [509, 446, 24], [838, 462, 24]];
  const LUNA = [965, 128];
  /* Figura: punto entre los pies, farol y hoja del arma. */
  const PIES = [237, 685], FAROL = [146, 473], HOJA = [412, 480], COLA = 122;

  let color, activo = false, ultimo = null, tiempo = 0;
  const fig = {};
  let lado = 0, turno = null;
  const entre = (a, b) => a + Math.random() * (b - a);

  function preparar() {
    const css = getComputedStyle(document.documentElement);
    color = (n) => css.getPropertyValue('--caz-' + n).trim();
    ['fondo', 'figura'].forEach((n) => {
      const img = new Image();
      img.onload = () => { fig[n] = img; if (ultimo) api.dibujar(...ultimo); };
      img.src = `img/especial/entrada-cazador-${n}.webp`;
    });
  }

  function nuevoTurno() {
    turno = { que: Math.random() < 0.6 ? 'tajo' : 'cruzar', n: -Math.floor(entre(140, 320)) };
  }

  /* La cola del abrigo ondea en columnas: más cuanto más lejos del cuerpo. */
  function figura(c, e, t, fuerza) {
    const img = fig.figura, paso = 5, desde = 405;
    c.drawImage(img, COLA, 0, img.width - COLA, img.height, COLA * e, 0, (img.width - COLA) * e, img.height * e);
    c.drawImage(img, 0, 0, COLA, desde, 0, 0, COLA * e + 0.6, desde * e);
    for (let x = 0; x < COLA; x += paso) {
      const u = 1 - x / COLA;
      const dy = (Math.sin(t * 0.085 - u * 4) * fuerza - fuerza * 0.5) * u;
      c.drawImage(img, x, desde, paso, img.height - desde, x * e, (desde + dy) * e, paso * e + 0.6, (img.height - desde) * e);
    }
  }

  const api = {
    dibujar(cx, w, h, quieto) {
      if (!color) preparar();
      ultimo = [cx, w, h, quieto];
      activo = true;
      document.body.classList.add('es-tema');
      cx.fillStyle = color('cielo'); cx.fillRect(0, 0, w, h);
      const f = fig.fondo;
      if (!f) return;
      const k = Math.max(w / f.width, h / f.height), ox = (w - f.width * k) / 2, oy = h - f.height * k;
      cx.drawImage(f, ox, oy, f.width * k, f.height * k);
      const t = quieto ? 0 : tiempo;
      const X = (x) => ox + x * k, Y = (y) => oy + y * k;
      const luz = (x, y, r, tono, fuerza) => {
        const g = cx.createRadialGradient(x, y, 0, x, y, r);
        g.addColorStop(0, color(tono)); g.addColorStop(1, color(tono + '-fin'));
        cx.globalAlpha = Math.max(0, Math.min(1, fuerza)); cx.fillStyle = g; cx.fillRect(x - r, y - r, 2 * r, 2 * r);
        cx.globalAlpha = 1;
      };

      cx.save(); cx.globalCompositeOperation = 'lighter';
      luz(X(LUNA[0]), Y(LUNA[1]), 120 * k, 'luna', 0.75 + 0.2 * Math.sin(t * 0.012));
      FAROLES.forEach(([x, y, r], i) => luz(X(x), Y(y), r * k, 'farol', 0.65 + 0.22 * Math.sin(t * 0.08 + i * 2) + 0.13 * Math.sin(t * 0.41 + i * 5)));
      cx.restore();
      /* Nubes que van tapando la luna. */
      for (let i = 0; i < 4; i++) {
        const x = 820 + ((t * (0.22 + i * 0.05) + i * 90) % 330);
        cx.save(); cx.translate(X(x), Y(100 + i * 22)); cx.scale(2.8, 1);
        luz(0, 0, (30 + i * 6) * k, 'nube', Math.sin((x - 820) / 330 * Math.PI));
        cx.restore();
      }
      /* Cuervos. */
      cx.strokeStyle = color('cuervo'); cx.lineWidth = 2.4 * k; cx.lineCap = 'round';
      for (let i = 0; i < 4; i++) {
        const x = 1420 - ((t * (0.9 + i * 0.13) + i * 400) % 1600), y = 90 + i * 34 + Math.sin(t * 0.03 + i) * 16;
        const ala = Math.sin(t * 0.2 + i * 2) * 7;
        cx.beginPath(); cx.moveTo(X(x - 11), Y(y - ala)); cx.quadraticCurveTo(X(x - 5), Y(y - 4), X(x), Y(y));
        cx.quadraticCurveTo(X(x + 5), Y(y - 4), X(x + 11), Y(y - ala)); cx.stroke();
      }

      if (fig.figura) cazador(cx, k, X, Y, luz, t, quieto);

      for (let i = 0; i < 6; i++) {
        const x = ((i * 280 + t * (0.3 + i * 0.06)) % 1700) - 180;
        cx.save(); cx.translate(X(x), Y(700 + (i % 3) * 24)); cx.scale(3.4, 1);
        luz(0, 0, 55 * k, 'niebla', 1);
        cx.restore();
      }
      if (!quieto) tiempo++;
    },
    apagar() {
      if (!activo) return;
      activo = false;
      ultimo = null;
      turno = null;
      lado = 0;
      document.body.classList.remove('es-tema');
    }
  };

  function cazador(cx, k, X, Y, luz, t, quieto) {
    const img = fig.figura;
    const M = document.querySelector('.rec__mueble').getBoundingClientRect();
    const L = M.left + M.width * 190 / 1152, R = M.left + M.width * 962 / 1152;
    const e = 420 * k / img.height;
    const sitios = [Math.min(X(268), L - (img.width - PIES[0]) * e - 4), Math.max(X(1075), R + (img.width - PIES[0]) * e + 4)];
    const suelo = Y(722);
    if (!quieto) { if (!turno) nuevoTurno(); turno.n++; }
    const n = quieto ? -1 : turno.n, que = n >= 0 ? turno.que : '';
    let x = sitios[lado], mira = lado ? -1 : 1, inclina = 0, tajo = -1, cruza = -1;

    if (que === 'tajo') {
      inclina = n < 14 ? -0.05 * (n / 14) : n < 26 ? 0.09 : 0.09 * Math.max(0, 1 - (n - 26) / 24);
      if (n >= 14 && n < 34) tajo = (n - 14) / 20;
      if (n > 55) nuevoTurno();
    } else if (que === 'cruzar') {
      /* Esquiva rápida, dejando estela. */
      cruza = Math.min(1, n / 34);
      const s = cruza * cruza * (3 - 2 * cruza);
      x = sitios[lado] + (sitios[1 - lado] - sitios[lado]) * s;
      inclina = Math.sin(cruza * Math.PI) * 0.16;
    }

    cx.fillStyle = color('sombra');
    cx.beginPath(); cx.ellipse(x + mira * 14 * k, suelo - 4 * k, 85 * k, 12 * k, 0, 0, 7); cx.fill();
    const respira = quieto ? 1 : 1 + 0.008 * Math.sin(t * 0.05);
    const pintar = (px, alfa) => {
      cx.save();
      cx.globalAlpha = alfa;
      cx.translate(px, suelo); cx.scale(mira, respira); cx.rotate(inclina);
      cx.translate(-PIES[0] * e, -PIES[1] * e);
      figura(cx, e, t, quieto ? 0 : cruza >= 0 ? 44 : 22);
      cx.restore();
    };
    /* Contraluz para separar la silueta del fondo. */
    cx.save(); cx.globalCompositeOperation = 'lighter';
    luz(x, suelo - 220 * k, 210 * k, 'aura', 1);
    cx.restore();
    if (cruza >= 0 && cruza < 1) [3, 2, 1].forEach((i) => pintar(x - mira * i * 38 * k * Math.sin(cruza * Math.PI), 0.3 - i * 0.07));
    pintar(x, 1);

    const punto = ([px, py]) => [x + mira * (px - PIES[0]) * e, suelo + (py - PIES[1]) * e];
    const [fx, fy] = punto(FAROL);
    cx.save(); cx.globalCompositeOperation = 'lighter';
    luz(fx, fy, 74 * k, 'farol', 0.7 + 0.2 * Math.sin(t * 0.11) + 0.1 * Math.sin(t * 0.47));
    for (let i = 0; i < 12; i++) {
      const u = ((t * 0.008 + i / 12) % 1);
      luz(fx + Math.sin(u * 7 + i) * 24 * k, fy - u * 150 * k, 4 * k, 'brasa', quieto ? 0 : 1 - u);
    }
    cx.restore();
    if (tajo >= 0) {
      const [hx, hy] = punto(HOJA);
      cx.save(); cx.translate(hx - mira * 60 * k, hy - 30 * k); cx.scale(mira, 1);
      const a1 = -1.5 + 2.7 * Math.min(1, tajo * 1.6), r = 135 * k;
      cx.fillStyle = color('tajo'); cx.globalAlpha = 1 - tajo;
      cx.beginPath(); cx.arc(0, 0, r, -1.5, a1); cx.arc(-18 * k, 6 * k, r * 0.74, a1, -1.5, true); cx.fill();
      cx.restore();
    }
    if (cruza >= 1) { lado = 1 - lado; nuevoTurno(); turno.que = 'tajo'; }
  }

  window.entradaCazador = api;
})();
