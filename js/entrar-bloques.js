/* ============================================================
   Entrada del campus: mundo de bloques de noche (rehecho el
   23/12/2026 con el fondo que envió Carles). El portal gira y suelta
   motas moradas, parpadean antorchas y faroles, brilla la lava y
   vuelan luciérnagas. El «Petardo», un bicho propio, se acerca a la
   máquina, se hincha y explota.

   Lo llama js/entrar-aspecto.js (fondo «bloques»), igual que
   js/entrar-mar.js. Colores: variables --blq-* de css/entrar.css.
   ============================================================ */

(function () {
  'use strict';
  let color, activo = false, medida = '', tiempo = 0;
  let fondo = null, portal = null, bichos = [], trozos = [];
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
  const piel = Array.from({ length: 60 }, () => ({ x: -34 + Math.floor(azar() * 16) * 4, y: -62 + Math.floor(azar() * 10) * 4, c: azar() < 0.5 ? 'bicho-sombra' : 'bicho-claro' }));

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

  /* El Petardo: cubo con mecha, un ojo a cada lado y patas cortas. */
  function petardo(c, x, y, b, t, e) {
    const hincha = 1.45 * e * (b.cuenta ? 1 + 0.3 * (b.cuenta / 80) : 1);
    const blanco = b.cuenta && Math.floor(b.cuenta / 8) % 2;
    c.save(); c.translate(Math.round(x), Math.round(y)); c.scale(hincha * b.dir, hincha);
    const q = (nombre, px, py, a, al) => { c.fillStyle = color(blanco ? 'destello' : nombre); c.fillRect(px, py, a, al); };
    const paso = b.cuenta ? 0 : Math.floor(t / 10) % 2 * 5;
    [-34, -16, 6, 24].forEach((px, i) => q('bicho-sombra', px, -14 + (i % 2 ? paso : 5 - paso) - 5, 12, 14));
    q('bicho', -34, -70, 68, 56);
    q('bicho-sombra', -34, -22, 68, 8);
    q('bicho-claro', -34, -70, 68, 8);
    piel.forEach((p) => q(p.c, p.x, p.y, 4, 4));
    c.globalAlpha = 0.35; q('pupila', -34, -70, 12, 56); c.globalAlpha = 1;
    q('ojo', -20, -56, 16, 14); q('ojo', 10, -56, 16, 14);
    q('pupila', -12, -52, 8, 8); q('pupila', 18, -52, 8, 8);
    for (let i = 0; i < 5; i++) q('pupila', -16 + i * 8, i % 2 ? -34 : -30, 8, 6);
    q('palo', -4, -86, 6, 18); q('palo', 0, -92, 10, 6);
    if (Math.floor(t / 5) % 2) { q('llama-viva', 8, -100, 8, 8); q('llama', 14, -108, 5, 5); }
    c.restore();
  }

  function nuevoBicho(lado, w, espera) {
    return { lado, dir: lado ? -1 : 1, x: lado ? w + 60 : -60, y: 0, cuenta: 0, espera };
  }

  function avanzar(w, izq, der, pie) {
    bichos.forEach((b, n) => {
      b.y = pie;
      if (b.espera > 0) { b.espera--; return; }
      const meta = b.lado ? der + 90 : izq - 90;
      if ((meta - b.x) * b.dir > 0) b.x += b.dir * 1.1;
      else if (++b.cuenta > 80) {
        for (let i = 0; i < 60; i++) {
          const a = azar() * 6.28, v = 2 + azar() * 8;
          trozos.push({ x: b.x, y: b.y - 60, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 3, vida: 1, col: ['bicho', 'bicho-claro', 'llama', 'destello'][i % 4], lado: 5 + azar() * 10 });
        }
        trozos.push({ x: b.x, y: b.y - 60, vx: 0, vy: 0, vida: 1, onda: true });
        bichos[n] = nuevoBicho(b.lado, w, 200 + Math.floor(azar() * 300));
      }
    });
    trozos = trozos.filter((o) => {
      o.x += o.vx; o.y += o.vy; if (!o.onda) o.vy += 0.35;
      o.vida -= o.onda ? 0.05 : 0.018;
      return o.vida > 0;
    });
  }

  const api = {
    dibujar(cx, w, h, quieto) {
      if (!portal) preparar();
      activo = true;
      ultimo = [cx, w, h, quieto];
      document.body.classList.add('es-tema');
      if (!fondo) return;
      const M = document.querySelector('.rec__mueble').getBoundingClientRect();
      const izq = M.left + M.width * 190 / 1152, der = M.left + M.width * 962 / 1152;
      const t = quieto ? 0 : tiempo;
      const k = Math.max(w / fondo.width, h / fondo.height);
      const ox = (w - fondo.width * k) / 2, oy = h - fondo.height * k;
      const X = (x) => ox + x * k, Y = (y) => oy + y * k;
      const pie = h * 0.95, e = h / 900;
      const clave = [Math.round(w), Math.round(h)].join();
      if (clave !== medida) {
        medida = clave;
        bichos = [nuevoBicho(0, w, 0), nuevoBicho(1, w, 240)];
        trozos = [];
        bichos.forEach((b) => { b.y = pie; });
        if (quieto) bichos.forEach((b) => { b.x = b.lado ? der + 120 : izq - 120; b.espera = 0; });
      }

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

      if (!quieto) avanzar(w, izq, der, pie);
      bichos.forEach((b) => {
        if (b.espera > 0) return;
        resplandor(cx, b.x, b.y - 55 * e, 110 * e, 'morado', 0.6);
        cx.save(); cx.translate(b.x, b.y); cx.scale(1, 0.22); resplandor(cx, 0, 0, 80 * e, 'sombra', 1); cx.restore();
        petardo(cx, b.x, b.y, b, t, e);
      });
      trozos.forEach((o) => {
        if (o.onda) return resplandor(cx, o.x, o.y, 60 + (1 - o.vida) * 160, 'fuego', o.vida);
        cx.globalAlpha = Math.min(1, o.vida * 2);
        cx.fillStyle = color(o.col); cx.fillRect(o.x, o.y, o.lado, o.lado);
        cx.globalAlpha = 1;
      });
      tiempo++;
    },
    apagar() {
      if (!activo) return;
      activo = false;
      ultimo = null;
      medida = '';
      document.body.classList.remove('es-tema');
    }
  };
  window.entradaBloques = api;
})();
