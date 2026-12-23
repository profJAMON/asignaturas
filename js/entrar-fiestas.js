/* ============================================================
   Entrada del campus: temas con fecha San Valentín (8-14/02) y
   Halloween (25-31/10). Fondos y figuras: imágenes de Carles
   (23/12/2026). Al fondo de Halloween se le quitó la franja
   oscura del centro.

   Los llama js/entrar-aspecto.js (fondos «valentin» y
   «halloween»). Colores: variables --val-* y --hal-* de
   css/entrar.css.
   ============================================================ */

(function () {
  'use strict';

  /* Parte común: carga las imágenes, pinta el fondo y da las herramientas. */
  function tema(prefijo, carpeta, figura, pintar) {
    let color, activo = false, ultimo = null, tiempo = 0;
    const fig = {};
    function preparar(api) {
      const css = getComputedStyle(document.documentElement);
      color = (n) => css.getPropertyValue(prefijo + n).trim();
      ['fondo', figura].forEach((n) => {
        const img = new Image();
        img.onload = () => { fig[n] = img; if (ultimo) api.dibujar(...ultimo); };
        img.src = `img/especial/entrada-${carpeta}-${n}.webp`;
      });
    }
    return {
      dibujar(cx, w, h, quieto) {
        if (!color) preparar(this);
        ultimo = [cx, w, h, quieto];
        activo = true;
        document.body.classList.add('es-tema');
        cx.fillStyle = color('cielo'); cx.fillRect(0, 0, w, h);
        const f = fig.fondo;
        if (!f) return;
        const k = Math.max(w / f.width, h / f.height), ox = (w - f.width * k) / 2, oy = h - f.height * k;
        cx.drawImage(f, ox, oy, f.width * k, f.height * k);
        const M = document.querySelector('.rec__mueble').getBoundingClientRect();
        pintar({
          c: cx, k, t: quieto ? 0 : tiempo, quieto, color, img: fig[figura],
          X: (x) => ox + x * k, Y: (y) => oy + y * k,
          L: M.left + M.width * 190 / 1152, R: M.left + M.width * 962 / 1152,
          luz(x, y, r, tono, fuerza) {
            const g = cx.createRadialGradient(ox + x * k, oy + y * k, 0, ox + x * k, oy + y * k, r * k);
            g.addColorStop(0, color(tono)); g.addColorStop(1, color(tono + '-fin'));
            cx.globalAlpha = Math.max(0, Math.min(1, fuerza)); cx.fillStyle = g;
            cx.fillRect(ox + (x - r) * k, oy + (y - r) * k, 2 * r * k, 2 * r * k);
            cx.globalAlpha = 1;
          }
        });
        if (!quieto) tiempo++;
      },
      apagar() {
        if (!activo) return;
        activo = false;
        ultimo = null;
        document.body.classList.remove('es-tema');
      }
    };
  }

  /* ---------- San Valentín ---------- */
  const NEONES = [[180, 138], [103, 400], [1163, 147], [1202, 432]];
  const PANTALLAS = [[170, 470], [170, 545], [72, 582]];
  const FAROLES = [[369, 438], [973, 438]];
  const BOMBILLAS = [[1018, 145], [1150, 80], [1240, 102], [1012, 262], [1030, 450], [1058, 468], [1022, 578], [1062, 540], [1222, 342], [1272, 420], [1300, 510], [1245, 110]];
  const ESTRELLAS = [[573, 76], [797, 72], [821, 101], [437, 86], [534, 106], [930, 62]];

  /* Corazón de cuadritos, como los del fondo. */
  const PIXEL = ['0110110', '1111111', '1111111', '0111110', '0011100', '0001000'];
  function corazon(c, x, y, p, tono) {
    c.fillStyle = tono;
    PIXEL.forEach((fila, j) => [...fila].forEach((v, i) => {
      if (v === '1') c.fillRect(x + (i - 3.5) * p, y + (j - 3) * p, p + 0.5, p + 0.5);
    }));
  }

  function valentin({ c, k, t, quieto, color, img, X, Y, L, luz }) {
    /* Latido doble: pum-pum y pausa. */
    const n = t % 72;
    const pulso = quieto ? 0 : Math.max(0, Math.sin(n / 10 * Math.PI)) * (n < 10 ? 1 : 0) + (n >= 14 && n < 24 ? Math.sin((n - 14) / 10 * Math.PI) * 0.7 : 0);
    c.save(); c.globalCompositeOperation = 'lighter';
    NEONES.forEach(([x, y], i) => {
      const fallo = !quieto && i % 2 && (t + i * 37) % 230 < 14 && Math.floor(t / 3) % 2;
      if (!fallo) luz(x, y, 70, 'neon', 0.55 + 0.35 * pulso);
    });
    PANTALLAS.forEach(([x, y]) => luz(x, y, 48, 'neon', 0.2 + 0.6 * pulso));
    FAROLES.forEach(([x, y], i) => luz(x, y, 55, 'farol', 0.6 + 0.2 * Math.sin(t * 0.13 + i * 3)));
    BOMBILLAS.forEach(([x, y], i) => luz(x, y, 16, 'bombilla', Math.sin(t * 0.07 + i * 2.1)));
    ESTRELLAS.forEach(([x, y], i) => luz(x, y, 12, 'bombilla', 0.5 + 0.5 * Math.sin(t * 0.04 + i * 1.3)));
    luz(1165, 585, 110, 'neon', 0.35 + 0.3 * pulso);
    c.restore();

    /* Línea de pulso en la pantalla de la izquierda. */
    const px = 32, py = 481, ancho = 42;
    c.fillStyle = color('pantalla'); c.fillRect(X(px - 2), Y(py - 18), (ancho + 4) * k, 34 * k);
    c.strokeStyle = color('pulso'); c.lineWidth = 2 * k; c.beginPath();
    for (let i = 0; i <= ancho; i += 2) {
      const f = ((i + t * 0.8) % 44) / 44;
      const dy = f > 0.4 && f < 0.48 ? -14 : f >= 0.48 && f < 0.56 ? 10 : 0;
      c[i ? 'lineTo' : 'moveTo'](X(px + i), Y(py + dy));
    }
    c.stroke();

    /* Corazones que suben por los dos lados. */
    for (let i = 0; i < 18; i++) {
      const x = (i % 2 ? 30 + (i * 67) % 390 : 930 + (i * 71) % 390) + Math.sin(t * 0.025 + i) * 14;
      const sube = (t * (0.5 + (i % 4) * 0.12) + i * 101) % 640;
      c.globalAlpha = Math.min(1, sube / 60) * Math.max(0, 1 - sube / 620);
      corazon(c, X(x), Y(700 - sube), (2 + (i % 3)) * k, color(i % 3 ? 'corazon' : 'corazon-claro'));
    }
    c.globalAlpha = 1;

    /* Notas que salen de la gramola. */
    c.fillStyle = color('corazon-claro');
    for (let i = 0; i < 4; i++) {
      const u = ((t + i * 45) % 180) / 180;
      const x = X(1150 - u * 90 + Math.sin(u * 9 + i) * 14), y = Y(510 - u * 190);
      c.globalAlpha = quieto ? 0 : 1 - u;
      c.fillRect(x, y, 9 * k, 7 * k); c.fillRect(x + 6 * k, y - 18 * k, 3 * k, 22 * k); c.fillRect(x + 6 * k, y - 18 * k, 10 * k, 4 * k);
    }
    c.globalAlpha = 1;

    if (!img) return;
    /* El corazón roto, latiendo a la izquierda de la máquina. */
    const alto = 165 * k * (1 + 0.09 * pulso), an = alto * img.width / img.height;
    const cx0 = Math.min(X(300), L - an / 2 - 8 * k), cy0 = Y(262) + Math.sin(t * 0.04) * 9 * k;
    const g = c.createRadialGradient(cx0, cy0, 0, cx0, cy0, alto);
    g.addColorStop(0, color('neon')); g.addColorStop(1, color('neon-fin'));
    c.globalAlpha = 0.6 + 0.4 * pulso; c.fillStyle = g; c.fillRect(cx0 - alto, cy0 - alto, 2 * alto, 2 * alto); c.globalAlpha = 1;
    c.drawImage(img, cx0 - an / 2, cy0 - alto / 2, an, alto);
    /* Chispas en los cables rotos. */
    [[-0.12, 0.08], [0.22, -0.24], [0.1, 0.16], [-0.24, 0.47], [0.33, 0.4]].forEach(([dx, dy], i) => {
      if (quieto || (t + i * 23) % 50 > 16) return;
      const x = cx0 + dx * an, y = cy0 + dy * alto;
      c.strokeStyle = color('chispa'); c.lineWidth = 2 * k; c.beginPath();
      for (let j = 0; j < 5; j++) {
        const a = j * 1.26 + t * 0.7 + i, r = (6 + ((t + j * 7) % 9)) * k;
        c.moveTo(x + Math.cos(a) * 3 * k, y + Math.sin(a) * 3 * k);
        c.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r);
      }
      c.stroke();
    });
  }

  /* ---------- Halloween ---------- */
  const CALABAZAS = [[70, 430], [332, 510], [128, 628], [247, 668], [983, 512], [955, 554], [1012, 558], [908, 556], [1249, 545]];
  const VELAS = [[1142, 462], [1155, 475], [1214, 468], [1227, 486], [975, 576], [988, 582]];
  const VENTANAS = [[1056, 240], [1097, 308], [1004, 320]];
  let lado = 0, donde = null;

  function murcielago(c, x, y, r, ala) {
    c.beginPath();
    c.moveTo(x, y);
    c.quadraticCurveTo(x - r, y - r * (0.9 + ala), x - r * 2, y - r * ala);
    c.quadraticCurveTo(x - r, y - r * 0.1, x, y + r * 0.7);
    c.quadraticCurveTo(x + r, y - r * 0.1, x + r * 2, y - r * ala);
    c.quadraticCurveTo(x + r, y - r * (0.9 + ala), x, y);
    c.fill();
  }

  function halloween({ c, k, t, quieto, color, img, X, Y, L, R, luz }) {
    c.save(); c.globalCompositeOperation = 'lighter';
    CALABAZAS.forEach(([x, y], i) => luz(x, y, 46, 'vela', 0.55 + 0.25 * Math.sin(t * 0.11 + i * 2) + 0.12 * Math.sin(t * 0.47 + i)));
    VELAS.forEach(([x, y], i) => luz(x, y - 6, 24, 'vela', 0.7 + 0.3 * Math.sin(t * 0.29 + i * 2)));
    VENTANAS.forEach(([x, y], i) => luz(x, y, 20, 'vela', Math.sin(t * 0.013 + i * 2.4) > -0.3 ? 0.8 : 0));
    luz(90, 318, 70, 'vela', 0.65 + 0.2 * Math.sin(t * 0.17));
    luz(402, 362, 60, 'pocion', 0.6 + 0.3 * Math.sin(t * 0.09));
    /* Burbujas del caldero. */
    for (let i = 0; i < 9; i++) {
      const u = ((t * 0.8 + i * 23) % 110) / 110;
      luz(402 + Math.sin(u * 8 + i) * 14 * u, 362 - u * 120, 5 + (i % 3) * 2, 'pocion', quieto ? 0 : 1 - u);
    }
    /* Luciérnagas. */
    for (let i = 0; i < 26; i++) {
      const x = (i % 2 ? 40 + (i * 83) % 420 : 880 + (i * 97) % 440) + Math.sin(t * 0.012 + i) * 30;
      const y = 470 + (i * 53) % 250 + Math.cos(t * 0.017 + i * 2) * 22;
      luz(x, y, 6, i % 3 ? 'vela' : 'pocion', 0.5 + 0.5 * Math.sin(t * 0.06 + i * 3));
    }
    c.restore();

    c.fillStyle = color('murcielago');
    for (let i = 0; i < 6; i++) {
      const x = ((t * (1.1 + i * 0.17) + i * 260) % 1560) - 100;
      const y = 90 + (i * 47) % 190 + Math.sin(t * 0.04 + i * 2) * 24;
      murcielago(c, X(x), Y(y), (6 + (i % 3) * 2) * k, 0.4 + 0.5 * Math.sin(t * 0.3 + i));
    }

    if (img) {
      /* El espantapájaros flota a un lado y, cada rato, cruza por detrás de la máquina. */
      const alto = 215 * k, an = alto * img.width / img.height;
      const sitios = [Math.min(X(285), L - an / 2 - 6 * k), Math.max(X(1035), R + an / 2 + 6 * k)];
      if (!quieto && t % 600 === 599) lado = 1 - lado;
      if (donde === null || quieto) donde = sitios[lado];
      donde += Math.max(-4 * k, Math.min(4 * k, (sitios[lado] - donde) * 0.04));
      const x = donde + Math.sin(t * 0.017) * 16 * k, y = Y(300) + Math.sin(t * 0.045) * 20 * k;
      c.save(); c.globalCompositeOperation = 'lighter';
      const g = c.createRadialGradient(x, y - alto * 0.25, 0, x, y - alto * 0.25, alto * 0.55);
      g.addColorStop(0, color('vela')); g.addColorStop(1, color('vela-fin'));
      c.globalAlpha = 0.5 + 0.3 * Math.sin(t * 0.13); c.fillStyle = g; c.fillRect(x - alto, y - alto, 2 * alto, 2 * alto);
      c.restore();
      c.save(); c.translate(x, y); c.rotate(Math.sin(t * 0.031) * 0.07);
      c.drawImage(img, -an / 2, -alto / 2, an, alto);
      c.restore();
    }

    /* Niebla baja, por delante. */
    for (let i = 0; i < 6; i++) {
      const x = ((i * 270 + t * (0.35 + i * 0.06)) % 1650) - 150;
      c.save(); c.translate(X(x), Y(690 + (i % 3) * 26)); c.scale(3.4, 1);
      const g = c.createRadialGradient(0, 0, 0, 0, 0, 50 * k);
      g.addColorStop(0, color('niebla')); g.addColorStop(1, color('niebla-fin'));
      c.fillStyle = g; c.fillRect(-50 * k, -50 * k, 100 * k, 100 * k);
      c.restore();
    }
  }

  window.entradaValentin = tema('--val-', 'valentin', 'corazon', valentin);
  window.entradaHalloween = tema('--hal-', 'halloween', 'calabaza', halloween);
})();
