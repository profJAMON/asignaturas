/* ============================================================
   Entrada del campus: cueva. Tema sin fecha (23/12/2026). Fondo,
   caballero, seta y farol (estilo Hollow Knight): imágenes de
   Carles. La seta pasea, los faroles se balancean. La capa
   ondea, da espadazos, salta y cruza de una plataforma a otra por
   detrás de la máquina. Faroles que titilan, setas y esporas que
   brillan, gotas y niebla.

   Lo llama js/entrar-aspecto.js (fondo «cueva»).
   Colores: variables --cue-* de css/entrar.css.
   ============================================================ */

(function () {
  'use strict';
  /* Medidas en píxeles de cada imagen. Fondo: 1344 × 756. */
  const FAROLES = [[107, 348], [344, 372], [1085, 210], [1003, 263], [918, 672]];
  const SETAS = [[130, 640], [405, 575], [275, 580], [300, 98], [190, 435], [1158, 112], [1262, 305], [1036, 580], [1220, 645], [222, 515]];
  const GOTERAS = [[298, 150], [384, 290], [1062, 135]];
  const SUELOS = [[305, 590], [1015, 512]];   /* plataforma izquierda y derecha */
  /* Caballero: 480 × 586; la mano que empuña está en (266, 460). */
  const MANO = [266, 460], PIES = 190, CUELLO = 330;

  let color, activo = false, ultimo = null, tiempo = 0;
  const fig = {};
  let lado = 0, turno = null;
  const entre = (a, b) => a + Math.random() * (b - a);

  function preparar() {
    const css = getComputedStyle(document.documentElement);
    color = (n) => css.getPropertyValue('--cue-' + n).trim();
    ['fondo', 'cuerpo', 'aguijon', 'farol', 'seta'].forEach((n) => {
      const img = new Image();
      img.onload = () => { fig[n] = img; if (ultimo) api.dibujar(...ultimo); };
      img.src = `img/especial/entrada-cueva-${n}.webp`;
    });
  }

  /* Qué hace ahora: espadazo, salto en el sitio o cruzar al otro lado. */
  function nuevoTurno() {
    const d = Math.random();
    const que = d < 0.5 ? 'tajo' : d < 0.75 ? 'salto' : 'cruzar';
    turno = { que, n: -Math.floor(entre(70, 180)) };
  }

  /* Faroles colgados del techo: se balancean como un péndulo. */
  const COLGADOS = [[232, 196, 112, 0], [988, 150, 134, 2.4]];   /* x, y del gancho, alto, desfase */
  /* La seta pasea por la repisa baja de la derecha. */
  const PASEO = [1035, 1185, 628];

  function faroles(c, k, X, Y, t) {
    const img = fig.farol;
    if (!img) return;
    COLGADOS.forEach(([x, y, alto, fase]) => {
      const a = Math.sin(t * 0.028 + fase) * 0.09, h = alto * k, an = h * img.width / img.height;
      c.save(); c.translate(X(x), Y(0));
      c.rotate(a);
      const largo = Y(y) - Y(0);
      c.strokeStyle = color('cadena'); c.lineWidth = 2.5 * k;
      c.setLineDash([7 * k, 3 * k]);
      c.beginPath(); c.moveTo(0, -20); c.lineTo(0, largo + h * 0.04); c.stroke();
      c.setLineDash([]);
      c.save(); c.globalCompositeOperation = 'lighter';
      resplandor(c, 0, largo + h * 0.6, h * 0.95, 'seta', 0.6 + 0.2 * Math.sin(t * 0.07 + fase) + 0.08 * Math.sin(t * 0.41));
      c.restore();
      c.drawImage(img, -an / 2, largo, an, h);
      c.restore();
    });
  }

  function paseante(c, k, X, Y, t) {
    const img = fig.seta;
    if (!img) return;
    const largo = PASEO[1] - PASEO[0], v = 0.45;
    /* Ida, parada, vuelta, parada. */
    const tramo = largo / v, ciclo = 2 * (tramo + 90), n = (t + 40) % ciclo;
    const ida = n < tramo + 90, m = ida ? n : n - tramo - 90, anda = m < tramo;
    const x = ida ? PASEO[0] + Math.min(m, tramo) * v : PASEO[1] - Math.min(m, tramo) * v;
    const salto = anda ? Math.abs(Math.sin(t * 0.17)) : 0;
    const h = 66 * k, an = h * img.width / img.height;
    c.fillStyle = color('sombra');
    c.beginPath(); c.ellipse(X(x), Y(PASEO[2]), 20 * k, 4 * k, 0, 0, 7); c.fill();
    c.save(); c.translate(X(x), Y(PASEO[2]) - salto * 7 * k);
    c.scale(ida ? 1 : -1, anda ? 0.95 + 0.07 * salto : 1 + 0.02 * Math.sin(t * 0.09));
    c.rotate(anda ? Math.sin(t * 0.17) * 0.09 : 0);
    c.save(); c.globalCompositeOperation = 'lighter'; resplandor(c, 0, -h * 0.6, h * 0.8, 'seta', 0.45); c.restore();
    c.drawImage(img, -an / 2, -h, an, h);
    c.restore();
  }

  function resplandor(c, x, y, r, tono, fuerza) {
    const g = c.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, color(tono)); g.addColorStop(1, color(tono + '-fin'));
    c.globalAlpha = fuerza; c.fillStyle = g; c.fillRect(x - r, y - r, 2 * r, 2 * r); c.globalAlpha = 1;
  }

  /* Cuerpo a franjas: de cuello para abajo la capa ondea, los pies quietos. */
  function cuerpo(c, e, fuerza, t) {
    const img = fig.cuerpo, paso = 6;
    c.drawImage(img, 0, 0, img.width, CUELLO, 0, 0, img.width * e, CUELLO * e + 1);
    for (let y = CUELLO; y < img.height; y += paso) {
      const u = (y - CUELLO) / (img.height - CUELLO);
      const dx = Math.sin(t * 0.09 - u * 4) * fuerza * Math.sin(u * Math.PI * 0.85);
      const h = Math.min(paso, img.height - y);
      c.drawImage(img, 0, y, img.width, h, dx * e, y * e, img.width * e, h * e + 1);
    }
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
      const X = (x) => ox + x * k, Y = (y) => oy + y * k;

      cx.save(); cx.globalCompositeOperation = 'lighter';
      FAROLES.forEach(([x, y], i) => resplandor(cx, X(x), Y(y), 58 * k, 'farol', 0.35 + 0.2 * Math.sin(t * 0.05 + i * 2) + 0.1 * Math.sin(t * 0.37 + i)));
      SETAS.forEach(([x, y], i) => resplandor(cx, X(x), Y(y), 40 * k, 'seta', 0.35 + 0.45 * Math.abs(Math.sin(t * 0.022 + i * 1.7))));
      /* Esporas que suben despacio por los dos lados. */
      for (let i = 0; i < 46; i++) {
        const base = i % 2 ? 80 + (i * 97) % 380 : 880 + (i * 89) % 400;
        const y = 760 - ((t * (0.25 + (i % 5) * 0.09) + i * 131) % 720);
        const x = base + Math.sin(t * 0.017 + i) * 18;
        const luz = 0.35 + 0.65 * Math.abs(Math.sin(t * 0.04 + i * 3));
        resplandor(cx, X(x), Y(y), (5 + (i % 3) * 2) * k, 'espora', luz);
      }
      cx.restore();

      /* Gotas: caen de las estalactitas. */
      GOTERAS.forEach(([x, y], i) => {
        const n = (t + i * 57) % 150;
        if (quieto || n > 60) return;
        cx.fillStyle = color('gota');
        cx.beginPath(); cx.ellipse(X(x), Y(y + n * n * 0.09), 1.8 * k, 4.5 * k, 0, 0, 7); cx.fill();
      });

      faroles(cx, k, X, Y, t);
      paseante(cx, k, X, Y, t);
      if (fig.cuerpo && fig.aguijon) caballero(cx, w, k, X, Y, t, quieto);

      /* Niebla baja, por delante. */
      for (let i = 0; i < 5; i++) {
        const x = ((i * 310 + t * (0.3 + i * 0.07)) % 1650) - 150;
        cx.save();
        cx.translate(X(x), Y(700 + (i % 3) * 22)); cx.scale(3.2, 1);
        resplandor(cx, 0, 0, 62 * k, 'niebla', 0.8);
        cx.restore();
      }
      if (!quieto) tiempo++;
    },
    apagar() {
      if (!activo) return;
      activo = false;
      ultimo = null;
      turno = null;
      lado = 0;
      document.body.classList.remove('es-tema');
    }
  };

  function caballero(cx, w, k, X, Y, t, quieto) {
    const M = document.querySelector('.rec__mueble').getBoundingClientRect();
    const L = M.left + M.width * 190 / 1152, R = M.left + M.width * 962 / 1152;
    const alto = 190 * k, e = alto / fig.cuerpo.height, medio = PIES * e;
    /* Cada plataforma, sin meterse detrás de la máquina. */
    const sitio = (s) => [s ? Math.max(X(SUELOS[1][0]), R + medio) : Math.min(X(SUELOS[0][0]), L - medio), Y(SUELOS[s][1])];

    if (!quieto) { if (!turno) nuevoTurno(); turno.n++; }
    const n = quieto ? -1 : turno.n, que = n >= 0 ? turno.que : '';
    let [x, y] = sitio(lado);
    let mira = lado ? -1 : 1, giro = 0, tajo = -1, fuerza = 9, inclina = 0, aplasta = 1;

    if (que === 'tajo') {
      /* Levanta el aguijón, corta y lo recoge. */
      if (n < 16) giro = -1.9 * (n / 16);
      else if (n < 24) { giro = -1.9 + 2.4 * ((n - 16) / 8); tajo = (n - 16) / 14; }
      else { giro = 0.5 * Math.max(0, 1 - (n - 24) / 22); if (n < 30) tajo = (n - 16) / 14; }
      if (n >= 14 && n < 30) inclina = 0.12;
      if (n > 55) nuevoTurno();
    } else if (que === 'salto') {
      if (n < 8) aplasta = 1 - 0.14 * (n / 8);
      else if (n < 56) { y -= Math.sin((n - 8) / 48 * Math.PI) * 150 * k; fuerza = 22; giro = 0.5; }
      else aplasta = 0.86 + 0.14 * Math.min(1, (n - 56) / 10);
      if (n > 70) nuevoTurno();
    } else if (que === 'cruzar') {
      const u = Math.min(1, Math.max(0, (n - 10) / 70));
      const [x1, y1] = sitio(1 - lado);
      if (n < 10) aplasta = 1 - 0.14 * (n / 10);
      else {
        x += (x1 - x) * u;
        y += (y1 - y) * u - Math.sin(u * Math.PI) * 230 * k;
        fuerza = 24; inclina = 0.14;
      }
      if (n >= 80) { lado = 1 - lado; nuevoTurno(); if (turno.que === 'cruzar') turno.que = 'tajo'; }
    } else {
      aplasta = 1 + 0.012 * Math.sin(t * 0.06);
    }

    const enSuelo = sitio(lado)[1];
    if (que !== 'cruzar' || n < 10) {
      cx.fillStyle = color('sombra');
      cx.beginPath(); cx.ellipse(x, enSuelo - 2 * k, 52 * k * Math.max(0.4, 1 - (enSuelo - y) / (300 * k)), 8 * k, 0, 0, 7); cx.fill();
    }
    cx.save();
    cx.translate(x, y); cx.scale(mira, aplasta); cx.rotate(inclina);
    cx.translate(-PIES * e, -alto);
    /* Brillo suave para que la silueta se separe de la piedra. */
    cx.save(); cx.globalCompositeOperation = 'lighter';
    resplandor(cx, PIES * e, alto * 0.45, alto * 0.75, 'aura', 1);
    cx.restore();
    cuerpo(cx, e, quieto ? 0 : fuerza, t);
    const mx = MANO[0] * e, my = MANO[1] * e;
    if (tajo >= 0 && tajo <= 1) {
      /* Estela del corte: media luna que se abre y se borra. */
      const r = 270 * e, a0 = -1.6, a1 = a0 + 2.5 * Math.min(1, tajo * 1.8);
      cx.fillStyle = color('tajo'); cx.globalAlpha = 1 - tajo;
      cx.beginPath();
      cx.arc(mx, my, r, a0, a1);
      cx.arc(mx - 30 * e, my + 10 * e, r * 0.72, a1, a0, true);
      cx.fill();
      cx.globalAlpha = 1;
    }
    cx.translate(mx, my); cx.rotate(giro); cx.translate(-mx, -my);
    cx.drawImage(fig.aguijon, 0, 0, fig.aguijon.width * e, fig.aguijon.height * e);
    cx.restore();
  }

  window.entradaCueva = api;
})();
