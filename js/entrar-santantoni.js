/* ============================================================
   Entrada del campus por Sant Antoni y Sant Sebastià (22/12/2026,
   Carles): la forma de la maqueta B (torrada en la plaza, con
   banderines) con un demonio rojo asomando por detrás de la
   máquina. El fuego crepita, sale humo y caen chispas.

   Lo llama js/entrar-aspecto.js (fondo «santantoni»), igual que
   js/entrar-navidad.js. Colores: variables --sa-* de css/entrar.css.
   ============================================================ */

(function () {
  'use strict';
  const q = (s) => document.querySelector(s);
  const lienzo = () => document.createElement('canvas');

  let frente, fx, fondo, color, ultimo = null, huella = '', tiempo = 0;
  const fig = {};

  let semilla = 17;
  const azar = () => (semilla = (semilla * 16807) % 2147483647) / 2147483647;
  const chispas = Array.from({ length: 110 }, (_, i) => ({
    x: azar(), y: azar(), v: 0.0007 + azar() * 0.0016, f: azar() * 6, r: 1.4 + azar() * 1.8, c: 1 + i % 3
  }));

  function preparar() {
    const css = getComputedStyle(document.documentElement);
    color = (n) => css.getPropertyValue('--sa-' + n).trim();
    ['dimoni', 'hoguera', 'parrilla', 'sobrassada', 'ximbomba'].forEach((n) => {
      const img = new Image();
      img.onload = () => { fig[n] = img; if (ultimo) api.dibujar(...ultimo); };
      img.src = `img/especial/entrada-${n}.webp`;
    });
    frente = lienzo();
    frente.className = 'pas__tema';
    frente.setAttribute('aria-hidden', 'true');
    document.body.appendChild(frente);
    fx = frente.getContext('2d');
    fondo = lienzo();
  }

  /* Cielo, pueblo con campanario, suelo y banderines: se pinta una vez. */
  function pintarFondo(w, h) {
    fondo.width = w; fondo.height = h;
    const c = fondo.getContext('2d');
    const cielo = c.createLinearGradient(0, 0, 0, h);
    cielo.addColorStop(0, color('cielo-1')); cielo.addColorStop(0.7, color('cielo-2')); cielo.addColorStop(1, color('cielo-3'));
    c.fillStyle = cielo; c.fillRect(0, 0, w, h);
    let s = 9; const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
    c.fillStyle = color('estrella');
    for (let n = 0; n < 90; n++) { c.beginPath(); c.arc(r() * w, r() * h * 0.55, r() * 1.3, 0, 7); c.fill(); }
    const base = h - 150;
    c.fillStyle = color('pueblo');
    for (let x = -20; x < w;) {
      const ancho = 60 + r() * 80, alto = 40 + r() * 90;
      c.fillRect(x, base - alto, ancho + 6, alto);
      c.beginPath(); c.moveTo(x - 4, base - alto); c.lineTo(x + ancho / 2, base - alto - 26); c.lineTo(x + ancho + 4, base - alto); c.fill();
      x += ancho;
    }
    c.fillRect(w * 0.17, base - 280, 66, 280);
    c.beginPath(); c.moveTo(w * 0.17 - 8, base - 280); c.lineTo(w * 0.17 + 33, base - 350); c.lineTo(w * 0.17 + 74, base - 280); c.fill();
    c.fillStyle = color('ventana');
    for (let n = 0; n < 46; n++) c.fillRect(r() * w, base - 20 - r() * 60, 9, 13);
    c.fillStyle = color('suelo'); c.fillRect(0, base, w, h - base);
    const y = (x) => 30 + 60 * Math.abs(Math.sin(x / w * Math.PI * 4));
    c.strokeStyle = color('cuerda'); c.lineWidth = 2; c.beginPath();
    for (let x = 0; x <= w; x += 8) c.lineTo(x, y(x));
    c.stroke();
    for (let x = 10, i = 0; x < w; x += 42, i++) {
      c.fillStyle = color('fiesta-' + (i % 5 + 1));
      c.beginPath(); c.moveTo(x, y(x)); c.lineTo(x + 32, y(x + 32)); c.lineTo(x + 16, y(x + 16) + 34); c.fill();
    }
  }

  function figura(c, nombre, cx, base, alto, giro = 0, estira = 1) {
    const i = fig[nombre];
    if (!i) return;
    const ancho = alto * i.width / i.height;
    c.save(); c.translate(cx, base); c.scale(2 - estira, estira); c.translate(0, -alto / 2); c.rotate(giro);
    c.drawImage(i, -ancho / 2, -alto / 2, ancho, alto);
    c.restore();
  }

  /* La hoguera crepita: los troncos quietos; las llamas, en tiras que
     ondean (más cuanto más arriba) y cambian de altura. */
  function hoguera(c, cx, base, alto, t) {
    const i = fig.hoguera;
    if (!i) return;
    const ancho = alto * i.width / i.height, x = cx - ancho / 2, y = base - alto;
    const corte = 0.68, tiras = 90, paso = corte / tiras;
    const estira = 1 + 0.07 * Math.sin(t * 0.31) + 0.05 * Math.sin(t * 0.77) + 0.03 * Math.sin(t * 1.9);
    const pie = y + alto * corte;
    for (let n = 0; n < tiras; n++) {
      const a = n * paso, arriba = 1 - a / corte;          /* 1 en la punta, 0 junto a los troncos */
      const dx = (Math.sin(t * 0.22 + n * 0.17) + 0.5 * Math.sin(t * 0.53 + n * 0.42)) * ancho * 0.045 * arriba;
      c.drawImage(i, 0, a * i.height, i.width, paso * i.height + 1,
        x + dx, pie - (corte - a) * alto * estira, ancho, paso * alto * estira + 1);
    }
    c.drawImage(i, 0, corte * i.height, i.width, (1 - corte) * i.height, x, pie, ancho, (1 - corte) * alto);
    /* brillo que parpadea */
    c.save(); c.globalCompositeOperation = 'lighter';
    c.globalAlpha = Math.max(0, 0.12 + 0.1 * Math.sin(t * 0.43) + 0.08 * Math.sin(t * 1.3));
    resplandor(c, cx, pie - alto * 0.12, ancho * 0.55);
    c.restore();
  }

  /* Chasquidos: chispas que saltan del fuego y caen. */
  const saltos = [];
  function chasquidos(c, cx, y, f) {
    if (Math.random() < 0.06) {
      for (let n = 3 + Math.random() * 9; n > 0; n--) {
        saltos.push({ x: cx + (Math.random() - 0.5) * 60 * f, y, vx: (Math.random() - 0.5) * 4 * f, vy: -(2 + Math.random() * 5) * f, vida: 1 });
      }
    }
    for (let n = saltos.length - 1; n >= 0; n--) {
      const p = saltos[n];
      p.x += p.vx; p.y += p.vy; p.vy += 0.13 * f; p.vida -= 0.014;
      if (p.vida <= 0) { saltos.splice(n, 1); continue; }
      c.globalAlpha = p.vida; c.strokeStyle = color(p.vida > 0.6 ? 'chispa-1' : 'chispa-2'); c.lineWidth = 2.5;
      c.beginPath(); c.moveTo(p.x, p.y); c.lineTo(p.x - p.vx * 2, p.y - p.vy * 2); c.stroke();
    }
    c.globalAlpha = 1;
  }

  function resplandor(c, x, y, r) {
    const g = c.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, color('resplandor')); g.addColorStop(1, color('resplandor-fin'));
    c.fillStyle = g; c.fillRect(x - r, y - r, r * 2, r * 2);
  }

  const api = {
    dibujar(cx, w, h, quieto) {
      if (!frente) preparar();
      ultimo = [cx, w, h, quieto];
      frente.hidden = false;
      document.body.classList.add('es-tema');
      const dpr = window.devicePixelRatio || 1;
      const W = Math.round(w), H = Math.round(h);
      const nueva = W + 'x' + H;
      if (nueva !== huella) {
        huella = nueva;
        frente.width = Math.round(W * dpr); frente.height = Math.round(H * dpr);
        pintarFondo(W, H);
      }
      const M = q('.rec__mueble').getBoundingClientRect();
      const pantalla = q('.rec__pantalla').getBoundingClientRect();
      const f = M.width / 980, t = quieto ? 0 : tiempo;
      const llama = 1 + 0.035 * Math.sin(t * 0.23) + 0.025 * Math.sin(t * 0.51);

      /* Detrás de la máquina: el fondo y el demonio, que asoma y se mece. */
      cx.drawImage(fondo, 0, 0, w, h);
      resplandor(cx, M.left - 20 * f, H - 90, 320 * f * llama);
      resplandor(cx, M.right + 40 * f, H - 140, 360 * f * llama);
      const vaiven = Math.sin(t * 0.018);
      figura(cx, 'dimoni', M.left + (838 + 22 * vaiven) * f, M.top + (575 + 6 * vaiven) * f, 500 * f, 0.16 + 0.03 * vaiven);

      /* Delante: humo, torrada, hoguera y chispas. */
      fx.setTransform(dpr, 0, 0, dpr, 0, 0);
      fx.clearRect(0, 0, W, H);
      fx.fillStyle = color('humo');
      fx.filter = 'blur(14px)';
      for (let i = 0; i < 9; i++) {
        const sube = (i + (t * 0.012) % 1);
        fx.globalAlpha = Math.max(0, 0.3 - sube * 0.033);
        fx.beginPath();
        fx.arc(M.left - 30 * f + Math.sin(sube * 1.3) * 26 * f, H - (260 + sube * 34) * f, (22 + sube * 4) * f, 0, 7);
        fx.fill();
      }
      fx.filter = 'none';
      fx.globalAlpha = 1;
      figura(fx, 'parrilla', M.left - 30 * f, H - 14, 250 * f);
      figura(fx, 'sobrassada', M.left + 190 * f, H - 4, 120 * f);
      hoguera(fx, M.right + 60 * f, H - 30, 330 * f, t);
      if (!quieto) chasquidos(fx, M.right + 60 * f, H - 200 * f, f);
      figura(fx, 'ximbomba', M.right - 90 * f, H - 6, 160 * f);

      chispas.forEach((c) => {
        if (!quieto) {
          c.y += c.v; c.x += Math.sin(tiempo * 0.02 + c.f) * 0.0006;
          if (c.y > 1) c.y = 0;
        }
        const x = c.x * W, y = c.y * H;
        const dentro = x > pantalla.left && x < pantalla.right && y > pantalla.top && y < pantalla.bottom;
        fx.globalAlpha = dentro ? 0.2 : (1 - 0.5 * c.y) * (0.7 + 0.3 * Math.sin(tiempo * 0.3 + c.f * 9));
        fx.fillStyle = color('chispa-' + c.c);
        fx.beginPath(); fx.ellipse(x, y, c.r, c.r * 1.8, 0.4, 0, 7); fx.fill();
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
  window.entradaSantAntoni = api;
})();
