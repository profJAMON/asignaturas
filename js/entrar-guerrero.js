/* ============================================================
   Entrada del campus: el guerrero (24/12/2026, con las imágenes de
   Carles). Dos escenarios que se turnan, la montaña nevada y las
   ruinas griegas, y en cada uno los dos guerreros: el del hacha de
   hielo a la izquierda y el de las espadas de fuego a la derecha.
   Se turnan en un duelo: avanzan, cargan, lanzan el arma, el otro la
   para, saltan y golpean el suelo (16 posturas, 27/12/2026).
   Nieve o motas, braseros, runas y aurora.

   Lo llama js/entrar-aspecto.js (fondo «guerrero»). Colores:
   variables --gue-* de css/entrar.css. Las posiciones son píxeles
   de la imagen (1344×756) o de cada recorte.
   ============================================================ */

(function () {
  'use strict';
  let color, activo = false, ultimo = null, tiempo = 0;
  const fig = {};
  const piezas = [];

  /* cx: punto entre los pies; arma: de dónde salen los efectos. */
  const POSES = {
    n1: { cx: 188, arma: [[191, 344]] }, n2: { cx: 187, arma: [[162, 362]] },
    n3: { cx: 190, arma: [[131, 52]] }, n4: { cx: 307, arma: [[45, 200]] },
    n5: { cx: 250, arma: [[208, 374]] }, n6: { cx: 262, arma: [[154, 92]] },
    n7: { cx: 294, arma: [[80, 94]] }, n8: { cx: 256, arma: [[151, 45]] },
    g1: { cx: 193, arma: [[362, 175], [312, 324]] }, g2: { cx: 282, arma: [[61, 183], [487, 380]] },
    g3: { cx: 295, arma: [[69, 247], [480, 315]] }, g4: { cx: 145, arma: [[92, 362], [329, 329]] },
    g5: { cx: 310, arma: [[45, 303], [530, 166]] }, g6: { cx: 183, arma: [[88, 102], [322, 88]] },
    g7: { cx: 271, arma: [[57, 271], [471, 129]] }, g8: { cx: 297, arma: [[74, 193], [535, 193]] }
  };

  /* El duelo: se turnan. Mientras uno ataca, el otro espera y para.
     [fotograma del turno, postura]. */
  const TURNO = 420;
  const ATAQUE = {
    n: [[0, 'n1'], [50, 'n2'], [95, 'n6'], [140, 'n7'], [200, 'n1'], [228, 'n8'], [268, 'n3'], [304, 'n4'], [346, 'n5'], [384, 'n1']],
    g: [[0, 'g4'], [50, 'g3'], [95, 'g7'], [140, 'g2'], [200, 'g1'], [228, 'g6'], [268, 'g8'], [304, 'g5'], [346, 'g1'], [384, 'g4']]
  };
  const DEFENSA = {
    n: [[0, 'n1'], [90, 'n4'], [164, 'n5'], [240, 'n1']],
    g: [[0, 'g4'], [90, 'g3'], [164, 'g1'], [240, 'g4']]
  };
  /* [fotograma, avance hacia la máquina, altura]. */
  const PASOS = [[0, 0, 0], [50, 0, 0], [95, 30, 0], [140, 100, 0], [200, 110, 0], [228, 80, 0], [262, 100, 165], [286, 115, 190],
    [306, 125, 0], [346, 120, 0], [385, 50, 60], [420, 0, 0]];
  const RETROCESO = [[0, 0, 0], [188, 0, 0], [206, -45, 14], [236, -30, 0], [300, 0, 0], [420, 0, 0]];
  const VUELO = [150, 190], GOLPE = 306;
  const ESCENA = 840, FUNDIDO = 70;

  const ESCENAS = [
    { id: 'nieve', brasero: [1160, 508], runas: [[96, 465, 'hielo'], [941, 470, 'hielo'], [1256, 470, 'runa'], [996, 275, 'runa'], [1032, 160, 'runa']] },
    { id: 'grecia', brasero: [1163, 490], runas: [] }
  ];

  function preparar() {
    const css = getComputedStyle(document.documentElement);
    color = (n) => css.getPropertyValue('--gue-' + n).trim();
    ['nieve', 'grecia', ...Object.keys(POSES)].forEach((n) => {
      const img = new Image();
      img.onload = () => { fig[n] = img; if (ultimo) api.dibujar(...ultimo); };
      img.src = `img/especial/entrada-guerrero-${n}.webp`;
    });
  }

  const azar = (a, b) => a + Math.random() * (b - a);

  function luz(c, x, y, r, tono, fuerza) {
    const g = c.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, color(tono)); g.addColorStop(1, color(tono + '-fin'));
    c.save(); c.globalCompositeOperation = 'lighter';
    c.globalAlpha = Math.max(0, Math.min(1, fuerza));
    c.fillStyle = g; c.fillRect(x - r, y - r, 2 * r, 2 * r);
    c.restore();
  }

  /* Brasas, chispas y esquirlas (coordenadas de pantalla), con tope. */
  function echar(x, y, vx, vy, peso, r, tono, dura) {
    if (piezas.length < 220) piezas.push({ x, y, vx, vy, peso, r, tono, vida: 1, gasto: 1 / dura });
  }
  function moverPiezas(c) {
    c.save(); c.globalCompositeOperation = 'lighter'; c.lineCap = 'round';
    for (let n = piezas.length - 1; n >= 0; n--) {
      const p = piezas[n];
      p.x += p.vx; p.y += p.vy; p.vy += p.peso; p.vida -= p.gasto;
      if (p.vida <= 0) { piezas.splice(n, 1); continue; }
      c.globalAlpha = Math.min(1, p.vida * 1.5); c.strokeStyle = color(p.tono); c.lineWidth = p.r;
      c.beginPath(); c.moveTo(p.x, p.y); c.lineTo(p.x - p.vx * 2, p.y - p.vy * 2); c.stroke();
    }
    c.restore();
  }

  const suave = (x) => x * x * (3 - 2 * x);
  function recorrido(tabla, u) {
    let i = 1;
    while (i < tabla.length - 1 && u > tabla[i][0]) i++;
    const [u0, x0, y0] = tabla[i - 1], [u1, x1, y1] = tabla[i];
    const k = suave(Math.max(0, Math.min(1, (u - u0) / (u1 - u0))));
    return [x0 + (x1 - x0) * k, y0 + (y1 - y0) * k];
  }

  /* Postura y sitio de un guerrero en el instante t (en píxeles del recorte). */
  function estado(quien, t) {
    const vuelta = t % (TURNO * 2);
    const ataca = (vuelta < TURNO) === (quien === 'n');
    const u = vuelta % TURNO;
    const guion = (ataca ? ATAQUE : DEFENSA)[quien];
    let i = guion.length - 1;
    while (u < guion[i][0]) i--;
    let [dx, dy] = recorrido(ataca ? PASOS : RETROCESO, u);
    if (ataca && u >= 50 && u < 140) dy += Math.abs(Math.sin((u - 50) / 15 * Math.PI)) * (u < 95 ? 10 : 24);
    return { pose: guion[i][1], desde: guion[i][0], u, ataca, dx, dy };
  }

  function sitio(e, x, y, s, lado) { return [x + e.dx * s * lado, y - e.dy * s]; }
  function armas(e, x, y, s, lado) {
    const i = fig[e.pose], [px, py] = sitio(e, x, y, s, lado), p = POSES[e.pose];
    if (!i) return [[px, py]];
    return p.arma.map(([ax, ay]) => [px + (ax - p.cx) * s, py + (ay - i.height) * s]);
  }

  function pintar(c, nombre, px, py, s, giro, alfa, respira) {
    const i = fig[nombre];
    if (!i || alfa <= 0.01) return;
    c.save(); c.globalAlpha = Math.min(1, alfa);
    c.translate(px, py - i.height * s * 0.45);
    c.rotate(giro);
    c.scale(s * (1 - respira * 0.5), s * (1 + respira));
    c.drawImage(i, -POSES[nombre].cx, -i.height * 0.55);
    c.restore();
  }

  /* x, y = pies en pantalla; lado = 1 en el de la izquierda. */
  function guerrero(c, quien, x, y, s, t, quieto) {
    const hielo = quien === 'n', lado = hielo ? 1 : -1;
    const tono = hielo ? 'hielo' : 'fuego';
    const e = quieto ? { pose: hielo ? 'n1' : 'g4', desde: 0, u: 0, ataca: false, dx: 0, dy: 0 } : estado(quien, t);
    const [px, py] = sitio(e, x, y, s, lado);
    const respira = quieto ? 0 : Math.sin(t * 0.055 + (hielo ? 0 : 1.9)) * 0.009;
    const giro = e.ataca && e.u >= 228 && e.u < 304 ? Math.sin((e.u - 228) / 76 * Math.PI * 2) * -0.07 * lado : 0;

    c.fillStyle = color('sombra'); c.beginPath();
    c.ellipse(px, y - 6 * s, Math.max(24, (112 - e.dy * 0.35) * s), 16 * s, 0, 0, 7); c.fill();

    /* estela al correr y al saltar */
    const veloz = e.ataca && ((e.u >= 95 && e.u < 140) || (e.u >= 228 && e.u < 306) || e.u >= 350);
    if (veloz) {
      for (let n = 3; n >= 1; n--) {
        const a = estado(quien, Math.max(0, t - n * 4));
        if (a.pose !== e.pose) continue;
        const [ax, ay] = sitio(a, x, y, s, lado);
        pintar(c, a.pose, ax, ay, s, giro, 0.22 / n, 0);
      }
    }
    /* cambio de postura: la anterior se desvanece mientras entra la nueva */
    const entra = quieto || t < 8 ? 1 : Math.min(1, (e.u - e.desde) / 7);
    if (entra < 1) pintar(c, estado(quien, Math.max(0, t - (e.u - e.desde) - 1)).pose, px, py, s, giro, 1 - entra * entra, respira);
    pintar(c, e.pose, px, py, s, giro, 0.25 + 0.75 * entra, respira);

    armas(e, x, y, s, lado).forEach(([ax, ay], n) => {
      luz(c, ax, ay, (e.ataca ? 120 : 75) * s, tono, quieto ? 0.3 : 0.3 + 0.15 * Math.sin(t * 0.13 + n * 2));
      if (!quieto && t % (hielo ? 9 : 4) === 0) echar(ax + azar(-25, 25) * s, ay + azar(-15, 15) * s, azar(-0.4, 0.4), hielo ? azar(0.2, 0.9) : azar(-1.6, -0.5), 0, 2.2 * s, hielo ? 'esquirla' : 'brasa', 40);
    });
    if (quieto || !e.ataca) return;
    if (e.u >= 50 && e.u < 140 && t % 4 === 0) echar(px - 70 * s * lado, y - 8 * s, -lado * azar(1, 3), azar(-2, -0.5), 0.14, 3 * s, hielo ? 'esquirla' : 'chispa', 28);
    /* golpe contra el suelo: onda, esquirlas y destello */
    const g = (e.u - GOLPE) / 38;
    if (g >= 0 && g < 1) {
      c.save(); c.globalCompositeOperation = 'lighter'; c.globalAlpha = (1 - g) * 0.5;
      c.strokeStyle = color(hielo ? 'esquirla' : 'brasa'); c.lineWidth = 5 * s * (1 - g) + 1;
      c.beginPath(); c.ellipse(px, y - 6 * s, (60 + 340 * g) * s, (14 + 60 * g) * s, 0, 0, 7); c.stroke();
      c.restore();
      luz(c, px, y - 20 * s, 260 * s, tono, (1 - g) * 0.8);
      if (e.u === GOLPE) for (let n = 0; n < 40; n++) echar(px + azar(-120, 120) * s, y + azar(-50, 0) * s, azar(-4, 4) * s, azar(-9, -2) * s, 0.3 * s, azar(2, 5) * s, hielo ? 'esquirla' : 'chispa', 46);
    }
  }

  /* Lo lanzado cruza de un arma a la otra, por detrás de la máquina. */
  function proyectil(c, t, lugares, s) {
    const vuelta = t % (TURNO * 2), u = vuelta % TURNO;
    const de = vuelta < TURNO ? 'n' : 'g', a = de === 'n' ? 'g' : 'n';
    if (u < VUELO[0] || u > VUELO[1] + 18) return;
    const tono = de === 'n' ? 'hielo' : 'fuego', trazo = de === 'n' ? 'esquirla' : 'brasa';
    const [x0, y0] = armas(estado(de, t - u + VUELO[0]), ...lugares[de])[0];
    const [x1, y1] = armas(estado(a, t - u + VUELO[1]), ...lugares[a])[0];
    const en = (k) => [x0 + (x1 - x0) * k, y0 + (y1 - y0) * k - Math.sin(k * Math.PI) * 120 * s];
    if (u < VUELO[1]) {
      const k = (u - VUELO[0]) / (VUELO[1] - VUELO[0]);
      c.save(); c.globalCompositeOperation = 'lighter'; c.lineCap = 'round';
      for (let n = 10; n >= 1; n--) {
        c.globalAlpha = (1 - n / 11) * 0.8; c.strokeStyle = color(trazo); c.lineWidth = (22 - n * 1.8) * s;
        c.beginPath(); c.moveTo(...en(Math.max(0, k - n * 0.022))); c.lineTo(...en(Math.max(0, k - (n - 1) * 0.022))); c.stroke();
      }
      c.restore();
      const [px, py] = en(k);
      luz(c, px, py, 95 * s, tono, 1);
      echar(px, py, azar(-1.5, 1.5), azar(-1, 1.5), 0.08, 3 * s, de === 'n' ? 'esquirla' : 'chispa', 30);
      return;
    }
    if (u === VUELO[1]) for (let n = 0; n < 44; n++) echar(x1, y1, azar(-9, 9) * s, azar(-9, 4) * s, 0.18, azar(2, 4), de === 'n' ? 'esquirla' : 'chispa', 40);
    luz(c, x1, y1, 220 * s, tono, 1 - (u - VUELO[1]) / 18);
  }

  /* Nieve que cae, o motas doradas que flotan en Grecia. */
  function aire(c, w, h, t, nieve) {
    const n = nieve ? 130 : 45;
    c.fillStyle = color(nieve ? 'nieve' : 'mota');
    for (let i = 0; i < n; i++) {
      const hondo = 0.4 + ((i * 37) % 11) / 16;
      const x = ((i * 97.3 + t * (nieve ? 0.7 : 0.25) * hondo + Math.sin(t * 0.02 + i) * 14) % (w + 20) + w + 20) % (w + 20) - 10;
      const y = ((i * 61.7 + t * (nieve ? 1.5 : -0.3) * hondo) % (h + 20) + h + 20) % (h + 20) - 10;
      c.globalAlpha = hondo * (nieve ? 0.85 : 0.5);
      c.beginPath(); c.arc(x, y, (nieve ? 2.6 : 2) * hondo, 0, 7); c.fill();
    }
    c.globalAlpha = 1;
  }

  function escena(c, e, w, h, k, ox, oy, t, quieto) {
    const X = (x) => ox + x * k, Y = (y) => oy + y * k;
    c.drawImage(fig[e.id], ox, oy, 1344 * k, 756 * k);

    if (e.id === 'nieve') {
      /* aurora: dos cintas de luz que ondean */
      [['aurora-1', 70, 0], ['aurora-2', 130, 2.4]].forEach(([tono, y, f]) => {
        for (let i = 0; i < 9; i++) {
          const x = (i + 0.5) * 1344 / 9;
          luz(c, X(x), Y(y + Math.sin(t * 0.012 + i * 0.8 + f) * 28), 120 * k, tono, 0.55 + 0.45 * Math.sin(t * 0.02 + i * 1.7 + f));
        }
      });
    }
    e.runas.forEach(([x, y, tono], i) => luz(c, X(x), Y(y), 55 * k, tono, 0.3 + 0.3 * Math.sin(t * 0.04 + i * 1.3)));
    const [bx, by] = e.brasero;
    luz(c, X(bx), Y(by), (95 + 8 * Math.sin(t * 0.3)) * k, 'fuego', 0.5 + 0.2 * Math.sin(t * 0.17) * Math.sin(t * 0.41));
    if (!quieto && t % 5 === 0) echar(X(bx + azar(-18, 18)), Y(by - 8), azar(-0.4, 0.4), azar(-1.8, -0.7), 0, 2 * k, 'brasa', 70);
  }

  const api = {
    dibujar(cx, w, h, quieto) {
      if (!color) preparar();
      ultimo = [cx, w, h, quieto];
      activo = true;
      document.body.classList.add('es-tema');
      cx.fillStyle = color('cielo'); cx.fillRect(0, 0, w, h);
      if (!fig.nieve || !fig.grecia) return;
      const t = quieto ? 0 : tiempo;
      const k = Math.max(w / 1344, h / 756), ox = (w - 1344 * k) / 2, oy = h - 756 * k;

      const n = Math.floor(t / ESCENA) % 2, e = ESCENAS[n], resto = t % ESCENA;
      escena(cx, e, w, h, k, ox, oy, t, quieto);
      /* el escenario anterior se va fundiendo */
      if (t >= ESCENA && resto < FUNDIDO) {
        cx.save(); cx.globalAlpha = 1 - resto / FUNDIDO;
        cx.drawImage(fig[ESCENAS[1 - n].id], ox, oy, 1344 * k, 756 * k);
        cx.restore();
      }

      /* Los guerreros, a los lados de la máquina y sin salirse. */
      const mueble = document.querySelector('.rec__mueble');
      const M = mueble ? mueble.getBoundingClientRect() : { left: w * 0.3, width: w * 0.4 };
      const L = M.left + M.width * 190 / 1152, R = M.left + M.width * 962 / 1152;
      const s = Math.min(h * 0.58 / 573, L / 560);
      const suelo = Math.min(h - 8, oy + 665 * k);
      const lugares = { n: [L * 0.46, suelo, s, 1], g: [R + (w - R) * 0.54, suelo, s, -1] };
      if (!quieto) proyectil(cx, t, lugares, s);
      guerrero(cx, 'n', L * 0.46, suelo, s, t, quieto);
      guerrero(cx, 'g', R + (w - R) * 0.54, suelo, s, t, quieto);

      moverPiezas(cx);
      aire(cx, w, h, t, e.id === 'nieve');
      if (!quieto) tiempo++;
    },
    apagar() {
      if (!activo) return;
      activo = false;
      ultimo = null;
      piezas.length = 0;
      document.body.classList.remove('es-tema');
    }
  };
  window.entradaGuerrero = api;
})();
