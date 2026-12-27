/* ============================================================
   Entrada del campus — aspecto (entrar.html, diseño «H · Neón»)
   ============================================================

   Solo aspecto; la lógica de entrar está en js/campus-entrar.js,
   que se carga DESPUÉS de este archivo y no se toca.

   1. «Te recuerda»: si en este navegador ya entró alguien
      (campus.recuerdo(), clave ob-campus-recuerdo), sale
      «Hola de nuevo, Nombre» con su inicial, el correo ya puesto
      (escondido) y solo pide la contraseña. «No soy Nombre» lo olvida.
   2. Fondo que elige el profesor: tabla `ajustes` de Supabase
      (clave fondo_entrada: auto | red | navidad | santantoni | mar | invasores | matrix | bloques | castillo | ciudad | guerrero | forja | caballero | bosque | lan | servidores | gotico | comecocos | cueva | valentin | halloween | mansion | cazador | carnaval | santjordi | liso; ver
      supabase/04-ajustes.sql). Sin la tabla, o sin red, «auto»:
      Navidad del 15/12 al 10/01
      (js/entrar-navidad.js), Sant Antoni del 11/01 al 20/01
      (js/entrar-santantoni.js). El resto del año, los temas sin fecha se
      eligen al azar en cada visita: red neón, fondo marino (js/entrar-mar.js)
      invasores de píxeles (js/entrar-invasores.js), lluvia de código
      (js/entrar-matrix.js) mundo de bloques (js/entrar-bloques.js), plataformas (js/entrar-castillo.js) ciudad con coches (js/entrar-ciudad.js) guerrero (js/entrar-guerrero.js) forja y glaciar (js/entrar-forja.js)
      y caballero sombrío (js/entrar-caballero.js) y ruta por el bosque (js/entrar-bosque.js), LAN party y servidores (js/entrar-pantallas.js) y castillo gótico (js/entrar-gotico.js) comecocos (js/entrar-comecocos.js) cueva (js/entrar-cueva.js). Con fecha, además, San Valentín (8-14/02), Halloween (25-31/10), Carnaval (de jueves lardero a martes) y Sant Jordi (16-23/04), en js/entrar-fiestas.js. Mansión, sin fecha, en js/entrar-mansion.js; cazador, en js/entrar-cazador.js.
      Para probar uno: entrar.html?fondo=navidad
   3. «Ver los apuntes sin entrar»: deja ver la web el resto de la
      visita sin volver a la entrada (ver js/campus-pasarela.js).
   ============================================================ */

