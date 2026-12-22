/* ============================================================
   «Hoy damos esta sesión» (08/12/2026, rama campus)
   ============================================================
   El cronograma de data/calendario-*.js no siempre se cumple. Carles
   marca a mano, desde la propia sesión, que HOY la da con un grupo, y
   la web recoloca a partir de ahí las fechas previstas de ese grupo.
   Nunca se marca solo por entrar (decisión de Carles, 08/12/2026).

   Cómo recoloca
   -------------
   Si la sesión estaba prevista el día P y se da el día D, se cuentan
   los días de clase del grupo entre P y D (N, negativo si va
   adelantado) y todas las sesiones de ese grupo desde P en adelante
   se corren N días de clase, igual que se hacía a mano (16/11/2026).
   Así se conserva el reparto de horas del archivo de datos.
     · Días de clase de un grupo: los días de la semana que salen al
       menos 3 veces en sus fechas (un cambio suelto no cuenta),
       quitando lo de data/no-lectivo.js.
     · Los exámenes NO se mueven (unidad.examen y las unidades sin
       sesiones, como el examen final de Instalaciones).
     · Las marcas se aplican en el orden en que se hicieron, sobre las
       fechas del archivo de datos, que no se toca.

   Dónde se guarda
   ---------------
   Tabla «ritmo» de Supabase (supabase/15-ritmo.sql). La lee cualquiera
   con una petición REST sencilla (sin cargar la librería), así que
   todos ven el mismo calendario; solo el profesor escribe. Se guarda
   una copia en el navegador («ob-ritmo») para pintar al momento, sin
   esperar a la red. Sin campus (main), este archivo no hace nada.

   Carga: después de data/calendario-*.js y data/no-lectivo.js y ANTES
   de js/calendario.js (para que todo lo que pinte fechas ya vea las
   recolocadas). El recuadro del profesor sale en tema.html, plegado
   en un botón pequeño «▶ Hoy» para que no llame la atención en el
   proyector.
   ============================================================ */

