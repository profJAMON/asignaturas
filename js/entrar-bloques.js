/* ============================================================
   Entrada del campus: mundo de bloques de noche (maqueta B,
   elegida por Carles el 22/12/2026). Tema sin fecha: sale al azar.
   Antorchas que parpadean, cabaña con luz y el «Petardo», un bicho
   propio que se acerca a la máquina, se hincha y explota.
   Texturas y dibujos propios, hechos aquí mismo.

   Lo llama js/entrar-aspecto.js (fondo «bloques»), igual que
   js/entrar-mar.js. Colores: variables --blq-* de css/entrar.css.
   ============================================================ */

(function () {
  'use strict';
  const T = 48;

  let color, activo = false, medida = '', tiempo = 0;
  let suelo = null, escena = null, bichos = [], trozos = [], tex = null;

  let semilla = 29;
  const azar = () => (semilla = (semilla * 16807) % 2147483647) / 2147483647;
  const estrellas = Array.from({ length: 170 }, () => ({ x: azar(), y: azar() * 0.75, f: azar() * 6 }));

  function textura(nombre, motas, extra) {
    const c = document.createElement('canvas');
    c.width = c.height = 16;
    const g = c.getContext('2d');
    g.fillStyle = color(nombre); g.fillRect(0, 0, 16, 16);
    for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) {
      if (azar() > 0.55) continue;
      g.fillStyle = color(nombre + '-' + (1 + Math.floor(azar() * motas)));
      g.fillRect(x, y, 1, 1);
    }
    if (extra) extra(g);
    return c;
  }

  function preparar() {
    const css = getComputedStyle(document.documentElement);
    color = (n) => css.getPropertyValue('--blq-' + n).trim();
    tex = {
      tierra: textura('tierra', 3),
      piedra: textura('piedra', 3),
      hoja: textura('hoja', 3),
      tronco: textura('tronco', 2, (g) => { g.fillStyle = color('veta'); for (let x = 1; x < 16; x += 4) g.fillRect(x, 0, 1, 16); }),
      tabla: textura('tabla', 2, (g) => { g.fillStyle = color('veta'); for (let y = 3; y < 16; y += 4) g.fillRect(0, y, 16, 1); }),
      hierba: textura('tierra', 3, (g) => {
        for (let x = 0; x < 16; x++) for (let y = 0, a = 3 + Math.floor(azar() * 3); y < a; y++) {
          g.fillStyle = color('hierba-' + (1 + Math.floor(azar() * 3))); g.fillRect(x, y, 1, 1);
        }
      })
    };
  }

  function bloque(c, n, x, y, sombra) {
    c.drawImage(tex[n], x, y, T, T);
    c.fillStyle = color('luz'); c.fillRect(x, y, T, 3);
    c.fillStyle = color('canto'); c.fillRect(x + T - 3, y, 3, T); c.fillRect(x, y + T - 3, T, 3);
    c.globalAlpha = sombra; c.fillStyle = color('noche'); c.fillRect(x, y, T, T); c.globalAlpha = 1;
  }

  /* El terreno, los árboles y la cabaña no se mueven: se pintan una vez. */
  function construir(w, h, dpr) {
    const n = Math.ceil(w / T);
    const alto = (i) => { const d = Math.min(i, n - 1 - i); return d < 2 ? 4 : d < 4 ? 3 : d < 5 ? 2 : 1; };
    const techo = (x) => h - alto(Math.max(0, Math.min(n - 1, Math.floor(x / T)))) * T;
    const lienzo = document.createElement('canvas');
    lienzo.width = Math.round(w * dpr); lienzo.height = Math.round(h * dpr);
    const c = lienzo.getContext('2d');
    c.setTransform(dpr, 0, 0, dpr, 0, 0);
    c.imageSmoothingEnabled = false;
    for (let i = 0; i < n; i++) for (let k = 0, a = alto(i); k < a; k++) {
      bloque(c, k === a - 1 ? 'hierba' : k < a - 3 ? 'piedra' : 'tierra', i * T, h - (k + 1) * T, 0.45);
    }
    const arbol = (col, tronco) => {
      const x = col * T, base = h - alto(col) * T;
      for (let k = 1; k <= tronco; k++) bloque(c, 'tronco', x, base - k * T, 0.45);
      for (let dy = 0; dy < 3; dy++) for (let dx = -2; dx <= 2; dx++) {
        if (!(dy === 2 && Math.abs(dx) === 2)) bloque(c, 'hoja', x + dx * T, base - (tronco + dy) * T, 0.45);
      }
    };
    arbol(1, 5); arbol(n - 2, 4);
    const cx0 = 3 * T, base = h - 2 * T;
    for (let i = 0; i < 4; i++) bloque(c, i < 2 ? 'tierra' : 'piedra', cx0 + i * T, h - 2 * T, 0.45);
    for (let y = 0; y < 3; y++) for (let x = 0; x < 4; x++) bloque(c, 'tabla', cx0 + x * T, base - (y + 1) * T, 0.2);
    for (let x = -1; x < 5; x++) bloque(c, 'tronco', cx0 + x * T, base - 4 * T, 0.25);
    for (let x = 0; x < 4; x++) bloque(c, 'tronco', cx0 + x * T, base - 5 * T, 0.25);
    return { lienzo, techo, ventana: { x: cx0 + T, y: base - 2 * T } };
  }

  function resplandor(c, x, y, r, nombre, fuerza) {
    const g = c.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, color(nombre)); g.addColorStop(1, color(nombre + '-fin'));
    c.globalAlpha = fuerza; c.fillStyle = g; c.fillRect(x - r, y - r, 2 * r, 2 * r); c.globalAlpha = 1;
  }

  function antorcha(c, x, y, t) {
    const p = Math.sin(t * 0.21 + x) * 0.5 + Math.sin(t * 0.53 + x * 2) * 0.5;
    resplandor(c, x, y - 50, 130 + p * 14, 'fuego', 0.85 + p * 0.15);
    c.fillStyle = color('palo'); c.fillRect(x - 5, y - 40, 10, 40);
    c.fillStyle = color('llama'); c.fillRect(x - 8, y - 56 - (p > 0 ? 4 : 0), 16, 18);
    c.fillStyle = color('llama-viva'); c.fillRect(x - 4, y - 50, 8, 8);
    c.fillStyle = color('llama'); c.fillRect(x - 2 + Math.round(p * 6), y - 72 - ((t + x) % 40) * 0.6, 4, 4);
  }

  /* El Petardo: cubo con mecha, un ojo a cada lado y patas cortas. */
  function petardo(c, x, y, b, t) {
    const hincha = 1.45 * (b.cuenta ? 1 + 0.3 * (b.cuenta / 80) : 1);
    const blanco = b.cuenta && Math.floor(b.cuenta / 8) % 2;
    c.save(); c.translate(Math.round(x), Math.round(y)); c.scale(hincha * b.dir, hincha);
    const q = (nombre, px, py, a, al) => { c.fillStyle = color(blanco ? 'destello' : nombre); c.fillRect(px, py, a, al); };
    const paso = b.cuenta ? 0 : Math.floor(t / 10) % 2 * 5;
    [-34, -16, 6, 24].forEach((px, i) => q('bicho-sombra', px, -14 + (i % 2 ? paso : 5 - paso) - 5, 12, 14));
    q('bicho', -34, -70, 68, 56);
    q('bicho-sombra', -34, -22, 68, 8);
    q('bicho-claro', -34, -70, 68, 8);
    q('ojo', -20, -56, 16, 14); q('ojo', 10, -56, 16, 14);
    q('pupila', -12, -52, 8, 8); q('pupila', 18, -52, 8, 8);
    for (let i = 0; i < 5; i++) q('pupila', -16 + i * 8, i % 2 ? -34 : -30, 8, 6);
    q('palo', -4, -86, 6, 18); q('palo', 0, -92, 10, 6);
    if (Math.floor(t / 5) % 2) { q('llama-viva', 8, -100, 8, 8); q('llama', 14, -108, 5, 5); }
    c.restore();
  }

  function nuevoBicho(lado, w, espera) {
    return { lado, dir: lado ? -1 : 1, x: lado ? w + 60 : -60, y: 0, cuenta: 0, espera };
  }

  function avanzar(w, izq, der) {
    bichos.forEach((b, n) => {
      if (b.espera > 0) { b.espera--; return; }
      const meta = b.lado ? der + 90 : izq - 90;
      const suelo_ = escena.techo(b.x + b.dir * 30);
      b.y += Math.max(-6, Math.min(6, suelo_ - b.y));
      if ((meta - b.x) * b.dir > 0) b.x += b.dir * 1.1;
      else if (++b.cuenta > 80) {
        for (let i = 0; i < 60; i++) {
          const a = azar() * 6.28, v = 2 + azar() * 8;
          trozos.push({ x: b.x, y: b.y - 40, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 3, vida: 1, col: ['bicho', 'bicho-claro', 'llama', 'destello'][i % 4], lado: 5 + azar() * 10 });
        }
        trozos.push({ x: b.x, y: b.y - 40, vx: 0, vy: 0, vida: 1, onda: true });
        bichos[n] = nuevoBicho(b.lado, w, 200 + Math.floor(azar() * 300));
      }
    });
    trozos = trozos.filter((o) => {
      o.x += o.vx; o.y += o.vy; if (!o.onda) o.vy += 0.35;
      o.vida -= o.onda ? 0.05 : 0.018;
      return o.vida > 0;
    });
  }

  const api = {
    dibujar(cx, w, h, quieto) {
      if (!tex) preparar();
      activo = true;
      document.body.classList.add('es-tema');
      const dpr = window.devicePixelRatio || 1;
      const M = document.querySelector('.rec__mueble').getBoundingClientRect();
      const izq = M.left + M.width * 190 / 1152, der = M.left + M.width * 962 / 1152;
      const t = quieto ? 0 : tiempo;
      const clave = [Math.round(w), Math.round(h), dpr].join();
      if (clave !== medida) {
        medida = clave;
        escena = construir(w, h, dpr);
        bichos = [nuevoBicho(0, w, 0), nuevoBicho(1, w, 240)];
        trozos = [];
        bichos.forEach((b) => { b.y = escena.techo(b.x); });
        if (quieto) bichos.forEach((b) => { b.x = b.lado ? der + 110 : izq - 110; b.y = escena.techo(b.x); b.espera = 0; });
      }

      const cielo = cx.createLinearGradient(0, 0, 0, h);
      cielo.addColorStop(0, color('cielo-1')); cielo.addColorStop(1, color('cielo-2'));
      cx.fillStyle = cielo; cx.fillRect(0, 0, w, h);
      cx.fillStyle = color('estrella');
      estrellas.forEach((e) => {
        cx.globalAlpha = 0.65 + 0.35 * Math.sin(t * 0.04 + e.f * 3);
        cx.fillRect(Math.floor(e.x * w / 4) * 4, Math.floor(e.y * h / 4) * 4, 4, 4);
      });
      cx.globalAlpha = 1;
      resplandor(cx, 190, 130, 170, 'brillo-luna', 1);
      cx.fillStyle = color('luna'); cx.fillRect(150, 90, 80, 80);
      cx.fillStyle = color('nube');
      for (let i = 0; i < 4; i++) {
        const x = ((i * w / 3.3 + t * 0.25) % (w + 260)) - 220, y = 70 + (i % 2) * 150;
        cx.fillRect(x, y, 170, 34); cx.fillRect(x + 34, y - 30, 80, 30);
      }

      cx.drawImage(escena.lienzo, 0, 0, w, h);
      const v = escena.ventana;
      resplandor(cx, v.x + T / 2, v.y + T / 2, 150, 'fuego', 0.8 + 0.2 * Math.sin(t * 0.07));
      cx.fillStyle = color('ventana'); cx.fillRect(v.x, v.y, T, T);
      cx.fillStyle = color('veta'); cx.fillRect(v.x + T / 2 - 2, v.y, 4, T); cx.fillRect(v.x, v.y + T / 2 - 2, T, 4);

      [izq - 26, der + 26, der + 230].forEach((x) => antorcha(cx, x, escena.techo(x), t));

      if (!quieto) avanzar(w, izq, der);
      bichos.forEach((b) => { if (b.espera <= 0) petardo(cx, b.x, b.y, b, t); });
      trozos.forEach((o) => {
        if (o.onda) return resplandor(cx, o.x, o.y, 60 + (1 - o.vida) * 160, 'fuego', o.vida);
        cx.globalAlpha = Math.min(1, o.vida * 2);
        cx.fillStyle = color(o.col); cx.fillRect(o.x, o.y, o.lado, o.lado);
        cx.globalAlpha = 1;
      });
      tiempo++;
    },
    apagar() {
      if (!activo) return;
      activo = false;
      medida = '';
      document.body.classList.remove('es-tema');
    }
  };
  window.entradaBloques = api;
})();