(function () {
  'use strict';
  const $ = (id) => document.getElementById(id);
  const campus = window.campus || {};

  /* ?vista=1: la vista previa del selector de fondos (panel.html). Se
     ve como la ve alguien que todavía no ha entrado. */
  const vista = new URLSearchParams(location.search).get('vista') === '1';
  if (vista) document.documentElement.classList.add('es-vista');

  /* ---------- 1. Te recuerda ---------- */
  const r = !vista && campus.recuerdo ? campus.recuerdo() : null;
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
    $('avatar').textContent = nombre.charAt(0).toUpperCase();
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
  const pedido = new URLSearchParams(location.search).get('fondo');

  /* Temas sin fecha: uno al azar en cada visita (el mismo mientras
     no se recargue). La lista está en js/entrar-temas.js. */
  const TEMAS = (window.TEMAS_ENTRADA || { temas: [] }).temas;
  /* Lo que el profesor ha sacado del sorteo o quitado. Se recuerda en
     el navegador para acertar antes de que conteste Supabase. */
  const leerConfig = window.TEMAS_ENTRADA ? window.TEMAS_ENTRADA.config : () => ({ fuera: [], quitados: [], azar: [] });
  let guardada = null;
  try { guardada = localStorage.getItem('ob-fondos'); } catch (e) { /* da igual */ }
  let config = leerConfig(guardada);
  const quitado = (id) => config.quitados.includes(id);
  const saleSolo = (id) => !quitado(id) && !config.fuera.includes(id);
  /* Cada navegador tira su propio número en cada visita: dos personas
     a la vez pueden ver fondos distintos. */
  const suerte = Math.random();
  const enSorteo = (t) => !quitado(t.id) && (t.grupo === 'fiestas' ? config.azar.includes(t.id) : !config.fuera.includes(t.id));
  function sortear() {
    const lista = TEMAS.filter(enSorteo);
    return lista.length ? lista[Math.floor(suerte * lista.length)].id : 'liso';
  }
  /* Domingo de Pascua (cálculo gregoriano): de él cuelga Carnaval. */
  function pascua(a) {
    const g = a % 19, c = Math.floor(a / 100), h = (c - Math.floor(c / 4) - Math.floor((8 * c + 13) / 25) + 19 * g + 15) % 30;
    const i = h - Math.floor(h / 28) * (1 - Math.floor(29 / (h + 1)) * Math.floor((21 - g) / 11));
    const l = i - (a + Math.floor(a / 4) + i + 2 - c + Math.floor(c / 4)) % 7;
    const mes = 3 + Math.floor((l + 40) / 44);
    return new Date(a, mes - 1, l + 28 - 31 * Math.floor(mes / 4));
  }
  function porFecha() {
    const d = new Date(), m = d.getMonth() + 1, dia = d.getDate();
    /* Carnaval: de jueves lardero (52 días antes de Pascua) a martes (47 antes). */
    const faltan = Math.round((pascua(d.getFullYear()) - new Date(d.getFullYear(), m - 1, dia)) / 864e5);
    const fiesta = faltan >= 47 && faltan <= 52 ? 'carnaval'
      : m === 4 && dia >= 16 && dia <= 23 ? 'santjordi'
      : m === 1 && dia >= 11 && dia <= 20 ? 'santantoni'
      : m === 2 && dia >= 8 && dia <= 14 ? 'valentin'
      : m === 10 && dia >= 25 ? 'halloween'
      : (m === 12 && dia >= 15) || (m === 1 && dia <= 10) ? 'navidad' : null;
    return fiesta && saleSolo(fiesta) ? fiesta : sortear();
  }
  function poner(valor) {
    const fijo = valor === 'liso' || (TEMAS.some(t => t.id === valor) && (valor === pedido || !quitado(valor)));
    modo = fijo ? valor : porFecha();
    const d = new Date(), sebastia = d.getMonth() === 0 && d.getDate() >= 18 && d.getDate() <= 20;
    $('titulo').textContent = modo === 'navidad' ? 'Feliz Navidad'
      : modo === 'valentin' ? 'San Valentín'
      : modo === 'halloween' ? 'Halloween'
      : modo === 'carnaval' ? 'Carnaval'
      : modo === 'santjordi' ? 'Sant Jordi'
      : modo === 'santantoni' ? (sebastia ? 'Sant Sebastià' : 'Sant Antoni') : 'Entrar';
    if (quieto) dibujar();
  }

  /* Semilla fija: la red sale igual en cada visita. */
  let semilla = 7;
  const rnd = () => (semilla = (semilla * 16807) % 2147483647) / 2147483647;
  const nodos = Array.from({ length: 70 }, () => {
    const x = Math.pow(rnd(), 0.55);
    return { x: 0.25 + x * 0.8, y: rnd() * 1.1 - 0.05, vx: (rnd() - 0.5) * 0.0004, vy: (rnd() - 0.5) * 0.0004, r: 1.5 + rnd() * 2.5 };
  });
  const LIMA = [166, 255, 77], CIAN = [45, 226, 230];
  const mezcla = (a, b, k) => a.map((v, i) => Math.round(v + (b[i] - v) * k)).join(',');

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

  function dibujar() {
    const w = cv.clientWidth, h = cv.clientHeight, k = window.devicePixelRatio || 1;
    if (w && h) {
      if (cv.width !== Math.round(w * k) || cv.height !== Math.round(h * k)) { cv.width = Math.round(w * k); cv.height = Math.round(h * k); }
      cx.setTransform(k, 0, 0, k, 0, 0);
      cx.clearRect(0, 0, w, h);
      /* Temas por fechas, cada uno en su archivo. */
      const temas = { navidad: window.entradaNavidad, santantoni: window.entradaSantAntoni, mar: window.entradaMar, invasores: window.entradaInvasores,
        matrix: window.entradaMatrix,
        bloques: window.entradaBloques,
        castillo: window.entradaCastillo,
        ciudad: window.entradaCiudad,
        guerrero: window.entradaGuerrero,
        forja: window.entradaForja,
        caballero: window.entradaCaballero,
        bosque: window.entradaBosque,
        lan: window.entradaLan, servidores: window.entradaServidores,
        gotico: window.entradaGotico, comecocos: window.entradaComecocos, cueva: window.entradaCueva, valentin: window.entradaValentin, halloween: window.entradaHalloween, carnaval: window.entradaCarnaval, santjordi: window.entradaSantJordi, mansion: window.entradaMansion, cazador: window.entradaCazador };
      for (const n in temas) if (n !== modo && temas[n]) temas[n].apagar();
      if (temas[modo]) temas[modo].dibujar(cx, w, h, quieto);
      else if (modo === 'red') red(w, h);
    }
  }
  function bucle() {
    if (!document.hidden) dibujar();
    requestAnimationFrame(bucle);
  }

  poner(pedido || 'auto');
  if (quieto) window.addEventListener('resize', dibujar); else requestAnimationFrame(bucle);
  if (quieto) dibujar();

  /* El fondo que haya puesto el profesor (si existe la tabla). */
  if (!pedido && campus.activo && campus.cliente) {
    campus.cliente()
      .then(sb => sb.from('ajustes').select('clave, valor').in('clave', ['fondo_entrada', 'fondos_config']))
      .then(res => {
        if (!res || res.error || !res.data) return;
        const v = {};
        res.data.forEach(f => { v[f.clave] = f.valor; });
        config = leerConfig(v.fondos_config);
        try { localStorage.setItem('ob-fondos', JSON.stringify(config)); } catch (e) { /* da igual */ }
        poner(v.fondo_entrada || 'auto');
      })
      .catch(() => { /* sin tabla o sin red: se queda el automático */ });
  }
})();