(function () {
  'use strict';
  const config = window.CAMPUS_CONFIG || {};
  if (!config.url || !config.claveAnon) return;

  const CLAVE = 'ob-ritmo';
  const FUENTES = {
    operaciones: () => (typeof CALENDARIO_OPERACIONES !== 'undefined' ? CALENDARIO_OPERACIONES : null),
    instalaciones: () => (typeof CALENDARIO_INSTALACIONES !== 'undefined' ? CALENDARIO_INSTALACIONES : null),
    proyecto: () => (typeof CALENDARIO_PROYECTO !== 'undefined' ? CALENDARIO_PROYECTO : null)
  };

  /* ---------- Fechas ---------- */
  function iso(d) {
    return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  }
  function aFecha(s) { const [a, m, d] = s.split('-').map(Number); return new Date(a, m - 1, d, 12); }
  function hoyIso() { return iso(new Date()); }
  function lectivo(s) {
    if (typeof NO_LECTIVO === 'undefined') return true;
    return !NO_LECTIVO.some(n => n.desde <= s && s <= n.hasta);
  }
  function esClase(s, dias) { return dias.has(aFecha(s).getDay()) && lectivo(s); }
  /* N días de clase después (o antes, si N < 0) de s. */
  function mover(s, n, dias) {
    if (!n) return s;
    const d = aFecha(s), paso = n > 0 ? 1 : -1;
    let quedan = Math.abs(n), guarda = 0;
    while (quedan > 0 && guarda++ < 800) {
      d.setDate(d.getDate() + paso);
      if (esClase(iso(d), dias)) quedan--;
    }
    return iso(d);
  }
  /* Días de clase entre p y q: los de (p, q] si q > p; negativo si va al revés. */
  function contar(p, q, dias) {
    if (p === q) return 0;
    const [a, b, signo] = p < q ? [p, q, 1] : [q, p, -1];
    const d = aFecha(a);
    let n = 0, guarda = 0;
    while (guarda++ < 800) {
      d.setDate(d.getDate() + 1);
      const s = iso(d);
      if (s > b) break;
      if (esClase(s, dias)) n++;
    }
    return signo * n;
  }

  /* ---------- Datos de cada asignatura ---------- */
  const conGrupos = cal => Array.isArray(cal.grupos) && cal.grupos.length > 0;
  const gruposDe = cal => (conGrupos(cal) ? cal.grupos.map(g => g.id) : ['unico']);
  const orden = cal => cal.unidades.flatMap(u => u.sesiones || []);
  function leerFecha(cal, entrada, g) { return entrada ? (conGrupos(cal) ? entrada[g] : entrada.fecha) || null : null; }
  function ponerFecha(cal, entrada, g, f) { if (conGrupos(cal)) entrada[g] = f; else entrada.fecha = f; }
  function rango(cal, u, g) { return u.fechas ? (conGrupos(cal) ? u.fechas[g] : u.fechas) : null; }

  function diasDeClase(cal, g) {
    const cuenta = [0, 0, 0, 0, 0, 0, 0];
    Object.values(cal.sesiones).forEach(e => { const f = leerFecha(cal, e, g); if (f) cuenta[aFecha(f).getDay()]++; });
    return new Set(cuenta.map((c, i) => (c >= 3 ? i : -1)).filter(i => i >= 0));
  }

  /* Copia de las fechas del archivo, para volver a aplicar las marcas
     desde cero cuando llegan nuevas. */
  const ORIGINAL = {};
  Object.keys(FUENTES).forEach(a => {
    const cal = FUENTES[a]();
    if (cal) ORIGINAL[a] = JSON.stringify({ s: cal.sesiones, u: cal.unidades.map(u => u.fechas || null) });
  });
  function restaurar(a) {
    const cal = FUENTES[a](), o = JSON.parse(ORIGINAL[a]);
    Object.keys(o.s).forEach(k => Object.assign(cal.sesiones[k], o.s[k]));
    cal.unidades.forEach((u, i) => { if (o.u[i]) u.fechas = o.u[i]; });
  }

  function aplicarUna(cal, g, sesionId, fecha, dias) {
    const lista = orden(cal);
    const i = lista.indexOf(sesionId);
    const p = leerFecha(cal, cal.sesiones[sesionId], g);
    if (i < 0 || !p) return;
    const n = contar(p, fecha, dias);
    lista.forEach((id, j) => {
      const e = cal.sesiones[id];
      if (!e || j < i) return;
      if (j === i) { ponerFecha(cal, e, g, fecha); return; }
      const f = leerFecha(cal, e, g);
      if (f && f >= p) ponerFecha(cal, e, g, mover(f, n, dias));
    });
    cal.unidades.forEach(u => {
      const r = rango(cal, u, g);
      if (!r || !(u.sesiones || []).length) return;   // el examen final no se mueve
      if (r.inicio && r.inicio >= p) r.inicio = mover(r.inicio, n, dias);
      if (r.fin && r.fin >= p) r.fin = mover(r.fin, n, dias);
      if (u.sesiones.includes(sesionId) && r.inicio > fecha) r.inicio = fecha;
    });
  }

  let marcas = [];
  function aplicar(lista) {
    marcas = Array.isArray(lista) ? lista : [];
    Object.keys(ORIGINAL).forEach(a => {
      restaurar(a);
      const cal = FUENTES[a]();
      gruposDe(cal).forEach(g => {
        const dias = diasDeClase(cal, g);
        if (!dias.size) return;
        marcas.filter(m => m.asignatura === a && m.grupo === g)
          .forEach(m => aplicarUna(cal, g, m.sesion_id, m.fecha, dias));
      });
    });
  }

  function leerCopia() { try { return JSON.parse(localStorage.getItem(CLAVE) || '[]'); } catch (e) { return []; } }
  function guardarCopia(l) { try { localStorage.setItem(CLAVE, JSON.stringify(l)); } catch (e) { /* da igual */ } }

  /* 1. Al cargar: lo último que se sabe, sin esperar a la red. */
  aplicar(leerCopia());

  /* 2. En segundo plano: lo que hay en Supabase. */
  async function pedir() {
    const r = await fetch(config.url + '/rest/v1/ritmo?select=id,asignatura,grupo,sesion_id,fecha&order=creado.asc,id.asc', {
      headers: { apikey: config.claveAnon, Authorization: 'Bearer ' + config.claveAnon }
    });
    if (!r.ok) throw new Error('ritmo ' + r.status);
    return r.json();
  }
  /* Quien quiera enterarse de los cambios (el «Hoy» grande del
     escritorio del profesor, js/campus-escritorio-profe.js). */
  const oyentes = [];
  function avisarCambio() { oyentes.forEach(f => { try { f(); } catch (e) { console.warn('[ritmo]', e); } }); }
  function refrescar() {
    if (window.calendarioRitmo && window.calendarioRitmo.refrescarDecoraciones) window.calendarioRitmo.refrescarDecoraciones();
    pintarRecuadro();
    avisarCambio();
  }
  async function actualizar() {
    const l = await pedir();
    if (JSON.stringify(l) === JSON.stringify(marcas)) return false;
    guardarCopia(l);
    aplicar(l);
    refrescar();
    return true;
  }
  const listo = actualizar().catch(e => console.warn('[ritmo]', e.message || e));

  /* ---------- Recuadro del profesor en la sesión (tema.html) ---------- */
  function sesionActual() {
    const q = new URLSearchParams(location.search);
    const id = q.get('id');
    if (!id) return null;
    const a = Object.keys(ORIGINAL).find(k => FUENTES[k]().sesiones[id]);
    return a ? { a, id, cal: FUENTES[a]() } : null;
  }
  function soyProfe() {
    const s = window.campus && window.campus.activo ? window.campus.sesion() : null;
    return !!(s && s.rol === 'profesor');
  }
  function corto(cal, id) {
    const t = (cal.sesiones[id] && cal.sesiones[id].titulo) || id;
    const m = t.match(/^Sesi[oó]n\s+(\w+)/i);
    return m ? 'S' + m[1] : t;
  }
  function ultima(a, g) {
    for (let i = marcas.length - 1; i >= 0; i--) if (marcas[i].asignatura === a && marcas[i].grupo === g) return marcas[i];
    return null;
  }
  function el(tag, clase, texto) {
    const n = document.createElement(tag);
    if (clase) n.className = clase;
    if (texto != null) n.textContent = texto;
    return n;
  }

  let ocupado = false, aviso = '';
  async function marcar(a, g, id) {
    if (ocupado) return;
    ocupado = true; aviso = 'Guardando…'; pintarRecuadro(); avisarCambio();
    try {
      const sb = await window.campus.cliente();
      const { error } = await sb.from('ritmo').insert({ asignatura: a, grupo: g, sesion_id: id, fecha: hoyIso() });
      if (error) throw error;
      aviso = '';
      await actualizar();
    } catch (e) {
      aviso = 'No se ha podido guardar. Prueba otra vez.';
      console.warn('[ritmo]', e);
    }
    ocupado = false; pintarRecuadro(); avisarCambio();
    return !aviso;
  }
  async function deshacer(m) {
    if (ocupado || !m || !m.id) return;
    ocupado = true; aviso = 'Deshaciendo…'; pintarRecuadro(); avisarCambio();
    try {
      const sb = await window.campus.cliente();
      const { error } = await sb.from('ritmo').delete().eq('id', m.id);
      if (error) throw error;
      aviso = '';
      await actualizar();
    } catch (e) {
      aviso = 'No se ha podido deshacer. Prueba otra vez.';
      console.warn('[ritmo]', e);
    }
    ocupado = false; pintarRecuadro(); avisarCambio();
    return !aviso;
  }

  function pintarRecuadro() {
    if (!soyProfe()) return;
    const yo = sesionActual();
    const ancla = document.getElementById('tema-fecha');
    if (!yo || !ancla) return;
    let caja = document.getElementById('ritmo');
    const abierta = caja ? caja.open : false;
    if (!caja) {
      caja = el('details', 'ritmo');
      caja.id = 'ritmo';
      ancla.insertAdjacentElement('afterend', caja);
    }
    caja.textContent = '';
    const { a, id, cal } = yo;
    const grupos = gruposDe(cal);
    const hoy = hoyIso();
    const hoyAqui = grupos.filter(g => { const m = ultima(a, g); return m && m.sesion_id === id && m.fecha === hoy; });

    const sum = el('summary', 'ritmo__boton');
    sum.textContent = hoyAqui.length ? '✓ Hoy' : '▶ Hoy';
    sum.setAttribute('aria-label', 'Marcar que hoy damos esta sesión (solo lo ves tú)');
    if (hoyAqui.length) sum.classList.add('ritmo__boton--hecho');
    caja.appendChild(sum);

    const cuerpo = el('div', 'ritmo__cuerpo');
    cuerpo.appendChild(el('p', 'ritmo__etq', 'Solo lo ves tú'));
    const p = el('p', 'ritmo__texto');
    p.appendChild(el('b', null, hoyAqui.length ? '✓ Hoy la das' + (conGrupos(cal) ? ' con ' + hoyAqui.join(' y ') : '') + '.' : '¿Hoy damos esta sesión?'));
    const vaPor = grupos.map(g => {
      const m = ultima(a, g);
      const quien = conGrupos(cal) ? g : 'El grupo';
      if (!m) return quien + ': sin marcar';
      if (m.sesion_id === id && m.fecha === hoy) return null;
      return quien + ' va por la ' + corto(cal, m.sesion_id);
    }).filter(Boolean);
    if (vaPor.length) p.appendChild(el('span', 'ritmo__dim', ' ' + vaPor.join(' · ') + '.'));
    cuerpo.appendChild(p);

    const fila = el('div', 'ritmo__fila');
    grupos.forEach(g => {
      const hecho = hoyAqui.includes(g);
      const b = el('button', 'ritmo__btn' + (hecho ? ' ritmo__btn--hecho' : ''), (hecho ? '✓ ' : '▶ ') + (conGrupos(cal) ? 'Con ' + g : 'Sí, hoy'));
      b.type = 'button';
      b.disabled = ocupado || hecho;
      b.addEventListener('click', () => marcar(a, g, id));
      fila.appendChild(b);
    });
    cuerpo.appendChild(fila);

    if (hoyAqui.length) {
      const n = el('p', 'ritmo__dim ritmo__nota', 'Las sesiones siguientes ya están en sus días de clase. Los exámenes no se mueven. ');
      hoyAqui.forEach(g => {
        const d = el('button', 'ritmo__deshacer', 'Deshacer' + (conGrupos(cal) && hoyAqui.length > 1 ? ' ' + g : ''));
        d.type = 'button';
        d.disabled = ocupado;
        d.addEventListener('click', () => deshacer(ultima(a, g)));
        n.appendChild(d);
        n.appendChild(document.createTextNode(' '));
      });
      cuerpo.appendChild(n);
    }
    if (aviso) cuerpo.appendChild(el('p', 'ritmo__dim ritmo__aviso', aviso));
    caja.appendChild(cuerpo);
    caja.open = abierta || !!aviso;
  }

  function iniciar() { pintarRecuadro(); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', iniciar);
  else iniciar();

  window.ritmo = {
    marcas: () => marcas.slice(), listo, aplicar, contar, mover,
    /* Para el escritorio del profesor (08/12/2026). */
    marcar, deshacer, ultima, ocupado: () => ocupado, error: () => aviso,
    alCambiar: f => { oyentes.push(f); }
  };
})();
