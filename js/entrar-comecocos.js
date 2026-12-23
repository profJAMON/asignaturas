/* ============================================================
   Entrada del campus: comecocos. Tema sin fecha (23/12/2026).
   Un laberinto rodea la máquina; un robot propio se come los bits
   y cuatro bugs le persiguen. Si coge un escudo (antivirus), los
   bugs huyen. Es una animación, no se juega. Todo dibujado aquí:
   no usa personajes ni laberintos de ningún juego.

   Lo llama js/entrar-aspecto.js (fondo «comecocos»).
   Colores: variables --com-* de css/entrar.css.
   ============================================================ */

(function () {
  'use strict';
  const DIRS = [[1, 0], [0, 1], [-1, 0], [0, -1]];
  let color, activo = false, ultimo = null, tiempo = 0;
  let mapa = null, robot, bugs, miedo = 0, bytes = 0, golpe = 0;

  function preparar() {
    const css = getComputedStyle(document.documentElement);
    color = (n) => css.getPropertyValue('--com-' + n).trim();
    if (document.fonts) document.fonts.load("12px 'Press Start 2P'").then(() => { if (ultimo) api.dibujar(...ultimo); });
  }

  /* ---------- Laberinto ---------- */
  function crear(w, h, L, R) {
    const celda = Math.max(48, Math.min(76, h / 11));
    const nx = Math.max(6, Math.floor((w - 20) / celda));
    const x0 = (w - (nx - 1) * celda) / 2, y0 = 72;
    const ny = Math.max(5, Math.round((h - 34 - y0) / celda) + 1);
    const dy = (h - 34 - y0) / (ny - 1);
    const nodos = [];
    for (let j = 0; j < ny; j++) {
      for (let i = 0; i < nx; i++) {
        const x = x0 + i * celda, tunel = j === 0 || j === ny - 1;
        const oculto = x > L - celda * 0.3 && x < R + celda * 0.3;
        nodos.push({ i, j, x, y: y0 + j * dy, oculto, hay: !oculto || tunel, vec: [] });
      }
    }
    const en = (i, j) => (i >= 0 && i < nx && j >= 0 && j < ny && nodos[j * nx + i].hay ? nodos[j * nx + i] : null);
    const unir = (a, b) => { if (!a.vec.includes(b)) { a.vec.push(b); b.vec.push(a); } };
    const quitar = (a, b) => { a.vec.splice(a.vec.indexOf(b), 1); b.vec.splice(b.vec.indexOf(a), 1); };
    nodos.forEach((n) => {
      if (!n.hay) return;
      const d = en(n.i + 1, n.j), a = en(n.i, n.j + 1);
      if (d) unir(n, d);
      if (a && !n.oculto && !a.oculto) unir(n, a);
    });
    const validos = nodos.filter((n) => n.hay);
    const conexo = () => {
      const vistos = new Set([validos[0]]), cola = [validos[0]];
      while (cola.length) cola.pop().vec.forEach((v) => { if (!vistos.has(v)) { vistos.add(v); cola.push(v); } });
      return vistos.size === validos.length;
    };
    /* Se quitan tramos al azar, igual a los dos lados, sin dejar callejones. */
    const tramos = [];
    validos.forEach((a) => a.vec.forEach((b) => {
      if (b.x + b.y > a.x + a.y && !a.oculto && !b.oculto && a.i < nx / 2) tramos.push([a, b]);
    }));
    tramos.sort(() => Math.random() - 0.5);
    let quedan = Math.round(tramos.length * 0.32);
    tramos.forEach(([a, b]) => {
      if (quedan <= 0) return;
      const pares = [[a, b]];
      const c = en(nx - 1 - a.i, a.j), d = en(nx - 1 - b.i, b.j);
      if (c && d && !(c === b && d === a) && c !== a) pares.push([c, d]);
      const hechos = [];
      for (const [p, q] of pares) {
        if (!p.vec.includes(q) || p.vec.length <= 2 || q.vec.length <= 2) break;
        quitar(p, q); hechos.push([p, q]);
      }
      if (hechos.length < pares.length || !conexo()) hechos.forEach(([p, q]) => unir(p, q));
      else quedan--;
    });
    return { w, h, L, R, celda, nodos: validos, bits: llenar(validos) };
  }

  /* Un bit en cada cruce visible y otro a mitad de cada tramo. */
  function llenar(nodos) {
    const bits = new Map();
    nodos.forEach((a) => {
      if (a.oculto) return;
      bits.set(clave(a, a), { x: a.x, y: a.y, nodos: [a], escudo: false });
      a.vec.forEach((b) => {
        if (!b.oculto) bits.set(clave(a, b), { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, nodos: [a, b], escudo: false });
      });
    });
    const cruces = [...bits.values()].filter((p) => p.nodos.length === 1);
    const xs = cruces.map((p) => p.x), ys = cruces.map((p) => p.y);
    [[Math.min(...xs), Math.min(...ys)], [Math.max(...xs), Math.min(...ys)],
      [Math.min(...xs), Math.max(...ys)], [Math.max(...xs), Math.max(...ys)]].forEach(([x, y]) => {
      const p = cruces.reduce((m, q) => (Math.hypot(q.x - x, q.y - y) < Math.hypot(m.x - x, m.y - y) ? q : m));
      p.escudo = true;
    });
    return bits;
  }

  const clave = (a, b) => {
    const p = `${a.i},${a.j}`, q = `${b.i},${b.j}`;
    return p < q ? `${p}|${q}` : `${q}|${p}`;
  };

  /* ---------- Movimiento ---------- */
  const nuevo = (n) => ({ de: n, a: n, t: 0, ant: null, espera: 0 });
  const pos = (e) => [e.de.x + (e.a.x - e.de.x) * e.t, e.de.y + (e.a.y - e.de.y) * e.t];
  const alAzar = (l) => l[Math.floor(Math.random() * l.length)];
  const lejos = (x, y) => {
    const l = mapa.nodos.filter((n) => !n.oculto && Math.hypot(n.x - x, n.y - y) > mapa.celda * 4);
    return alAzar(l.length ? l : mapa.nodos);
  };

  function empezar() {
    const izq = mapa.nodos.filter((n) => !n.oculto && n.x < mapa.L);
    robot = nuevo(izq[Math.floor(izq.length * 0.7)]);
    bugs = [0, 1, 2, 3].map((k) => {
      const b = nuevo(lejos(robot.de.x, robot.de.y));
      b.tono = 'bug' + (k + 1); b.listo = 0.75 - k * 0.15;
      return b;
    });
    miedo = 0; golpe = 0;
  }

  /* El robot va al bit más cercano por caminos sin bugs cerca. */
  function rumboRobot(n) {
    const peligro = (v) => !miedo && bugs.some((b) => !b.espera && Math.hypot(pos(b)[0] - v.x, pos(b)[1] - v.y) < mapa.celda * 1.7);
    for (const evitar of [true, false]) {
      const vistos = new Set([n]);
      let cola = n.vec.filter((v) => !evitar || !peligro(v)).map((v) => [v, v]);
      cola.forEach(([v]) => vistos.add(v));
      cola.sort(() => Math.random() - 0.5);
      for (let i = 0; i < cola.length; i++) {
        const [v, primero] = cola[i];
        const desde = i < n.vec.length ? n : null;
        if (mapa.bits.has(clave(v, v)) || (desde && mapa.bits.has(clave(n, v)))) return primero;
        v.vec.forEach((s) => {
          if (mapa.bits.has(clave(v, s))) cola.push([v, primero]);
          if (!vistos.has(s) && !(evitar && peligro(s))) { vistos.add(s); cola.push([s, primero]); }
        });
        if (cola.length > 2000) break;
      }
    }
    return alAzar(n.vec);
  }

  function rumboBug(b, n) {
    let salidas = n.vec.filter((v) => v !== b.ant);
    if (!salidas.length) salidas = n.vec;
    if (Math.random() > b.listo) return alAzar(salidas);
    const [rx, ry] = pos(robot), signo = miedo ? -1 : 1;
    return salidas.reduce((m, v) => (signo * (Math.hypot(v.x - rx, v.y - ry) - Math.hypot(m.x - rx, m.y - ry)) < 0 ? v : m));
  }

  function comer(k) {
    const p = mapa.bits.get(k);
    if (!p) return;
    mapa.bits.delete(k);
    bytes += p.escudo ? 50 : 10;
    if (p.escudo) miedo = 420;
  }

  function mover(e, paso, rumbo) {
    if (e.de === e.a) { e.a = rumbo(e.de); e.t = 0; }
    const antes = e.t;
    e.t += paso / Math.max(1, Math.hypot(e.a.x - e.de.x, e.a.y - e.de.y));
    if (e === robot && antes < 0.5 && e.t >= 0.5) comer(clave(e.de, e.a));
    if (e.t >= 1) {
      e.ant = e.de; e.de = e.a;
      if (e === robot) comer(clave(e.de, e.de));
      e.t = 0;
    }
  }

  function avanzar() {
    const paso = mapa.celda / 24;
    if (golpe) { if (--golpe === 0) empezar(); return; }
    mover(robot, paso * 1.05, rumboRobot);
    bugs.forEach((b) => {
      if (b.espera) { b.espera--; return; }
      mover(b, paso * (miedo ? 0.55 : 0.85), (n) => rumboBug(b, n));
      const [bx, by] = pos(b), [rx, ry] = pos(robot);
      if (Math.hypot(bx - rx, by - ry) > mapa.celda * 0.42) return;
      if (miedo) {
        bytes += 200;
        const n = lejos(rx, ry);
        Object.assign(b, nuevo(n), { espera: 150 });
      } else golpe = 80;
    });
    if (miedo) miedo--;
    if (mapa.bits.size < 6) mapa.bits = llenar(mapa.nodos);
  }

  /* ---------- Dibujo ---------- */
  function pasillos(cx, ancho, tono) {
    cx.strokeStyle = color(tono); cx.lineWidth = ancho;
    cx.beginPath();
    mapa.nodos.forEach((a) => a.vec.forEach((b) => {
      if (b.x + b.y > a.x + a.y) { cx.moveTo(a.x, a.y); cx.lineTo(b.x, b.y); }
    }));
    cx.stroke();
  }

  function circulo(c, x, y, r, tono) {
    c.fillStyle = color(tono);
    c.beginPath(); c.arc(x, y, r, 0, 7); c.fill();
  }

  /* Robot: cabeza cuadrada, antena y mandíbula que se abre y se cierra. */
  function dibujarRobot(c, x, y, r, mira, boca) {
    c.save(); c.translate(x, y);
    c.scale(mira, 1);
    c.fillStyle = color('robot-borde');
    c.fillRect(-r * 0.08, -r * 1.35, r * 0.16, r * 0.6);
    circulo(c, 0, -r * 1.35, r * 0.2, 'escudo');
    c.fillStyle = color('robot');
    c.beginPath(); c.roundRect(-r, -r * 0.85, r * 2, r * 1.15, [r * 0.55, r * 0.55, 0, 0]); c.fill();
    c.beginPath(); c.roundRect(-r, r * 0.3 + boca, r * 2, r * 0.55, [0, 0, r * 0.4, r * 0.4]); c.fill();
    c.fillStyle = color('ojo');
    for (let i = 0; i < 4; i++) {
      c.fillRect(-r * 0.6 + i * r * 0.4, r * 0.3, r * 0.22, r * 0.2);
      c.fillRect(-r * 0.4 + i * r * 0.4, r * 0.1 + boca, r * 0.22, r * 0.2);
    }
    circulo(c, -r * 0.3, -r * 0.3, r * 0.27, 'ojo');
    circulo(c, r * 0.45, -r * 0.3, r * 0.27, 'ojo');
    circulo(c, -r * 0.2, -r * 0.3, r * 0.13, 'pupila');
    circulo(c, r * 0.55, -r * 0.3, r * 0.13, 'pupila');
    c.restore();
  }

  /* Bug: escarabajo con seis patas y antenas. */
  function dibujarBug(c, x, y, r, tono, t, asustado) {
    c.save(); c.translate(x, y);
    c.strokeStyle = color(tono); c.lineWidth = r * 0.16;
    c.beginPath();
    for (let i = -1; i <= 1; i++) {
      const p = Math.sin(t * 0.5 + i * 2) * r * 0.2;
      c.moveTo(-r * 0.6, i * r * 0.4); c.lineTo(-r * 1.15, i * r * 0.55 + p);
      c.moveTo(r * 0.6, i * r * 0.4); c.lineTo(r * 1.15, i * r * 0.55 - p);
    }
    c.moveTo(-r * 0.25, -r * 0.7); c.lineTo(-r * 0.6, -r * 1.25);
    c.moveTo(r * 0.25, -r * 0.7); c.lineTo(r * 0.6, -r * 1.25);
    c.stroke();
    c.fillStyle = color(tono);
    c.beginPath(); c.ellipse(0, r * 0.08, r * 0.75, r * 0.92, 0, 0, 7); c.fill();
    c.fillStyle = color('pasillo'); c.fillRect(-r * 0.05, -r * 0.05, r * 0.1, r);
    circulo(c, -r * 0.3, -r * 0.38, r * 0.24, 'ojo');
    circulo(c, r * 0.3, -r * 0.38, r * 0.24, 'ojo');
    circulo(c, -r * 0.3, -r * (asustado ? 0.3 : 0.36), r * 0.11, 'pupila');
    circulo(c, r * 0.3, -r * (asustado ? 0.3 : 0.36), r * 0.11, 'pupila');
    c.restore();
  }

  const api = {
    dibujar(cx, w, h, quieto) {
      if (!color) preparar();
      ultimo = [cx, w, h, quieto];
      activo = true;
      document.body.classList.add('es-tema');
      /* Bordes visibles de la máquina. */
      const M = document.querySelector('.rec__mueble').getBoundingClientRect();
      const L = M.left + M.width * 190 / 1152, R = M.left + M.width * 962 / 1152;
      if (!mapa || mapa.w !== w || mapa.h !== h || Math.abs(mapa.L - L) > 8 || Math.abs(mapa.R - R) > 8) {
        mapa = crear(w, h, L, R);
        empezar();
      }
      if (!quieto) { avanzar(); tiempo++; }
      const c = mapa.celda, t = tiempo;

      cx.fillStyle = color('fondo'); cx.fillRect(0, 0, w, h);
      cx.save();
      cx.lineCap = 'round'; cx.lineJoin = 'round';
      pasillos(cx, c * 0.66 + 14, 'pared-luz');
      pasillos(cx, c * 0.66 + 6, 'pared');
      pasillos(cx, c * 0.66, 'pasillo');

      mapa.bits.forEach((p) => {
        if (p.escudo) {
          const r = c * 0.16 * (1 + 0.12 * Math.sin(t * 0.12));
          cx.fillStyle = color('escudo');
          cx.beginPath(); cx.moveTo(p.x - r, p.y - r); cx.lineTo(p.x + r, p.y - r);
          cx.quadraticCurveTo(p.x + r, p.y + r * 0.6, p.x, p.y + r * 1.3);
          cx.quadraticCurveTo(p.x - r, p.y + r * 0.6, p.x - r, p.y - r);
          cx.fill();
        } else {
          cx.fillStyle = color('bit');
          cx.fillRect(p.x - c * 0.045, p.y - c * 0.045, c * 0.09, c * 0.09);
        }
      });

      const [rx, ry] = pos(robot);
      if (!golpe || Math.floor(golpe / 8) % 2) {
        const mira = robot.a.x < robot.de.x ? -1 : 1;
        dibujarRobot(cx, rx, ry, c * 0.27, mira, quieto ? c * 0.06 : Math.abs(Math.sin(t * 0.3)) * c * 0.11);
      }
      bugs.forEach((b) => {
        if (b.espera) return;
        const [x, y] = pos(b);
        const tono = miedo ? (miedo < 100 && Math.floor(miedo / 10) % 2 ? 'ojo' : 'asustado') : b.tono;
        dibujarBug(cx, x, y, c * 0.26, tono, t, miedo > 0);
      });

      cx.font = "12px 'Press Start 2P', monospace";
      cx.textAlign = 'right';
      cx.fillStyle = color('texto');
      cx.fillText('BYTES ' + String(bytes).padStart(6, '0'), w - 18, 24);
      cx.restore();
    },
    apagar() {
      if (!activo) return;
      activo = false;
      ultimo = null;
      mapa = null;
      bytes = 0;
      document.body.classList.remove('es-tema');
    }
  };
  window.entradaComecocos = api;
})();
