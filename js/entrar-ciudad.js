/* ============================================================
   Entrada del campus: persecución al atardecer (rehecha el
   23/12/2026 con la imagen de Carles). Las patrullas y el coche
   rojo se quedan en su carril, con suspensión y un ligero adelanto
   y retraso; la velocidad la dan el asfalto, el humo y las chispas.
   Sirenas, helicóptero con foco que barre y sol que late.

   Lo llama js/entrar-aspecto.js (fondo «ciudad»), igual que
   js/entrar-mar.js. Colores: variables --ciu-* de css/entrar.css.
   Las posiciones son píxeles de la imagen (1344×756).
   ============================================================ */

(function () {
  'use strict';
  let color, activo = false, ultimo = null, tiempo = 0;
  const fig = {};
  const humo = [], chispas = [];

  const COCHES = {
    patrulla2: { x: 361, y: 401, av: 6, fase: 2.1 },
    patrulla1: { x: 49, y: 417, av: 8, fase: 0 },
    coche: { x: 940, y: 439, av: 11, fase: 3.7 }
  };
  /* Luces: [coche, x, y, radio, tono, turno] */
  const SIRENAS = [
    ['patrulla1', 200, 423, 42, 'azul', 0], ['patrulla1', 268, 422, 42, 'rojo', 1],
    ['patrulla1', 97, 522, 17, 'azul', 1], ['patrulla1', 140, 524, 17, 'rojo', 0],
    ['patrulla2', 408, 405, 20, 'azul', 1], ['patrulla2', 440, 404, 20, 'rojo', 0]
  ];

  function preparar() {
    const css = getComputedStyle(document.documentElement);
    color = (n) => css.getPropertyValue('--ciu-' + n).trim();
    ['fondo', 'patrulla1', 'patrulla2', 'coche', 'heli'].forEach((n) => {
      const img = new Image();
      img.onload = () => { fig[n] = img; if (ultimo) api.dibujar(...ultimo); };
      img.src = `img/especial/entrada-ciudad-${n}.webp`;
    });
  }

  function luz(c, x, y, r, tono, fuerza) {
    const g = c.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, color(tono)); g.addColorStop(1, color(tono + '-fin'));
    c.save(); c.globalCompositeOperation = 'lighter';
    c.globalAlpha = Math.max(0, Math.min(1, fuerza));
    c.fillStyle = g; c.fillRect(x - r, y - r, 2 * r, 2 * r);
    c.restore();
  }

  /* Trazos que corren por la línea del asfalto, con perspectiva: de
     lejos cortos y lentos, de cerca largos y rápidos. */
  function carril(c, X, Y, k, desde, hasta, t, sentido, grosor, tono) {
    c.strokeStyle = color(tono); c.lineCap = 'round';
    for (let i = 0; i < 6; i++) {
      let u = (i / 6 + t * 0.011) % 1;
      if (sentido < 0) u = 1 - u;
      const a = u * u, b = Math.min(1, (u + 0.07) * (u + 0.07));
      const p = (s) => [X(desde[0] + (hasta[0] - desde[0]) * s), Y(desde[1] + (hasta[1] - desde[1]) * s)];
      c.globalAlpha = Math.min(1, u * 2.2) * 0.75; c.lineWidth = (1 + grosor * u) * k;
      c.beginPath(); c.moveTo(...p(a)); c.lineTo(...p(b)); c.stroke();
    }
    c.globalAlpha = 1;
  }

  /* Humo de las ruedas y chispas, con un número fijo de piezas. */
  function echarHumo(x, y, vx, vy, r) {
    if (humo.length < 90) humo.push({ x: x + (Math.random() - 0.5) * 14, y: y + (Math.random() - 0.5) * 8, vx: vx * (0.6 + Math.random()), vy: vy * (0.6 + Math.random()), r, vida: 1 });
  }
  function echarChispa(x, y, vx, vy) {
    if (chispas.length < 80) chispas.push({ x, y, vx: vx * (0.4 + Math.random()), vy: vy - Math.random() * 1.8, vida: 1 });
  }
  function particulas(c, X, Y, k) {
    for (let n = humo.length - 1; n >= 0; n--) {
      const p = humo[n];
      p.x += p.vx; p.y += p.vy; p.r += 0.35; p.vida -= 0.02;
      if (p.vida <= 0) { humo.splice(n, 1); continue; }
      c.globalAlpha = p.vida * 0.2; c.fillStyle = color('humo');
      c.beginPath(); c.arc(X(p.x), Y(p.y), p.r * k, 0, 7); c.fill();
    }
    c.lineCap = 'round';
    for (let n = chispas.length - 1; n >= 0; n--) {
      const p = chispas[n];
      p.x += p.vx; p.y += p.vy; p.vy += 0.16; p.vida -= 0.04;
      if (p.vida <= 0) { chispas.splice(n, 1); continue; }
      c.globalAlpha = p.vida; c.strokeStyle = color(p.vida > 0.5 ? 'chispa-1' : 'chispa-2'); c.lineWidth = 2 * k;
      c.beginPath(); c.moveTo(X(p.x), Y(p.y)); c.lineTo(X(p.x - p.vx * 1.8), Y(p.y - p.vy * 1.8)); c.stroke();
    }
    c.globalAlpha = 1;
  }

  /* El helicóptero flota, gira las palas y barre con el foco. */
  function helicoptero(c, X, Y, k, t) {
    const i = fig.heli;
    if (!i) return;
    const dx = Math.sin(t * 0.011) * 14, dy = Math.sin(t * 0.027) * 7;
    const lx = X(340 + dx), ly = Y(183 + dy);
    const ang = 1.07 + Math.sin(t * 0.8 / 60) * 0.25, largo = 300 * k, abre = 0.13;
    const g = c.createLinearGradient(lx, ly, lx + Math.cos(ang) * largo, ly + Math.sin(ang) * largo);
    g.addColorStop(0, color('foco')); g.addColorStop(1, color('foco-fin'));
    c.save(); c.globalCompositeOperation = 'lighter'; c.fillStyle = g; c.beginPath();
    c.moveTo(lx, ly);
    c.lineTo(lx + Math.cos(ang - abre) * largo, ly + Math.sin(ang - abre) * largo);
    c.lineTo(lx + Math.cos(ang + abre) * largo, ly + Math.sin(ang + abre) * largo);
    c.fill(); c.restore();

    c.drawImage(i, X(209 + dx), Y(104 + dy), i.width * k, i.height * k);
    luz(c, lx, ly, 20 * k, 'foco', 1);
    /* palas: un disco borroso y cuatro aspas que giran */
    const palas = (cx, cy, rx, ry, giro, vel) => {
      c.save(); c.translate(X(cx + dx), Y(cy + dy)); c.rotate(giro); c.scale(1, ry / rx);
      c.fillStyle = color('disco'); c.beginPath(); c.arc(0, 0, rx * k, 0, 7); c.fill();
      c.strokeStyle = color('pala'); c.lineWidth = 9 * k * rx / 108; c.lineCap = 'round';
      for (let n = 0; n < 4; n++) {
        const a = t * vel + n * Math.PI / 2;
        c.beginPath(); c.moveTo(0, 0); c.lineTo(Math.cos(a) * rx * k, Math.sin(a) * rx * k); c.stroke();
      }
      c.restore();
    };
    palas(307, 107, 104, 34, 0.2, 0.55);
    palas(222, 135, 19, 22, 0, 0.9);
    if (Math.floor(t / 22) % 2) luz(c, X(221 + dx), Y(120 + dy), 14 * k, 'rojo', 1);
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
      const X = (x) => ox + x * k, Y = (y) => oy + y * k;
      const t = quieto ? 0 : tiempo;
      cx.drawImage(f, ox, oy, f.width * k, f.height * k);

      luz(cx, X(1180), Y(322), 105 * k * (1 + Math.sin(t / 60) * 0.015 * 4), 'sol', 0.55 + 0.2 * Math.sin(t / 60));

      /* Las patrullas vienen: la calle se aleja. El rojo se va: se acerca. */
      carril(cx, X, Y, k, [520, 420], [120, 760], t, -1, 7, 'linea');
      carril(cx, X, Y, k, [505, 408], [-90, 640], t, -1, 4, 'raya');
      carril(cx, X, Y, k, [772, 478], [1346, 757], t, 1, 8, 'raya');

      const donde = {};
      Object.entries(COCHES).forEach(([n, a]) => {
        const i = fig[n];
        const dx = quieto ? 0 : Math.sin(t * 0.017 + a.fase) * a.av;
        const dy = quieto ? 0 : Math.sin(t * 0.42 + a.fase) * 1.3 + Math.sin(t * 0.11 + a.fase) * 1.2;
        donde[n] = [dx, dy];
        if (i) cx.drawImage(i, X(a.x + dx), Y(a.y + dy), i.width * k, i.height * k);
      });

      /* Sirenas: rojo y azul por turnos, y su reflejo en la calle. */
      const turno = quieto ? 0 : Math.floor(t / 14) % 2;
      SIRENAS.forEach(([n, x, y, r, tono, v]) => {
        const [dx, dy] = donde[n];
        const destello = quieto ? 0.6 : v === turno ? 0.75 + 0.25 * Math.sin(t * 1.4) : 0.08;
        luz(cx, X(x + dx), Y(y + dy), r * k, tono, destello);
      });
      luz(cx, X(200), Y(640), 130 * k, turno ? 'rojo' : 'azul', quieto ? 0.15 : 0.28);

      /* Tubos de escape del coche rojo. */
      const [ex, ey] = donde.coche;
      [[1201, 579], [1284, 556]].forEach(([x, y], n) => luz(cx, X(x + ex), Y(y + ey), (15 + 6 * Math.sin(t * 0.9 + n * 2)) * k, 'fuego', 0.9));

      if (!quieto) {
        const [ax, ay] = donde.patrulla1, [bx, by] = donde.patrulla2;
        if (t % 3 === 0) {
          echarHumo(352 + ax, 525 + ay, 1.1, -0.35, 9);
          echarHumo(462 + bx, 455 + by, 0.5, -0.2, 5);
        }
        if (t % 2 === 0) {
          echarHumo(1120 + ex, 588 + ey, 2.2, 0.9, 11);
          echarHumo(1215 + ex, 602 + ey, 2.4, 0.9, 13);
        }
        if (Math.random() < 0.5) echarChispa(268 + ax, 580 + ay, 3.2, -0.4);
        if (Math.random() < 0.3) echarChispa(1215 + ex, 585 + ey, 3.6, 0.2);
      }
      particulas(cx, X, Y, k);
      helicoptero(cx, X, Y, k, t);
      if (!quieto) tiempo++;
    },
    apagar() {
      if (!activo) return;
      activo = false;
      ultimo = null;
      document.body.classList.remove('es-tema');
    }
  };
  window.entradaCiudad = api;
})();
