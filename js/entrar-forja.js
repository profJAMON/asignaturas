/* ============================================================
   Entrada del campus: «Forja y glaciar» (25/12/2026). Dos
   guerreros inventados para la web: la del hielo (lanza) a la
   izquierda y el de fuego (alabarda) a la derecha. Se turnan en
   un duelo: guardia, carrera, lanzamiento, parada del otro, salto
   y giro. El proyectil cruza por detrás de la máquina.

   Lo llama js/entrar-aspecto.js (fondo «forja»). Colores:
   variables --for-* de css/entrar.css.
   ============================================================ */

(function () {
  'use strict';
  let color, activo = false, ultimo = null, tiempo = 0;
  const fig = {};
  const piezas = [];

  /* Por postura: [cadera x, punta del arma x, punta y] en píxeles del recorte. */
  const POSES = {
    h1: [203, 484, 39], h2: [415, 711, 296], h3: [252, 533, 58], h4: [240, 359, 36], h5: [283, 684, 78], h6: [270, 570, 174],
    f1: [345, 53, 66], f2: [334, 61, 236], f3: [325, 54, 41], f4: [280, 58, 175], f5: [560, 77, 120], f6: [340, 68, 244]
  };
  /* El turno de quien ataca (en fotogramas). El otro espera y para. */
  const TURNO = 390;
  const CARRERA = [40, 100], LANZA = [100, 165], SALTO = [200, 262], GIRO = [262, 330], VUELTA = [330, 390];
  const VUELO = [118, 158]; /* el proyectil en el aire */

  function preparar() {
    const css = getComputedStyle(document.documentElement);
    color = (n) => css.getPropertyValue('--for-' + n).trim();
    ['fondo', ...Object.keys(POSES)].forEach((n) => {
      const img = new Image();
      img.onload = () => { fig[n] = img; if (ultimo) api.dibujar(...ultimo); };
      img.src = `img/especial/entrada-forja-${n}.webp`;
    });
  }

  const azar = (a, b) => a + Math.random() * (b - a);
  const entre = (u, [a, b]) => u >= a && u < b;
  const parte = (u, [a, b]) => Math.max(0, Math.min(1, (u - a) / (b - a)));
  const suave = (x) => x * x * (3 - 2 * x);

  function luz(c, x, y, r, tono, fuerza) {
    const g = c.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, color(tono)); g.addColorStop(1, color(tono + '-fin'));
    c.save(); c.globalCompositeOperation = 'lighter';
    c.globalAlpha = Math.max(0, Math.min(1, fuerza));
    c.fillStyle = g; c.fillRect(x - r, y - r, 2 * r, 2 * r);
    c.restore();
  }

  function echar(x, y, vx, vy, peso, r, tono, dura) {
    if (piezas.length < 260) piezas.push({ x, y, vx, vy, peso, r, tono, vida: 1, gasto: 1 / dura });
  }
  function estallido(x, y, tono, cuantas, fuerza) {
    for (let n = 0; n < cuantas; n++) echar(x, y, azar(-fuerza, fuerza), azar(-fuerza, fuerza * 0.5), 0.18, azar(2, 4), tono, 40);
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

  /* Dónde está y qué postura tiene cada uno en el instante t.
     dx hacia la máquina y dy hacia arriba, en píxeles del recorte. */
  function estado(quien, t) {
    const vuelta = t % (TURNO * 2);
    const ataca = (vuelta < TURNO) === (quien === 'h');
    const u = vuelta % TURNO;
    let pose = 1, dx = 0, dy = 0, giro = 0, desde = 0;
    if (ataca) {
      if (entre(u, CARRERA)) {
        const a = parte(u, CARRERA);
        pose = 2; desde = CARRERA[0]; dx = suave(a) * 110; dy = Math.abs(Math.sin(a * Math.PI * 3)) * 26; giro = 0.05;
      } else if (entre(u, LANZA)) {
        pose = 5; desde = LANZA[0]; dx = 110 + Math.sin(Math.min(1, parte(u, LANZA) * 3) * Math.PI / 2) * 30;
      } else if (u >= LANZA[1] && u < SALTO[0]) {
        pose = 1; desde = LANZA[1]; dx = 140 - parte(u, [LANZA[1], SALTO[0]]) * 40;
      } else if (entre(u, SALTO)) {
        const a = parte(u, SALTO);
        pose = 4; desde = SALTO[0]; dx = 100 + suave(a) * 40; dy = Math.sin(a * Math.PI) * 190; giro = (a - 0.5) * 0.18;
      } else if (entre(u, GIRO)) {
        pose = 6; desde = GIRO[0]; dx = 140; giro = Math.sin(parte(u, GIRO) * Math.PI * 2) * 0.06;
      } else if (entre(u, VUELTA)) {
        const a = parte(u, VUELTA);
        pose = 1; desde = VUELTA[0]; dx = 140 * (1 - suave(a)); dy = Math.sin(a * Math.PI) * 70;
      }
    } else if (entre(u, [VUELO[1] - 26, VUELO[1] + 40])) {
      /* para el golpe y retrocede */
      pose = 3; desde = VUELO[1] - 26;
      dx = u > VUELO[1] ? -Math.sin(parte(u, [VUELO[1], VUELO[1] + 40]) * Math.PI) * 45 : 0;
    } else if (u >= VUELO[1] + 40 && u < VUELO[1] + 60) {
      desde = VUELO[1] + 40;
    } else {
      desde = 0;
    }
    return { pose: quien + pose, dx, dy, giro, u, ataca, desde };
  }

  /* x, y = pies en pantalla; lado = 1 si mira a la derecha. */
  function sitio(e, x, y, s, lado) {
    return { x: x + e.dx * s * lado, y: y - e.dy * s };
  }
  function punta(e, x, y, s, lado) {
    const i = fig[e.pose], p = sitio(e, x, y, s, lado), [cx, px, py] = POSES[e.pose];
    return i ? [p.x + (px - cx) * s, p.y + (py - i.height) * s] : [p.x, p.y];
  }

  function pintar(c, nombre, p, s, giro, alfa, respira) {
    const i = fig[nombre];
    if (!i || alfa <= 0.01) return;
    c.save(); c.globalAlpha = Math.min(1, alfa);
    c.translate(p.x, p.y - i.height * s * 0.45);
    c.rotate(giro);
    c.scale(s * (1 - respira * 0.6), s * (1 + respira));
    c.drawImage(i, -POSES[nombre][0], -i.height * 0.55);
    c.restore();
  }

  function guerrero(c, quien, x, y, s, t, quieto) {
    const lado = quien === 'h' ? 1 : -1;
    const tono = quien === 'h' ? 'hielo' : 'fuego';
    const e = quieto ? { pose: quien + 1, dx: 0, dy: 0, giro: 0, u: 0, ataca: false, desde: 0 } : estado(quien, t);
    const p = sitio(e, x, y, s, lado);
    const respira = quieto ? 0 : Math.sin(t * 0.055 + (quien === 'h' ? 0 : 2)) * 0.01;

    c.fillStyle = color('sombra'); c.beginPath();
    c.ellipse(p.x, y - 4 * s, Math.max(20, (130 - e.dy * 0.4) * s), 15 * s, 0, 0, 7); c.fill();

    /* estela: la figura de hace unos instantes, muy tenue */
    const veloz = e.ataca && (e.pose.endsWith('2') || e.pose.endsWith('4') || entre(e.u, VUELTA));
    if (veloz && !quieto) {
      for (let n = 3; n >= 1; n--) {
        const a = estado(quien, Math.max(0, t - n * 4));
        if (a.pose === e.pose) pintar(c, a.pose, sitio(a, x, y, s, lado), s, a.giro * lado, 0.22 / n, 0);
      }
    }
    /* cambio de postura: la anterior se desvanece mientras entra la nueva */
    const entra = quieto || t < 8 ? 1 : Math.min(1, (e.u - e.desde) / 7);
    if (entra < 1) {
      const a = estado(quien, Math.max(0, t - Math.ceil(e.u - e.desde) - 1));
      pintar(c, a.pose, p, s, a.giro * lado, 1 - entra * entra, respira);
    }
    pintar(c, e.pose, p, s, e.giro * lado, 0.25 + 0.75 * entra, respira);

    const [px, py] = punta(e, x, y, s, lado);
    luz(c, px, py, (e.ataca ? 120 : 75) * s, tono, quieto ? 0.3 : 0.3 + 0.15 * Math.sin(t * 0.14 + lado));
    if (quieto) return;
    if (t % 5 === 0) echar(px + azar(-20, 20) * s, py + azar(-14, 14) * s, azar(-0.3, 0.3), quien === 'h' ? azar(0.3, 0.9) : azar(-1.6, -0.6), 0, 2.2 * s, quien === 'h' ? 'esquirla' : 'brasa', 36);
    if (e.ataca && entre(e.u, CARRERA) && t % 4 === 0) echar(p.x - 60 * s * lado, y - 6 * s, -lado * azar(1, 3), azar(-2, -0.5), 0.14, 3 * s, quien === 'h' ? 'esquirla' : 'chispa', 28);
    if (e.ataca && entre(e.u, GIRO)) {
      const a = parte(e.u, GIRO);
      /* golpe al caer: onda por el suelo */
      if (a < 0.55) {
        const g = a / 0.55;
        c.save(); c.globalCompositeOperation = 'lighter'; c.globalAlpha = (1 - g) * 0.55;
        c.strokeStyle = color(quien === 'h' ? 'esquirla' : 'brasa'); c.lineWidth = 5 * s * (1 - g) + 1;
        c.beginPath(); c.ellipse(p.x, y - 4 * s, (60 + 320 * g) * s, (12 + 55 * g) * s, 0, 0, 7); c.stroke();
        c.restore();
      }
      if (e.u === GIRO[0] + 1) estallido(p.x, y - 20 * s, quien === 'h' ? 'esquirla' : 'chispa', 36, 8 * s);
      if (t % 3 === 0) estallido(px, py, quien === 'h' ? 'esquirla' : 'chispa', 3, 5 * s);
    }
  }

  /* Lo lanzado cruza de un arma a la otra en arco. */
  function proyectil(c, t, lugares, s) {
    const vuelta = t % (TURNO * 2), u = vuelta % TURNO;
    const de = vuelta < TURNO ? 'h' : 'f', a = de === 'h' ? 'f' : 'h';
    const tono = de === 'h' ? 'hielo' : 'fuego';
    const [x0, y0] = punta(estado(de, t - u + VUELO[0]), ...lugares[de]);
    const [x1, y1] = punta(estado(a, t - u + VUELO[1]), ...lugares[a]);
    const en = (k) => [x0 + (x1 - x0) * k, y0 + (y1 - y0) * k - Math.sin(k * Math.PI) * 120 * s];
    if (entre(u, VUELO)) {
      const k = parte(u, VUELO);
      c.save(); c.globalCompositeOperation = 'lighter'; c.lineCap = 'round';
      for (let n = 10; n >= 1; n--) {
        const [ax, ay] = en(Math.max(0, k - n * 0.022)), [bx, by] = en(Math.max(0, k - (n - 1) * 0.022));
        c.globalAlpha = (1 - n / 11) * 0.8; c.strokeStyle = color(de === 'h' ? 'esquirla' : 'brasa');
        c.lineWidth = (22 - n * 1.8) * s;
        c.beginPath(); c.moveTo(ax, ay); c.lineTo(bx, by); c.stroke();
      }
      c.restore();
      const [px, py] = en(k);
      luz(c, px, py, 90 * s, tono, 1);
      echar(px, py, azar(-1.5, 1.5), azar(-1, 1.5), 0.08, 3 * s, de === 'h' ? 'esquirla' : 'chispa', 30);
    }
    if (u === VUELO[1]) estallido(x1, y1, de === 'h' ? 'esquirla' : 'chispa', 46, 9 * s);
    if (entre(u, [VUELO[1], VUELO[1] + 18])) luz(c, x1, y1, 220 * s, tono, 1 - parte(u, [VUELO[1], VUELO[1] + 18]));
  }

  /* Copos en la mitad helada y brasas en la mitad de la forja. */
  function aire(c, w, h, t) {
    for (let i = 0; i < 120; i++) {
      const fuego = i % 2, hondo = 0.4 + ((i * 37) % 11) / 16;
      const x = (i * 97.3) % (w / 2) + (fuego ? w / 2 : 0) + Math.sin(t * 0.02 + i) * 14;
      const y = ((i * 61.7 + t * (fuego ? -0.9 : 1.1) * hondo) % (h + 20) + h + 20) % (h + 20) - 10;
      c.globalAlpha = hondo * (fuego ? 0.65 : 0.8);
      c.fillStyle = color(fuego ? 'brasa' : 'nieve');
      c.beginPath(); c.arc(x, y, (fuego ? 2 : 2.5) * hondo, 0, 7); c.fill();
    }
    c.globalAlpha = 1;
  }

  const api = {
    dibujar(cx, w, h, quieto) {
      if (!color) preparar();
      ultimo = [cx, w, h, quieto];
      activo = true;
      document.body.classList.add('es-tema');
      cx.fillStyle = color('cielo'); cx.fillRect(0, 0, w, h);
      const f = fig.fondo;
      if (!f) return;
      const k = Math.max(w / f.width, h / f.height), ox = (w - f.width * k) / 2, oy = h - f.height * k;
      cx.drawImage(f, ox, oy, f.width * k, f.height * k);
      const t = quieto ? 0 : tiempo;

      const mueble = document.querySelector('.rec__mueble');
      const M = mueble ? mueble.getBoundingClientRect() : { left: w * 0.3, width: w * 0.4 };
      const L = M.left + M.width * 190 / 1152, R = M.left + M.width * 962 / 1152;
      const s = Math.min(h * 0.56 / 533, L / 640);
      const suelo = h - h * 0.09;
      const lugares = { h: [L * 0.43, suelo, s, 1], f: [R + (w - R) * 0.57, suelo, s, -1] };

      if (!quieto) proyectil(cx, t, lugares, s);
      guerrero(cx, 'h', L * 0.43, suelo, s, t, quieto);
      guerrero(cx, 'f', R + (w - R) * 0.57, suelo, s, t, quieto);
      moverPiezas(cx);
      aire(cx, w, h, t);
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
  window.entradaForja = api;
})();
