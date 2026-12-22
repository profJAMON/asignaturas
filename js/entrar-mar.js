/* ============================================================
   Entrada del campus: fondo marino con barco hundido (maqueta C,
   elegida por Carles el 22/12/2026). Tema sin fecha: se turna por
   semanas con la red neón. Suben burbujas, nadan los peces y el
   tiburón, se mecen las algas y por el cable submarino viajan datos.

   Lo llama js/entrar-aspecto.js (fondo «mar»), igual que
   js/entrar-navidad.js. Colores: variables --mar-* de css/entrar.css.
   ============================================================ */

(function () {
  'use strict';
  const q = (s) => document.querySelector(s);
  const lienzo = () => document.createElement('canvas');

  let frente, fx, color, ultimo = null, tiempo = 0;
  const fig = {};

  let semilla = 23;
  const azar = () => (semilla = (semilla * 16807) % 2147483647) / 2147483647;
  const burbujas = Array.from({ length: 70 }, () => {
    const r = 2 + azar() * azar() * 13;
    return { x: azar(), y: azar(), r, v: 0.0005 + r * 0.00009, f: azar() * 6 };
  });
  const peces = Array.from({ length: 14 }, (_, i) => ({
    x: azar(), y: 0.07 + azar() * 0.5, t: 9 + azar() * 15, d: i % 3 ? 1 : -1,
    v: 0.0004 + azar() * 0.0008, f: azar() * 6, c: 1 + i % 4
  }));
  const algas = Array.from({ length: 12 }, (_, i) => ({
    x: i % 2 ? azar() * 0.24 : 0.76 + azar() * 0.24, alto: 90 + azar() * 200
  }));

  function preparar() {
    const css = getComputedStyle(document.documentElement);
    color = (n) => css.getPropertyValue('--mar-' + n).trim();
    ['buzo', 'tiburon', 'cofre', 'coral'].forEach((n) => {
      const img = new Image();
      img.onload = () => { fig[n] = img; if (ultimo) api.dibujar(...ultimo); };
      img.src = `img/especial/entrada-${n}.webp`;
    });
    frente = lienzo();
    frente.className = 'pas__tema';
    frente.setAttribute('aria-hidden', 'true');
    document.body.appendChild(frente);
    fx = frente.getContext('2d');
  }

  function figura(c, nombre, cx, base, alto, giro = 0) {
    const i = fig[nombre];
    if (!i) return;
    const ancho = alto * i.width / i.height;
    c.save(); c.translate(cx, base - alto / 2); c.rotate(giro);
    c.drawImage(i, -ancho / 2, -alto / 2, ancho, alto);
    c.restore();
  }

  /* Agua, rayos de luz, barco, peces, algas, arena y cable. */
  function fondo(c, w, h, f, t) {
    const agua = c.createLinearGradient(0, 0, 0, h);
    agua.addColorStop(0, color('agua-1')); agua.addColorStop(0.6, color('agua-2')); agua.addColorStop(1, color('agua-3'));
    c.fillStyle = agua; c.fillRect(0, 0, w, h);

    const luz = c.createLinearGradient(0, 0, 0, h * 0.85);
    luz.addColorStop(0, color('rayo')); luz.addColorStop(1, color('rayo-fin'));
    c.fillStyle = luz;
    for (let i = 0; i < 7; i++) {
      const x = w * (i + 0.6) / 7 + Math.sin(t * 0.008 + i * 2) * 40, a = 40 + (i * 37) % 60;
      c.beginPath(); c.moveTo(x, 0); c.lineTo(x + a, 0); c.lineTo(x - 130, h * 0.85); c.lineTo(x - 260 - a, h * 0.85); c.fill();
    }

    c.fillStyle = color('barco');
    c.beginPath(); c.moveTo(0, h - 150); c.lineTo(40, h - 260); c.lineTo(330, h - 300); c.lineTo(470, h - 90); c.lineTo(0, h - 60); c.fill();
    c.strokeStyle = color('barco'); c.lineWidth = 12; c.beginPath();
    c.moveTo(170, h - 270); c.lineTo(120, h - 610); c.moveTo(70, h - 500); c.lineTo(210, h - 530);
    c.moveTo(300, h - 290); c.lineTo(330, h - 500); c.stroke();

    peces.forEach((p) => {
      const x = (((p.x + p.d * p.v * t) % 1.1) + 1.1) % 1.1 * w - 0.05 * w;
      const y = p.y * h + Math.sin(t * 0.03 + p.f) * 7, cola = Math.sin(t * 0.25 + p.f) * p.t * 0.2;
      c.fillStyle = color('pez-' + p.c);
      c.beginPath(); c.ellipse(x, y, p.t, p.t * 0.55, 0, 0, 7); c.fill();
      c.beginPath(); c.moveTo(x - p.d * p.t * 0.8, y);
      c.lineTo(x - p.d * p.t * 1.6, y - p.t * 0.6 + cola); c.lineTo(x - p.d * p.t * 1.6, y + p.t * 0.6 + cola); c.fill();
    });

    /* El tiburón cruza por detrás de la máquina. */
    const tx = (((t * 0.0006 + 0.86) % 1.4) - 0.2) * w;
    figura(c, 'tiburon', tx, h * 0.5 + Math.sin(t * 0.015) * 18, 260 * f, -0.08 + Math.sin(t * 0.06) * 0.04);

    c.strokeStyle = color('alga'); c.lineCap = 'round'; c.lineWidth = 9;
    algas.forEach((a, i) => {
      c.beginPath();
      for (let y = 0; y < a.alto; y += 6) c.lineTo(a.x * w + Math.sin(y / 34 + i + t * 0.025) * 16 * (y / a.alto + 0.2), h - 50 - y);
      c.stroke();
    });

    c.fillStyle = color('arena'); c.beginPath(); c.moveTo(0, h);
    for (let x = 0; x <= w + 4; x += 4) c.lineTo(x, h - 90 + Math.sin(x / 190) * 18 + Math.sin(x / 61) * 7);
    c.lineTo(w, h); c.fill();

    const cable = (x) => h - 60 + Math.sin(x / 230) * 22;
    [['cable-borde', 20], ['cable', 14]].forEach(([n, g]) => {
      c.strokeStyle = color(n); c.lineWidth = g; c.beginPath();
      for (let x = -20; x <= w + 20; x += 8) c.lineTo(x, cable(x));
      c.stroke();
    });
    c.fillStyle = color('dato'); c.shadowColor = color('dato'); c.shadowBlur = 18;
    for (let n = 0; n < Math.ceil(w / 260); n++) {
      const x = (n * 260 + t * 2.4) % (Math.ceil(w / 260) * 260);
      c.fillRect(x, cable(x) - 4, 26, 8);
    }
    c.shadowBlur = 0;
  }

  const api = {
    dibujar(cx, w, h, quieto) {
      if (!frente) preparar();
      ultimo = [cx, w, h, quieto];
      frente.hidden = false;
      document.body.classList.add('es-tema');
      const dpr = window.devicePixelRatio || 1;
      const W = Math.round(w), H = Math.round(h);
      if (frente.width !== Math.round(W * dpr) || frente.height !== Math.round(H * dpr)) {
        frente.width = Math.round(W * dpr); frente.height = Math.round(H * dpr);
      }
      const M = q('.rec__mueble').getBoundingClientRect();
      const pantalla = q('.rec__pantalla').getBoundingClientRect();
      const f = M.width / 980, t = quieto ? 0 : tiempo;

      fondo(cx, w, h, f, t);

      fx.setTransform(dpr, 0, 0, dpr, 0, 0);
      fx.clearRect(0, 0, W, H);
      figura(fx, 'coral', M.left - 190 * f, H, 170 * f);
      figura(fx, 'cofre', M.left - 30 * f, H - 4, 220 * f);
      figura(fx, 'buzo', M.right + 40 * f, H - 10 - 9 * (1 + Math.sin(t * 0.025)), 300 * f, 0.02 * Math.sin(t * 0.018));

      /* Destellos del tesoro. */
      fx.strokeStyle = color('oro'); fx.lineWidth = 2;
      [[-70, 150, 0], [15, 100, 2], [-25, 185, 4]].forEach(([dx, dy, fase]) => {
        const r = 9 * f * Math.max(0, Math.sin(t * 0.06 + fase)), x = M.left + dx * f, y = H - dy * f;
        fx.beginPath(); fx.moveTo(x - r, y); fx.lineTo(x + r, y); fx.moveTo(x, y - r); fx.lineTo(x, y + r); fx.stroke();
      });

      burbujas.forEach((b) => {
        if (!quieto) {
          b.y -= b.v;
          if (b.y < -0.03) b.y = 1.03;
        }
        const x = b.x * W + Math.sin(t * 0.03 + b.f) * 8, y = b.y * H;
        const dentro = x > pantalla.left && x < pantalla.right && y > pantalla.top && y < pantalla.bottom;
        fx.globalAlpha = dentro ? 0.25 : 1;
        fx.strokeStyle = color('burbuja'); fx.lineWidth = 1.6;
        fx.beginPath(); fx.arc(x, y, b.r, 0, 7); fx.stroke();
        fx.fillStyle = color('brillo');
        fx.beginPath(); fx.arc(x - b.r * 0.35, y - b.r * 0.35, b.r * 0.22, 0, 7); fx.fill();
      });
      fx.globalAlpha = 1;
      tiempo++;
    },
    apagar() {
      if (!ultimo) return;
      ultimo = null;
      if (frente) frente.hidden = true;
      document.body.classList.remove('es-tema');
    }
  };
  window.entradaMar = api;
})();
