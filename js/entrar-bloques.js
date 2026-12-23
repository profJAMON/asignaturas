/* ============================================================
   Entrada del campus: mundo de bloques de noche (rehecho el
   23/12/2026 con el fondo que envió Carles). El portal gira y suelta
   motas moradas, parpadean antorchas y faroles, brilla la lava y
   vuelan luciérnagas. Sin personajes (Carles quitó el «Petardo»).

   Lo llama js/entrar-aspecto.js (fondo «bloques»), igual que
   js/entrar-mar.js. Colores: variables --blq-* de css/entrar.css.
   ============================================================ */

(function () {
  'use strict';
  let color, activo = false, tiempo = 0;
  let fondo = null, portal = null;
  let ultimo = null;

  let semilla = 29;
  const azar = () => (semilla = (semilla * 16807) % 2147483647) / 2147483647;

  /* Puntos del fondo, en píxeles de la imagen (1344×756). */
  const PORTAL = { x: 199, y: 449, an: 63, al: 112 };
  const ANTORCHAS = [[31, 419], [359, 456], [988, 490], [1115, 612], [1228, 504], [1258, 429]];
  const FAROLES = [[139, 388], [1177, 212]];
  const LAVA = [[1148, 549, 46], [1132, 489, 24]];
  const LUCIERNAGAS = [[1076, 196], [1090, 226], [1130, 256], [896, 387], [936, 495], [962, 325], [1040, 290]]
    .map(([x, y]) => ({ x, y, f: azar() * 6, v: 0.6 + azar() * 0.8 }));
  const motas = Array.from({ length: 46 }, () => ({ a: azar(), v: 0.003 + azar() * 0.006, x: azar() - 0.5, y: azar(), f: azar() * 6 }));
  function preparar() {
    const css = getComputedStyle(document.documentElement);
    color = (n) => css.getPropertyValue('--blq-' + n).trim();
    const img = new Image();
    img.onload = () => { fondo = img; if (ultimo) api.dibujar(...ultimo); };
    img.src = 'img/especial/entrada-bloques-fondo.webp';
    portal = document.createElement('canvas');
    portal.width = 16; portal.height = 28;
  }

  /* El remolino del portal: cuadritos que giran alrededor del centro. */
  function remolino(t) {
    const g = portal.getContext('2d');
    for (let y = 0; y < 28; y++) for (let x = 0; x < 16; x++) {
      const dx = x - 7.5, dy = (y - 13.5) * 0.6;
      const r = Math.hypot(dx, dy), a = Math.atan2(dy, dx);
      const v = Math.sin(a * 3 + r * 1.15 - t * 0.07) + 0.5 * Math.sin(r * 2.1 + t * 0.045 + a);
      g.fillStyle = color(v > 0.7 ? 'portal-1' : v > -0.3 ? 'portal-2' : 'portal-3');
      g.fillRect(x, y, 1, 1);
    }
  }

  function resplandor(c, x, y, r, nombre, fuerza) {
    const g = c.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, color(nombre)); g.addColorStop(1, color(nombre + '-fin'));
    c.globalAlpha = fuerza; c.fillStyle = g; c.fillRect(x - r, y - r, 2 * r, 2 * r); c.globalAlpha = 1;
  }

  function luz(c, x, y, r, nombre, fuerza) {
    c.save(); c.globalCompositeOperation = 'lighter';
    resplandor(c, x, y, r, nombre, Math.max(0, Math.min(1, fuerza)));
    c.restore();
  }

  function antorcha(c, x, y, k, t) {
    const p = Math.sin(t * 0.21 + x) * 0.5 + Math.sin(t * 0.53 + x * 2) * 0.5;
    luz(c, x, y, (62 + p * 9) * k, 'fuego', 0.7 + p * 0.3);
    c.fillStyle = color('llama'); c.fillRect(x - 4 * k, y - (10 + (p > 0 ? 3 : 0)) * k, 8 * k, 12 * k);
    c.fillStyle = color('llama-viva'); c.fillRect(x - 2 * k, y - 5 * k, 4 * k, 6 * k);
    c.fillStyle = color('llama'); c.fillRect(x + p * 4 * k, y - (16 + ((t + x) % 40) * 0.5) * k, 2.5 * k, 2.5 * k);
  }

  const api = {
    dibujar(cx, w, h, quieto) {
      if (!portal) preparar();
      activo = true;
      ultimo = [cx, w, h, quieto];
      document.body.classList.add('es-tema');
      if (!fondo) return;
      const t = quieto ? 0 : tiempo;
      const k = Math.max(w / fondo.width, h / fondo.height);
      const ox = (w - fondo.width * k) / 2, oy = h - fondo.height * k;
      const X = (x) => ox + x * k, Y = (y) => oy + y * k;
      cx.drawImage(fondo, ox, oy, fondo.width * k, fondo.height * k);

      /* Portal */
      remolino(t);
      cx.imageSmoothingEnabled = false;
      cx.globalAlpha = 0.78;
      cx.drawImage(portal, X(PORTAL.x), Y(PORTAL.y), PORTAL.an * k, PORTAL.al * k);
      cx.globalAlpha = 1;
      cx.imageSmoothingEnabled = true;
      const centroX = PORTAL.x + PORTAL.an / 2, centroY = PORTAL.y + PORTAL.al / 2;
      luz(cx, X(centroX), Y(centroY), 120 * k, 'morado', 0.7 + 0.3 * Math.sin(t * 0.05));
      motas.forEach((m) => {
        const a = (m.a + t * m.v) % 1;
        cx.globalAlpha = Math.sin(Math.PI * a);
        cx.fillStyle = color(m.f > 3 ? 'portal-1' : 'portal-2');
        cx.fillRect(X(centroX + m.x * (50 + 120 * a) + Math.sin(a * 6 + m.f) * 8), Y(centroY + (m.y - 0.5) * 100 - a * 50), 3.5 * k, 3.5 * k);
      });
      cx.globalAlpha = 1;

      /* Antorchas, faroles, lava y luciérnagas */
      ANTORCHAS.forEach(([x, y]) => antorcha(cx, X(x), Y(y), k, t));
      FAROLES.forEach(([x, y], n) => luz(cx, X(x), Y(y), 55 * k, 'fuego', 0.7 + 0.3 * Math.sin(t * 0.08 + n * 2) * Math.sin(t * 0.19)));
      LAVA.forEach(([x, y, r], n) => luz(cx, X(x), Y(y), r * 1.7 * k, 'lava', 0.6 + 0.4 * Math.sin(t * 0.045 + n * 3)));
      LUCIERNAGAS.forEach((l) => {
        const x = X(l.x + Math.sin(t * 0.011 * l.v + l.f) * 22), y = Y(l.y + Math.cos(t * 0.017 * l.v + l.f * 2) * 14);
        const brilla = 0.55 + 0.45 * Math.sin(t * 0.07 * l.v + l.f * 5);
        luz(cx, x, y, 11 * k, 'luciernaga', brilla);
        cx.globalAlpha = brilla; cx.fillStyle = color('llama-viva'); cx.fillRect(x - 1.5 * k, y - 1.5 * k, 3 * k, 3 * k);
        cx.globalAlpha = 1;
      });

      tiempo++;
    },
    apagar() {
      if (!activo) return;
      activo = false;
      ultimo = null;
      document.body.classList.remove('es-tema');
    }
  };
  window.entradaBloques = api;
})();
