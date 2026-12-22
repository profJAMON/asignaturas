/* ============================================================
   Entrada del campus, tema sin fecha «caballero sombrío»
   (22/12/2026, Carles): la maqueta A, con ilustración de Canva.
   Un caballero descansa junto a una hoguera en el suelo con una
   espada clavada. Las llamas crepitan, suben brasas y hay niebla.

   Lo llama js/entrar-aspecto.js (fondo «caballero»).
   Colores: variables --cab-* de css/entrar.css.
   ============================================================ */

(function () {
  'use strict';
  const q = (s) => document.querySelector(s);
  const lienzo = () => document.createElement('canvas');

  let frente, fx, color, llamas = null, ultimo = null, huella = '', tiempo = 0;
  const fig = {};
  const brasas = [];

  function preparar() {
    const css = getComputedStyle(document.documentElement);
    color = (n) => css.getPropertyValue('--cab-' + n).trim();
    ['fondo', 'sentado', 'hoguera'].forEach((n) => {
      const img = new Image();
      img.onload = () => {
        fig[n] = img;
        if (n === 'hoguera') llamas = sacarLlamas(img);
        if (ultimo) api.dibujar(...ultimo);
      };
      img.src = `img/especial/entrada-caballero-${n}.webp`;
    });
    frente = lienzo();
    frente.className = 'pas__tema';
    frente.setAttribute('aria-hidden', 'true');
    document.body.appendChild(frente);
    fx = frente.getContext('2d');
  }

  /* Capa solo con los píxeles de fuego: es la que ondea. La espada y
     las piedras se quedan quietas. */
  function sacarLlamas(img) {
    const c = lienzo();
    c.width = img.width; c.height = img.height;
    const x = c.getContext('2d');
    x.drawImage(img, 0, 0);
    const d = x.getImageData(0, 0, c.width, c.height), p = d.data;
    for (let i = 0; i < p.length; i += 4) {
      const fuego = p[i] > 170 && p[i + 1] > 60 && p[i] - p[i + 2] > 90;
      if (!fuego) p[i + 3] = 0;
    }
    x.putImageData(d, 0, 0);
    return c;
  }

  function resplandor(c, x, y, r) {
    const g = c.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, color('resplandor')); g.addColorStop(1, color('resplandor-fin'));
    c.fillStyle = g; c.fillRect(x - r, y - r, r * 2, r * 2);
  }

  function hoguera(c, cx, base, ancho, t) {
    const i = fig.hoguera;
    if (!i) return;
    const alto = ancho * i.height / i.width, x = cx - ancho / 2, y = base - alto;
    c.drawImage(i, x, y, ancho, alto);
    if (!llamas) return;
    c.save();
    c.globalCompositeOperation = 'lighter';
    const tiras = 70, paso = i.height / tiras, k = ancho / i.width;
    for (let n = 0; n < tiras; n++) {
      const arriba = 1 - n / tiras;
      const dx = (Math.sin(t * 0.2 + n * 0.3) + 0.5 * Math.sin(t * 0.51 + n * 0.7)) * ancho * 0.022 * arriba;
      const sube = (2 + 2 * Math.sin(t * 0.33 + n * 0.11)) * arriba * k * 6;
      c.globalAlpha = 0.3 + 0.14 * Math.sin(t * 0.47 + n * 0.23);
      c.drawImage(llamas, 0, n * paso, i.width, paso + 1, x + dx, y + n * paso * k - sube, ancho, paso * k + 1);
    }
    c.restore();
  }

  function chispas(c, cx, y, ancho, s) {
    if (Math.random() < 0.3) {
      brasas.push({ x: cx + (Math.random() - 0.5) * ancho * 0.4, y, vx: (Math.random() - 0.5) * 0.8 * s, vy: -(0.8 + Math.random() * 1.8) * s, vida: 1, f: Math.random() * 6 });
    }
    for (let n = brasas.length - 1; n >= 0; n--) {
      const p = brasas[n];
      p.x += p.vx + Math.sin(tiempo * 0.04 + p.f) * 0.5 * s; p.y += p.vy; p.vida -= 0.007;
      if (p.vida <= 0) { brasas.splice(n, 1); continue; }
      c.globalAlpha = p.vida; c.fillStyle = color(p.vida > 0.55 ? 'brasa-1' : 'brasa-2');
      c.beginPath(); c.arc(p.x, p.y, (1 + p.vida * 1.6) * s, 0, 7); c.fill();
    }
    c.globalAlpha = 1;
  }

  /* Bancos de niebla a ras de suelo, muy tenues. */
  function niebla(c, w, h, t) {
    for (let n = 0; n < 6; n++) {
      const ancho = w * 0.28;
      const x = ((n * w * 0.23 + t * (0.25 + (n % 3) * 0.12)) % (w + 2 * ancho)) - ancho;
      c.save();
      c.translate(x, h - 30 - (n % 3) * 22); c.scale(1, 0.18);
      const g = c.createRadialGradient(0, 0, 0, 0, 0, ancho);
      g.addColorStop(0, color('niebla')); g.addColorStop(1, color('niebla-fin'));
      c.fillStyle = g; c.fillRect(-ancho, -ancho, ancho * 2, ancho * 2);
      c.restore();
    }
  }

  const api = {
    dibujar(cx, w, h, quieto) {
      if (!frente) preparar();
      ultimo = [cx, w, h, quieto];
      frente.hidden = false;
      document.body.classList.add('es-tema');
      const dpr = window.devicePixelRatio || 1;
      const W = Math.round(w), H = Math.round(h);
      if (W + 'x' + H !== huella) {
        huella = W + 'x' + H;
        frente.width = Math.round(W * dpr); frente.height = Math.round(H * dpr);
      }
      const M = q('.rec__mueble').getBoundingClientRect();
      /* Bordes visibles de la máquina dentro de su imagen. */
      const L = M.left + M.width * 190 / 1152, R = M.left + M.width * 962 / 1152;
      const s = Math.min(H / 900, L / 430);
      const t = quieto ? 0 : tiempo;
      const parpadeo = 1 + 0.05 * Math.sin(t * 0.21) + 0.03 * Math.sin(t * 0.67);
      const fuegoX = R + (W - R) * 0.48;

      cx.fillStyle = color('cielo');
      cx.fillRect(0, 0, w, h);
      const f = fig.fondo;
      if (f) {
        const k = Math.max(w / f.width, h / f.height);
        cx.drawImage(f, (w - f.width * k) / 2, h - f.height * k, f.width * k, f.height * k);
      }
      resplandor(cx, fuegoX, H - 110 * s, 340 * s * parpadeo);

      fx.setTransform(dpr, 0, 0, dpr, 0, 0);
      fx.clearRect(0, 0, W, H);
      const i = fig.sentado;
      if (i) {
        const alto = 370 * s * (1 + 0.006 * Math.sin(t * 0.035)), ancho = 370 * s * i.width / i.height;
        fx.fillStyle = color('sombra');
        fx.beginPath(); fx.ellipse(L * 0.53, H - 45 * s, 150 * s, 17 * s, 0, 0, 7); fx.fill();
        fx.drawImage(i, L * 0.53 - ancho / 2, H - 30 * s - alto, ancho, alto);
      }
      hoguera(fx, fuegoX, H - 24 * s, Math.min(340 * s, (W - R) * 0.95), t);
      if (!quieto) chispas(fx, fuegoX, H - 130 * s, 340 * s, s);
      niebla(fx, W, H, t);
      tiempo++;
    },
    apagar() {
      if (!ultimo) return;
      ultimo = null;
      if (frente) frente.hidden = true;
      document.body.classList.remove('es-tema');
    }
  };
  window.entradaCaballero = api;
})();
