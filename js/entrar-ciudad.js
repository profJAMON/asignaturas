/* ============================================================
   Entrada del campus: persecución al atardecer, estilo GTA. Tema
   sin fecha. Fondo y vehículos: imágenes de Carles (23/12/2026);
   al fondo se le quitaron los vehículos pintados y la franja oscura
   para que no salgan repetidos. El deportivo rojo huye, dos coches
   de policía le siguen y el helicóptero los busca con su foco.

   Lo llama js/entrar-aspecto.js (fondo «ciudad»).
   Colores: variables --ciu-* de css/entrar.css.
   ============================================================ */

(function () {
  'use strict';
  /* Fondo de 1344 × 756; punto de fuga de la carretera. */
  const VX = 672, VY = 392;
  /* Medidas en píxeles de cada vehículo: luces azul y roja, y faros. */
  const COCHES = {
    deportivo: { faros: [[26, 117], [186, 124]], fuego: [472, 160], ancho: 1.7 },
    policia1: { azul: [276, 9], rojo: [334, 9], faros: [[20, 112], [115, 116]], ancho: 1.55 },
    policia2: { azul: [231, 9], rojo: [300, 9], faros: [[163, 112]], ancho: 1.4 }
  };
  const FOCO = [122, 178], ROTOR = [152, 12];   /* helicóptero, 425 × 229 */
  const ROTULOS = [[55, 348], [145, 355], [212, 356], [1004, 330], [1172, 296], [1170, 355]];

  let color, activo = false, ultimo = null, tiempo = 0;
  let coches = [], lado = -1, espera = 0;
  const fig = {};

  function preparar() {
    const css = getComputedStyle(document.documentElement);
    color = (n) => css.getPropertyValue('--ciu-' + n).trim();
    ['fondo', 'helicoptero', ...Object.keys(COCHES)].forEach((n) => {
      const img = new Image();
      img.onload = () => { fig[n] = img; if (ultimo) api.dibujar(...ultimo); };
      img.src = `img/especial/ciudad-${n}.webp`;
    });
  }

  /* Una persecución: el rojo delante y la policía detrás, por el mismo lado.
     z es lo que ha bajado desde el horizonte: cuanto más, más cerca. */
  function persecucion(z) {
    lado = -lado;
    coches.push({ que: 'deportivo', lado, z, carril: 1.95 },
      { que: 'policia1', lado, z: z * 0.6, carril: 2.3 },
      { que: 'policia2', lado, z: z * 0.37, carril: 1.75 });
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

      cx.save(); cx.globalCompositeOperation = 'lighter';
      luz(X(165), Y(176), 44 * k, 'farol', 0.8 + 0.2 * Math.sin(t * 0.2));
      ROTULOS.forEach(([x, y], i) => luz(X(x), Y(y), 36 * k, 'neon', (t + i * 41) % 170 < 9 ? 0 : 0.5 + 0.3 * Math.sin(t * 0.05 + i)));
      cx.restore();

      /* Rayas de velocidad sobre el asfalto. */
      cx.strokeStyle = color('raya'); cx.lineCap = 'round';
      for (let i = 0; i < 16; i++) {
        const a = 0.45 + (i * 0.618 % 1) * 2.25, u = ((t * 0.018 + i * 0.137) % 1), r = 60 + u * u * 620;
        cx.globalAlpha = quieto ? 0 : u * 0.7; cx.lineWidth = (1 + u * 3) * k;
        cx.beginPath(); cx.moveTo(X(VX + Math.cos(a) * r), Y(VY + Math.sin(a) * r));
        cx.lineTo(X(VX + Math.cos(a) * r * 1.12), Y(VY + Math.sin(a) * r * 1.12)); cx.stroke();
      }
      cx.globalAlpha = 1;

      if (!Object.keys(COCHES).every((n) => fig[n]) || !fig.helicoptero) return;

      if (quieto) {
        coches = [{ que: 'deportivo', lado: 1, z: 205, carril: 1.95 }, { que: 'policia1', lado: -1, z: 190, carril: 2.2 },
          { que: 'policia2', lado: -1, z: 110, carril: 2.1 }];
      } else {
        if (!coches.length && !tiempo) { lado = 1; persecucion(230); espera = 150; }
        coches.forEach((c) => { c.z *= 1.011; });
        coches = coches.filter((c) => c.z < 430);
        if (--espera <= 0) { persecucion(70); espera = 205; }
      }
      /* De lejos a cerca. */
      coches.slice().sort((a, b) => a.z - b.z).forEach((c) => coche(cx, c, k, X, Y, luz, t));
      helicoptero(cx, k, X, Y, luz, t, quieto);
      if (!quieto) tiempo++;
    },
    apagar() {
      if (!activo) return;
      activo = false;
      ultimo = null;
      coches = [];
      tiempo = 0;
      document.body.classList.remove('es-tema');
    }
  };

  function coche(cx, c, k, X, Y, luz, t) {
    const d = COCHES[c.que], img = fig[c.que];
    const e = c.z * d.ancho / img.width * k;      /* escala en pantalla */
    const bote = Math.sin(t * 0.6 + c.carril * 9) * c.z * 0.006;
    const x = X(VX + c.lado * c.carril * c.z), y = Y(VY + c.z + bote);
    const an = img.width * e, al = img.height * e;
    if (x < -an || x > cx.canvas.clientWidth + an) return;
    cx.save();
    cx.translate(x, y);
    cx.fillStyle = color('sombra');
    cx.beginPath(); cx.ellipse(0, -al * 0.06, an * 0.46, al * 0.11, 0, 0, 7); cx.fill();
    cx.scale(-c.lado, 1);                          /* por la derecha, en espejo */
    cx.translate(-an / 2, -al);
    cx.globalAlpha = Math.min(1, c.z / 90);
    /* Humo de las ruedas. */
    for (let i = 0; i < 5; i++) {
      const u = ((t * 0.04 + i / 5) % 1);
      luz(an * (0.86 + u * 0.35), al * (0.86 - u * 0.25), an * (0.06 + u * 0.14), 'humo', 1 - u);
    }
    cx.drawImage(img, 0, 0, an, al);
    cx.globalCompositeOperation = 'lighter';
    d.faros.forEach(([fx, fy]) => luz(fx * e, fy * e, 34 * e, 'faro', 0.9));
    if (d.fuego) luz(d.fuego[0] * e, d.fuego[1] * e, (24 + 16 * Math.abs(Math.sin(t * 0.9))) * e, 'fuego', 1);
    if (d.azul) {
      const azul = Math.floor(t / 9) % 2 === 0;
      luz(d.azul[0] * e, d.azul[1] * e, 95 * e, 'azul', azul ? 1 : 0.1);
      luz(d.rojo[0] * e, d.rojo[1] * e, 95 * e, 'rojo', azul ? 0.1 : 1);
    }
    cx.restore();
  }

  /* Vuela despacio hacia la izquierda (hacia donde mira), pasa por detrás
     de la máquina y vuelve a entrar por la derecha. */
  function helicoptero(cx, k, X, Y, luz, t, quieto) {
    const img = fig.helicoptero, an = 250 * k, e = an / img.width;
    const x = quieto ? X(90) : X(1420 - ((t * 0.9 + 1230) % 1640));
    const y = Y(112) + Math.sin(t * 0.04) * 10 * k;
    const fx = x + FOCO[0] * e, fy = y + FOCO[1] * e;
    const barre = Math.sin(t * 0.022) * 130 * k;
    const g = cx.createLinearGradient(fx, fy, fx + barre, Y(620));
    g.addColorStop(0, color('foco')); g.addColorStop(1, color('foco-fin'));
    cx.save(); cx.globalCompositeOperation = 'lighter';
    cx.fillStyle = g; cx.beginPath();
    cx.moveTo(fx - 4 * k, fy); cx.lineTo(fx + barre - 70 * k, Y(620)); cx.lineTo(fx + barre + 70 * k, Y(620)); cx.lineTo(fx + 6 * k, fy);
    cx.fill();
    luz(fx, fy, 22 * k, 'faro', 1);
    cx.restore();
    cx.drawImage(img, x, y, an, img.height * e);
    /* Aspas girando. */
    const largo = 150 * e * (0.35 + 0.65 * Math.abs(Math.cos(t * 0.55)));
    cx.fillStyle = color('aspa');
    cx.beginPath(); cx.ellipse(x + ROTOR[0] * e, y + ROTOR[1] * e, largo, 4 * k, 0, 0, 7); cx.fill();
  }

  window.entradaCiudad = api;
})();
