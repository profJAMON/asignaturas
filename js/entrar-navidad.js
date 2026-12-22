/* ============================================================
   Entrada del campus en Navidad (22/12/2026, Carles): la forma de
   la maqueta B (bombillas, gorro, regalos, árbol y muñeco de nieve)
   sobre el fondo de la C (Polo Norte con aurora). Nieva y la nieve
   se va acumulando sobre la máquina.

   Lo llama js/entrar-aspecto.js cuando toca el fondo «navidad»:
     entradaNavidad.dibujar(cx, ancho, alto, quieto)  cada fotograma
     entradaNavidad.apagar()                          al cambiar de fondo
   El fondo va en el lienzo #fondo; lo que va DELANTE de la máquina,
   en un segundo lienzo que no se puede tocar (.pas__tema).
   Colores: variables --nav-* de css/entrar.css.
   Las posiciones son píxeles del PNG de la recreativa (1152 de
   ancho; franjas arriba 0-360, medio 360-560, abajo 560-864).
   ============================================================ */

(function () {
  'use strict';
  const LLENA = 90 * 60;               /* fotogramas hasta la nevada completa */
  const q = (s) => document.querySelector(s);
  const lienzo = () => document.createElement('canvas');

  let frente, fx, fondo, quieta, color, medidas, huella = '', tiempo = 0, paso = -1, ultimo = null;
  const fig = {}, piezas = {};

  /* Copos con semilla fija, en proporción de la ventana. */
  let semilla = 11;
  const azar = () => (semilla = (semilla * 16807) % 2147483647) / 2147483647;
  const copos = Array.from({ length: 240 }, () => {
    const r = 0.8 + azar() * azar() * 3.6;
    return { x: azar(), y: azar(), r, v: 0.0004 + r * 0.00035, f: azar() * 6, a: 0.5 + azar() * 0.45 };
  });

  function cargar(destino, nombre, ruta) {
    const img = new Image();
    img.onload = () => { destino[nombre] = img; huella = ''; if (ultimo) api.dibujar(...ultimo); };
    img.src = ruta;
  }

  function preparar() {
    const css = getComputedStyle(document.documentElement);
    color = (n) => css.getPropertyValue('--nav-' + n).trim();
    ['arriba', 'medio', 'abajo'].forEach(n => cargar(piezas, n, `img/recreativa-${n}.webp`));
    ['gorro', 'muneco', 'regalos', 'arbol'].forEach(n => cargar(fig, n, `img/especial/entrada-${n}.webp`));
    frente = lienzo();
    frente.className = 'pas__tema';
    frente.setAttribute('aria-hidden', 'true');
    document.body.appendChild(frente);
    fx = frente.getContext('2d');
    fondo = lienzo();
    quieta = lienzo();
  }

  /* Dónde está ahora la máquina (cambia al pasar de un paso a otro). */
  function medir() {
    const M = q('.rec__mueble').getBoundingClientRect();
    const k = M.width / 1152;
    const caja = (n) => q('.rec__pieza--' + n).getBoundingClientRect();
    const R = { arriba: caja('arriba'), medio: caja('medio'), abajo: caja('abajo') };
    const punto = (x, y) => {
      const py = y < 360 ? R.arriba.top + y * k
        : y < 560 ? R.medio.top + (y - 360) / 200 * R.medio.height
          : R.abajo.top + (y - 560) * k;
      return [M.left + x * k, py];
    };
    return { M, R, k, f: M.width / 980, punto, pantalla: q('.rec__pantalla').getBoundingClientRect() };
  }

  /* El borde de arriba de la máquina, columna a columna. */
  function tejado(w, h) {
    const c = lienzo(); c.width = w; c.height = h;
    const x2 = c.getContext('2d', { willReadFrequently: true });
    for (const n in piezas) { const r = medidas.R[n]; x2.drawImage(piezas[n], r.left, r.top, r.width, r.height); }
    const a = x2.getImageData(0, 0, w, h).data;
    const borde = [];
    const hasta = Math.min(h, Math.ceil(medidas.R.arriba.bottom));
    for (let x = Math.max(0, Math.floor(medidas.M.left)); x < Math.min(w, medidas.M.right); x++) {
      for (let y = 0; y < hasta; y++) if (a[(y * w + x) * 4 + 3] > 180) { borde.push([x, y]); break; }
    }
    const alto = Math.min(...borde.map(p => p[1]));
    return borde.filter(p => p[1] < alto + 26 * medidas.f);
  }

  /* Una capa de nieve apoyada en una línea de puntos. */
  function capa(c, pts, grosor, fase) {
    if (pts.length < 8 || grosor < 0.5) return;
    const arriba = [], abajo = [];
    pts.forEach(([x, y], i) => {
      const e = Math.min(1, i / 14, (pts.length - 1 - i) / 14);
      const g = grosor * Math.sqrt(Math.max(0, e)) * (0.75 + 0.25 * Math.sin(x / 23 + fase) + 0.15 * Math.sin(x / 9 + fase * 3));
      arriba.push([x, y - g]);
      abajo.push([x, y + 2 + Math.max(0, Math.sin(x / 17 + fase) * Math.sin(x / 41)) * grosor * 0.55 * e]);
    });
    const d = c.createLinearGradient(0, pts[0][1] - grosor, 0, pts[0][1] + grosor * 0.5);
    d.addColorStop(0, color('nieve')); d.addColorStop(1, color('nieve-sombra'));
    c.save();
    c.fillStyle = d; c.shadowColor = color('sombra'); c.shadowBlur = 6; c.shadowOffsetY = 3;
    c.beginPath();
    arriba.concat(abajo.reverse()).forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)));
    c.closePath(); c.fill();
    c.restore();
  }

  function linea(x0, x1, y) {
    const [a, py] = medidas.punto(x0, y), [b] = medidas.punto(x1, y), r = [];
    for (let x = a; x <= b; x += 2) r.push([x, py]);
    return r;
  }

  function pintarFondo(w, h) {
    fondo.width = w; fondo.height = h;
    const c = fondo.getContext('2d');
    const cielo = c.createLinearGradient(0, 0, 0, h);
    cielo.addColorStop(0, color('cielo-1')); cielo.addColorStop(0.7, color('cielo-2')); cielo.addColorStop(1, color('cielo-3'));
    c.fillStyle = cielo; c.fillRect(0, 0, w, h);
    let s = 5; const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
    c.fillStyle = color('estrella');
    for (let n = 0; n < 160; n++) { c.beginPath(); c.arc(r() * w, r() * h * 0.6, r() * 1.4, 0, 7); c.fill(); }
    c.filter = 'blur(28px)';
    c.lineWidth = 60;
    [['aurora-1', 0.17, 0], ['aurora-2', 0.26, 2], ['aurora-3', 0.1, 4]].forEach(([n, y, f]) => {
      c.strokeStyle = color(n); c.beginPath();
      for (let x = -40; x <= w + 40; x += 20) c.lineTo(x, y * h + Math.sin(x / 190 + f) * 55 + Math.sin(x / 70 + f) * 14);
      c.stroke();
    });
    c.filter = 'none';
    [[h - 150, 26, 'suelo-lejos', 1], [h - 85, 20, 'suelo', 4]].forEach(([y0, amp, n, f]) => {
      c.fillStyle = color(n); c.beginPath(); c.moveTo(0, h);
      for (let x = 0; x <= w + 4; x += 4) c.lineTo(x, y0 + Math.sin(x / 210 + f) * amp + Math.sin(x / 83 + f) * amp * 0.35);
      c.lineTo(w, h); c.fill();
    });
  }

  /* Lo que no se mueve delante: nieve acumulada (k de 0 a 1) y cable. */
  function pintarQuieta(w, h, borde, k) {
    quieta.width = w; quieta.height = h;
    const c = quieta.getContext('2d'), f = medidas.f;
    capa(c, borde, 22 * k * f, 1);                       /* tejado */
    capa(c, linea(229, 923, 169), 9 * k * f, 2);         /* bajo la marquesina */
    capa(c, linea(238, 268, 718), 9 * k * f, 3);         /* mandos */
    capa(c, linea(341, 915, 718), 12 * k * f, 5);
    capa(c, linea(278, 332, 669), 13 * k * f, 4);        /* bola del joystick */
    capa(c, linea(491, 661, 831), 9 * k * f, 6);         /* insert coin */
  }

  const CABLE = [[135, 817], [139, 700], [209, 582], [202, 282], [179, 182], [179, 23], [341, 7], [576, 0],
    [811, 7], [974, 23], [974, 182], [950, 282], [943, 582], [1013, 700], [1018, 817]];

  function bombillas(quieto) {
    const pts = CABLE.map(p => medidas.punto(...p)), f = medidas.f;
    fx.strokeStyle = color('cable'); fx.lineWidth = 3;
    fx.beginPath(); pts.forEach((p, i) => (i ? fx.lineTo(...p) : fx.moveTo(...p))); fx.stroke();
    let n = 0, resto = 0;
    for (let i = 1; i < pts.length; i++) {
      const [x0, y0] = pts[i - 1], [x1, y1] = pts[i], d = Math.hypot(x1 - x0, y1 - y0);
      let t = resto;
      for (; t < d; t += 40 * f) {
        const x = x0 + (x1 - x0) * t / d, y = y0 + (y1 - y0) * t / d, c = color('luz-' + (n % 4 + 1));
        fx.fillStyle = c; fx.shadowColor = c;
        fx.shadowBlur = quieto ? 18 : 14 + 10 * Math.sin(tiempo * 0.05 + n * 2);
        fx.beginPath(); fx.ellipse(x, y + 7 * f, 7 * f, 10 * f, 0, 0, 7); fx.fill();
        n++;
      }
      resto = t - d;
    }
    fx.shadowBlur = 0;
  }

  function figura(nombre, cx, base, alto, giro = 0) {
    const i = fig[nombre];
    if (!i) return;
    const ancho = alto * i.width / i.height;
    fx.save(); fx.translate(cx, base - alto / 2); fx.rotate(giro);
    fx.drawImage(i, -ancho / 2, -alto / 2, ancho, alto);
    fx.restore();
  }

  function monton(cx, ancho, alto, h) {
    const d = fx.createLinearGradient(0, h - alto, 0, h);
    d.addColorStop(0, color('nieve')); d.addColorStop(1, color('nieve-sombra'));
    fx.fillStyle = d; fx.beginPath(); fx.moveTo(cx - ancho, h);
    for (let x = -ancho; x <= ancho; x += 3) {
      fx.lineTo(cx + x, h - alto * Math.pow(Math.max(0, Math.cos(x / ancho * Math.PI / 2)), 0.7) * (1 + 0.12 * Math.sin(x / 19)));
    }
    fx.lineTo(cx + ancho, h); fx.fill();
  }

  let borde = [];
  const api = {
    dibujar(cx, w, h, quieto) {
      if (!frente) preparar();
      ultimo = [cx, w, h, quieto];
      frente.hidden = false;
      document.body.classList.add('es-tema');
      const dpr = window.devicePixelRatio || 1;
      const W = Math.round(w), H = Math.round(h);
      const P = q('.rec__mueble').getBoundingClientRect();
      const nueva = [W, H, P.left, P.top, P.width, P.height].map(Math.round).join();
      if (nueva !== huella) {
        huella = nueva;
        medidas = medir();
        frente.width = Math.round(W * dpr); frente.height = Math.round(H * dpr);
        pintarFondo(W, H);
        borde = Object.keys(piezas).length === 3 ? tejado(W, H) : [];
        paso = -1;
      }
      const k = quieto ? 1 : 0.15 + 0.85 * Math.min(1, tiempo / LLENA);
      const ahora = Math.round(k * 100);
      if (ahora !== paso) { paso = ahora; pintarQuieta(W, H, borde, k); }

      cx.drawImage(fondo, 0, 0, w, h);

      const { M, f, punto, pantalla } = medidas;
      fx.setTransform(dpr, 0, 0, dpr, 0, 0);
      fx.clearRect(0, 0, W, H);
      fx.drawImage(quieta, 0, 0, W, H);
      bombillas(quieto);
      figura('gorro', ...punto(223, 103), 108 * f, -0.32);
      figura('muneco', M.left - 45 * f, H - 30, 260 * f);
      figura('regalos', M.left + 100 * f, H - 18, 185 * f);
      figura('arbol', M.right - 90 * f, H - 20, 290 * f);
      monton(M.left + 130 * f, 150 * f, 72 * f * (0.5 + k / 2), H);
      monton(M.right - 130 * f, 170 * f, 80 * f * (0.5 + k / 2), H);

      fx.fillStyle = color('copo');
      copos.forEach((c) => {
        if (!quieto) {
          c.y += c.v; c.x += Math.sin(tiempo * 0.01 + c.f) * 0.0003;
          if (c.y > 1) c.y = 0;
        }
        const x = c.x * W, y = c.y * H;
        const dentro = x > pantalla.left && x < pantalla.right && y > pantalla.top && y < pantalla.bottom;
        fx.globalAlpha = dentro ? 0.25 : c.a;            /* sin molestar al formulario */
        fx.beginPath(); fx.arc(x, y, c.r, 0, 7); fx.fill();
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
  window.entradaNavidad = api;
})();
