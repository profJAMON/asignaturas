/* ============================================================
   Entrada del campus: temas con fecha San Valentín (8-14/02),
   Halloween (25-31/10), Carnaval (de jueves lardero a martes) y
   Sant Jordi (16-23/04). Fondos y figuras: imágenes de Carles
   (23 y 27/12/2026). Al fondo de Halloween se le quitó la franja
   oscura del centro; a los de Carnaval y Sant Jordi, la máquina
   dibujada (y en Sant Jordi el dragón volador, que va aparte).

   Los llama js/entrar-aspecto.js (fondos «valentin»,
   «halloween», «carnaval» y «santjordi»). Colores: variables
   --val-*, --hal-*, --car-* y --jor-* de css/entrar.css.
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
      ['fondo'].concat(figura).forEach((n) => {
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
          c: cx, k, t: quieto ? 0 : tiempo, quieto, color, img: Array.isArray(figura) ? fig : fig[figura],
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

  /* ---------- Piezas comunes de Carnaval y Sant Jordi ---------- */
  /* Pinta una figura centrada en (x, y) de la pantalla, con su ancho. */
  function pieza(c, im, x, y, ancho, giro, espejo, alfa) {
    if (!im || alfa <= 0) return;
    const alto = ancho * im.height / im.width;
    c.save();
    c.globalAlpha = Math.min(1, alfa === undefined ? 1 : alfa);
    c.translate(x, y); c.rotate(giro || 0); if (espejo) c.scale(-1, 1);
    c.drawImage(im, -ancho / 2, -alto / 2, ancho, alto);
    c.restore();
  }
  /* Número fijo «al azar» entre 0 y 1 para cada i. */
  const dado = (i) => { const v = Math.sin(i * 127.1 + 11.7) * 43758.5453; return v - Math.floor(v); };
  const suave = (u) => { const v = Math.max(0, Math.min(1, u)); return v * v * (3 - 2 * v); };
  /* Reparte por los dos lados de la máquina. */
  const lados = (i, u) => (i % 2 ? 20 + u * 370 : 960 + u * 370);

  /* ---------- Carnaval ---------- */
  const FAROLILLOS = [[95, 130, 'verde'], [200, 112, 'rosa'], [320, 75, 'ambar'], [325, 215, 'ambar'], [1040, 76, 'ambar'], [1165, 112, 'azul'], [990, 205, 'rosa']];
  const FOCOS = [[93, 236], [386, 376]];
  const PIROTECNIA = [[275, 152], [828, 38], [1060, 90], [150, 60], [1230, 40], [300, 40]];
  const TONOS = ['rosa', 'ambar', 'verde', 'azul', 'violeta'];
  const CANONES = [[200, 472], [243, 476]];

  function carnaval({ c, k, t, quieto, color, img, X, Y, L, R, luz }) {
    c.save(); c.globalCompositeOperation = 'lighter';
    FAROLILLOS.forEach(([x, y, tono], i) => luz(x, y, 52, tono, 0.25 + 0.3 * Math.sin(t * 0.06 + i * 2.2)));
    FOCOS.forEach(([x, y], i) => luz(x, y, 55, 'ambar', 0.45 + 0.2 * Math.sin(t * 0.15 + i * 3)));
    /* Bombillas de la carroza, encendidas por turnos. */
    for (let i = 0; i < 17; i++) {
      const on = (i + Math.floor(t / 9)) % 3 === 0;
      luz(1003 + i * 19, 524 + i * 1.2, 11, 'bombilla', on ? 1 : 0);
      luz(1003 + i * 19, 635 + i * 3.2, 11, 'bombilla', on ? 0 : 0.5);
    }
    /* Ojos de la careta grande. */
    const guino = t % 260 > 210 ? Math.sin((t % 260 - 210) / 50 * Math.PI) : 0;
    luz(1167, 356, 26, 'violeta', guino); luz(1238, 356, 26, 'violeta', guino);

    /* Fuegos artificiales: suben, estallan y caen. */
    PIROTECNIA.forEach(([x, y], i) => {
      const u = quieto ? 1 : ((t + i * 67) % 230) / 90;
      if (u > 1) return;
      const tono = color(TONOS[(i + Math.floor((t + i * 67) / 230)) % TONOS.length]);
      if (u < 0.2) { luz(x, y + (0.2 - u) * 500, 7, 'bombilla', 1); return; }
      const v = (u - 0.2) / 0.8, radio = (1 - Math.pow(1 - v, 3)) * 74;
      c.strokeStyle = tono; c.lineWidth = 2.2 * k; c.globalAlpha = 1 - v * v;
      c.beginPath();
      for (let j = 0; j < 26; j++) {
        const a = j / 26 * Math.PI * 2 + i, r = radio * (0.6 + 0.4 * dado(i * 40 + j));
        const px = Math.cos(a), py = Math.sin(a);
        c.moveTo(X(x + px * r * 0.74), Y(y + py * r * 0.74 + v * v * 30));
        c.lineTo(X(x + px * r), Y(y + py * r + v * v * 34));
      }
      c.stroke(); c.globalAlpha = 1;
    });
    c.restore();

    /* Racimos de globos que suben por los lados. */
    [0, 1].forEach((i) => {
      const u = ((t * 0.9 + i * 520) % 1040) / 1040;
      const x = i ? X(1010) : X(345);
      pieza(c, img['globos'], x + Math.sin(t * 0.02 + i * 3) * 22 * k, Y(900 - u * 1090), 78 * k, Math.sin(t * 0.025 + i) * 0.08);
    });

    /* El gorro de bufón y el antifaz se asoman por detrás de la máquina. */
    const asoma = (fase) => {
      const u = (t + fase) % 640;
      return u < 70 ? suave(u / 70) : u < 250 ? 1 : u < 320 ? 1 - suave((u - 250) / 70) : 0;
    };
    const a = asoma(40), b = asoma(360);
    if (a > 0) pieza(c, img['gorro'], L + 40 * k - a * 100 * k, Y(330) + Math.sin(t * 0.09) * 7 * k, 130 * k, -0.35 + Math.sin(t * 0.14) * 0.12);
    if (b > 0) pieza(c, img['antifaz'], R - 50 * k + b * 125 * k, Y(285) + Math.sin(t * 0.07) * 8 * k, 140 * k, 0.12 + Math.sin(t * 0.11) * 0.09);

    /* Los cañones de la carroza pequeña disparan confeti. */
    const d = quieto ? 40 : t % 190;
    if (d < 95) CANONES.forEach(([x, y], n) => {
      for (let i = 0; i < 34; i++) {
        const s = dado(n * 50 + i), an = -0.95 + dado(i + n * 7) * 0.9, v = 2.4 + s * 3.6;
        const px = x + Math.cos(an) * v * d * (1 - d / 260), py = y + Math.sin(an) * v * d * (1 - d / 260) + d * d * 0.022;
        c.globalAlpha = Math.max(0, 1 - d / 95);
        c.save(); c.translate(X(px), Y(py)); c.rotate(d * 0.2 + i);
        c.fillStyle = color(TONOS[i % TONOS.length]); c.fillRect(-4 * k, -2 * k, 8 * k, 4 * k);
        c.restore();
      }
    });
    c.globalAlpha = 1;

    /* Notas de la fiesta. */
    for (let i = 0; i < 5; i++) {
      const u = ((t + i * 52) % 260) / 260;
      const x = X(i % 2 ? 330 + u * 40 : 985 - u * 40) + Math.sin(u * 10 + i) * 14 * k, y = Y(520 - u * 260);
      c.globalAlpha = quieto ? 0 : Math.sin(u * Math.PI);
      c.fillStyle = color(TONOS[i % TONOS.length]);
      c.beginPath(); c.ellipse(x, y, 7 * k, 5 * k, -0.4, 0, Math.PI * 2); c.fill();
      c.fillRect(x + 4 * k, y - 21 * k, 2.5 * k, 21 * k); c.fillRect(x + 4 * k, y - 21 * k, 10 * k, 4 * k);
    }
    c.globalAlpha = 1;

    /* Confeti y serpentinas cayendo. */
    for (let i = 0; i < 110; i++) {
      const x = lados(i, dado(i)) + Math.sin(t * 0.03 + i) * 16;
      const y = (dado(i + 300) * 790 + t * (0.7 + dado(i + 600))) % 790 - 20;
      c.save(); c.translate(X(x), Y(y)); c.rotate(t * 0.04 * (i % 2 ? 1 : -1) + i);
      c.scale(1, Math.abs(Math.sin(t * 0.09 + i)) * 0.8 + 0.2);
      c.fillStyle = color(TONOS[i % TONOS.length]); c.fillRect(-4 * k, -3 * k, 8 * k, 6 * k);
      c.restore();
    }
    for (let i = 0; i < 8; i++) {
      const x = lados(i, dado(i + 40)) + Math.sin(t * 0.018 + i * 2) * 30;
      const y = (dado(i + 90) * 860 + t * (0.55 + 0.4 * dado(i))) % 860 - 70;
      pieza(c, img[i % 3 ? 'serpentina1' : 'serpentina2'], X(x), Y(y), (i % 3 ? 34 : 54) * k, Math.sin(t * 0.03 + i) * 0.7, i % 2);
    }
  }

  /* ---------- Sant Jordi ---------- */
  const LAMPARAS = [[234, 283], [118, 412], [258, 424], [322, 430], [388, 434]];
  const BRILLOS = [[1122, 408], [1020, 263], [1095, 345], [1160, 150], [250, 560]];

  function santjordi({ c, k, t, quieto, color, img, X, Y, L, R, luz }) {
    /* Llamarada: chorro de llamas desde la boca hacia un lado. */
    const llamarada = (x, y, dir, largo, u, caida) => {
      if (!img['fuego'] || u <= 0 || u >= 1) return;
      const fuerza = Math.min(1, u / 0.15, (1 - u) / 0.25);
      for (let i = 0; i < 9; i++) {
        const v = (t * 0.035 + i / 9) % 1;
        const px = x + dir * v * largo * k, py = y + v * v * caida * k + Math.sin(t * 0.3 + i * 2) * 5 * v * k;
        pieza(c, img['fuego'], px, py, (10 + v * 42) * k * fuerza, dir * (Math.PI / 2) + Math.sin(t * 0.4 + i) * 0.2, false, (1 - v * v) * fuerza);
      }
      c.save(); c.globalCompositeOperation = 'lighter';
      const g = c.createRadialGradient(x + dir * largo * 0.4 * k, y, 0, x + dir * largo * 0.4 * k, y, largo * k);
      g.addColorStop(0, color('fuego')); g.addColorStop(1, color('fuego-fin'));
      c.globalAlpha = fuerza * 0.7; c.fillStyle = g; c.fillRect(x - largo * 2 * k, y - largo * k, largo * 4 * k, largo * 2 * k);
      c.restore();
    };

    c.save(); c.globalCompositeOperation = 'lighter';
    LAMPARAS.forEach(([x, y], i) => luz(x, y, 40, 'farol', 0.5 + 0.2 * Math.sin(t * 0.14 + i * 2) + 0.1 * Math.sin(t * 0.43 + i)));
    BRILLOS.forEach(([x, y], i) => {
      const u = ((t + i * 61) % 240) / 40;
      if (quieto || u > 1) return;
      const r = Math.sin(u * Math.PI) * 13 * k;
      c.strokeStyle = color('brillo'); c.lineWidth = 2 * k; c.beginPath();
      c.moveTo(X(x) - r, Y(y)); c.lineTo(X(x) + r, Y(y)); c.moveTo(X(x), Y(y) - r); c.lineTo(X(x), Y(y) + r); c.stroke();
    });
    c.restore();

    /* El dragón del cielo: se queda un rato, cruza, da la vuelta y vuelve. */
    if (img['dragon']) {
      const n = quieto ? 0 : t % 1500;
      let x = 1063, y = 93, esc = 1, espejo = false;
      if (n >= 500 && n < 800) { const u = suave((n - 500) / 300); x = 1063 - 900 * u; y = 93 + Math.sin(u * Math.PI) * 30; esc = 1 + 0.15 * Math.sin(u * Math.PI); }
      else if (n >= 800 && n < 1100) { x = 163; espejo = n > 840; y = 93 + Math.sin(n * 0.05) * 8; }
      else if (n >= 1100 && n < 1400) { const u = suave((n - 1100) / 300); x = 163 + 900 * u; y = 93 - Math.sin(u * Math.PI) * 40; espejo = true; }
      else if (n >= 1400) espejo = n < 1420;
      const aleteo = quieto ? 1 : 1 + 0.07 * Math.sin(t * 0.17);
      const sube = quieto ? 0 : Math.sin(t * 0.17 + 1.6) * 6;
      const ancho = 175 * k * esc, alto = ancho * img['dragon'].height / img['dragon'].width;
      c.save(); c.translate(X(x), Y(y + sube)); if (espejo) c.scale(-1, 1); c.scale(1, aleteo);
      c.drawImage(img['dragon'], -ancho / 2, -alto / 2, ancho, alto);
      c.restore();
      const boca = espejo ? 1 : -1;
      const u = n >= 120 && n < 260 ? (n - 120) / 140 : n >= 880 && n < 1030 ? (n - 880) / 150 : 0;
      llamarada(X(x) + boca * ancho * 0.25, Y(y + sube) + alto * 0.14, boca, 120, u, 45);
    }

    /* El dragón de la roca resopla de vez en cuando. */
    llamarada(X(1197), Y(283), -1, 90, ((t + 250) % 520) / 90, 20);

    /* El dragón verde se asoma por el lado izquierdo de la máquina y sopla. */
    const m = quieto ? 0 : t % 900;
    const fuera = m < 300 ? 0 : m < 380 ? suave((m - 300) / 80) : m < 600 ? 1 : m < 680 ? 1 - suave((m - 600) / 80) : 0;
    if (fuera > 0 && img['cabeza']) {
      const ancho = 215 * k, alto = ancho * img['cabeza'].height / img['cabeza'].width;
      const x = L + ancho * 0.55 - fuera * ancho * 0.9, y = Y(345) + Math.sin(t * 0.06) * 8 * k;
      pieza(c, img['cabeza'], x, y, ancho, (1 - fuera) * 0.35 + Math.sin(t * 0.05) * 0.04);
      llamarada(x - ancho * 0.36, y + alto * 0.14, -1, 100, (m - 400) / 170, 30);
    }

    /* Rosas y libros que suben desde las paradas. */
    for (let i = 0; i < 6; i++) {
      const u = ((t * (0.55 + 0.1 * dado(i)) + i * 130) % 780) / 780;
      const x = (i % 2 ? 90 + dado(i + 5) * 280 : 985 + dado(i + 9) * 260) + Math.sin(t * 0.02 + i * 2) * 20;
      const libro = i === 1 || i === 4;
      pieza(c, img[libro ? 'libro' : 'rosa'], X(x), Y(760 - u * 620), (libro ? 62 : 46) * k, Math.sin(t * 0.025 + i) * 0.25, false, quieto ? 0 : Math.min(u / 0.1, (1 - u) / 0.3));
    }

    /* Lluvia de pétalos. */
    for (let i = 0; i < 46; i++) {
      const y = (dado(i + 200) * 790 + t * (0.5 + 0.7 * dado(i + 400))) % 790 - 25;
      const x = lados(i, dado(i)) + Math.sin(t * 0.022 + i) * 28;
      pieza(c, img['petalo' + (1 + i % 3)], X(x), Y(y), (11 + 9 * dado(i + 70)) * k, t * 0.02 * (i % 2 ? 1 : -1) + i);
    }
  }

  window.entradaValentin = tema('--val-', 'valentin', 'corazon', valentin);
  window.entradaHalloween = tema('--hal-', 'halloween', 'calabaza', halloween);
  window.entradaCarnaval = tema('--car-', 'carnaval', ['globos', 'antifaz', 'gorro', 'serpentina1', 'serpentina2'], carnaval);
  window.entradaSantJordi = tema('--jor-', 'santjordi', ['dragon', 'cabeza', 'rosa', 'libro', 'petalo1', 'petalo2', 'petalo3', 'fuego'], santjordi);
})();
