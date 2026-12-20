/* ============================================================
   Campus — el escritorio (panel.html, 03/12/2026)
   ============================================================
   Solo el «sistema operativo»: dock, ventanas y reloj. Lo que va
   dentro de cada ventana lo pintan js/campus-panel.js (alumno) y
   js/campus-escritorio-profe.js (profesor).

   · Cada botón del dock con data-ventana="id" abre o trae delante
     esa ventana; × o Escape la cierran y el foco vuelve al dock.
   · El calendario (.esc-ventana--llena) ocupa toda la pantalla.
   · En pantalla ancha se arrastran por su barra y se apilan (la
     última tocada, delante). En el móvil salen a lo ancho, encima
     del dock, y no se arrastran.
   · window.escritorio.rol('alumno' | 'profesor') enseña el dock y
     los botones de ese rol; .badge(id, n) pone el globo de un botón.
   ============================================================ */

(function () {
  'use strict';
  const $ = (id) => document.getElementById(id);
  /* Reloj de la barra (hora del ordenador). */
  const reloj = $('reloj');
  function hora() {
    if (!reloj) return;
    const d = new Date();
    reloj.textContent = String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0');
  }
  hora(); setInterval(hora, 15000);

  /* Barra de arriba fina (Carles, 03/12/2026: «la barra de arriba no
     tiene sentido, ya tenemos la de abajo»): «Campus FP · dónde estás»,
     idioma, aspecto, tu modo, tu nombre de pila, Salir y la hora. La
     navegación va en el dock; la marca y la barra__nav de siempre se
     quedan en el HTML (js/barra.js las pinta), pero ocultas por CSS. */
  (function barraFina() {
    const cab = document.querySelector('header.barra');
    const c = window.campus;
    const yo = c && c.activo ? c.sesion() : null;
    if (!cab || cab.querySelector('.esc-titulo')) return;
    const mk = (tag, cls, txt) => { const n = document.createElement(tag); n.className = cls; if (txt) n.textContent = txt; return n; };
    const actual = document.querySelector('.esc-dock [aria-current="page"] span:not([aria-hidden])');
    const profe = yo && yo.rol === 'profesor';
    const donde = actual ? actual.textContent : (profe ? 'Modo profesor' : 'Escritorio');
    const t = mk('a', 'esc-titulo');
    t.href = 'panel.html';
    t.setAttribute('translate', 'no');
    t.append('Campus FP', mk('span', 'esc-titulo__sep', ' · '), mk('b', '', donde));
    cab.insertBefore(t, cab.firstChild);
    if (!yo) return;
    const antes = reloj || null;
    const rol = mk('span', 'esc-rol' + (profe ? ' esc-rol--profe' : ''), profe ? 'Profesor' : 'Alumno');
    const nombre = String(yo.nombre || '').trim().split(/\s+/)[0];
    const quien = mk('span', 'esc-yo', nombre);
    const salir = mk('a', 'esc-salir', 'Salir');
    salir.href = 'entrar.html?salir=1';
    [rol, quien, salir].forEach(n => cab.insertBefore(n, antes));
    if (!nombre) quien.remove();
    if (profe) estadoServidor(cab, rol, mk);
  })();

  /* Estado del servidor y de la IA en la barra (solo profesor,
     04/12/2026). Servidor: si Supabase contesta. IA: entregas que
     esperan corrección (sin propuesta, o entregadas otra vez después)
     y cuándo corrigió por última vez (supabase/correccion-ia.gs, cada
     noche a las 23:00). Se mira al entrar y cada 2 minutos. */
  function estadoServidor(cab, antesDe, mk) {
    const c = window.campus;
    if (!c || !c.cliente) return;
    const caja = mk('span', 'esc-estado');
    caja.setAttribute('role', 'status');
    const srv = mk('span', 'esc-estado__p');
    const ia = mk('span', 'esc-estado__p esc-estado__ia');
    srv.append(mk('span', 'esc-estado__punto'), mk('span', 'esc-estado__txt', 'Servidor'));
    ia.append(mk('span', 'esc-estado__punto'), mk('span', 'esc-estado__txt', 'IA…'));
    caja.append(srv, ia);
    cab.insertBefore(caja, antesDe);
    const poner = (p, tipo, texto, titulo) => {
      p.dataset.tipo = tipo;
      p.querySelector('.esc-estado__txt').textContent = texto;
      p.title = titulo || texto;
    };
    const corta = (iso) => {
      const d = new Date(iso), hoy = new Date();
      const h = String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0');
      if (d.toDateString() === hoy.toDateString()) return 'hoy ' + h;
      const ayer = new Date(hoy); ayer.setDate(hoy.getDate() - 1);
      if (d.toDateString() === ayer.toDateString()) return 'ayer ' + h;
      return d.getDate() + '/' + (d.getMonth() + 1) + ' ' + h;
    };
    async function mirar() {
      try {
        const sb = await c.cliente();
        const [e, n] = await Promise.all([
          sb.from('entregas').select('correo, sesion_id, entregada'),
          sb.from('notas').select('correo, sesion_id, enviada, ia_corregida')
        ]);
        if (e.error) throw e.error;
        poner(srv, 'ok', 'Servidor', 'Servidor conectado');
        if (n.error) { poner(ia, '', 'IA: sin datos'); return; }
        const notas = {};
        let ultima = '';
        n.data.forEach(x => {
          notas[x.correo + '|' + x.sesion_id] = x;
          if (x.ia_corregida && x.ia_corregida > ultima) ultima = x.ia_corregida;
        });
        const cola = e.data.filter(x => {
          const y = notas[x.correo + '|' + x.sesion_id];
          return !(y && (y.enviada || (y.ia_corregida && y.ia_corregida >= x.entregada)));
        }).length;
        const txt = 'IA: ' + (cola ? cola + ' por corregir' : 'al día') + ' · ' + (ultima ? 'última ' + corta(ultima) : 'corrige a las 23:00');
        poner(ia, cola ? '' : 'ok', txt, txt + ' (corrige cada noche a las 23:00)');
      } catch (err) {
        poner(srv, 'mal', 'Sin conexión', 'No contesta el servidor (Supabase)');
        poner(ia, '', 'IA: ?');
      }
    }
    mirar();
    setInterval(mirar, 120000);
  }

  /* Lo demás, solo en el escritorio (panel.html); en Respuestas,
     Avisos y Cuaderno el dock son enlaces y basta el reloj. */
  const esc = $('esc'), dock = $('dock');
  if (!esc || !dock) return;
  const ancho = window.matchMedia('(min-width: 900px)');
  let z = 30, abiertas = 0;

  function boton(id) { return dock.querySelector('[data-ventana="' + id + '"]'); }

  function colocar(v) {
    if (!ancho.matches || v.classList.contains('esc-ventana--llena')) { v.style.left = v.style.top = ''; return; }
    if (v.dataset.colocada) return;
    const w = esc.clientWidth, vw = Math.min(v.offsetWidth || 560, w - 24);
    const izq = Math.max(12, Math.min(w - vw - 12, Math.round(w / 2 - vw / 2 + 40 + abiertas * 32)));
    v.style.left = izq + 'px';
    v.style.top = (24 + abiertas * 30) + 'px';
    v.dataset.colocada = '1';
  }

  function abrir(id) {
    const v = $(id); if (!v) return;
    const b = boton(id);
    if (!v.hidden) { v.style.zIndex = ++z; v.querySelector('.esc-cerrar').focus(); return; }
    v.hidden = false;
    colocar(v);
    v.style.zIndex = ++z;
    abiertas++;
    if (b) b.setAttribute('aria-expanded', 'true');
    v.querySelector('.esc-cerrar').focus();
  }
  function cerrar(v) {
    v.hidden = true;
    abiertas = Math.max(0, abiertas - 1);
    const b = boton(v.id);
    if (b) { b.setAttribute('aria-expanded', 'false'); b.focus(); }
  }

  dock.querySelectorAll('[data-ventana]').forEach(b => {
    b.setAttribute('aria-expanded', 'false');
    b.setAttribute('aria-controls', b.dataset.ventana);
    b.addEventListener('click', () => {
      const v = $(b.dataset.ventana);
      if (v && !v.hidden && Number(v.style.zIndex) === z) cerrar(v); else abrir(b.dataset.ventana);
    });
  });

  /* panel.html?v=v-notas abre esa ventana al llegar (enlaces de las
     «Herramientas» de la portada de cada asignatura, 08/12/2026). */
  document.addEventListener('DOMContentLoaded', () => {
    const v = new URLSearchParams(location.search).get('v');
    const b = v && boton(v);
    if (b && !b.hidden) abrir(v);
  });

  esc.querySelectorAll('.esc-ventana').forEach(v => {
    v.querySelector('.esc-cerrar').addEventListener('click', () => cerrar(v));
    v.addEventListener('pointerdown', () => { v.style.zIndex = ++z; });
    v.addEventListener('keydown', (e) => { if (e.key === 'Escape') { e.stopPropagation(); cerrar(v); } });
    const barra = v.querySelector('.esc-vbarra');
    barra.addEventListener('pointerdown', (e) => {
      if (!ancho.matches || v.classList.contains('esc-ventana--llena') || e.button !== 0 || e.target.closest('button, a, input, select')) return;
      const r = esc.getBoundingClientRect(), x0 = e.clientX - v.offsetLeft, y0 = e.clientY - v.offsetTop;
      barra.setPointerCapture(e.pointerId);
      barra.classList.add('arrastrando');
      const mover = (ev) => {
        v.style.left = Math.max(0, Math.min(r.width - 140, ev.clientX - x0)) + 'px';
        v.style.top = Math.max(0, Math.min(r.height - 60, ev.clientY - y0)) + 'px';
      };
      const soltar = () => {
        barra.classList.remove('arrastrando');
        barra.removeEventListener('pointermove', mover);
        barra.removeEventListener('pointerup', soltar);
        barra.removeEventListener('pointercancel', soltar);
      };
      barra.addEventListener('pointermove', mover);
      barra.addEventListener('pointerup', soltar);
      barra.addEventListener('pointercancel', soltar);
    });
  });
  ancho.addEventListener('change', () => esc.querySelectorAll('.esc-ventana').forEach(v => { delete v.dataset.colocada; if (!v.hidden) colocar(v); }));


  window.escritorio = {
    abrir,
    rol(r) {
      document.documentElement.dataset.rol = r;
      const mias = ((window.campus && window.campus.sesion && window.campus.sesion()) || {}).asignaturas || [];
      /* data-asig: solo si cursa esa asignatura (🌐 Web de pareja → proyecto). */
      dock.querySelectorAll('[data-rol]').forEach(b => { b.hidden = b.dataset.rol !== r || (!!b.dataset.asig && !mias.includes(b.dataset.asig)); });
      dock.hidden = false;
      if (r === 'profesor') {
        $('zona-alumno').hidden = true; $('zona-profe').hidden = false;
        const sem = $('portada-semana'), sitio = $('semana-profe');
        if (sem && sitio) sitio.replaceWith(sem);
      }
    },
    badge(id, n) {
      const b = $(id); if (!b) return;
      b.hidden = !n; b.textContent = n ? String(n) : '';
      const app = b.closest('.esc-app');
      if (app) {
        const nombre = app.querySelector('span:not([aria-hidden]):not(.esc-badge)');
        app.setAttribute('aria-label', (nombre ? nombre.textContent : '') + (n ? ' (' + n + ')' : ''));
      }
    }
  };
})();
