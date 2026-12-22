/* ============================================================
   Entrada del campus: castillo con lava, juego de plataformas
   (maqueta B, elegida por Carles el 22/12/2026). Tema sin fecha.
   La exploradora salta de plataforma en plataforma, pasa por detrás
   de la máquina, recoge gemas y aplasta bichos. La lava burbujea y
   las antorchas parpadean. Juego, personajes y dibujos propios.

   Lo llama js/entrar-aspecto.js (fondo «castillo»), igual que
   js/entrar-mar.js. Colores: variables --cas-* de css/entrar.css.
   ============================================================ */

(function () {
  'use strict';
  const P = 6;          /* píxel del escenario */
  const Q = 5;          /* píxel de los personajes */

  const HEROE = ['....ooooo....', '...oyyyyyo...', '..oyyyywwyo..', '..oyyyywwyo..', '..ooooooooo..', '...ossssso...', '.bbosKssKso..', '.bbossssssso.', '.bboottttoo..', '.bbotttttttg.', '...otttttto..', '...oppppppo..'];
  const PIERNAS = [
    ['...opp..ppo..', '..okk....kko.', '..kkk....kkk.'],
    ['....opppo....', '....okkko....', '....kkkkk....']
  ];
  const BICHO = ['...o......o...', '....o....o....', '....oooooo....', '...ommmmmmo...', '..ommmmmmmmo..', '.ommeemmeemmo.', '.ommeemmeemmo.', '.ommmmmmmmmmo.', '..omddddddmo..', '...oooooooo...'];
  const PATAS = [['..o.o....o.o..', '.o..o....o..o.'], ['...o.o..o.o...', '...o.o..o.o...']];
  const GEMA = ['..oo..', '.owco.', 'owccco', 'occcco', '.occo.', '..oo..'];

  let color, activo = false, medida = '', tiempo = 0;
  let escena = null, ph, pb, pg;

  let semilla = 61;
  const azar = () => (semilla = (semilla * 16807) % 2147483647) / 2147483647;

  function preparar() {
    const css = getComputedStyle(document.documentElement);
    color = (n) => css.getPropertyValue('--cas-' + n).trim();
    const paleta = (mapa) => Object.fromEntries(Object.entries(mapa).map(([k, v]) => [k, color(v)]));
    ph = paleta({ o: 'borde', y: 'casco', w: 'linterna', s: 'piel', g: 'piel', K: 'borde', b: 'mochila', t: 'camisa', p: 'pantalon', k: 'bota' });
    pb = paleta({ o: 'borde', m: 'bicho', d: 'bicho-sombra', e: 'ojo' });
    pg = paleta({ o: 'borde', w: 'destello', c: 'gema' });
  }

  function sprite(c, filas, pal, x, y, p, espejo) {
    filas.forEach((f, j) => {
      for (let i = 0; i < f.length; i++) {
        const tono = pal[f[i]];
        if (!tono) continue;
        c.fillStyle = tono;
        c.fillRect(Math.round(x + (espejo ? f.length - 1 - i : i) * p), Math.round(y + j * p), p, p);
      }
    });
  }

  function px(c, x, y, w, h, nombre) {
    c.fillStyle = color(nombre);
    c.fillRect(Math.round(x / P) * P, Math.round(y / P) * P, Math.round(w / P) * P, Math.round(h / P) * P);
  }

  function resplandor(c, x, y, r, nombre, fuerza = 1) {
    const g = c.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, color(nombre)); g.addColorStop(1, color(nombre + '-fin'));
    c.globalAlpha = fuerza; c.fillStyle = g; c.fillRect(x - r, y - r, 2 * r, 2 * r); c.globalAlpha = 1;
  }

  /* Muro, ventanales y plataformas: no se mueven, se pintan una vez. */
  function construir(w, h, dpr, izq) {
    const B = izq < 430 ? 40 : 48;
    const lienzo = document.createElement('canvas');
    lienzo.width = Math.round(w * dpr); lienzo.height = Math.round(h * dpr);
    const c = lienzo.getContext('2d');
    c.setTransform(dpr, 0, 0, dpr, 0, 0);
    const fondo = c.createLinearGradient(0, 0, 0, h);
    fondo.addColorStop(0, color('fondo-1')); fondo.addColorStop(1, color('fondo-2'));
    c.fillStyle = fondo; c.fillRect(0, 0, w, h);
    for (let y = 0; y < h; y += 36) for (let x = (y / 36 % 2) * 36 - 36; x < w; x += 72) {
      px(c, x, y, 66, 30, 'ladrillo'); px(c, x, y, 66, P, 'ladrillo-luz');
    }
    for (const x of [izq * 0.28, w - izq * 0.28 - 60]) {
      px(c, x, 130, 60, 156, 'borde'); px(c, x + 12, 118, 36, 12, 'borde'); px(c, x + 12, 150, 36, 114, 'vidriera');
      px(c, x + 27, 150, 6, 114, 'borde');
      resplandor(c, x + 30, 200, 140, 'brillo-vidriera');
    }

    /* Plataformas del lado izquierdo; las del derecho son su espejo. */
    const base = [
      { x: izq * 0.34, y: h - 170, n: 3 },
      { x: izq * 0.04, y: h - 300, n: 3 },
      { x: izq * 0.44, y: h - 420, n: 2 },
      { x: izq - 2.2 * B, y: h - 290, n: 3 }
    ];
    const espejo = base.map((p) => ({ x: w - p.x - p.n * B, y: p.y, n: p.n })).reverse();
    const plataformas = base.concat(espejo);
    plataformas.forEach((p) => {
      for (let i = 0; i < p.n; i++) {
        const x = p.x + i * B;
        px(c, x, p.y, B, 36, 'piedra'); px(c, x, p.y, B, 12, 'piedra-luz');
        for (let k = 0; k < 6; k++) px(c, x + azar() * (B - 6), p.y + 18 + azar() * 12, P, P, 'piedra-sombra');
        px(c, x + B - 6, p.y + 12, P, 24, 'piedra-sombra'); px(c, x, p.y + 30, B, P, 'piedra-sombra');
      }
    });
    return { lienzo, B, plataformas };
  }

  function inicio(w) {
    const { plataformas, B } = escena;
    escena.gemas = plataformas.map((p, i) => ({ x: p.x + p.n * B / 2 + (i % 2 ? 16 : -16), y: p.y - 34, vuelve: 0 }));
    escena.bichos = [1, 4, 6].map((i) => ({ p: plataformas[i], x: plataformas[i].x + 10, dir: 1, vuelve: 0 }));
    const p = plataformas[0];
    escena.heroe = { i: 0, sentido: 1, x: p.x + 20, y: p.y, dir: 1, salto: null };
    escena.trozos = [];
    escena.burbujas = Array.from({ length: 22 }, () => ({ x: azar() * w, t: azar() }));
    escena.puntos = 0;
  }

  function estallar(x, y, nombre) {
    for (let i = 0; i < 18; i++) {
      const a = azar() * 6.28, v = 1 + azar() * 4;
      escena.trozos.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 2, vida: 1, col: nombre });
    }
  }

  function avanzar() {
    const { heroe: e, plataformas, B } = escena;
    if (e.salto) {
      const s = e.salto;
      s.k = Math.min(1, s.k + 1 / s.dura);
      e.x = s.x0 + (s.x1 - s.x0) * s.k;
      e.y = s.y0 + (s.y1 - s.y0) * s.k - s.alto * 4 * s.k * (1 - s.k);
      if (s.k === 1) e.salto = null;
    } else {
      /* Anda hasta el borde que da a la siguiente plataforma y salta. */
      if (e.i + e.sentido < 0 || e.i + e.sentido >= plataformas.length) e.sentido *= -1;
      const aqui = plataformas[e.i], otra = plataformas[e.i + e.sentido];
      const haciaDerecha = otra.x + otra.n * B / 2 > aqui.x + aqui.n * B / 2;
      const borde = haciaDerecha ? aqui.x + aqui.n * B - 22 : aqui.x + 22;
      e.dir = borde >= e.x ? 1 : -1;
      if (Math.abs(borde - e.x) > 2.4) e.x += e.dir * 2.4;
      else {
        const x1 = haciaDerecha ? otra.x + 24 : otra.x + otra.n * B - 24;
        const lejos = Math.abs(x1 - e.x);
        e.dir = haciaDerecha ? 1 : -1;
        e.salto = { k: 0, x0: e.x, y0: e.y, x1, y1: otra.y, alto: 60 + Math.min(70, lejos * 0.1), dura: Math.max(42, lejos / 4) };
        e.i += e.sentido;
      }
    }
    escena.gemas.forEach((g) => {
      if (g.vuelve > 0) { g.vuelve--; return; }
      if (Math.abs(g.x - e.x) < 30 && Math.abs(g.y - (e.y - 36)) < 48) {
        g.vuelve = 540; escena.puntos++; estallar(g.x, g.y, 'gema');
      }
    });
    escena.bichos.forEach((b) => {
      if (b.vuelve > 0) { b.vuelve--; return; }
      b.x += b.dir * 0.8;
      if (b.x > b.p.x + b.p.n * B - 74) b.dir = -1;
      if (b.x < b.p.x + 4) b.dir = 1;
      if (Math.abs(b.x + 35 - e.x) < 44 && e.y > b.p.y - 62 && e.y < b.p.y + 6) {
        b.vuelve = 420; estallar(b.x + 35, b.p.y - 30, 'bicho');
      }
    });
    escena.trozos = escena.trozos.filter((o) => {
      o.x += o.vx; o.y += o.vy; o.vy += 0.2; o.vida -= 0.025;
      return o.vida > 0;
    });
  }

  function lava(c, w, h, t) {
    for (let x = 0; x < w; x += P * 2) {
      const y = h - 62 + Math.sin(x / 40 + t * 0.04) * 8 + Math.sin(x / 17 - t * 0.07) * 4;
      px(c, x, y, P * 2, h - y + P, Math.sin((x + t * 1.4) / 46) > 0.55 ? 'lava-2' : 'lava-1');
      px(c, x, y, P * 2, P, 'lava-3');
    }
    escena.burbujas.forEach((b) => {
      const k = (b.t + t * 0.006) % 1;
      c.globalAlpha = 1 - k;
      px(c, b.x, h - 60 - k * 70, k < 0.5 ? P * 2 : P, k < 0.5 ? P * 2 : P, 'lava-3');
    });
    c.globalAlpha = 1;
    resplandor(c, w * 0.15, h - 40, 340, 'brillo-lava');
    resplandor(c, w * 0.85, h - 40, 340, 'brillo-lava');
  }

  const api = {
    dibujar(cx, w, h, quieto) {
      if (!color) preparar();
      activo = true;
      document.body.classList.add('es-tema');
      const dpr = window.devicePixelRatio || 1;
      const M = document.querySelector('.rec__mueble').getBoundingClientRect();
      const izq = M.left + M.width * 190 / 1152, der = M.left + M.width * 962 / 1152;
      const clave = [Math.round(w), Math.round(h), dpr].join();
      if (clave !== medida) {
        medida = clave;
        escena = construir(w, h, dpr, izq);
        inicio(w);
      }
      const t = quieto ? 0 : tiempo;
      cx.drawImage(escena.lienzo, 0, 0, w, h);

      [izq - 62, der + 50].forEach((x) => {
        const p = Math.sin(t * 0.21 + x) * 0.5 + Math.sin(t * 0.53 + x * 2) * 0.5;
        resplandor(cx, x + 6, 320, 150 + p * 16, 'brillo-antorcha', 0.85 + p * 0.15);
        px(cx, x, 330, 12, 48, 'mochila');
        px(cx, x - 6, p > 0 ? 294 : 300, 24, p > 0 ? 36 : 30, 'lava-1');
        px(cx, x, 312, 12, 12, 'lava-3');
      });

      if (!quieto) avanzar();
      const { heroe: e, B } = escena;
      escena.gemas.forEach((g, i) => {
        if (g.vuelve > 0) return;
        const y = g.y + (quieto ? 0 : Math.sin(t * 0.05 + i) * 5);
        resplandor(cx, g.x, y, 40, 'brillo-gema');
        sprite(cx, GEMA, pg, g.x - 15, y - 15, Q);
      });
      escena.bichos.forEach((b) => {
        if (b.vuelve > 0) return;
        sprite(cx, BICHO.concat(PATAS[Math.floor(t / 14) % 2]), pb, b.x, b.p.y - 12 * Q, Q);
      });
      const piernas = e.salto ? 0 : Math.floor(t / 8) % 2;
      resplandor(cx, e.x + e.dir * 44, e.y - 56, 90, 'brillo-linterna');
      sprite(cx, HEROE.concat(PIERNAS[piernas]), ph, e.x - 6.5 * Q, e.y - 15 * Q, Q, e.dir < 0);

      lava(cx, w, h, t);
      escena.trozos.forEach((o) => {
        cx.globalAlpha = o.vida;
        px(cx, o.x, o.y, P, P, o.col);
      });
      cx.globalAlpha = 1;
      cx.fillStyle = color('destello');
      cx.font = "14px 'Press Start 2P', monospace";
      cx.textAlign = 'center';
      sprite(cx, GEMA, pg, w - izq / 2 - 58, 46, 4);
      cx.fillStyle = color('destello');
      cx.fillText('x ' + String(escena.puntos).padStart(2, '0'), w - izq / 2 + 6, 65);
      tiempo++;
    },
    apagar() {
      if (!activo) return;
      activo = false;
      medida = '';
      document.body.classList.remove('es-tema');
    }
  };
  window.entradaCastillo = api;
})();
