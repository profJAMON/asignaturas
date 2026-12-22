/* ============================================================
   Entrada del campus: invasores de píxeles (maqueta A, elegida por
   Carles el 22/12/2026). Tema sin fecha: sale al azar, igual que la
   red neón. A cada lado de la máquina baja una formación de bichos y
   una nave los va matando; los bichos responden y rompen los escudos.
   Cuando no queda ninguno, entra otra oleada. Dibujos propios.

   Lo llama js/entrar-aspecto.js (fondo «invasores»), igual que
   js/entrar-mar.js. Colores: variables --inv-* de css/entrar.css.
   ============================================================ */

(function () {
  'use strict';
  const BICHOS = [
    [['..#..#..', '.######.', '##.##.##', '########', '#.####.#', '#.#..#.#'], ['..#..#..', '.######.', '##.##.##', '########', '.######.', '.#.##.#.']],
    [['...##...', '.######.', '#.#..#.#', '########', '..#..#..', '.#....#.'], ['...##...', '.######.', '#.#..#.#', '########', '.#....#.', '..#..#..']],
    [['#......#', '.######.', '##.##.##', '.######.', '..####..', '.##..##.'], ['.#....#.', '.######.', '##.##.##', '.######.', '..####..', '##....##']]
  ];
  const NAVE = ['....##....', '...####...', '.########.', '##########', '##########'];
  const ESCUDO = ['..#####..', '.#######.', '#########', '###...###', '##.....##'];

  let color, activo = false, ultimo = null, tiempo = 0, lados = null, medida = '';

  let semilla = 41;
  const azar = () => (semilla = (semilla * 16807) % 2147483647) / 2147483647;
  const estrellas = Array.from({ length: 230 }, () => ({ x: azar(), y: azar(), c: 1 + Math.floor(azar() * 3), f: azar() * 6 }));

  function preparar() {
    const css = getComputedStyle(document.documentElement);
    color = (n) => css.getPropertyValue('--inv-' + n).trim();
  }

  function sprite(c, filas, x, y, p) {
    filas.forEach((f, j) => {
      for (let i = 0; i < f.length; i++) if (f[i] === '#') c.fillRect(Math.round(x + i * p), Math.round(y + j * p), p, p);
    });
  }

  function oleada(l) {
    l.bichos = [];
    for (let f = 0; f < 4; f++) for (let k = 0; k < 4; k++) l.bichos.push({ f, k, vivo: true });
    l.edad = 0; l.fin = 0; l.bombas = [];
    l.escudos = [0.27, 0.73].map((s) => {
      const bloques = [];
      ESCUDO.forEach((fila, j) => { for (let i = 0; i < fila.length; i++) if (fila[i] === '#') bloques.push({ i, j }); });
      return { s, bloques };
    });
  }

  /* Un lado de la pantalla: de x0 a x0 + ancho. */
  function lado(x0, ancho, h, n) {
    const paso = ancho / 4.7, p = Math.max(3, Math.min(8, Math.floor(paso / 11)));
    const l = {
      n, x0, ancho, p, paso, alto: Math.min(95, h * 0.11),
      nave: { x: x0 + ancho / 2, y: h - 46 - 5 * p, carga: 40 + n * 25 },
      tiros: [], trozos: [], puntos: 0, objetivo: null
    };
    oleada(l);
    return l;
  }

  /* Dónde está un bicho dentro de t fotogramas: se mecen a saltitos y bajan poco a poco. */
  function sitio(l, b, t) {
    const edad = l.edad + t;
    const vaiven = Math.sin(Math.floor(edad / 24) * 0.42 + l.n * 2) * l.paso * 0.3;
    const entrada = Math.max(0, 1 - edad / 90) * -500;
    return {
      x: l.x0 + l.paso * 0.45 + b.k * l.paso + (l.paso - 8 * l.p) / 2 + vaiven,
      y: 82 + b.f * l.alto + Math.min(90, Math.floor(edad / 120) * 7) + entrada
    };
  }

  function estallido(l, x, y, col, n) {
    for (let i = 0; i < n; i++) {
      const a = azar() * 6.28, v = 1 + azar() * 4;
      l.trozos.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, vida: 1, col });
    }
  }

  function romper(l, x, y) {
    for (const e of l.escudos) {
      const q = l.p + 2, ex = l.x0 + e.s * l.ancho - 4.5 * q, ey = l.nave.y - 8 * q;
      const i = e.bloques.findIndex((b) => x > ex + b.i * q - 3 && x < ex + (b.i + 1) * q + 3 && y >= ey + b.j * q && y < ey + (b.j + 1) * q + 10);
      if (i >= 0) { e.bloques.splice(i, 1); estallido(l, x, y, 'escudo', 6); return true; }
    }
    return false;
  }

  function avanzar(l, h) {
    const nave = l.nave, vivos = l.bichos.filter((b) => b.vivo);
    l.edad++;
    if (!vivos.length) {
      if (++l.fin > 100) oleada(l);
    } else {
      if (!l.objetivo || !l.objetivo.vivo || !vivos.includes(l.objetivo)) {
        const b = vivos[Math.floor(azar() * vivos.length)];
        l.objetivo = vivos.filter((o) => o.k === b.k).pop();   /* el de más abajo de su columna */
      }
      const ahora = sitio(l, l.objetivo, 0), tarda = (nave.y - ahora.y) / 11;
      const meta = sitio(l, l.objetivo, tarda).x + 4 * l.p;
      nave.x += Math.max(-4.5, Math.min(4.5, meta - nave.x));
      nave.carga--;
      if (nave.carga <= 0 && l.edad > 90 && Math.abs(meta - nave.x) < 2 * l.p) {
        l.tiros.push({ x: nave.x, y: nave.y });
        nave.carga = 34 + azar() * 30;
      }
      if (l.edad > 100 && azar() < 0.018) {
        const b = vivos[Math.floor(azar() * vivos.length)], s = sitio(l, b, 0);
        l.bombas.push({ x: s.x + 4 * l.p, y: s.y + 6 * l.p, f: b.f });
      }
    }
    l.tiros = l.tiros.filter((t) => {
      t.y -= 11;
      if (romper(l, t.x, t.y)) return false;
      const b = vivos.find((o) => {
        if (!o.vivo) return false;
        const s = sitio(l, o, 0);
        return t.x > s.x - 3 && t.x < s.x + 8 * l.p + 3 && t.y < s.y + 6 * l.p && t.y > s.y - 10;
      });
      if (!b) return t.y > -30;
      const s = sitio(l, b, 0);
      b.vivo = false;
      l.puntos += 10 * (4 - b.f);
      estallido(l, s.x + 4 * l.p, s.y + 3 * l.p, 'bicho-' + (1 + b.f % 3), 26);
      l.trozos.push({ x: s.x + 4 * l.p, y: s.y + 3 * l.p, vx: 0, vy: 0, vida: 1, col: 'boom', boom: true });
      return false;
    });
    l.bombas = l.bombas.filter((m) => {
      m.y += 4;
      if (romper(l, m.x, m.y)) return false;
      /* La nave lleva escudo: la bomba chisporrotea y sigue. */
      if (Math.abs(m.x - nave.x) < 5 * l.p && m.y > nave.y) { estallido(l, m.x, nave.y, 'nave-' + (l.n + 1), 10); return false; }
      return m.y < h;
    });
    l.trozos = l.trozos.filter((o) => {
      o.x += o.vx; o.y += o.vy; o.vy += o.boom ? 0 : 0.08; o.vida -= o.boom ? 0.07 : 0.028;
      return o.vida > 0;
    });
  }

  function pintar(c, l) {
    const p = l.p;
    l.bichos.forEach((b) => {
      if (!b.vivo) return;
      const s = sitio(l, b, 0), col = color('bicho-' + (1 + b.f % 3));
      c.fillStyle = col; c.shadowColor = col; c.shadowBlur = 12;
      sprite(c, BICHOS[b.f % 3][Math.floor(l.edad / 24) % 2], s.x, s.y, p);
    });
    c.shadowBlur = 0;

    c.fillStyle = color('escudo');
    l.escudos.forEach((e) => {
      const q = p + 2, ex = l.x0 + e.s * l.ancho - 4.5 * q, ey = l.nave.y - 8 * q;
      e.bloques.forEach((b) => c.fillRect(Math.round(ex + b.i * q), Math.round(ey + b.j * q), q, q));
    });

    const nc = color('nave-' + (l.n + 1));
    c.fillStyle = nc; c.shadowColor = nc; c.shadowBlur = 16;
    sprite(c, NAVE, l.nave.x - 5 * (p + 3), l.nave.y, p + 3);
    l.tiros.forEach((t) => c.fillRect(t.x - 4, t.y, 8, 28));
    c.fillStyle = color('bomba'); c.shadowColor = color('bomba');
    l.bombas.forEach((m) => {
      const d = Math.floor(m.y / 14) % 2 ? 3 : -3;
      c.fillRect(m.x + d - 3, m.y, 6, 8); c.fillRect(m.x - d - 3, m.y + 8, 6, 8); c.fillRect(m.x + d - 3, m.y + 16, 6, 8);
    });
    c.shadowBlur = 0;

    l.trozos.forEach((o) => {
      c.globalAlpha = Math.max(0, o.vida);
      c.fillStyle = color(o.col);
      if (o.boom) {
        const r = (1 - o.vida) * 9 * p;
        for (let i = 0; i < 8; i++) c.fillRect(o.x + Math.cos(i * 0.785) * r - p / 2, o.y + Math.sin(i * 0.785) * r - p / 2, p, p);
      } else c.fillRect(o.x - p / 2, o.y - p / 2, p * 0.9, p * 0.9);
    });
    c.globalAlpha = 1;

    c.fillStyle = color('marcador');
    c.font = `${Math.max(10, p * 2)}px 'Press Start 2P', monospace`;
    c.textAlign = 'center';
    c.fillText(String(l.puntos).padStart(4, '0'), l.x0 + l.ancho / 2, 60);
  }

  const api = {
    dibujar(cx, w, h, quieto) {
      if (!color) preparar();
      ultimo = [cx, w, h, quieto];
      activo = true;
      document.body.classList.add('es-tema');

      /* Sitio libre a cada lado del mueble (la imagen tiene margen transparente). */
      const M = document.querySelector('.rec__mueble').getBoundingClientRect();
      const izq = M.left + M.width * 190 / 1152, der = M.left + M.width * 962 / 1152;
      const clave = [w, h, Math.round(izq), Math.round(der)].join();
      if (clave !== medida) {
        medida = clave;
        lados = [lado(16, izq - 32, h, 0), lado(der + 16, w - der - 32, h, 1)].filter((l) => l.ancho > 120);
        if (quieto) lados.forEach((l) => { l.edad = 90; });
      }

      const cielo = cx.createLinearGradient(0, 0, 0, h);
      cielo.addColorStop(0, color('cielo-1')); cielo.addColorStop(1, color('cielo-2'));
      cx.fillStyle = cielo; cx.fillRect(0, 0, w, h);
      estrellas.forEach((e) => {
        cx.globalAlpha = quieto ? 0.7 : 0.55 + 0.4 * Math.sin(tiempo * 0.04 + e.f * 3);
        cx.fillStyle = color('estrella-' + e.c);
        cx.fillRect(e.x * w, (e.y * h + (quieto ? 0 : tiempo * 0.12 * e.c)) % h, e.c > 2 ? 3 : 2, e.c > 2 ? 3 : 2);
      });
      cx.globalAlpha = 1;

      lados.forEach((l) => {
        if (!quieto) avanzar(l, h);
        pintar(cx, l);
      });
      tiempo++;
    },
    apagar() {
      if (!activo) return;
      activo = false;
      medida = '';
      document.body.classList.remove('es-tema');
    }
  };
  window.entradaInvasores = api;
})();
