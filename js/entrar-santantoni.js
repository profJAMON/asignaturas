/* ============================================================
   Entrada del campus por Sant Antoni y Sant Sebastià (rehecha el
   23/12/2026 con la plaza y el dimoni de Carles). El dimoni baila
   junto a la máquina y de vez en cuando salta por detrás al otro
   lado. Las dos hogueras de la plaza crepitan, los dimonis pintados
   y el público están quietos. Delante, la torrada y la ximbomba.

   Lo llama js/entrar-aspecto.js (fondo «santantoni»), igual que
   js/entrar-navidad.js. Colores: variables --sa-* de css/entrar.css.
   ============================================================ */

(function () {
  'use strict';
  const q = (s) => document.querySelector(s);
  const lienzo = () => document.createElement('canvas');

  let frente, fx, color, ultimo = null, huella = '', tiempo = 0;
  const fig = {};

  let semilla = 17;
  const azar = () => (semilla = (semilla * 16807) % 2147483647) / 2147483647;
  const chispas = Array.from({ length: 110 }, (_, i) => ({
    x: azar(), y: azar(), v: 0.0007 + azar() * 0.0016, f: azar() * 6, r: 1.4 + azar() * 1.8, c: 1 + i % 3
  }));

  function preparar() {
    const css = getComputedStyle(document.documentElement);
    color = (n) => css.getPropertyValue('--sa-' + n).trim();
    ['santantoni-plaza', 'santantoni-dimoni', 'parrilla', 'sobrassada', 'ximbomba'].forEach((n) => {
      const img = new Image();
      img.onload = () => { fig[n] = img; if (ultimo) api.dibujar(...ultimo); };
      img.src = `img/especial/entrada-${n}.webp`;
    });
    frente = lienzo();
    frente.className = 'pas__tema';
    frente.setAttribute('aria-hidden', 'true');
    document.body.appendChild(frente);
    fx = frente.getContext('2d');
  }

  /* Puntos de la plaza, en píxeles de la imagen (1344×756).
     llama: recorte de la punta de cada hoguera, por encima de los
     dimonis pintados. */
  const HOGUERAS = [
    { x: 236, pie: 580, llama: [178, 352, 122, 128] },
    { x: 1092, pie: 575, llama: [1036, 345, 116, 150] }
  ];
  const FAROLES = [[147, 395], [181, 408], [292, 414], [320, 408]];
  const BENGALAS = [[958, 436], [1236, 435]];
  const brasas = Array.from({ length: 70 }, (_, i) => ({ h: i % 2, a: azar(), v: 0.003 + azar() * 0.005, d: azar() - 0.5, f: azar() * 6 }));

  function figura(c, nombre, cx, base, alto, giro = 0, estira = 1, espejo = 1) {
    const i = fig[nombre];
    if (!i) return;
    const ancho = alto * i.width / i.height;
    c.save(); c.translate(cx, base); c.scale((2 - estira) * espejo, estira); c.translate(0, -alto / 2); c.rotate(giro);
    c.drawImage(i, -ancho / 2, -alto / 2, ancho, alto);
    c.restore();
  }

  /* La punta de las llamas ondea: tiras del fondo desplazadas un poco,
     nada en los bordes del recorte para que no se note la costura. */
  function llamas(c, P, k, ox, oy, t) {
    const i = fig['santantoni-plaza'], [x, y, an, al] = P.llama, tiras = 40, paso = al / tiras;
    for (let n = 0; n < tiras; n++) {
      const peso = Math.sin(Math.PI * (n + 0.5) / tiras);
      const dx = (Math.sin(t * 0.21 + n * 0.33) + 0.6 * Math.sin(t * 0.47 + n * 0.81)) * 3.2 * peso;
      c.drawImage(i, x, y + n * paso, an, paso + 0.5,
        ox + (x + dx) * k, oy + (y + n * paso) * k, an * k, (paso + 0.5) * k);
    }
  }

  function luz(c, x, y, r, fuerza) {
    c.save(); c.globalCompositeOperation = 'lighter';
    c.globalAlpha = Math.max(0, Math.min(1, fuerza));
    resplandor(c, x, y, r);
    c.restore();
  }

  /* Chasquidos: chispas que saltan de las hogueras y la forca, y caen. */
  const saltos = [];
  function chasquido(x, y, f, cuantas) {
    for (let n = cuantas; n > 0; n--) {
      saltos.push({ x: x + (Math.random() - 0.5) * 30 * f, y, vx: (Math.random() - 0.5) * 5 * f, vy: -(1 + Math.random() * 5) * f, vida: 1 });
    }
  }
  function chasquidos(c, f) {
    for (let n = saltos.length - 1; n >= 0; n--) {
      const p = saltos[n];
      p.x += p.vx; p.y += p.vy; p.vy += 0.13 * f; p.vida -= 0.018;
      if (p.vida <= 0) { saltos.splice(n, 1); continue; }
      c.globalAlpha = p.vida; c.strokeStyle = color(p.vida > 0.6 ? 'chispa-1' : 'chispa-2'); c.lineWidth = 2.2;
      c.beginPath(); c.moveTo(p.x, p.y); c.lineTo(p.x - p.vx * 2, p.y - p.vy * 2); c.stroke();
    }
    c.globalAlpha = 1;
  }

  /* El dimoni baila un rato a un lado y salta por detrás de la máquina
     al otro. Devuelve dónde quedan los pies, el giro y hacia dónde mira. */
  const BAILE = 420, SALTO = 80;
  function paso(t, izq, der, suelo, alto) {
    const ciclo = Math.floor(t / (BAILE + SALTO)), r = t % (BAILE + SALTO);
    const de = ciclo % 2 ? izq : der, a = ciclo % 2 ? der : izq;
    if (r < BAILE) {
      const bote = Math.abs(Math.sin(r * Math.PI / 35));
      return { x: de + Math.sin(r * Math.PI / 105) * alto * 0.05, y: suelo - bote * alto * 0.09,
        giro: 0.09 * Math.sin(r * Math.PI / 35), estira: 0.97 + 0.06 * bote, espejo: ciclo % 2 ? -1 : 1 };
    }
    const u = (r - BAILE) / SALTO, s = u * u * (3 - 2 * u);
    return { x: de + (a - de) * s, y: suelo - Math.sin(Math.PI * u) * alto * 0.75,
      giro: (a < de ? -1 : 1) * 0.3 * Math.sin(Math.PI * u), estira: 1.05, espejo: ciclo % 2 ? -1 : 1 };
  }

  function resplandor(c, x, y, r) {
    const g = c.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, color('resplandor')); g.addColorStop(1, color('resplandor-fin'));
    c.fillStyle = g; c.fillRect(x - r, y - r, r * 2, r * 2);
  }

  const api = {
    dibujar(cx, w, h, quieto) {
      if (!frente) preparar();
      ultimo = [cx, w, h, quieto];
      frente.hidden = false;
      document.body.classList.add('es-tema');
      const dpr = window.devicePixelRatio || 1;
      const W = Math.round(w), H = Math.round(h);
      const nueva = W + 'x' + H;
      if (nueva !== huella) {
        huella = nueva;
        frente.width = Math.round(W * dpr); frente.height = Math.round(H * dpr);
      }
      const plaza = fig['santantoni-plaza'];
      if (!plaza) { tiempo++; return; }
      const M = q('.rec__mueble').getBoundingClientRect();
      const pantalla = q('.rec__pantalla').getBoundingClientRect();
      const f = M.width / 980, t = quieto ? 0 : tiempo;
      const k = Math.max(w / plaza.width, h / plaza.height);
      const ox = (w - plaza.width * k) / 2, oy = h - plaza.height * k;

      /* Detrás de la máquina: la plaza, sus hogueras y el dimoni. */
      cx.drawImage(plaza, ox, oy, plaza.width * k, plaza.height * k);
      HOGUERAS.forEach((P, n) => {
        const late = 0.5 * Math.sin(t * 0.43 + n * 2) + 0.35 * Math.sin(t * 1.3 + n) + 0.15 * Math.sin(t * 2.9);
        llamas(cx, P, k, ox, oy, t + n * 40);
        luz(cx, ox + P.x * k, oy + (P.pie - 80) * k, 210 * k, 0.17 + 0.1 * late);
      });
      FAROLES.forEach(([x, y], n) => luz(cx, ox + x * k, oy + y * k, 22 * k, 0.4 + 0.2 * Math.sin(t * 0.09 + n * 1.7)));
      brasas.forEach((b) => {
        if (!quieto) { b.a += b.v; if (b.a > 1) b.a = 0; }
        const P = HOGUERAS[b.h];
        const x = ox + (P.x + b.d * 80 + Math.sin(b.a * 7 + b.f) * 14 * b.a) * k;
        const y = oy + (P.pie - 90 - b.a * 320) * k;
        cx.globalAlpha = 1 - b.a; cx.fillStyle = color(b.a < 0.4 ? 'chispa-1' : 'chispa-2');
        cx.fillRect(x, y, 2.4 * k, 2.4 * k);
      });
      cx.globalAlpha = 1;

      const lienzoDim = fig['santantoni-dimoni'];
      const L = M.left + M.width * 190 / 1152, R = M.left + M.width * 962 / 1152;
      const alto = Math.min(h * 0.55, L * 1.15), ancho = alto * 477 / 600;
      const d = paso(t, L - ancho * 0.36, R + ancho * 0.36, h * 0.93, alto);
      const brilloForca = 0.5 + 0.5 * Math.sin(t * 0.8) * Math.sin(t * 0.29);
      /* punta de la forca dentro del recorte (165, 23) */
      const e = alto / 600, fxl = (165 - 238) * e * d.espejo * (2 - d.estira), fyl = -(600 - 23) * e * d.estira;
      const cy = fyl + alto * d.estira / 2;
      const forcaX = d.x + fxl * Math.cos(d.giro) - cy * Math.sin(d.giro);
      const forcaY = d.y - alto * d.estira / 2 + fxl * Math.sin(d.giro) + cy * Math.cos(d.giro);
      if (lienzoDim) {
        luz(cx, d.x, d.y - alto * 0.45, alto * 0.6, 0.13);
        figura(cx, 'santantoni-dimoni', d.x, d.y, alto, d.giro, d.estira, d.espejo);
        luz(cx, forcaX, forcaY, 46 * alto / 420, 0.35 + 0.5 * brilloForca);
      }

      /* Delante: la torrada, la ximbomba y las chispas. */
      fx.setTransform(dpr, 0, 0, dpr, 0, 0);
      fx.clearRect(0, 0, W, H);
      figura(fx, 'parrilla', L - 190 * f, H - 10, 210 * f);
      figura(fx, 'sobrassada', L - 20 * f, H - 4, 100 * f);
      figura(fx, 'ximbomba', R + 40 * f, H - 6, 140 * f);
      if (!quieto) {
        HOGUERAS.forEach((P) => { if (Math.random() < 0.05) chasquido(ox + P.x * k, oy + (P.pie - 110) * k, f, 3 + Math.random() * 9 | 0); });
        BENGALAS.forEach(([x, y]) => { if (Math.random() < 0.22) chasquido(ox + x * k, oy + y * k, f * 0.6, 2); });
        if (Math.random() < 0.3) chasquido(forcaX, forcaY, f * 0.7, 2);
        chasquidos(fx, f);
      }

      chispas.forEach((c) => {
        if (!quieto) {
          c.y += c.v; c.x += Math.sin(tiempo * 0.02 + c.f) * 0.0006;
          if (c.y > 1) c.y = 0;
        }
        const x = c.x * W, y = c.y * H;
        const dentro = x > pantalla.left && x < pantalla.right && y > pantalla.top && y < pantalla.bottom;
        fx.globalAlpha = dentro ? 0.2 : (1 - 0.5 * c.y) * (0.7 + 0.3 * Math.sin(tiempo * 0.3 + c.f * 9));
        fx.fillStyle = color('chispa-' + c.c);
        fx.beginPath(); fx.ellipse(x, y, c.r, c.r * 1.8, 0.4, 0, 7); fx.fill();
      });
      fx.globalAlpha = 1;
      tiempo++;
    },
    apagar() {
      if (!ultimo) return;
      ultimo = null;
      if (frente) frente.hidden = true;
      document.body.classList.remove('es-tema');
    }
  };
  window.entradaSantAntoni = api;
})();
