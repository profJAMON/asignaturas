/* ============================================================
   Entrada del campus: juego de plataformas. Tema sin fecha.
   Fondo y seta: imágenes de Carles (23/12/2026). La seta anda por
   el suelo, de los bloques «?» saltan monedas y el personaje corre
   y salta las tuberías, pasando por detrás de la máquina.

   Lo llama js/entrar-aspecto.js (fondo «castillo», el nombre se
   mantiene para no romper lo que haya guardado el panel).
   Colores: variables --cas-* de css/entrar.css.
   ============================================================ */

(function () {
  'use strict';
  const Q = 5;          /* píxel del personaje */
  /* Medidas sobre el fondo, de 1344 × 756. */
  const SUELO = 699;
  const TUBOS = [293, 1131];
  const BLOQUES = [[147, 411], [189, 455], [231, 498], [273, 543], [1095, 543], [1137, 498]];

  /* El personaje, a partir de las dos imágenes de Carles: de pie y saltando. */
  const DE_PIE = ['...RRRRR....', '..RRRRRRRR..', '..MMMSSKS...', '.MSMSSSKSS..', '.MSMMSSSSSS.', '.MMSSSSMMM..', '..RRBRRM....', '.RRRBRRMRR..', 'RRRRBBBMRRR.', 'SSRBYBBSMSS.', 'SSSBBBBBSSS.', 'SSBBBBBBBSS.', '..BBB..BB...', '.MMM....MM..', 'MMMM....MMM.'];
  const SALTANDO = ['.............SSS', '......RRRRR..SSS', '.....RRRRRRRRRSS', '.....MMMSSMS.MMM', '....MSMSSSMSSSMM', '....MSMMSSSMSSSM', '....MMSSSSMMMMM.', '......SSSSSSSM..', '..RRRRRBRRRBR...', '.RRRRRRRBRRRB..M', 'SSRRRRRRBBBBB..M', 'SSS..BRBBBYBYBMM', '.S.M.BBBBBBBBBMM', '..MMMBBBBBBBBBMM', '.MMMBBBBBBB.....', '.M..BBBB........'];

  let color, ph, activo = false, tiempo = 0, puntos = 0, moneda = null;
  const fig = {};

  function preparar() {
    const css = getComputedStyle(document.documentElement);
    color = (n) => css.getPropertyValue('--cas-' + n).trim();
    ph = { R: color('rojo'), B: color('azul'), S: color('piel'), M: color('marron'), K: color('borde'), Y: color('moneda') };
    ['fondo', 'seta'].forEach((n) => {
      const img = new Image();
      img.onload = () => { fig[n] = img; if (ultimo) api.dibujar(...ultimo); };
      img.src = `img/especial/entrada-plataformas-${n}.webp`;
    });
  }

  function sprite(c, filas, pal, x, y, p, espejo) {
    filas.forEach((f, j) => {
      for (let i = 0; i < f.length; i++) {
        const tono = pal[f[i]];
        if (!tono) continue;
        c.fillStyle = tono;
        c.fillRect(Math.round(x + (espejo ? f.length - 1 - i : i) * p), Math.round(y + j * p), p, p);
      }
    });
  }

  function ficha(c, x, y, r, giro) {
    const a = Math.max(0.15, Math.abs(Math.cos(giro)));
    c.beginPath(); c.ellipse(x, y, r * a, r, 0, 0, 7);
    c.fillStyle = color('moneda'); c.fill();
    c.lineWidth = 3; c.strokeStyle = color('borde'); c.stroke();
    c.fillStyle = color('destello'); c.fillRect(x - r * a * 0.18, y - r * 0.55, r * a * 0.36, r * 1.1);
  }

  let ultimo = null;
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
      const t = quieto ? 0 : tiempo, suelo = oy + SUELO * k;

      /* Monedas que saltan de los bloques «?». */
      if (!quieto && !moneda && t % 80 === 20) moneda = { b: BLOQUES[Math.floor(Math.random() * BLOQUES.length)], n: 0 };
      if (moneda) {
        const u = ++moneda.n / 50;
        ficha(cx, ox + moneda.b[0] * k, oy + (moneda.b[1] - 34) * k - Math.sin(u * Math.PI) * 70 * k, 13 * k, moneda.n * 0.3);
        if (u >= 1) { moneda = null; puntos++; }
      }

      /* La seta anda hacia la izquierda, por detrás de la máquina. */
      const s = fig.seta;
      if (s) {
        const lado = 62 * k, x = quieto ? w * 0.86 : w - ((t * 1.3) % (w + 2 * lado));
        const bote = quieto ? 0 : Math.abs(Math.sin(t * 0.16)) * 4;
        cx.drawImage(s, x, suelo - lado * s.height / s.width - bote, lado, lado * s.height / s.width);
      }

      /* El personaje corre hacia la derecha y salta al llegar a una tubería. */
      const q = Math.max(1, Math.round(Q * k));
      const x = quieto ? w * 0.12 : ((t * 2.6) % (w + 320 * k)) - 160 * k;
      let salto = 0;
      TUBOS.forEach((p) => {
        const d = (x - (ox + p * k)) / (150 * k);
        if (Math.abs(d) < 1) salto = Math.max(salto, (1 - d * d) * 150 * k);
      });
      const pose = salto ? SALTANDO : DE_PIE;
      const bote = salto || quieto ? 0 : (Math.floor(t / 8) % 2) * q;
      sprite(cx, pose, ph, x - pose[0].length * q / 2, suelo - pose.length * q - salto - bote, q);

      /* Marcador de monedas. */
      ficha(cx, w - 150, 56, 12, 0);
      cx.font = "16px 'Press Start 2P', monospace"; cx.textAlign = 'left';
      cx.fillStyle = color('borde'); cx.fillText('x ' + String(puntos).padStart(2, '0'), w - 126, 67);
      cx.fillStyle = color('destello'); cx.fillText('x ' + String(puntos).padStart(2, '0'), w - 128, 65);
      tiempo++;
    },
    apagar() {
      if (!activo) return;
      activo = false;
      ultimo = null;
      document.body.classList.remove('es-tema');
    }
  };
  window.entradaCastillo = api;
})();
