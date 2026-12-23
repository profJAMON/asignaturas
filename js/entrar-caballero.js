/* ============================================================
   Entrada del campus, tema sin fecha «caballero sombrío» (rehecho
   el 23/12/2026 con las imágenes de Carles). El caballero descansa
   junto a su hoguera (pintados en el fondo) y por la derecha salen
   de la oscuridad, por turnos, dos jefes: uno carga la lanza con
   rayos y el otro da un martillazo que hace temblar el suelo.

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

  /* Hoguera del fondo, en píxeles de la imagen (1344×756): recorte de
     las llamas, sin las piernas del caballero. */
  const FUEGO = { x: 150, y: 515, an: 100, al: 165, cx: 200, pie: 668 };

  /* Puntos dentro de cada recorte (760 de alto). */
  const LANZA = { pie: [292, 751], cruz: [523, 233], punta: [715, 117] };
  const MARTILLO = { eje: [715, 743], maza: [130, 700] };

  /* Un ciclo, en fotogramas. */
  const CICLO = 1000, TURNO = CICLO / 2;

  function preparar() {
    const css = getComputedStyle(document.documentElement);
    color = (n) => css.getPropertyValue('--cab-' + n).trim();
    ['nave', 'lanza', 'martillo'].forEach((n) => {
      const img = new Image();
      img.onload = () => {
        fig[n] = img;
        if (n === 'nave') llamas = sacarLlamas(img);
        else fig[n + '-sombra'] = silueta(img);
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

  /* Capa solo con los píxeles de fuego: es la que ondea. */
  function sacarLlamas(img) {
    const c = lienzo();
    c.width = FUEGO.an; c.height = FUEGO.al;
    const x = c.getContext('2d');
    x.drawImage(img, FUEGO.x, FUEGO.y, FUEGO.an, FUEGO.al, 0, 0, FUEGO.an, FUEGO.al);
    const d = x.getImageData(0, 0, c.width, c.height), p = d.data;
    for (let i = 0; i < p.length; i += 4) {
      const fuego = p[i] > 170 && p[i + 1] > 60 && p[i] - p[i + 2] > 90;
      if (!fuego) p[i + 3] = 0;
    }
    x.putImageData(d, 0, 0);
    return c;
  }

  /* La figura en negro, para que salga poco a poco de la oscuridad. */
  function silueta(img) {
    const c = lienzo();
    c.width = img.width; c.height = img.height;
    const x = c.getContext('2d');
    x.drawImage(img, 0, 0);
    x.globalCompositeOperation = 'source-in';
    x.fillStyle = color('oscuro'); x.fillRect(0, 0, c.width, c.height);
    return c;
  }

  function resplandor(c, x, y, r, nombre, fuerza) {
    const g = c.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, color(nombre)); g.addColorStop(1, color(nombre + '-fin'));
    c.save(); c.globalCompositeOperation = 'lighter';
    c.globalAlpha = Math.max(0, Math.min(1, fuerza));
    c.fillStyle = g; c.fillRect(x - r, y - r, r * 2, r * 2);
    c.restore();
  }

  function hoguera(c, k, ox, oy, t) {
    if (!llamas) return;
    c.save();
    c.globalCompositeOperation = 'lighter';
    const tiras = 55, paso = FUEGO.al / tiras;
    for (let n = 0; n < tiras; n++) {
      const arriba = 1 - n / tiras;
      const dx = (Math.sin(t * 0.2 + n * 0.3) + 0.5 * Math.sin(t * 0.51 + n * 0.7)) * 4.5 * arriba;
      const sube = (4 + 4 * Math.sin(t * 0.33 + n * 0.11)) * arriba;
      c.globalAlpha = 0.34 + 0.16 * Math.sin(t * 0.47 + n * 0.23);
      c.drawImage(llamas, 0, n * paso, FUEGO.an, paso + 1,
        ox + (FUEGO.x + dx) * k, oy + (FUEGO.y + n * paso - sube) * k, FUEGO.an * k, (paso + 1) * k);
    }
    c.restore();
  }

  function chispas(c, cx, y, s) {
    if (Math.random() < 0.3) {
      brasas.push({ x: cx + (Math.random() - 0.5) * 70 * s, y, vx: (Math.random() - 0.5) * 0.8 * s, vy: -(0.8 + Math.random() * 1.8) * s, vida: 1, f: Math.random() * 6, g: 1 });
    }
    for (let n = brasas.length - 1; n >= 0; n--) {
      const p = brasas[n];
      p.x += p.vx + Math.sin(tiempo * 0.04 + p.f) * 0.5 * s; p.y += p.vy; p.vida -= 0.007 * p.g;
      if (p.g > 1) p.vy += 0.22 * s;              /* las del martillazo caen */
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

  /* Un rayo quebrado entre dos puntos. */
  function rayo(c, x1, y1, x2, y2, quiebro, grosor) {
    const pasos = 7, dx = x2 - x1, dy = y2 - y1, largo = Math.hypot(dx, dy) || 1;
    c.beginPath(); c.moveTo(x1, y1);
    for (let n = 1; n < pasos; n++) {
      const d = (Math.random() - 0.5) * quiebro;
      c.lineTo(x1 + dx * n / pasos - dy / largo * d, y1 + dy * n / pasos + dx / largo * d);
    }
    c.lineTo(x2, y2);
    c.strokeStyle = color('rayo'); c.lineWidth = grosor * 3; c.globalAlpha = 0.3; c.stroke();
    c.strokeStyle = color('rayo-vivo'); c.lineWidth = grosor; c.globalAlpha = 0.95; c.stroke();
    c.globalAlpha = 1;
  }

  const suave = (u) => { const v = Math.max(0, Math.min(1, u)); return v * v * (3 - 2 * v); };
  /* 0 → 1 → 0 entre a y b, con entrada y salida de «borde» fotogramas. */
  const tramo = (r, a, b, borde) => suave((r - a) / borde) * suave((b - r) / borde);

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
      cx.fillStyle = color('cielo');
      cx.fillRect(0, 0, w, h);
      fx.setTransform(dpr, 0, 0, dpr, 0, 0);
      fx.clearRect(0, 0, W, H);
      const f = fig.nave;
      if (!f) return;

      const M = q('.rec__mueble').getBoundingClientRect();
      /* Borde derecho visible de la máquina dentro de su imagen. */
      const R = M.left + M.width * 962 / 1152;
      const s = H / 900;
      const t = quieto ? 0 : tiempo;

      /* Turnos: en la primera mitad del ciclo sale el de la lanza y en
         la segunda el del martillo. Cada uno sale de la sombra, ataca y
         se retira. */
      const enCiclo = tiempo % CICLO;
      const turno = enCiclo < TURNO ? 0 : 1;
      const r = quieto ? 200 : enCiclo % TURNO;
      const fuera = quieto ? 1 : suave(r / 90) * suave((TURNO - r) / 70);
      const carga = quieto ? 0.35 : turno === 0 ? tramo(r, 130, 390, 60) : 0;
      const enM_ = !quieto && turno === 1;
      const alza = enM_ && r < 275 ? suave((r - 160) / 90) : 0;
      const bajada = enM_ && r >= 275 && r < 282 ? 1 - (r - 275) / 7 : 0;
      const golpe = enM_ && r >= 282 && r < 340 ? 1 - (r - 282) / 58 : 0;
      const temblor = golpe * golpe * 11 * s;

      cx.save();
      cx.translate(Math.sin(t * 2.3) * temblor, Math.cos(t * 2.9) * temblor);
      const k = Math.max(w / f.width, h / f.height);
      const ox = (w - f.width * k) / 2, oy = h - f.height * k;
      cx.drawImage(f, ox - 6, oy - 6, f.width * k + 12, f.height * k + 12);

      const parpadeo = 1 + 0.07 * Math.sin(t * 0.21) + 0.05 * Math.sin(t * 0.67);
      resplandor(cx, ox + FUEGO.cx * k, oy + (FUEGO.pie - 45) * k, 190 * k * parpadeo, 'resplandor', 0.55);
      hoguera(cx, k, ox, oy, t);

      const hueco = W - R;
      const jefe = (nombre, P, x, pie, alto, giro, espejo, eje) => {
        const i = fig[nombre], n = fig[nombre + '-sombra'];
        if (!i || !n) return null;
        const e = alto / i.height, respira = 1 + 0.008 * Math.sin(t * 0.04 + x);
        const px = eje[0] * e, py = eje[1] * e;
        cx.save();
        cx.translate(x, pie);
        cx.scale(espejo, 1);
        cx.rotate(giro);
        cx.scale(1, respira);
        cx.globalAlpha = Math.min(1, fuera * 1.6);
        cx.drawImage(i, -px, -py, i.width * e, alto);
        if (fuera < 1) { cx.globalAlpha = (1 - fuera) * Math.min(1, fuera * 1.6); cx.drawImage(n, -px, -py, i.width * e, alto); }
        cx.restore();
        /* dónde queda en pantalla un punto del recorte */
        return (p) => {
          const lx = p[0] * e - px, ly = (p[1] * e - py) * respira;
          return [x + espejo * (lx * Math.cos(giro) - ly * Math.sin(giro)), pie + lx * Math.sin(giro) + ly * Math.cos(giro)];
        };
      };
      const sombra = (x, y, an) => {
        cx.globalAlpha = fuera; cx.fillStyle = color('sombra');
        cx.beginPath(); cx.ellipse(x, y, an, an * 0.11, 0, 0, 7); cx.fill(); cx.globalAlpha = 1;
      };
      const lejos = (1 - fuera) * 120 * s;

      let enM = null, enL = null;
      const pie = H * 0.955;

      /* El del martillo levanta la maza girando sobre su pie de atrás y
         la deja caer de golpe. La maza queda a la vista. */
      if (turno === 1 || quieto) {
        const alto = Math.min(H * 0.68, hueco * 0.98);
        const x = W - alto * 0.15 + lejos;
        sombra(x - alto * 0.4, pie - 6 * s, alto * 0.52);
        const giro = 0.2 * (alza || bajada) - 0.035 * golpe;
        enM = jefe('martillo', MARTILLO, x, pie, alto, giro, 1, MARTILLO.eje);
      }

      /* El de la lanza, volteado para que mire hacia la máquina: la punta
         queda justo al lado del mueble. */
      if (turno === 0 || quieto) {
        const alto = Math.min(H * 0.68, hueco * 1.04) * (quieto ? 0.78 : 1);
        const x = R + alto * 0.56 + lejos - carga * 14 * s;
        sombra(x, pie - 5 * s, alto * 0.34);
        enL = jefe('lanza', LANZA, x, pie, alto, 0.05 * carga, -1, LANZA.pie);
      }

      if (enL && fuera > 0.6) {
        const [ax, ay] = enL(LANZA.cruz), [bx, by] = enL(LANZA.punta);
        const fuerza = 0.25 + 0.75 * carga;
        resplandor(cx, (ax + bx) / 2, (ay + by) / 2, (50 + 130 * carga) * s, 'aura', fuerza * (0.8 + 0.2 * Math.sin(t * 0.9)));
        const cuantos = quieto ? 0 : (carga > 0.3 ? 4 : Math.random() < 0.12 ? 1 : 0);
        for (let n = 0; n < cuantos; n++) {
          const u = Math.random(), x1 = ax + (bx - ax) * u, y1 = ay + (by - ay) * u;
          const a = Math.random() * 6.28, d = (18 + Math.random() * 70 * fuerza) * s;
          rayo(cx, x1, y1, x1 + Math.cos(a) * d, y1 + Math.sin(a) * d, 26 * s, 1.8 * s);
        }
        /* descarga grande al final de cada carga */
        if (!quieto && ((r >= 250 && r < 266) || (r >= 360 && r < 376))) {
          rayo(cx, bx, by, bx - 30 * s + Math.random() * 60 * s, -10, 110 * s, 3.5 * s);
          cx.globalAlpha = 0.09; cx.fillStyle = color('rayo-vivo'); cx.fillRect(-20, -20, w + 40, h + 40); cx.globalAlpha = 1;
        }
      }

      if (enM && golpe) {
        const [mx] = enM(MARTILLO.maza), my = pie - 8 * s;
        /* onda, grietas de luz y polvo */
        cx.save(); cx.translate(mx, my); cx.scale(1, 0.24);
        cx.strokeStyle = color('brasa-1'); cx.lineWidth = 9 * s * golpe; cx.globalAlpha = golpe;
        cx.beginPath(); cx.arc(0, 0, (1 - golpe) * 330 * s + 20 * s, 0, 7); cx.stroke();
        cx.restore();
        resplandor(cx, mx, my, 150 * s, 'resplandor', golpe);
        for (let n = 0; n < 9; n++) {
          const lado = n % 2 ? 1 : -1, d = (1 - golpe) * (40 + n * 26) * s;
          cx.globalAlpha = 0.5 * golpe; cx.fillStyle = color('polvo');
          cx.beginPath(); cx.arc(mx + lado * d, my - (1 - golpe) * (10 + n * 5) * s, (14 + 40 * (1 - golpe)) * s, 0, 7); cx.fill();
        }
        cx.globalAlpha = 1;
        if (r === 283) for (let n = 0; n < 40; n++) {
          brasas.push({ x: mx + (Math.random() - 0.5) * 80 * s, y: my, vx: (Math.random() - 0.5) * 12 * s, vy: -(2 + Math.random() * 8) * s, vida: 1, f: 0, g: 3 });
        }
      }
      cx.restore();

      if (!quieto) chispas(fx, ox + FUEGO.cx * k, oy + (FUEGO.pie - 60) * k, s);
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
