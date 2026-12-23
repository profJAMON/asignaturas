/* ============================================================
   Entrada del campus: castillo gótico. Tema sin fecha. Fondo,
   héroe, vampiro y sus posturas de ataque y golpe: imágenes de
   Carles (23/12/2026). Se pelean: él
   lanza el látigo, el vampiro contesta con bolas de magia (o se
   deshace en murciélagos). Todo pasa por detrás de la máquina.

   Lo llama js/entrar-aspecto.js (fondo «gotico»).
   Colores: variables --got-* de css/entrar.css.
   ============================================================ */

(function () {
  'use strict';
  /* Medidas en píxeles de cada imagen. «pie»: punto entre los pies;
     las posturas se colocan haciéndolo coincidir con el de reposo. */
  const PIE = {
    heroe: [278, 519], 'heroe-latigo': [268, 499], 'heroe-golpe': [243, 545],
    vampiro: [268, 519], 'vampiro-ataque': [265, 662], 'vampiro-golpe': [221, 521]
  };
  const MANO = { heroe: [451, 205], 'heroe-latigo': [519, 89], 'heroe-golpe': [451, 205] };
  const MAGIA = [9, 254];           /* mano del vampiro al atacar */
  const VELAS = [[35, 262], [205, 322], [325, 360], [470, 326]];
  const BRASERO = [1250, 470];

  let color, activo = false, ultimo = null, tiempo = 0;
  const fig = {};
  let vidaH = 1, vidaV = 1, turno = null, chispas = [];
  const entre = (a, b) => a + Math.random() * (b - a);

  function preparar() {
    const css = getComputedStyle(document.documentElement);
    color = (n) => css.getPropertyValue('--got-' + n).trim();
    /* Con movimiento reducido solo se dibuja una vez: repetir al llegar la letra. */
    if (document.fonts) document.fonts.load("12px 'Press Start 2P'").then(() => { if (ultimo) api.dibujar(...ultimo); });
    ['fondo', 'bola', ...Object.keys(PIE)].forEach((n) => {
      const img = new Image();
      img.onload = () => { fig[n] = img; if (ultimo) api.dibujar(...ultimo); };
      img.src = `img/especial/entrada-gotico-${n}.webp`;
    });
  }

  /* Qué viene ahora, al azar: látigo, magia o murciélagos. */
  function nuevoTurno() {
    if (vidaH <= 0.05 || vidaV <= 0.05) { vidaH = 1; vidaV = 1; }
    const d = Math.random();
    const que = d < 0.45 ? 'latigo' : d < 0.85 ? 'magia' : 'murcielagos';
    turno = { que, n: -Math.floor(entre(20, 80)), salta: Math.random() < 0.5, acierta: Math.random() < 0.8 };
  }

  function resplandor(c, x, y, r, tono, fuerza) {
    const g = c.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, color(tono)); g.addColorStop(1, color(tono + '-fin'));
    c.globalAlpha = fuerza; c.fillStyle = g; c.fillRect(x - r, y - r, 2 * r, 2 * r); c.globalAlpha = 1;
  }

  function estallar(x, y, tono, s) {
    for (let i = 0; i < 24; i++) {
      const a = entre(0, 6.28), v = entre(1, 7) * s;
      chispas.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, vida: 1, tono });
    }
  }

  /* Cadena: eslabones repartidos sobre una curva. */
  function cadena(c, p0, p1, p2, s) {
    const largo = Math.hypot(p1[0] - p0[0], p1[1] - p0[1]) + Math.hypot(p2[0] - p1[0], p2[1] - p1[1]);
    const n = Math.max(2, Math.round(largo / (9 * s)));
    for (let i = 1; i <= n; i++) {
      const t = i / n, u = 1 - t;
      const x = u * u * p0[0] + 2 * u * t * p1[0] + t * t * p2[0];
      const y = u * u * p0[1] + 2 * u * t * p1[1] + t * t * p2[1];
      c.fillStyle = color('cadena-borde'); c.fillRect(x - 6 * s, y - 5 * s, 12 * s, 10 * s);
      c.fillStyle = color(i % 2 ? 'cadena' : 'cadena-luz'); c.fillRect(x - 4 * s, y - 3 * s, 8 * s, 6 * s);
    }
    c.fillStyle = color('cadena-luz');
    c.beginPath(); c.arc(p2[0], p2[1], 8 * s, 0, 7); c.fill();
  }

  function murcielago(c, x, y, r, ala) {
    c.fillStyle = color('murcielago');
    c.beginPath();
    c.moveTo(x, y);
    c.quadraticCurveTo(x - r, y - r * (0.9 + ala), x - r * 2, y - r * ala);
    c.quadraticCurveTo(x - r, y - r * 0.1, x, y + r * 0.7);
    c.quadraticCurveTo(x + r, y - r * 0.1, x + r * 2, y - r * ala);
    c.quadraticCurveTo(x + r, y - r * (0.9 + ala), x, y);
    c.fill();
  }

  function barra(c, x, y, ancho, vida, nombre, alDerecha) {
    c.font = "12px 'Press Start 2P', monospace";
    c.textAlign = alDerecha ? 'right' : 'left';
    c.fillStyle = color('texto');
    c.fillText(nombre, alDerecha ? x + ancho : x, y - 8);
    c.fillStyle = color('cadena-borde'); c.fillRect(x - 3, y - 3, ancho + 6, 20);
    c.fillStyle = color('vida-fondo'); c.fillRect(x, y, ancho, 14);
    c.fillStyle = color('vida');
    const v = ancho * Math.max(0, vida);
    c.fillRect(alDerecha ? x + ancho - v : x, y, v, 14);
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

      cx.save(); cx.globalCompositeOperation = 'lighter';
      VELAS.forEach(([x, y], i) => resplandor(cx, ox + x * k, oy + y * k, 46 * k, 'vela', 0.7 + 0.2 * Math.sin(t * 0.21 + i * 2) + 0.1 * Math.sin(t * 0.63 + i)));
      resplandor(cx, ox + BRASERO[0] * k, oy + BRASERO[1] * k, 120 * k, 'vela', 0.75 + 0.2 * Math.sin(t * 0.17) + 0.05 * Math.sin(t * 0.9));
      cx.restore();
      for (let i = 0; i < 4; i++) {
        const x = 1120 + Math.sin(t * 0.009 * (i + 1) + i * 2) * 110, y = 130 + i * 38 + Math.cos(t * 0.02 + i) * 26;
        murcielago(cx, ox + x * k, oy + y * k, 7 * k, 0.4 + 0.5 * Math.sin(t * 0.25 + i));
      }

      const hi = fig.heroe, vi = fig.vampiro;
      if (!hi || !vi || !Object.keys(PIE).every((p) => fig[p]) || !fig.bola) return;
      /* Bordes visibles de la máquina: cada uno ocupa su lado. */
      const M = document.querySelector('.rec__mueble').getBoundingClientRect();
      const L = M.left + M.width * 190 / 1152, R = M.left + M.width * 962 / 1152;
      const alto = Math.min(350 * k, L * 1.02), s = alto / 350;
      const suelo = oy + 718 * k;
      const eh = alto / 520, ev = alto * 1.05 / 520;

      if (!quieto) {
        if (!turno) nuevoTurno();
        turno.n++;
      }
      const n = quieto ? -1 : turno.n, que = quieto ? '' : turno.que;

      let hx = L * 0.48 - hi.width * eh / 2, hy = suelo - alto + Math.sin(t * 0.06) * 3 * s;
      let vx = R + (w - R) * 0.5 - vi.width * ev / 2, vy = suelo - alto * 1.05 + Math.sin(t * 0.045 + 2) * 6 * s;
      let dolorH = false, dolorV = false, verVampiro = 1;

      /* Látigo: se prepara, sale disparado, golpea y vuelve. */
      let ext = 0;
      if (que === 'latigo' && n >= 0) {
        ext = n < 34 ? Math.max(0, Math.min(1, (n - 8) / 14)) : Math.max(0, 1 - (n - 34) / 26);
        hx += Math.sin(Math.min(1, n / 34) * Math.PI) * 34 * s;
        if (n >= 22 && n < 42 && turno.acierta) { dolorV = true; vx += (42 - n) * 1.4 * s; }
        if (n === 22) {
          if (turno.acierta) { vidaV -= 0.17; estallar(vx + vi.width * ev * 0.35, vy + alto * 0.42, 'chispa', s); }
          else estallar(vx - 20 * s, vy + alto * 0.42, 'chispa', s);
        }
        if (n > 70) nuevoTurno();
      }
      let ataca = false;
      /* Magia: tres bolas cruzan; el héroe salta por encima o se las come. */
      const bolas = [];
      if (que === 'magia' && n >= 0) {
        ataca = n < 80;
        const x0 = vx + (PIE.vampiro[0] - PIE['vampiro-ataque'][0] + MAGIA[0]) * ev;
        const y0 = vy + (PIE.vampiro[1] - PIE['vampiro-ataque'][1] + MAGIA[1]) * ev;
        const x1 = hx + hi.width * eh * 0.6, y1 = suelo - alto * 0.5;
        for (let i = 0; i < 3; i++) {
          const u = (n - 24 - i * 12) / 80;
          if (u < 0 || u > 1.02) continue;
          const x = x0 + (x1 - x0) * u, y = y0 + (y1 - y0) * Math.min(1, u * 1.6) + Math.sin(u * 14 + i) * 16 * s;
          bolas.push([x, y]);
          if (!turno.salta && u + 1 / 80 > 1.02) { vidaH -= 0.06; estallar(x1, y1, 'magia', s); }
        }
        if (turno.salta && n > 70 && n < 150) hy -= Math.sin((n - 70) / 80 * Math.PI) * 190 * s;
        if (!turno.salta && n >= 105 && n < 140) { dolorH = true; hx -= 10 * s; }
        if (n > 160) nuevoTurno();
      }
      /* Murciélagos: el vampiro se deshace y vuelve a aparecer. */
      let nube = 0;
      if (que === 'murcielagos' && n >= 0) {
        verVampiro = n < 20 ? 1 - n / 20 : n > 100 ? Math.min(1, (n - 100) / 20) : 0;
        nube = Math.sin(Math.min(1, n / 120) * Math.PI);
        if (n > 130) nuevoTurno();
      }

      const poseH = dolorH ? 'heroe-golpe' : que === 'latigo' && n >= 8 && n < 56 ? 'heroe-latigo' : 'heroe';
      const poseV = dolorV ? 'vampiro-golpe' : ataca ? 'vampiro-ataque' : 'vampiro';
      /* Esquina de una postura para que sus pies queden donde los de reposo. */
      const sitio = (base, pose, x, y, e) => [x + (PIE[base][0] - PIE[pose][0]) * e, y + (PIE[base][1] - PIE[pose][1]) * e];
      const [hpx, hpy] = sitio('heroe', poseH, hx, hy, eh);
      const [vpx, vpy] = sitio('vampiro', poseV, vx, vy, ev);

      cx.fillStyle = color('sombra');
      cx.beginPath(); cx.ellipse(hx + hi.width * eh * 0.56, suelo - 4, 105 * s, 13 * s, 0, 0, 7); cx.fill();
      cx.beginPath(); cx.ellipse(vx + vi.width * ev * 0.52, suelo - 4, 105 * s * verVampiro, 13 * s, 0, 0, 7); cx.fill();

      /* El látigo parte de la mano, pasa por detrás de la máquina. */
      const mano = [hpx + MANO[poseH][0] * eh, hpy + MANO[poseH][1] * eh];
      const blanco = [vx + vi.width * ev * 0.38, vy + alto * 0.44];
      const reposo = [mano[0] + 46 * s, suelo - alto * 0.22 + Math.sin(t * 0.07) * 8 * s];
      const fin = [reposo[0] + (blanco[0] - reposo[0]) * ext, reposo[1] + (blanco[1] - reposo[1]) * ext];
      const medio = [mano[0] + 90 * s * (1 - ext) + (fin[0] - mano[0]) * 0.5 * ext,
        mano[1] - 70 * s * (1 - ext) + Math.sin(ext * Math.PI) * -130 * s];
      cadena(cx, mano, medio, fin, s);

      cx.save();
      if (dolorH && Math.floor(n / 4) % 2) cx.filter = 'brightness(2.6) sepia(1) saturate(6) hue-rotate(-40deg)';
      cx.drawImage(fig[poseH], hpx, hpy, fig[poseH].width * eh, fig[poseH].height * eh);
      cx.restore();
      cx.save();
      cx.globalAlpha = verVampiro;
      if (dolorV && Math.floor(n / 4) % 2) cx.filter = 'brightness(3)';
      cx.drawImage(fig[poseV], vpx, vpy, fig[poseV].width * ev, fig[poseV].height * ev);
      cx.restore();

      bolas.forEach(([x, y]) => {
        const b = fig.bola, e = ev * 0.8;
        resplandor(cx, x, y, 46 * s, 'magia', 0.8);
        cx.drawImage(b, x - b.width * e * 0.35, y - b.height * e * 0.5, b.width * e, b.height * e);
      });
      if (nube > 0) {
        for (let i = 0; i < 16; i++) {
          const a = i * 0.9 + t * (0.05 + (i % 4) * 0.012), r = (30 + (i * 37) % 150) * s * nube;
          murcielago(cx, vx + vi.width * ev / 2 + Math.cos(a) * r, vy + alto * 0.5 + Math.sin(a * 1.3) * r * 1.2, 9 * s, 0.3 + 0.6 * Math.sin(t * 0.5 + i));
        }
      }
      chispas = chispas.filter((p) => {
        p.x += p.vx; p.y += p.vy; p.vy += 0.15; p.vida -= 0.035;
        if (p.vida <= 0) return false;
        cx.globalAlpha = p.vida; cx.fillStyle = color(p.tono === 'magia' ? 'magia-centro' : 'chispa');
        cx.fillRect(p.x, p.y, 5 * s, 5 * s);
        cx.globalAlpha = 1;
        return true;
      });

      const ancho = Math.min(240, L * 0.6);
      barra(cx, L * 0.5 - ancho / 2, 78, ancho, vidaH, 'HÉROE', false);
      barra(cx, R + (w - R) * 0.5 - ancho / 2, 78, ancho, vidaV, 'VAMPIRO', true);
      tiempo++;
    },
    apagar() {
      if (!activo) return;
      activo = false;
      ultimo = null;
      turno = null;
      document.body.classList.remove('es-tema');
    }
  };
  window.entradaGotico = api;
})();
