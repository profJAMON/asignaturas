/* ============================================================
   Entrada del campus: comecocos. Tema sin fecha (23/12/2026).
   Un laberinto rodea la máquina; el comecocos se come los puntos
   y cuatro fantasmas le persiguen. Con un punto gordo, huyen. A
   ratos sale una cereza o una fresa. Es una animación, no se
   juega. Figuras: la hoja que envió Carles (img/especial/
   comecocos-*.png). El laberinto se genera aquí.

   Lo llama js/entrar-aspecto.js (fondo «comecocos»).
   Colores: variables --com-* de css/entrar.css.
   ============================================================ */

(function () {
  'use strict';
  const DIRS = [[1, 0], [0, 1], [-1, 0], [0, -1]];
  let color, activo = false, ultimo = null, tiempo = 0;
  let mapa = null, coco, fantasmas, miedo = 0, puntos = 0, golpe = 0;
  let fruta = null, esperaFruta = 300, premio = null;
  const FIGURAS = ['boca', 'cerrada', 'f1', 'f2', 'f3', 'f4', 'susto', 'cereza', 'fresa'];
  /* Hacia dónde miran los ojos en la imagen (-1 izquierda, 1 derecha, 0 al frente). */
  const MIRADA = { f1: -1, f2: 1, f3: 0, f4: 0 };
  const fig = {};

  function preparar() {
    const css = getComputedStyle(document.documentElement);
    color = (n) => css.getPropertyValue('--com-' + n).trim();
    FIGURAS.forEach((n) => {
      const img = new Image();
      img.onload = () => { fig[n] = img; if (ultimo) api.dibujar(...ultimo); };
      img.src = `img/especial/comecocos-${n}.png`;
    });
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
    coco = nuevo(izq[Math.floor(izq.length * 0.7)]);
    fantasmas = [0, 1, 2, 3].map((k) => {
      const b = nuevo(lejos(coco.de.x, coco.de.y));
      b.figura = 'f' + (k + 1); b.listo = 0.75 - k * 0.15;
      return b;
    });
    miedo = 0; golpe = 0; fruta = null; premio = null; esperaFruta = 300;
  }

  /* El coco va al bit más cercano por caminos sin fantasmas cerca. */
  function rumboCoco(n) {
    const peligro = (v) => !miedo && fantasmas.some((b) => !b.espera && Math.hypot(pos(b)[0] - v.x, pos(b)[1] - v.y) < mapa.celda * 1.7);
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

  function rumboFantasma(b, n) {
    let salidas = n.vec.filter((v) => v !== b.ant);
    if (!salidas.length) salidas = n.vec;
    if (Math.random() > b.listo) return alAzar(salidas);
    const [rx, ry] = pos(coco), signo = miedo ? -1 : 1;
    return salidas.reduce((m, v) => (signo * (Math.hypot(v.x - rx, v.y - ry) - Math.hypot(m.x - rx, m.y - ry)) < 0 ? v : m));
  }

  function comer(k) {
    const p = mapa.bits.get(k);
    if (!p) return;
    mapa.bits.delete(k);
    puntos += p.escudo ? 50 : 10;
    if (p.escudo) miedo = 420;
  }

  function mover(e, paso, rumbo) {
    if (e.de === e.a) { e.a = rumbo(e.de); e.t = 0; }
    const antes = e.t;
    e.t += paso / Math.max(1, Math.hypot(e.a.x - e.de.x, e.a.y - e.de.y));
    if (e === coco && antes < 0.5 && e.t >= 0.5) comer(clave(e.de, e.a));
    if (e.t >= 1) {
      e.ant = e.de; e.de = e.a;
      if (e === coco) comer(clave(e.de, e.de));
      e.t = 0;
    }
  }

  function avanzar() {
    const paso = mapa.celda / 24;
    if (golpe) { if (--golpe === 0) empezar(); return; }
    mover(coco, paso * 1.05, rumboCoco);
    fantasmas.forEach((b) => {
      if (b.espera) { b.espera--; return; }
      mover(b, paso * (miedo ? 0.55 : 0.85), (n) => rumboFantasma(b, n));
      const [bx, by] = pos(b), [rx, ry] = pos(coco);
      if (Math.hypot(bx - rx, by - ry) > mapa.celda * 0.42) return;
      if (miedo) {
        puntos += 200;
        const n = lejos(rx, ry);
        Object.assign(b, nuevo(n), { espera: 150 });
      } else golpe = 80;
    });
    if (miedo) miedo--;
    comerFruta();
    if (mapa.bits.size < 6) mapa.bits = llenar(mapa.nodos);
  }

  /* Cereza o fresa: aparece en un cruce, espera y se va. */
  function comerFruta() {
    if (premio && --premio.t <= 0) premio = null;
    if (!fruta) {
      if (--esperaFruta > 0) return;
      const n = lejos(...pos(coco));
      fruta = { n, x: n.x, y: n.y, que: Math.random() < 0.5 ? 'cereza' : 'fresa', t: 600 };
      return;
    }
    const [x, y] = pos(coco);
    if (Math.hypot(x - fruta.x, y - fruta.y) < mapa.celda * 0.45) {
      const vale = fruta.que === 'cereza' ? 100 : 300;
      puntos += vale;
      premio = { x: fruta.x, y: fruta.y, vale, t: 70 };
    } else if (--fruta.t > 0) return;
    fruta = null;
    esperaFruta = 500 + Math.random() * 500;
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

  /* Figura centrada; «giro» en cuartos de vuelta y «espejo» para mirar al otro lado. */
  function poner(c, nombre, x, y, lado, giro, espejo) {
    const img = fig[nombre];
    if (!img) return;
    c.save(); c.translate(x, y);
    if (giro === 2) c.scale(-1, 1); else c.rotate(giro * Math.PI / 2);
    if (espejo) c.scale(-1, 1);
    const k = lado / Math.max(img.width, img.height);
    c.drawImage(img, -img.width * k / 2, -img.height * k / 2, img.width * k, img.height * k);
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
          if (!quieto && Math.floor(t / 16) % 2) return;
          cx.fillStyle = color('bit');
          cx.beginPath(); cx.arc(p.x, p.y, c * 0.17, 0, 7); cx.fill();
        } else {
          cx.fillStyle = color('bit');
          cx.fillRect(p.x - c * 0.045, p.y - c * 0.045, c * 0.09, c * 0.09);
        }
      });

      cx.imageSmoothingEnabled = false;
      if (fruta) poner(cx, fruta.que, fruta.x, fruta.y, c * 0.55, 0);
      const [rx, ry] = pos(coco);
      if (!golpe || Math.floor(golpe / 8) % 2) {
        const giro = Math.max(0, DIRS.findIndex(([x, y]) => x === Math.sign(coco.a.x - coco.de.x) && y === Math.sign(coco.a.y - coco.de.y)));
        poner(cx, !quieto && Math.floor(t / 7) % 2 ? 'cerrada' : 'boca', rx, ry, c * 0.6, giro);
      }
      fantasmas.forEach((b) => {
        if (b.espera) return;
        const [x, y] = pos(b);
        /* Cuando se acaba el susto, parpadea con su color. */
        const asustado = miedo && !(miedo < 100 && Math.floor(miedo / 10) % 2);
        const va = Math.sign(b.a.x - b.de.x);
        poner(cx, asustado ? 'susto' : b.figura, x, y, c * 0.62, 0, !asustado && va && MIRADA[b.figura] && va !== MIRADA[b.figura]);
      });
      cx.imageSmoothingEnabled = true;

      cx.font = "12px 'Press Start 2P', monospace";
      cx.textAlign = 'right';
      cx.fillStyle = color('texto');
      cx.fillText('PUNTOS ' + String(puntos).padStart(6, '0'), w - 18, 24);
      if (premio) { cx.textAlign = 'center'; cx.fillStyle = color('premio'); cx.fillText(String(premio.vale), premio.x, premio.y); }
      cx.restore();
    },
    apagar() {
      if (!activo) return;
      activo = false;
      ultimo = null;
      mapa = null;
      puntos = 0;
      document.body.classList.remove('es-tema');
    }
  };
  window.entradaComecocos = api;
})();
