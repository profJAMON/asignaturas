/* ============================================================
   Entrada del campus: ruta por el bosque al atardecer, estilo juego
   de monstruos de bolsillo. Tema sin fecha. Fondo: imagen de Carles
   (23/12/2026). Se mueve la hierba alta, parpadean las farolas y
   vuelan luciérnagas. Entre las matas salen y se esconden las
   figuras de la hoja que dio Carles (23/12/2026).

   Lo llama js/entrar-aspecto.js (fondo «bosque»).
   Colores: variables --bos-* de css/entrar.css.
   ============================================================ */

(function () {
  'use strict';
  /* Medidas sobre el fondo, de 1344 × 756. */
  const FAROLAS = [[519, 294], [865, 656]];
  const HIERBA = [[134, 342, 100, 50], [182, 388, 268, 96], [1068, 536, 270, 76], [928, 588, 216, 66], [1180, 482, 160, 62]];

  /* Cada figura dentro de la hoja: [x, ancho, alto]. */
  const FIGURAS = [[0,56,60],[58,64,68],[124,75,68],[201,79,68],[282,75,68],[359,53,71],[414,94,79],[510,71,64],[583,57,56],[642,109,83],[753,68,79],[823,91,83],[916,87,79],[1005,94,83],[1101,64,71],[1167,113,83]];
  /* Matas donde asoman: centro y línea de la hierba, sobre el fondo.
     Fuera del centro, que lo tapa la máquina. */
  const MATAS = [[150, 396], [284, 402], [1238, 532], [222, 478], [1108, 590], [336, 556], [1244, 640], [1040, 664]];
  const ESCALA = 0.8;

  let color, activo = false, ultimo = null, tiempo = 0, fondo = null, hoja = null;
  /* Todo al azar: qué figura sale, en qué mata, cuándo y cuánto rato. */
  const asomos = MATAS.map(() => null);
  let espera = 30;
  const entre = (a, b) => a + Math.floor(Math.random() * (b - a + 1));

  /* Mete una figura que no esté ya fuera en una mata libre. */
  function sacar() {
    const libres = asomos.map((a, i) => (a ? -1 : i)).filter((i) => i >= 0);
    const fuera = asomos.map((a) => a && a.fig);
    const caben = FIGURAS.map((_, i) => i).filter((i) => !fuera.includes(i));
    asomos[libres[entre(0, libres.length - 1)]] = { fig: caben[entre(0, caben.length - 1)], n: -36, dura: entre(50, 280) };
  }

  /* Pocas a la vez (una o dos) y nunca dos de golpe: entre una y otra
     hay una espera distinta, de uno a cuatro segundos. */
  function repartir() {
    if (--espera > 0 || asomos.filter(Boolean).length >= 2) return;
    sacar();
    espera = entre(60, 240);
  }

  let semilla = 29;
  const azar = () => (semilla = (semilla * 16807) % 2147483647) / 2147483647;
  const bichitos = Array.from({ length: 46 }, () => ({ x: azar(), y: 0.45 + azar() * 0.52, f: azar() * 6.28, v: 0.6 + azar() }));

  function preparar() {
    const css = getComputedStyle(document.documentElement);
    color = (n) => css.getPropertyValue('--bos-' + n).trim();
    const img = new Image();
    img.onload = () => { fondo = img; if (ultimo) api.dibujar(...ultimo); };
    img.src = 'img/especial/entrada-bosque-fondo.webp';
    const fig = new Image();
    fig.onload = () => { hoja = fig; if (ultimo) api.dibujar(...ultimo); };
    fig.src = 'img/especial/entrada-bosque-figuras.webp';
  }

  function resplandor(c, x, y, r, fuerza) {
    const g = c.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, color('luz')); g.addColorStop(1, color('luz-fin'));
    c.globalAlpha = fuerza; c.fillStyle = g; c.fillRect(x - r, y - r, 2 * r, 2 * r); c.globalAlpha = 1;
  }

  /* Mata delante de cada escondite: un trozo de hierba alta del propio
     fondo, recortado en puntas para que se vea como briznas. */
  function mata(c, x, base, k, t, fase, sacude) {
    const ancho = 80 * k, alto = 36 * k;
    const mece = Math.sin(t * (sacude ? 0.5 : 0.04) + fase) * (sacude ? 3 : 1) * k;
    const x0 = x - ancho / 2, pie = base + 12 * k;
    c.save();
    c.beginPath();
    c.moveTo(x0, pie);
    for (let i = 0; i <= 12; i++) {
      const punta = i % 2 ? alto * (0.8 + 0.2 * Math.abs(Math.sin(i * 2.7 + fase))) : alto * 0.55;
      c.lineTo(x0 + i * ancho / 12 + (i % 2 ? mece : 0), pie - punta);
    }
    c.lineTo(x0 + ancho, pie);
    /* por abajo también en dientes, para que no se note el recorte */
    for (let i = 11; i > 0; i--) c.lineTo(x0 + i * ancho / 12, pie + (i % 2 ? -7 : 5) * k);
    c.closePath();
    c.clip();
    c.drawImage(fondo, 1180, 556, 76, 40, x0, pie - alto, ancho, alto);
    c.restore();
  }

  /* Una figura sube desde la mata, espera dando saltitos y se esconde.
     La mata se pinta después, así queda delante. */
  function asomar(c, a, sitio, k, ox, oy, quieto) {
    const x = ox + sitio[0] * k, base = oy + sitio[1] * k;
    let p = a ? 1 : 0, bote = 0, sacude = false;
    if (a && !quieto) {
      a.n++;
      p = Math.max(0, Math.min(1, a.n / 30, (a.dura + 60 - a.n) / 30));
      if (p === 1) bote = Math.abs(Math.sin(a.n * 0.09)) * 5;
      sacude = a.n < 8;                                /* la mata avisa antes */
    }
    if (p > 0) {
      const [sx, sw, sh] = FIGURAS[a.fig];
      const ancho = sw * ESCALA * k, alto = sh * ESCALA * k;
      c.save();
      c.beginPath(); c.rect(x - ancho, base - alto * 2, ancho * 2, alto * 2); c.clip();
      c.drawImage(hoja, sx, 0, sw, sh, x - ancho / 2, base - (alto - 8 * k) * p - bote * k, ancho, alto);
      c.restore();
    }
    mata(c, x, base, k, quieto ? 0 : tiempo, sitio[0], sacude);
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
      const t = quieto ? 0 : tiempo;

      /* Hierba alta: las puntas se mecen, con sacudidas de vez en cuando. */
      if (!quieto) HIERBA.forEach(([x, y, a, l], n) => {
        const sacudida = (t + n * 97) % 420 < 50 ? 3 : 1;
        for (let j = 0; j < l * 0.7; j += 3) {
          const dx = Math.sin(t * 0.05 * sacudida + n * 2 + j * 0.05) * sacudida * 1.3 * (1 - j / (l * 0.7));
          cx.drawImage(fondo, x, y + j, a, 3, ox + (x + dx) * k, oy + (y + j) * k, a * k, 3 * k + 1);
        }
      });

      if (hoja) {
        if (quieto) { if (!asomos.some(Boolean)) for (let n = 0; n < 2; n++) sacar(); }
        else repartir();
        MATAS.forEach((m, i) => {
          asomar(cx, asomos[i], m, k, ox, oy, quieto);
          if (!quieto && asomos[i] && asomos[i].n > asomos[i].dura + 60) asomos[i] = null;
        });
      }

      cx.save();
      cx.globalCompositeOperation = 'lighter';
      FAROLAS.forEach(([x, y], n) => resplandor(cx, ox + x * k, oy + y * k, 70 * k, 0.75 + 0.15 * Math.sin(t * 0.09 + n * 3) + 0.1 * Math.sin(t * 0.37 + n)));
      bichitos.forEach((b) => {
        const x = b.x * w + Math.sin(t * 0.008 * b.v + b.f) * 34, y = b.y * h + Math.cos(t * 0.011 * b.v + b.f) * 22;
        const brillo = Math.max(0, Math.sin(t * 0.03 * b.v + b.f * 3));
        resplandor(cx, x, y, 11, brillo);
        cx.globalAlpha = 0.25 + 0.75 * brillo; cx.fillStyle = color('luciernaga');
        cx.fillRect(x - 1.5, y - 1.5, 3, 3); cx.globalAlpha = 1;
      });
      cx.restore();
      tiempo++;
    },
    apagar() {
      if (!activo) return;
      activo = false;
      ultimo = null;
      document.body.classList.remove('es-tema');
    }
  };
  window.entradaBosque = api;
})();
