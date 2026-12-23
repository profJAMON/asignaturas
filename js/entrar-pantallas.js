/* ============================================================
   Entrada del campus: dos temas sin fecha con fondos que dio
   Carles (23/12/2026), con las pantallas animadas.
     «lan»        LAN party en el aula: juego, código y ventanas,
                  ventiladores de colores y luces del switch.
     «servidores» sala de equipos que fallan: pantallazos azules,
                  registros con errores, LEDs y lluvia de código.

   Lo llama js/entrar-aspecto.js. Colores: variables --lan-* y
   --srv-* de css/entrar.css.
   ============================================================ */

(function () {
  'use strict';

  /* Pantallas, medidas sobre cada fondo (1344 × 756): tipo y
     esquinas en orden arriba-izq, arriba-der, abajo-der, abajo-izq. */
  const LAN = [
    ['juego', [132, 413, 195, 385, 209, 474, 147, 513]],
    ['codigo', [246, 345, 298, 329, 305, 391, 255, 413]],
    ['ventana', [3, 252, 51, 245, 55, 290, 9, 297]],
    ['codigo', [129, 235, 156, 231, 159, 264, 131, 269]],
    ['juego', [232, 219, 257, 216, 260, 244, 235, 247]],
    ['ventana', [415, 274, 439, 263, 445, 315, 423, 328]],
    ['ventana', [861, 236, 882, 241, 877, 285, 855, 273]],
    ['juego', [911, 259, 937, 269, 930, 320, 901, 305]],
    ['codigo', [983, 299, 1029, 313, 1020, 385, 975, 357]],
    ['ventana', [1071, 344, 1135, 371, 1117, 444, 1062, 417], [1071, 344, 1135, 371, 1131, 385, 1107, 387, 1103, 437, 1062, 417]],
    ['ventana', [1223, 235, 1257, 240, 1256, 275, 1219, 270]],
    ['codigo', [1312, 248, 1344, 252, 1344, 299, 1308, 291]]
  ];
  const VENTILADORES = [[302, 310, 10], [332, 319, 11], [397, 312, 9], [397, 342, 9], [397, 370, 9], [933, 238, 6], [933, 253, 6], [1269, 253, 7], [1269, 271, 7], [1269, 289, 7]];
  const LUCES_LAN = [[308, 467], [314, 464], [321, 461], [328, 458], [335, 454], [342, 451], [349, 448], [999, 427], [1005, 430], [1012, 433]];

  const SERVIDORES = [
    ['panico', [185, 303, 289, 303, 291, 399, 187, 401]],
    ['azul', [75, 237, 140, 240, 139, 297, 76, 295]],
    ['azul', [187, 161, 275, 167, 277, 247, 189, 243]],
    ['azul', [323, 354, 391, 353, 391, 420, 325, 422]],
    ['registro', [57, 337, 148, 339, 150, 415, 59, 417]],
    ['registro', [319, 271, 371, 273, 371, 320, 319, 319]],
    ['registro', [1149, 299, 1247, 297, 1241, 387, 1137, 387]],
    ['fatal', [1149, 605, 1241, 624, 1241, 666, 1143, 648]]
  ];
  const LUCES_SRV = [[1045, 150], [1045, 190], [1045, 231], [1046, 274], [1046, 290], [1018, 322], [1028, 322], [1038, 322], [1018, 334], [1028, 334], [1038, 334], [1046, 344],
    [968, 367], [1010, 431], [1020, 431], [200, 545], [200, 578], [200, 612], [199, 646], [112, 630], [404, 587]];

  /* Número repetible a partir de dos (para que nada salte solo). */
  const dado = (a, b) => { const v = Math.sin(a * 91.7 + b * 47.3) * 43758.5453; return v - Math.floor(v); };

  /* Dibuja dentro de una pantalla: (0,0)-(100,100) es la pantalla. */
  function dentro(c, q, forma, k, ox, oy, pintar) {
    const X = (x) => ox + x * k, Y = (y) => oy + y * k;
    c.save();
    c.beginPath();
    const f = forma || q;
    for (let i = 0; i < f.length; i += 2) c[i ? 'lineTo' : 'moveTo'](X(f[i]), Y(f[i + 1]));
    c.closePath(); c.clip();
    c.transform((q[2] - q[0]) * k / 100, (q[3] - q[1]) * k / 100, (q[6] - q[0]) * k / 100, (q[7] - q[1]) * k / 100, X(q[0]), Y(q[1]));
    pintar();
    c.restore();
  }

  function caja(c, color, x, y, w, h) { c.fillStyle = color; c.fillRect(x, y, w, h); }

  /* Líneas de texto que suben; devuelve por dónde va. */
  function lineas(c, t, n, velocidad, tono, alto, x0) {
    const paso = 100 / alto, corre = (t * velocidad) % paso;
    for (let j = 0; j <= alto; j++) {
      const fila = Math.floor((t * velocidad) / paso) + j;
      let x = x0 + Math.floor(dado(fila, n) * 3) * 7;
      for (let p = 0; p < 3 && x < 90; p++) {
        const largo = 8 + dado(fila + p, n + 3) * 26;
        caja(c, tono(fila, p), x, j * paso - corre + 2, Math.min(largo, 96 - x), paso * 0.45);
        x += largo + 5;
      }
    }
  }

  function tema(nombre, prefijo, pantallas, extra) {
    let color, activo = false, ultimo = null, tiempo = 0, fondo = null;
    function preparar() {
      const css = getComputedStyle(document.documentElement);
      color = (n) => css.getPropertyValue(prefijo + n).trim();
      const img = new Image();
      img.onload = () => { fondo = img; if (ultimo) api.dibujar(...ultimo); };
      img.src = `img/especial/entrada-${nombre}-fondo.webp`;
    }
    const api = {
      dibujar(cx, w, h, quieto) {
        if (!color) preparar();
        ultimo = [cx, w, h, quieto];
        activo = true;
        document.body.classList.add('es-tema');
        cx.fillStyle = color('cielo'); cx.fillRect(0, 0, w, h);
        if (!fondo) return;
        const k = Math.max(w / fondo.width, h / fondo.height), ox = (w - fondo.width * k) / 2, oy = h - fondo.height * k;
        cx.drawImage(fondo, ox, oy, fondo.width * k, fondo.height * k);
        const t = quieto ? 40 : tiempo;
        pantallas.forEach(([tipo, q, forma], n) => dentro(cx, q, forma, k, ox, oy, () => PINTORES[tipo](cx, t, n, color)));
        extra(cx, t, k, ox, oy, color);
        tiempo++;
      },
      apagar() {
        if (!activo) return;
        activo = false;
        ultimo = null;
        document.body.classList.remove('es-tema');
      }
    };
    return api;
  }

  const PINTORES = {
    juego(c, t, n, col) {
      caja(c, col('suelo'), 0, 0, 100, 100);
      caja(c, col('camino'), 28, 0, 44, 100);
      const avance = (t * 0.6) % 25;
      for (let y = -25; y < 125; y += 25) { caja(c, col('muro'), 6, y + avance, 16, 12); caja(c, col('muro'), 78, y + avance + 9, 16, 12); }
      const x = 50 + Math.sin(t * 0.04 + n) * 18;
      caja(c, col('heroe'), x - 5, 70, 10, 13);
      for (let i = 0; i < 3; i++) {
        const y = ((t * (0.7 + i * 0.25) + i * 41 + n * 17) % 130) - 15;
        caja(c, col('enemigo'), 30 + dado(i, n) * 34 + Math.sin(t * 0.07 + i) * 4, y, 9, 10);
      }
      for (let i = 0; i < 3; i++) caja(c, col('disparo'), x - 1.5, 66 - ((t * 3 + i * 22) % 66), 3, 7);
      caja(c, col('enemigo'), 4, 4, 34, 5);
      caja(c, col('vida'), 4, 4, 34 - (t * 0.05 + n * 9) % 26, 5);
      if ((t + n * 37) % 150 < 4) { c.globalAlpha = 0.5; caja(c, col('disparo'), 0, 0, 100, 100); c.globalAlpha = 1; }
    },
    codigo(c, t, n, col) {
      caja(c, col('consola'), 0, 0, 100, 100);
      lineas(c, t, n, 0.35, (f, p) => col(dado(f, p) > 0.82 ? 'texto-2' : 'texto-1'), 11, 5);
      if (Math.floor(t / 30) % 2) caja(c, col('texto-1'), 6, 90, 8, 6);
    },
    ventana(c, t, n, col) {
      caja(c, col('escritorio'), 0, 0, 100, 100);
      caja(c, col('papel'), 8, 8, 84, 84);
      caja(c, col('barra'), 8, 8, 84, 11);
      c.save(); c.beginPath(); c.rect(8, 21, 84, 70); c.clip();
      lineas(c, t + n * 50, n, 0.18, () => col('tinta'), 10, 14);
      c.restore();
      c.fillStyle = col('tinta');
      const x = 50 + Math.sin(t * 0.023 + n) * 28, y = 55 + Math.cos(t * 0.031 + n * 2) * 24;
      c.beginPath(); c.moveTo(x, y); c.lineTo(x + 8, y + 9); c.lineTo(x, y + 13); c.fill();
    },
    panico(c, t, n, col) {
      const fallo = t % 260 > 250;
      caja(c, col('azul'), 0, 0, 100, 100);
      c.fillStyle = col('blanco'); c.font = 'bold 9px monospace'; c.textAlign = 'left'; c.textBaseline = 'alphabetic';
      const d = fallo ? Math.sin(t * 3) * 5 : 0;
      ['KERNEL PANIC', 'SEGMENTATION FAULT', 'CRITICAL_PROCESS_DIED', '0x0000007B'].forEach((s, i) => c.fillText(s, 6 + (i % 2 ? d : -d), 17 + i * 16, 88));
      const pct = Math.floor((t / 5) % 101);
      c.fillText('Volcando memoria ' + pct + '%', 6, 83, 88);
      caja(c, col('blanco'), 6, 89, pct * 0.88, 4);
    },
    azul(c, t, n, col) {
      caja(c, col('azul'), 0, 0, 100, 100);
      if (Math.floor((t + n * 90) / 270) % 2) {
        c.fillStyle = col('blanco'); c.font = 'bold 36px monospace'; c.textAlign = 'left'; c.textBaseline = 'alphabetic';
        c.fillText(':(', 10, 42);
        caja(c, col('blanco'), 10, 58, 70, 5); caja(c, col('blanco'), 10, 69, 52, 5);
        c.font = '11px monospace'; c.fillText(Math.floor((t / 4 + n * 30) % 101) + '%', 10, 92);
      } else lineas(c, t + n * 40, n, 0.12, () => col('blanco'), 12, 6);
    },
    registro(c, t, n, col) {
      caja(c, col('consola'), 0, 0, 100, 100);
      lineas(c, t + n * 60, n, 0.45, (f) => col(dado(f, n + 9) > 0.8 ? 'error' : 'texto'), 13, 5);
    },
    fatal(c, t, n, col) {
      caja(c, col('consola'), 0, 0, 100, 100);
      c.textAlign = 'center'; c.textBaseline = 'middle';
      if (Math.floor(t / 28) % 3) {
        c.fillStyle = col('error'); c.font = 'bold 17px monospace';
        c.fillText('FATAL ERROR', 50, 36, 92); c.fillText('STACK OVERFLOW', 50, 66, 92);
      }
      c.textBaseline = 'alphabetic';
    }
  };

  function luces(c, lista, t, k, ox, oy, tonos, r) {
    lista.forEach(([x, y], i) => {
      const paso = Math.floor((t + i * 13) / (9 + (i % 5) * 4));
      if (dado(paso, i) < 0.4) return;
      c.fillStyle = tonos(i, paso);
      c.beginPath(); c.arc(ox + x * k, oy + y * k, r * k, 0, 7); c.fill();
    });
  }

  window.entradaLan = tema('lan', '--lan-', LAN, (c, t, k, ox, oy, col) => {
    c.save(); c.globalCompositeOperation = 'lighter';
    VENTILADORES.forEach(([x, y, r], i) => {
      c.strokeStyle = `hsl(${(t * 2 + i * 47) % 360}, 90%, 55%)`;
      c.globalAlpha = 0.55; c.lineWidth = 2.5 * k;
      const a = t * 0.12 + i;
      for (let n = 0; n < 3; n++) { c.beginPath(); c.arc(ox + x * k, oy + y * k, r * k, a + n * 2.09, a + n * 2.09 + 1.3); c.stroke(); }
    });
    c.restore();
    luces(c, LUCES_LAN, t, k, ox, oy, () => col('led'), 1.8);
  });

  window.entradaServidores = tema('servidores', '--srv-', SERVIDORES, (c, t, k, ox, oy, col) => {
    luces(c, LUCES_SRV, t, k, ox, oy, (i, p) => col(dado(i, p) > 0.75 ? 'error' : 'texto'), 2.4);
    /* La taza: el texto de la imagen venía mal escrito. */
    c.fillStyle = col('taza'); c.fillRect(ox + 1272 * k, oy + 441 * k, 36 * k, 31 * k);
    c.fillStyle = col('taza-tinta'); c.font = `bold ${9.5 * k}px monospace`; c.textAlign = 'center';
    c.fillText('sudo', ox + 1290 * k, oy + 453 * k); c.fillText('reboot', ox + 1290 * k, oy + 465 * k);
    /* Lluvia de código en la pared de la derecha. */
    c.font = `${10 * k}px monospace`; c.fillStyle = col('texto');
    for (let i = 0; i < 9; i++) {
      const x = 1105 + i * 27, cabeza = ((t * (0.8 + dado(i, 1)) + dado(i, 2) * 400) % 380);
      for (let j = 0; j < 9; j++) {
        const y = cabeza - j * 12;
        if (y < 0 || y > 250) continue;
        c.globalAlpha = 0.7 * (1 - j / 9);
        c.fillText(dado(i + Math.floor(t / 20), j) > 0.5 ? '1' : '0', ox + x * k, oy + y * k);
      }
    }
    c.globalAlpha = 1;
  });
})();
