/* ============================================================
   Entrada del campus — aspecto (entrar.html, diseño «H · Neón»)
   ============================================================

   Solo aspecto; la lógica de entrar está en js/campus-entrar.js,
   que se carga DESPUÉS de este archivo y no se toca.

   1. «Te recuerda»: si en este navegador ya entró alguien
      (campus.recuerdo(), clave ob-campus-recuerdo), sale
      «Hola de nuevo, Nombre» con su imagen (o su inicial), el correo ya puesto
      (escondido) y solo pide la contraseña. «No soy Nombre» lo olvida.
   2. Fondo que elige el profesor: tabla `ajustes` de Supabase
      (clave fondo_entrada: auto | red | navidad | liso; ver
      supabase/04-ajustes.sql). Sin la tabla, o sin red, «auto»:
      Navidad del 15/12 al 06/01 y la red neón el resto del año.
      Para probar uno: entrar.html?fondo=navidad
   3. «Ver los apuntes sin entrar»: deja ver la web el resto de la
      visita sin volver a la entrada (ver js/campus-pasarela.js).
   ============================================================ */

(function () {
  'use strict';
  const $ = (id) => document.getElementById(id);
  const campus = window.campus || {};

  /* ---------- 1. Te recuerda ---------- */
  const r = campus.recuerdo ? campus.recuerdo() : null;
  const enlaceCodigo = $('pedir-codigo');
  const noSoy = $('no-soy');

  function modoRecuerdo(on) {
    $('quien').hidden = !on;
    $('campo-correo').hidden = on;
    noSoy.hidden = !on;
    enlaceCodigo.textContent = on ? 'He olvidado la contraseña' : '¿Primera vez? Envíame un código';
  }

  if (r && r.correo) {
    const nombre = r.nombre || r.correo.split('@')[0];
    $('nombre').textContent = nombre;
    if (r.imagen) $('avatar').style.backgroundImage = 'url("' + String(r.imagen).replace(/["\\]/g, '') + '")';
    else $('avatar').textContent = nombre.charAt(0).toUpperCase();
    noSoy.textContent = 'No soy ' + nombre;
    $('correo').value = r.correo;
    modoRecuerdo(true);
    /* «Usar otro correo» (paso 2): vuelve al paso 1 con el campo de correo visible. */
    $('otro-correo').addEventListener('click', () => modoRecuerdo(false));
    if (!new URLSearchParams(location.search).get('salir')) setTimeout(() => $('clave').focus(), 0);
  }

  noSoy.addEventListener('click', () => {
    if (campus.olvidar) campus.olvidar();
    $('correo').value = '';
    $('clave').value = '';
    modoRecuerdo(false);
    $('correo').focus();
  });

  /* Si ya está dentro, un botón para seguir (campus-entrar.js solo lo dice). */
  if (campus.sesion && campus.sesion() && !new URLSearchParams(location.search).get('salir')) {
    $('ir-dentro').hidden = false;
  }

  /* ---------- 3. Ver sin entrar ---------- */
  $('ver-sin-entrar').addEventListener('click', () => {
    try { sessionStorage.setItem('ob-campus-invitado', '1'); } catch (e) { /* da igual */ }
  });

  /* ---------- 2. Fondo ---------- */
  const cv = $('fondo');
  const cx = cv.getContext && cv.getContext('2d');
  if (!cx) return;
  const quieto = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  let modo = 'red';

  function porFecha() {
    const d = new Date(), m = d.getMonth() + 1, dia = d.getDate();
    return (m === 12 && dia >= 15) || (m === 1 && dia <= 6) ? 'navidad' : 'red';
  }
  function poner(valor) {
    modo = valor === 'auto' || !['red', 'navidad', 'liso'].includes(valor) ? porFecha() : valor;
    $('titulo').textContent = modo === 'navidad' ? 'Feliz Navidad' : 'Entrar';
    if (quieto) dibujar();
  }

  /* Semilla fija: la red sale igual en cada visita. */
  let semilla = 7;
  const rnd = () => (semilla = (semilla * 16807) % 2147483647) / 2147483647;
  const nodos = Array.from({ length: 70 }, () => {
    const x = Math.pow(rnd(), 0.55);
    return { x: 0.25 + x * 0.8, y: rnd() * 1.1 - 0.05, vx: (rnd() - 0.5) * 0.0004, vy: (rnd() - 0.5) * 0.0004, r: 1.5 + rnd() * 2.5 };
  });
  const nieve = Array.from({ length: 80 }, () => ({ x: rnd(), y: rnd(), v: 0.0006 + rnd() * 0.0014, r: 1 + rnd() * 2.2 }));
  const luces = Array.from({ length: 26 }, () => ({ x: 0.45 + rnd() * 0.55, y: rnd(), r: 6 + rnd() * 18, c: rnd() < 0.5 ? '255,70,90' : '90,255,120', f: rnd() * 6 }));
  const LIMA = [166, 255, 77], CIAN = [45, 226, 230];
  const mezcla = (a, b, k) => a.map((v, i) => Math.round(v + (b[i] - v) * k)).join(',');
  let t = 0;

  function red(w, h) {
    if (!quieto) nodos.forEach(n => {
      n.x += n.vx; n.y += n.vy;
      if (n.x < 0.25 || n.x > 1.05) n.vx *= -1;
      if (n.y < -0.05 || n.y > 1.05) n.vy *= -1;
    });
    const P = nodos.map(n => [n.x * w, n.y * h]);
    const lim = Math.max(w, h) * 0.14;
    cx.lineWidth = 1;
    for (let i = 0; i < P.length; i++) for (let j = i + 1; j < P.length; j++) {
      const d = Math.hypot(P[i][0] - P[j][0], P[i][1] - P[j][1]);
      if (d > lim) continue;
      cx.strokeStyle = `rgba(${mezcla(LIMA, CIAN, (P[i][1] + P[j][1]) / 2 / h)},${(1 - d / lim) * 0.55})`;
      cx.beginPath(); cx.moveTo(P[i][0], P[i][1]); cx.lineTo(P[j][0], P[j][1]); cx.stroke();
    }
    P.forEach(([x, y], i) => {
      const c = mezcla(LIMA, CIAN, Math.min(1, Math.max(0, y / h)));
      cx.fillStyle = `rgb(${c})`; cx.shadowColor = `rgb(${c})`; cx.shadowBlur = 12;
      cx.beginPath(); cx.arc(x, y, nodos[i].r, 0, Math.PI * 2); cx.fill();
    });
    cx.shadowBlur = 0;
  }

  function navidad(w, h) {
    luces.forEach(l => {
      const a = 0.18 + 0.14 * Math.sin(t * 0.03 + l.f);
      const g = cx.createRadialGradient(l.x * w, l.y * h, 0, l.x * w, l.y * h, l.r);
      g.addColorStop(0, `rgba(${l.c},${a})`); g.addColorStop(1, `rgba(${l.c},0)`);
      cx.fillStyle = g; cx.fillRect(l.x * w - l.r, l.y * h - l.r, l.r * 2, l.r * 2);
    });
    const ancho = w > 760 ? Math.min(w * 0.2, 240) : w * 0.32;
    const xc = w > 760 ? w * 0.74 : w * 0.5, top = h * 0.16, base = h * 0.9;
    cx.lineWidth = 2.5; cx.shadowBlur = 14;
    cx.shadowColor = 'rgb(166,255,77)'; cx.strokeStyle = 'rgba(166,255,77,0.9)';
    cx.beginPath();
    for (let k = 0; k <= 1; k += 0.004) {
      const y = top + (base - top) * k, x = xc + Math.sin(k * 34 + t * 0.01) * ancho * k;
      if (k === 0) cx.moveTo(x, y); else cx.lineTo(x, y);
    }
    cx.stroke();
    cx.shadowColor = 'rgb(255,230,120)'; cx.strokeStyle = 'rgba(255,240,150,0.95)';
    cx.beginPath();
    for (let i = 0; i <= 10; i++) {
      const a = -Math.PI / 2 + i * Math.PI / 5, rr = i % 2 ? 9 : 22;
      const x = xc + Math.cos(a) * rr, y = top - 14 + Math.sin(a) * rr;
      if (i) cx.lineTo(x, y); else cx.moveTo(x, y);
    }
    cx.stroke(); cx.shadowBlur = 0;
    cx.fillStyle = 'rgba(230,245,255,0.75)';
    nieve.forEach(n => {
      if (!quieto) { n.y += n.v; n.x += Math.sin(t * 0.01 + n.r) * 0.0004; if (n.y > 1) n.y = 0; }
      cx.beginPath(); cx.arc(n.x * w, n.y * h, n.r, 0, Math.PI * 2); cx.fill();
    });
  }

  function dibujar() {
    const w = cv.clientWidth, h = cv.clientHeight, k = window.devicePixelRatio || 1;
    if (w && h) {
      if (cv.width !== Math.round(w * k) || cv.height !== Math.round(h * k)) { cv.width = Math.round(w * k); cv.height = Math.round(h * k); }
      cx.setTransform(k, 0, 0, k, 0, 0);
      cx.clearRect(0, 0, w, h);
      if (modo === 'red') red(w, h);
      else if (modo === 'navidad') navidad(w, h);
      t++;
    }
  }
  function bucle() {
    if (!document.hidden) dibujar();
    requestAnimationFrame(bucle);
  }

  const pedido = new URLSearchParams(location.search).get('fondo');
  poner(pedido || 'auto');
  if (quieto) window.addEventListener('resize', dibujar); else requestAnimationFrame(bucle);
  if (quieto) dibujar();

  /* El fondo que haya puesto el profesor (si existe la tabla). */
  if (!pedido && campus.activo && campus.cliente) {
    campus.cliente()
      .then(sb => sb.from('ajustes').select('valor').eq('clave', 'fondo_entrada').maybeSingle())
      .then(res => { if (res && !res.error && res.data && res.data.valor) poner(res.data.valor); })
      .catch(() => { /* sin tabla o sin red: se queda el automático */ });
  }
})();
