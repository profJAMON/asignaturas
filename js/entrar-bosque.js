/* ============================================================
   Entrada del campus: ruta por el bosque al atardecer, estilo juego
   de monstruos de bolsillo. Tema sin fecha. Fondo: imagen de Carles
   (23/12/2026). Se mueve la hierba alta, parpadean las farolas y
   vuelan luciérnagas.

   Lo llama js/entrar-aspecto.js (fondo «bosque»).
   Colores: variables --bos-* de css/entrar.css.
   ============================================================ */

(function () {
  'use strict';
  /* Medidas sobre el fondo, de 1344 × 756. */
  const FAROLAS = [[519, 294], [865, 656]];
  const HIERBA = [[134, 342, 100, 50], [182, 388, 268, 96], [1068, 536, 270, 76], [928, 588, 216, 66], [1180, 482, 160, 62]];

  let color, activo = false, ultimo = null, tiempo = 0, fondo = null;

  let semilla = 29;
  const azar = () => (semilla = (semilla * 16807) % 2147483647) / 2147483647;
  const bichitos = Array.from({ length: 46 }, () => ({ x: azar(), y: 0.45 + azar() * 0.52, f: azar() * 6.28, v: 0.6 + azar() }));

  function preparar() {
    const css = getComputedStyle(document.documentElement);
    color = (n) => css.getPropertyValue('--bos-' + n).trim();
    const img = new Image();
    img.onload = () => { fondo = img; if (ultimo) api.dibujar(...ultimo); };
    img.src = 'img/especial/entrada-bosque-fondo.webp';
  }

  function resplandor(c, x, y, r, fuerza) {
    const g = c.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, color('luz')); g.addColorStop(1, color('luz-fin'));
    c.globalAlpha = fuerza; c.fillStyle = g; c.fillRect(x - r, y - r, 2 * r, 2 * r); c.globalAlpha = 1;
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
