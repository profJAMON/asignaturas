/* ============================================================
   Entrada del campus: paseo marítimo al atardecer (maqueta A de la
   ciudad, elegida por Carles el 22/12/2026). Tema sin fecha.
   Los coches cruzan de izquierda a derecha y de vez en cuando pasa
   un helicóptero. Ciudad y vehículos propios, hechos aquí.

   Lo llama js/entrar-aspecto.js (fondo «ciudad»), igual que
   js/entrar-mar.js. Colores: variables --ciu-* de css/entrar.css.
   ============================================================ */

(function () {
  'use strict';
  let color, activo = false, medida = '', tiempo = 0;
  let escena = null, coches = [], heli = null, espera = 0;

  let semilla = 97;
  const azar = () => (semilla = (semilla * 16807) % 2147483647) / 2147483647;

  function preparar() {
    const css = getComputedStyle(document.documentElement);
    color = (n) => css.getPropertyValue('--ciu-' + n).trim();
  }

  const rect = (c, x, y, w, h, n) => { c.fillStyle = color(n); c.fillRect(x, y, w, h); };
  const poli = (c, puntos, n) => { c.fillStyle = color(n); c.beginPath(); puntos.forEach((p) => c.lineTo(p[0], p[1])); c.fill(); };
  const circulo = (c, x, y, r, n) => { c.fillStyle = color(n); c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); };

  /* Cielo, sol y edificios: no se mueven, se pintan una vez. */
  function construir(w, h, dpr) {
    const lienzo = document.createElement('canvas');
    lienzo.width = Math.round(w * dpr); lienzo.height = Math.round(h * dpr);
    const c = lienzo.getContext('2d');
    c.setTransform(dpr, 0, 0, dpr, 0, 0);
    const cielo = c.createLinearGradient(0, 0, 0, h);
    [0, 0.4, 0.7, 1].forEach((p, i) => cielo.addColorStop(p, color('cielo-' + (i + 1))));
    c.fillStyle = cielo; c.fillRect(0, 0, w, h);

    const sx = w - 210, sy = Math.max(230, h * 0.42);
    const sol = c.createLinearGradient(0, sy - 150, 0, sy + 150);
    sol.addColorStop(0, color('sol-1')); sol.addColorStop(1, color('sol-2'));
    c.fillStyle = sol; c.beginPath(); c.arc(sx, sy, 150, 0, 7); c.fill();
    for (let y = sy + 10, i = 0; y < sy + 160; y += 26, i++) rect(c, sx - 170, y, 340, 6 + i * 1.6, 'cielo-3');

    for (let x = -10; x < w;) {
      const ancho = 60 + azar() * 80, alto = 60 + azar() * 160, base = h - 170;
      rect(c, x, base - alto, ancho, alto, 'edificio');
      if (azar() < 0.3) rect(c, x + ancho / 2 - 2, base - alto - 30, 4, 30, 'edificio');
      for (let y = base - alto + 14; y < base - 14; y += 20) {
        for (let k = x + 10; k < x + ancho - 12; k += 18) if (azar() < 0.3) rect(c, k, y, 8, 10, 'ventana');
      }
      x += ancho + 4;
    }
    return { lienzo };
  }

  function palmera(c, x, base, alto, t) {
    const vaiven = Math.sin(t * 0.018 + x) * 7;
    c.strokeStyle = color('palmera'); c.lineCap = 'round'; c.lineWidth = 14;
    const cx = x + 14 + vaiven * 0.5, cy = base - alto;
    c.beginPath(); c.moveTo(x, base); c.quadraticCurveTo(x + 30, base - alto / 2, cx, cy); c.stroke();
    c.lineWidth = 9;
    for (let i = 0; i < 7; i++) {
      const a = Math.PI * (1.02 + i * 0.16);
      c.beginPath(); c.moveTo(cx, cy);
      c.quadraticCurveTo(cx + Math.cos(a) * 70, cy + Math.sin(a) * 90, cx + Math.cos(a) * 125 + vaiven, cy + Math.sin(a) * 45 + 40);
      c.stroke();
    }
  }

  function rueda(c, x, y, giro) {
    circulo(c, x, y, 26, 'rueda'); circulo(c, x, y, 16, 'llanta'); circulo(c, x, y, 12, 'buje');
    c.strokeStyle = color('llanta'); c.lineWidth = 3;
    for (let i = 0; i < 5; i++) {
      const a = giro + i * 1.257;
      c.beginPath(); c.moveTo(x, y); c.lineTo(x + Math.cos(a) * 15, y + Math.sin(a) * 15); c.stroke();
    }
  }

  /* Deportivo visto de lado, mirando a la derecha. */
  function coche(c, k) {
    c.save(); c.translate(k.x, k.y); c.scale(k.escala, k.escala);
    c.fillStyle = color('sombra'); c.beginPath(); c.ellipse(0, 4, 150, 10, 0, 0, 7); c.fill();
    const haz = c.createLinearGradient(140, 0, 330, 0);
    haz.addColorStop(0, color('faro-haz')); haz.addColorStop(1, color('faro-haz-fin'));
    c.fillStyle = haz; c.beginPath(); c.moveTo(144, -44); c.lineTo(330, -70); c.lineTo(330, -4); c.lineTo(144, -36); c.fill();
    poli(c, [[-140, -18], [-140, -52], [-120, -62], [-78, -64], [-42, -96], [30, -96], [70, -64], [128, -52], [146, -36], [146, -16]], k.color);
    poli(c, [[-64, -65], [-38, -89], [-6, -89], [-6, -65]], 'cristal');
    poli(c, [[2, -65], [2, -89], [27, -89], [55, -65]], 'cristal');
    poli(c, [[-34, -86], [-24, -86], [-44, -67], [-54, -67]], 'reflejo');
    rect(c, -140, -34, 286, 6, 'brillo'); rect(c, -138, -18, 284, 8, 'bajos');
    rect(c, 136, -46, 10, 9, 'faro'); rect(c, -142, -48, 7, 12, 'piloto');
    rueda(c, -86, -16, k.x / (26 * k.escala)); rueda(c, 92, -16, k.x / (26 * k.escala));
    c.restore();
  }

  function helicoptero(c, t) {
    c.save(); c.translate(heli.x, heli.y + Math.sin(t * 0.05) * 9); c.scale(heli.dir * 1.3, 1.3); c.rotate(0.06);
    rect(c, -140, -8, 90, 10, 'heli'); rect(c, -148, -28, 12, 34, 'heli');
    c.fillStyle = color('heli'); c.beginPath(); c.ellipse(-4, 4, 62, 28, 0, 0, 7); c.fill();
    c.fillStyle = color('cristal-heli'); c.beginPath(); c.ellipse(28, -1, 25, 17, 0.2, -1.6, 1.4); c.fill();
    rect(c, -8, -36, 8, 16, 'rotor'); rect(c, -36, 36, 76, 5, 'rotor'); rect(c, -22, 28, 4, 10, 'rotor'); rect(c, 22, 28, 4, 10, 'rotor');
    const pala = 128 * Math.abs(Math.cos(t * 0.6)) + 8;
    rect(c, -4 - pala, -40, pala * 2, 5, 'rotor');
    c.strokeStyle = color('rotor'); c.lineWidth = 4; c.beginPath();
    c.moveTo(-142 + Math.cos(t * 0.7) * 17, -26 + Math.sin(t * 0.7) * 17);
    c.lineTo(-142 - Math.cos(t * 0.7) * 17, -26 - Math.sin(t * 0.7) * 17); c.stroke();
    if (Math.floor(t / 20) % 2) circulo(c, -30, 28, 5, 'piloto');
    c.restore();
  }

  const CARRILES = [{ dy: 76, escala: 0.85, v: 3.2 }, { dy: 40, escala: 1.15, v: 4.6 }];
  let turno = 0;
  function nuevoCoche(n, x, h) {
    const l = CARRILES[n];
    return { n, x, y: h - l.dy, escala: l.escala, v: l.v, color: 'coche-' + (1 + (turno++ % 4)), hueco: 250 + azar() * 650 };
  }

  function avanzar(w, h) {
    coches.forEach((k, i) => {
      k.x += k.v;
      /* Al salir por la derecha vuelve a entrar por la izquierda, pasado un rato. */
      if (k.x > w + 200) {
        /* Detrás del último de su carril, para que no se pisen. */
        const ultimo = Math.min(0, ...coches.filter((o) => o.n === k.n && o !== k).map((o) => o.x));
        coches[i] = nuevoCoche(k.n, ultimo - 340 - k.hueco, h);
      }
    });
    if (!heli && --espera <= 0) {
      const dir = azar() < 0.5 ? 1 : -1;
      heli = { dir, x: dir > 0 ? -200 : w + 200, y: 180 + azar() * 110 };
    }
    if (heli) {
      heli.x += 3.4 * heli.dir;
      if (heli.x < -220 || heli.x > w + 220) { heli = null; espera = 700 + Math.floor(azar() * 800); }
    }
  }

  const api = {
    dibujar(cx, w, h, quieto) {
      if (!color) preparar();
      activo = true;
      document.body.classList.add('es-tema');
      const dpr = window.devicePixelRatio || 1;
      const clave = [Math.round(w), Math.round(h), dpr].join();
      if (clave !== medida) {
        medida = clave;
        escena = construir(w, h, dpr);
        coches = [nuevoCoche(0, w - 230, h), nuevoCoche(1, 200, h), nuevoCoche(0, w * 0.12, h), nuevoCoche(1, -w * 0.45, h)];
        heli = quieto ? { dir: 1, x: 250, y: 200 } : null;
        espera = 180;
      }
      const t = quieto ? 0 : tiempo;
      if (!quieto) avanzar(w, h);

      cx.drawImage(escena.lienzo, 0, 0, w, h);
      if (heli) helicoptero(cx, t);

      rect(cx, 0, h - 170, w, 70, 'mar');
      cx.fillStyle = color('destello');
      for (let i = 0; i < 80; i++) {
        cx.globalAlpha = 0.35 + 0.65 * Math.abs(Math.sin(t * 0.03 + i));
        cx.fillRect((i * 197 + t * 0.3) % w, h - 165 + (i * 31) % 55, 24, 3);
      }
      cx.globalAlpha = 1;

      rect(cx, 0, h - 114, w, 14, 'acera'); rect(cx, 0, h - 100, w, 100, 'asfalto');
      for (let x = 20; x < w; x += 120) rect(cx, x, h - 48, 60, 6, 'linea');
      palmera(cx, 70, h - 110, Math.min(360, h * 0.42), t);
      palmera(cx, 250, h - 110, Math.min(260, h * 0.3), t);
      palmera(cx, w - 90, h - 110, Math.min(330, h * 0.38), t);

      coches.slice().sort((a, b) => a.n - b.n).forEach((k) => coche(cx, k));
      tiempo++;
    },
    apagar() {
      if (!activo) return;
      activo = false;
      medida = '';
      document.body.classList.remove('es-tema');
    }
  };
  window.entradaCiudad = api;
})();
