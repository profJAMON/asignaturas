/* ============================================================
   Entrada del campus: mansión, estética Resident Evil. Tema sin
   fecha. Mansión, zombi y máquina de escribir: imágenes de Carles
   (23/12/2026); la sangre, apagada. El zombi avanza despacio de
   lado a lado por detrás de la máquina, sin sustos. La máquina de
   escribir «guarda la partida» de vez en cuando.

   Lo llama js/entrar-aspecto.js (fondo «mansion»).
   Colores: variables --man-* de css/entrar.css.
   ============================================================ */

(function () {
  'use strict';
  /* Fondo de 1344 × 756. */
  const LAMPARAS = [[172, 232, 66, 'calida', 0], [988, 190, 80, 'fria', 1], [1095, 256, 56, 'roja', 2], [1150, 62, 70, 'fria', 3]];
  const VENTANAS = [[339, 214, 68, 204], [1198, 270, 56, 116]];
  const MAQUINA = [214, 478, 150];   /* x, base y ancho */

  let color, activo = false, ultimo = null, tiempo = 0;
  const fig = {};

  function preparar() {
    const css = getComputedStyle(document.documentElement);
    color = (n) => css.getPropertyValue('--man-' + n).trim();
    ['fondo', 'zombi', 'maquina'].forEach((n) => {
      const img = new Image();
      img.onload = () => { fig[n] = img; if (ultimo) api.dibujar(...ultimo); };
      img.src = `img/especial/entrada-mansion-${n}.webp`;
    });
    if (document.fonts) document.fonts.load("12px 'Press Start 2P'").then(() => { if (ultimo) api.dibujar(...ultimo); });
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
      const luz = (x, y, r, tono, fuerza) => {
        const g = cx.createRadialGradient(x, y, 0, x, y, r);
        g.addColorStop(0, color(tono)); g.addColorStop(1, color(tono + '-fin'));
        cx.globalAlpha = Math.max(0, Math.min(1, fuerza)); cx.fillStyle = g; cx.fillRect(x - r, y - r, 2 * r, 2 * r);
        cx.globalAlpha = 1;
      };

      /* Relámpago suave y poco frecuente en las ventanas. */
      const n = t % 420, rayo = quieto ? 0 : n < 12 ? 1 - n / 12 : n > 24 && n < 44 ? 0.7 * (1 - (n - 24) / 20) : 0;
      cx.save(); cx.globalCompositeOperation = 'lighter';
      VENTANAS.forEach(([x, y, an, al]) => {
        if (rayo) luz(X(x + an / 2), Y(y + al / 2), al * k, 'rayo', rayo);
      });
      /* Lluvia tras los cristales. */
      cx.strokeStyle = color('lluvia'); cx.lineWidth = 1.2 * k;
      VENTANAS.forEach(([x, y, an, al]) => {
        for (let i = 0; i < 18; i++) {
          const px = x + (i * 37) % an, py = y + ((t * 5 + i * 61) % (al - 12));
          cx.beginPath(); cx.moveTo(X(px), Y(py)); cx.lineTo(X(px - 3), Y(py + 11)); cx.stroke();
        }
      });
      /* Lámparas que fallan. */
      LAMPARAS.forEach(([x, y, r, tono, i]) => {
        const falla = !quieto && (t + i * 131) % 260 < 26 && Math.floor((t + i) / 4) % 2;
        luz(X(x), Y(y), r * k, tono, falla ? 0.1 : 0.75 + 0.15 * Math.sin(t * 0.09 + i * 2));
      });
      cx.restore();

      /* Péndulo, dentro de la caja del reloj. */
      cx.save();
      cx.translate(X(75), Y(372)); cx.rotate(quieto ? 0.08 : Math.sin(t * 0.052) * 0.13);
      cx.strokeStyle = color('laton-oscuro'); cx.lineWidth = 2.5 * k;
      cx.beginPath(); cx.moveTo(0, 0); cx.lineTo(0, 100 * k); cx.stroke();
      cx.fillStyle = color('laton'); cx.beginPath(); cx.arc(0, 108 * k, 10 * k, 0, 7); cx.fill(); cx.stroke();
      cx.restore();

      /* La máquina de escribir guarda la partida: tiembla y suelta polvo. */
      const q = fig.maquina;
      if (q) {
        const m = t % 480, guarda = !quieto && m > 300 && m < 420;
        const salto = guarda && m < 390 && m % 9 < 3 ? -2.5 * k : 0;
        const an = MAQUINA[2] * k, al = an * q.height / q.width, x = X(MAQUINA[0]), y = Y(MAQUINA[1]) - al;
        cx.fillStyle = color('sombra');
        cx.beginPath(); cx.ellipse(x + an * 0.5, y + al * 0.95, an * 0.45, al * 0.07, 0, 0, 7); cx.fill();
        cx.drawImage(q, x, y + salto, an, al);
        cx.save(); cx.globalCompositeOperation = 'lighter';
        luz(x + an * 0.6, y + al * 0.16, an * 0.42, 'papel', 0.45 + (guarda ? 0.45 * Math.abs(Math.sin(t * 0.12)) : 0.15 * Math.sin(t * 0.04)));
        if (guarda) {
          for (let i = 0; i < 10; i++) {
            const u = ((t * 0.02 + i / 10) % 1);
            luz(x + an * (0.25 + (i * 0.618 % 1) * 0.65), y + al * 0.35 - u * 60 * k, 4 * k, 'papel', 1 - u);
          }
        }
        cx.restore();
        if (guarda) {
          cx.font = `${Math.max(9, Math.round(10 * k))}px 'Press Start 2P', monospace`;
          cx.textAlign = 'center'; cx.fillStyle = color('texto');
          cx.fillText('GUARDANDO' + '.'.repeat(1 + Math.floor(t / 14) % 3), x + an / 2, y - 12 * k);
        }
      }

      /* El zombi cruza arrastrando los pies; entra por la izquierda y
         pasa por detrás de la máquina hasta el pasillo. */
      const z = fig.zombi;
      if (z) {
        const al = 400 * k, an = al * z.width / z.height;
        const x = quieto ? X(190) : X(-200 + ((t * 0.7 + 330) % 1750));
        const paso = Math.sin(t * 0.075);
        const sube = Math.abs(paso) * 6 * k, suelo = Y(716);
        cx.fillStyle = color('sombra');
        cx.beginPath(); cx.ellipse(x, suelo - 6 * k, an * 0.3, 10 * k, 0, 0, 7); cx.fill();
        cx.save();
        cx.translate(x, suelo - sube); cx.rotate(quieto ? 0 : paso * 0.035 + 0.02);
        cx.drawImage(z, -an * 0.45, -al, an, al);
        cx.restore();
      }

      /* Niebla por el suelo y polvo en el aire. */
      for (let i = 0; i < 6; i++) {
        const x = ((i * 280 + t * (0.25 + i * 0.05)) % 1700) - 180;
        cx.save(); cx.translate(X(x), Y(712 + (i % 3) * 20)); cx.scale(3.4, 1);
        luz(0, 0, 52 * k, 'niebla', 1);
        cx.restore();
      }
      for (let i = 0; i < 40; i++) {
        const x = (i * 211) % 1344 + Math.sin(t * 0.008 + i) * 40, y = (i * 137 + t * 0.15) % 700;
        cx.fillStyle = color('polvo');
        cx.fillRect(X(x), Y(y), 2 * k, 2 * k);
      }
      if (!quieto) tiempo++;
    },
    apagar() {
      if (!activo) return;
      activo = false;
      ultimo = null;
      document.body.classList.remove('es-tema');
    }
  };
  window.entradaMansion = api;
})();
