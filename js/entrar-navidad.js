/* ============================================================
   Entrada del campus en Navidad (rehecha el 23/12/2026 con el
   pueblo nevado que envió Carles). Bombillas y faroles que
   parpadean, humo en las chimeneas, gorro, muñeco de nieve y nieve
   que se va acumulando sobre la máquina.

   Lo llama js/entrar-aspecto.js cuando toca el fondo «navidad»:
     entradaNavidad.dibujar(cx, ancho, alto, quieto)  cada fotograma
     entradaNavidad.apagar()                          al cambiar de fondo
   El fondo va en el lienzo #fondo; lo que va DELANTE de la máquina,
   en un segundo lienzo que no se puede tocar (.pas__tema).
   Colores: variables --nav-* de css/entrar.css.
   Las posiciones de la máquina son píxeles del PNG de la recreativa
   (1152 de ancho; franjas arriba 0-360, medio 360-560, abajo
   560-864); las del fondo, píxeles de su imagen (1344×756).
   ============================================================ */

(function () {
  'use strict';
  const LLENA = 90 * 60;               /* fotogramas hasta la nevada completa */
  const q = (s) => document.querySelector(s);
  const lienzo = () => document.createElement('canvas');

  let frente, fx, quieta, color, medidas, huella = '', tiempo = 0, paso = -1, ultimo = null;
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
    ['gorro', 'muneco', 'navidad-fondo'].forEach(n => cargar(fig, n, `img/especial/entrada-${n}.webp`));
    frente = lienzo();
    frente.className = 'pas__tema';
    frente.setAttribute('aria-hidden', 'true');
    document.body.appendChild(frente);
    fx = frente.getContext('2d');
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

  /* Puntos del fondo. */
  const FAROLES = [[57, 404], [193, 412], [350, 325], [586, 402], [693, 424], [776, 399], [910, 376], [975, 498], [1115, 515], [928, 570], [1265, 690]];
  const CHIMENEAS = [[320, 116], [478, 244], [770, 324], [925, 248], [1240, 116]];
  const GUIRNALDAS = [[0, 158, 136, 6], [136, 14, 318, 270], [328, 268, 418, 176], [418, 176, 466, 306]];
  const luces = [];
  GUIRNALDAS.forEach(([x0, y0, x1, y1]) => {
    const n = Math.round(Math.hypot(x1 - x0, y1 - y0) / 24);
    for (let i = 0; i <= n; i++) luces.push({ x: x0 + (x1 - x0) * i / n, y: y0 + (y1 - y0) * i / n, c: luces.length % 4 + 1, f: azar() * 6 });
  });
  for (let i = 0; i < 60; i++) {                       /* el árbol grande */
    const u = azar();
    luces.push({ x: 1036 + (azar() - 0.5) * (30 + u * 130), y: 160 + u * 270, c: i % 4 + 1, f: azar() * 6 });
  }

  function brillo(cx, x, y, r, nombre, fuerza) {
    const g = cx.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, color(nombre)); g.addColorStop(1, color(nombre + '-fin'));
    cx.globalAlpha = Math.max(0, Math.min(1, fuerza)); cx.fillStyle = g;
    cx.fillRect(x - r, y - r, 2 * r, 2 * r); cx.globalAlpha = 1;
  }

  function paisaje(cx, w, h, t) {
    const f = fig['navidad-fondo'];
    cx.fillStyle = color('cielo-1'); cx.fillRect(0, 0, w, h);
    if (!f) return;
    const k = Math.max(w / f.width, h / f.height), ox = (w - f.width * k) / 2, oy = h - f.height * k;
    cx.drawImage(f, ox, oy, f.width * k, f.height * k);
    /* humo */
    CHIMENEAS.forEach(([x, y], n) => {
      for (let i = 0; i < 6; i++) {
        const u = (t * 0.004 + i / 6 + n * 0.37) % 1;
        brillo(cx, ox + (x + u * 34 + Math.sin(u * 7 + n) * 6) * k, oy + (y - u * 80) * k, (6 + u * 18) * k, 'humo', Math.sin(Math.PI * u));
      }
    });
    cx.save(); cx.globalCompositeOperation = 'lighter';
    FAROLES.forEach(([x, y], n) => brillo(cx, ox + x * k, oy + y * k, 34 * k, 'farol', 0.65 + 0.35 * Math.sin(t * 0.07 + n * 2) * Math.sin(t * 0.19 + n)));
    luces.forEach((l) => {
      const v = 0.5 + 0.5 * Math.sin(t * 0.06 + l.f * 3);
      cx.globalAlpha = v * v; cx.fillStyle = color('luz-' + l.c);
      cx.beginPath(); cx.arc(ox + l.x * k, oy + l.y * k, 3 * k, 0, 7); cx.fill();
      brillo(cx, ox + l.x * k, oy + l.y * k, 11 * k, 'farol', v * 0.6);
    });
    brillo(cx, ox + 1036 * k, oy + 123 * k, (42 + 8 * Math.sin(t * 0.05)) * k, 'farol', 0.8);
    cx.restore();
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
        borde = Object.keys(piezas).length === 3 ? tejado(W, H) : [];
        paso = -1;
      }
      const k = quieto ? 1 : 0.15 + 0.85 * Math.min(1, tiempo / LLENA);
      const ahora = Math.round(k * 100);
      if (ahora !== paso) { paso = ahora; pintarQuieta(W, H, borde, k); }

      paisaje(cx, w, h, quieto ? 0 : tiempo);

      const { M, f, punto, pantalla } = medidas;
      fx.setTransform(dpr, 0, 0, dpr, 0, 0);
      fx.clearRect(0, 0, W, H);
      fx.drawImage(quieta, 0, 0, W, H);
      bombillas(quieto);
      figura('gorro', ...punto(223, 103), 108 * f, -0.32);
      figura('muneco', M.left - 75 * f, H - 12, 320 * f);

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
