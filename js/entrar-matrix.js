/* ============================================================
   Entrada del campus: lluvia de código estilo Matrix (estética de la
   maqueta C de «Dentro del PC», sin figuras; Carles, 22/12/2026).
   Tema sin fecha: sale al azar, igual que la red neón.

   Lo llama js/entrar-aspecto.js (fondo «matrix»), igual que
   js/entrar-mar.js. Colores: variables --mtx-* de css/entrar.css.
   ============================================================ */

(function () {
  'use strict';
  const LETRAS = '01010101ｱｲｳｴｵｶｷｸｹｺｻｼｽｾｿﾀﾁﾂﾃﾄﾅﾆﾇﾈﾉ23456789<>+=*';
  const CELDA = 22;

  let color, activo = false, columnas = [], medida = '';

  let semilla = 17;
  const azar = () => (semilla = (semilla * 16807) % 2147483647) / 2147483647;
  const letra = () => LETRAS[Math.floor(azar() * LETRAS.length)];

  function preparar() {
    const css = getComputedStyle(document.documentElement);
    color = (n) => css.getPropertyValue('--mtx-' + n).trim();
  }

  /* Una gota: cabeza (fila), velocidad en filas por fotograma y estela. */
  function gota(filas, arriba) {
    const largo = 8 + Math.floor(azar() * 20);
    return {
      y: arriba ? -azar() * filas : azar() * (filas + largo),
      v: 0.08 + azar() * 0.22, largo
    };
  }

  const api = {
    dibujar(cx, w, h, quieto) {
      if (!color) preparar();
      activo = true;
      document.body.classList.add('es-tema');
      const filas = Math.ceil(h / CELDA);
      const clave = [Math.round(w), Math.round(h)].join();
      if (clave !== medida) {
        medida = clave;
        /* Dos gotas por columna para que la lluvia sea tupida. */
        columnas = [];
        for (let x = CELDA / 2; x < w; x += CELDA) columnas.push({
          x, gotas: [gota(filas), gota(filas)],
          /* La letra es de la casilla: dos gotas juntas no se pisan. */
          texto: Array.from({ length: filas + 1 }, letra)
        });
      }

      const cielo = cx.createLinearGradient(0, 0, 0, h);
      cielo.addColorStop(0, color('fondo-1')); cielo.addColorStop(1, color('fondo-2'));
      cx.fillStyle = cielo; cx.fillRect(0, 0, w, h);

      cx.font = '600 18px monospace';
      cx.textAlign = 'center';
      const lluvia = color('letra'), cabeza = color('cabeza');
      columnas.forEach((c) => {
        if (!quieto && azar() < 0.15) c.texto[Math.floor(azar() * c.texto.length)] = letra();
        c.gotas.forEach((g, n) => {
          if (!quieto) {
            g.y += g.v;
            if (g.y - g.largo > filas) c.gotas[n] = gota(filas, true);
          }
          const y0 = Math.floor(g.y);
          cx.fillStyle = lluvia;
          for (let i = 1; i < g.largo; i++) {
            const fila = y0 - i;
            if (fila < 0 || fila > filas) continue;
            cx.globalAlpha = 0.75 * (1 - i / g.largo);
            cx.fillText(c.texto[fila], c.x, fila * CELDA);
          }
          if (y0 >= 0 && y0 <= filas) {
            cx.globalAlpha = 1;
            cx.fillStyle = cabeza; cx.shadowColor = lluvia; cx.shadowBlur = 10;
            cx.fillText(c.texto[y0], c.x, y0 * CELDA);
            cx.shadowBlur = 0;
          }
        });
      });
      cx.globalAlpha = 1;
    },
    apagar() {
      if (!activo) return;
      activo = false;
      medida = '';
      document.body.classList.remove('es-tema');
    }
  };
  window.entradaMatrix = api;
})();
