/* ============================================================
   Entrada del campus: el guerrero (24/12/2026, con las imágenes de
   Carles). Dos escenarios que se turnan, la montaña nevada y las
   ruinas griegas, y en cada uno los dos guerreros: el del hacha de
   hielo a la izquierda y el de las espadas de fuego a la derecha.
   Cada uno respira, avanza, se cubre y ataca; atacan por turnos.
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
    g1: { cx: 193, arma: [[362, 175], [312, 324]] }, g2: { cx: 282, arma: [[61, 183], [487, 380]] },
    g3: { cx: 295, arma: [[69, 247], [480, 315]] }, g4: { cx: 145, arma: [[92, 362], [329, 329]] }
  };
  /* Turno de cada guerrero: [pose, fotogramas]. El último es el ataque. */
  const GUION = {
    n: [['n1', 190], ['n2', 70], ['n4', 80], ['n3', 80]],
    g: [['g4', 190], ['g3', 70], ['g1', 80], ['g2', 80]]
  };
  const VUELTA = 420, ESCENA = 1260, FUNDIDO = 70;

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

  function paso(quien, t) {
    let u = t % VUELTA;
    for (let i = 0; i < GUION[quien].length; i++) {
      const [pose, dura] = GUION[quien][i];
      if (u < dura) {
        const antes = GUION[quien][(i + GUION[quien].length - 1) % GUION[quien].length][0];
        return { pose, antes, u, dura, ataque: i === GUION[quien].length - 1 };
      }
      u -= dura;
    }
    return { pose: GUION[quien][0][0], antes: GUION[quien][0][0], u: 99, dura: 100, ataque: false };
  }

  /* Dibuja un guerrero con sus pies en (x, y). s = escala de pantalla. */
  function guerrero(c, quien, x, y, s, t, quieto) {
    const p = quieto ? { pose: GUION[quien][0][0], u: 99, dura: 100, ataque: false } : paso(quien, t);
    const hielo = quien === 'n';
    let dx = 0, dy = 0;
    const a = p.u / p.dura;
    if (p.ataque) {
      /* salto del hacha o giro de las espadas, hacia la máquina */
      const lado = hielo ? 1 : -1;
      dx = lado * Math.sin(a * Math.PI) * 46 * s;
      dy = hielo ? -Math.sin(Math.min(1, a / 0.7) * Math.PI) * 90 * s : -Math.sin(a * Math.PI) * 18 * s;
    } else if (p.pose === 'n2' || p.pose === 'g3') {
      dy = -Math.abs(Math.sin(a * Math.PI * 2)) * 8 * s;
    }
    const respira = quieto ? 0 : Math.sin(t * 0.05 + (hielo ? 0 : 1.9)) * 0.008;

    /* sombra en el suelo */
    c.fillStyle = color('sombra'); c.beginPath();
    c.ellipse(x + dx, y - 6 * s, 112 * s * (1 + dy / (600 * s)), 16 * s, 0, 0, 7); c.fill();

    const pintar = (nombre, alfa) => {
      const i = fig[nombre];
      if (!i || alfa <= 0) return;
      c.save(); c.globalAlpha = alfa;
      c.translate(x + dx, y + dy);
      c.scale(s * (1 - respira * 0.5), s * (1 + respira));
      c.drawImage(i, -POSES[nombre].cx, -i.height);
      c.restore();
    };
    /* cambio de postura: la nueva entra en pocos fotogramas */
    const entra = Math.min(1, p.u / 9);
    if (entra < 1) pintar(p.antes, 1 - entra * entra);
    pintar(p.pose, entra);

    const i = fig[p.pose];
    if (!i) return;
    const armas = POSES[p.pose].arma.map(([ax, ay]) => [x + dx + (ax - POSES[p.pose].cx) * s, y + dy + (ay - i.height) * s]);
    const luzTono = hielo ? 'hielo' : 'fuego';
    armas.forEach(([ax, ay], n) => {
      const pulso = quieto ? 0.35 : 0.34 + 0.16 * Math.sin(t * 0.13 + n * 2) + (p.ataque ? 0.4 * Math.sin(a * Math.PI) : 0);
      luz(c, ax, ay, (p.ataque ? 150 : 80) * s, luzTono, pulso);
      if (quieto) return;
      if (t % (hielo ? 9 : 4) === 0) echar(ax + azar(-25, 25) * s, ay + azar(-15, 15) * s, azar(-0.4, 0.4), hielo ? azar(0.2, 0.9) : azar(-1.6, -0.5), 0, 2.2 * s, hielo ? 'esquirla' : 'brasa', 40);
      if (p.ataque && p.u % 3 === 0 && a < 0.75) echar(ax, ay, azar(-5, 5) * s, azar(-5, 3) * s, 0.12, 3 * s, hielo ? 'esquirla' : 'chispa', 38);
    });

    if (p.ataque && !quieto) {
      /* golpe contra el suelo: onda y esquirlas */
      const golpe = (a - 0.68) / 0.32;
      if (golpe > 0) {
        c.save(); c.globalCompositeOperation = 'lighter'; c.globalAlpha = (1 - golpe) * 0.45;
        c.strokeStyle = color(hielo ? 'esquirla' : 'brasa'); c.lineWidth = 4 * s * (1 - golpe) + 1;
        c.beginPath(); c.ellipse(x + dx, y - 6 * s, (60 + 340 * golpe) * s, (14 + 60 * golpe) * s, 0, 0, 7); c.stroke();
        c.restore();
        luz(c, x + dx, y - 20 * s, 240 * s, luzTono, (1 - golpe) * 0.8);
        if (p.u === Math.ceil(p.dura * 0.69)) for (let n = 0; n < 34; n++) echar(x + dx + azar(-110, 110) * s, y + azar(-50, 0) * s, azar(-4, 4) * s, azar(-9, -2) * s, 0.3 * s, azar(2, 5) * s, hielo ? 'esquirla' : 'chispa', 46);
      }
    }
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
      const s = Math.min(h * 0.6 / 573, L / 420);
      const suelo = Math.min(h - 8, oy + 655 * k);
      guerrero(cx, 'n', L * 0.52, suelo, s, t, quieto);
      guerrero(cx, 'g', R + (w - R) * 0.48, suelo, s, t + VUELTA / 2, quieto);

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
