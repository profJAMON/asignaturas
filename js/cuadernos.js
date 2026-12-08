/* ============================================================
   Campus — los «cuadernos» del escritorio (panel.html, 08/12/2026)
   ============================================================
   Elegir asignatura, para el alumno y para el profesor, con el modelo
   de Gemini que trajo Carles (08/12/2026): un cuaderno por asignatura
   con su dibujo en la tapa, «0N · Unidad N», el nombre, el tema de la
   unidad, la barra «N / M» (sin %, guia-web §12), la sesión de hoy o
   la próxima y el botón «Abrir cuaderno». Van DEBAJO de la misión
   (alumno) o de «Hoy» (profesor), como pidió Carles.

   · El color de cada tapa es el de la asignatura (--asig-*-1/2), el
     mismo de toda la web (Gemini los pintaba rojo, verde y ámbar).
   · Dibujos: img/cuaderno-<asignatura>.webp, hechos con la IA de
     Canva (sin texto dentro).
   · Lo usan js/campus-panel.js (alumno: entregadas de las sesiones
     ya hechas) y js/campus-escritorio-profe.js (profesor: corregidas
     de las entregas). Todo se pinta con textContent.
   ============================================================ */

(function () {
  'use strict';
  const CLASE = { operaciones: 'op', instalaciones: 'inst', proyecto: 'proy' };
  const DIAS = ['dom', 'lun', 'mar', 'mié', 'jue', 'vie', 'sáb'];
  const MAX_TRAMOS = 24;

  function el(tag, clase, texto) {
    const n = document.createElement(tag);
    if (clase) n.className = clase;
    if (texto !== undefined && texto !== null) n.textContent = texto;
    return n;
  }
  function hoyIso() {
    const d = new Date();
    return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  }
  function corta(f) {
    const [a, m, d] = f.split('-').map(Number);
    return DIAS[new Date(a, m - 1, d, 12).getDay()] + ' ' + d + '/' + m;
  }

  /* La sesión de hoy de esa asignatura (en alguno de los grupos) o, si
     hoy no hay, la próxima. grupos: [id] o [null] sin grupos.
     → { id, s, f, hoy, g } o null */
  function actual(asig, grupos) {
    const cal = window.calendarioRitmo;
    const d = cal && cal.datos(asig);
    if (!d || !d.sesiones) return null;
    const HOY = hoyIso();
    let hoy = null, prox = null;
    Object.keys(d.sesiones).forEach(id => {
      (grupos || [null]).forEach(g => {
        const f = cal.fechaSesion(asig, id, g);
        if (!f) return;
        if (f === HOY && !hoy) hoy = { id, s: d.sesiones[id], f, hoy: true, g };
        else if (f > HOY && (!prox || f < prox.f)) prox = { id, s: d.sesiones[id], f, hoy: false, g };
      });
    });
    return hoy || prox;
  }
  /* «Unidad 3. Medios de transmisión: cobre» → ['Unidad 3', 'Medios…'] */
  function partesUnidad(asig, unidadId) {
    const d = window.calendarioRitmo && window.calendarioRitmo.datos(asig);
    const u = d && (d.unidades || []).find(x => x.id === unidadId);
    if (!u || !u.titulo) return null;
    const m = u.titulo.match(/^((?:Unidad|Unidades|Bloque)\s[^.]+)\.\s*(.+)$/);
    return m ? [m[1], m[2]] : [null, u.titulo];
  }

  /* items: [{ asig, href, nombre, n, m, que, sinDatos, grupoTexto }]
       n / m: lo hecho / el total (entregadas / hechas, corregidas / entregas)
       que: «entregadas», «corregidas»…
       grupos: para buscar la sesión de hoy o la próxima */
  function pintar(nav, items) {
    nav.textContent = '';
    items.forEach((it, i) => {
      const ses = actual(it.asig, it.grupos);
      const uni = ses && ses.s ? partesUnidad(it.asig, ses.s.unidad) : null;
      const a = el('a', 'cuad cuad--' + (CLASE[it.asig] || 'op'));
      a.href = it.href;

      const tapa = el('span', 'cuad__tapa');
      ['cuad__lomo', 'cuad__pestanas', 'cuad__cinta'].forEach(c => {
        const x = el('span', c); x.setAttribute('aria-hidden', 'true'); tapa.appendChild(x);
      });
      tapa.querySelector('.cuad__pestanas').append(el('i'), el('i'), el('i'));
      tapa.appendChild(el('span', 'cuad__chip', String(i + 1).padStart(2, '0') + ' · ' + (uni && uni[0] ? uni[0] : 'Curso')));
      tapa.appendChild(el('span', 'cuad__titulo', it.nombre));
      tapa.appendChild(el('span', 'cuad__tema', uni ? uni[1] : ''));
      const dib = el('img', 'cuad__dibujo');
      dib.src = 'img/cuaderno-' + it.asig + '.webp';
      dib.alt = ''; dib.loading = 'lazy'; dib.decoding = 'async';
      dib.addEventListener('error', () => dib.remove());
      tapa.appendChild(dib);

      /* Barra «N / M» en tramos (sin %). */
      const pie = el('span', 'cuad__pie');
      const cifra = el('span', 'cuad__cifra');
      if (it.m === undefined) cifra.textContent = 'Mirando…';
      else if (!it.m) cifra.textContent = it.sinDatos;
      else { cifra.appendChild(el('b', '', it.n + ' / ' + it.m)); cifra.appendChild(document.createTextNode(' ' + it.que)); }
      pie.appendChild(cifra);
      const barra = el('span', 'cuad__barra');
      barra.setAttribute('aria-hidden', 'true');
      const tramos = it.m ? Math.min(it.m, MAX_TRAMOS) : MAX_TRAMOS;
      const llenos = it.m ? Math.round(tramos * Math.min(1, it.n / it.m)) : 0;
      for (let t = 0; t < tramos; t++) barra.appendChild(el('i', t < llenos ? 'si' : ''));
      pie.appendChild(barra);
      if (ses) {
        const p = el('span', 'cuad__sesion' + (ses.hoy ? ' cuad__sesion--hoy' : ''));
        const g = ses.g && it.grupos && it.grupos.length > 1 ? ' con ' + ses.g : '';
        p.appendChild(el('b', '', (ses.hoy ? 'Hoy' + g : 'Próxima' + g + ', ' + corta(ses.f)) + ': '));
        p.appendChild(document.createTextNode((ses.s && ses.s.titulo) || ses.id));
        pie.appendChild(p);
      }
      tapa.appendChild(pie);
      a.appendChild(tapa);

      const boton = el('span', 'cuad__boton');
      boton.appendChild(el('b', '', 'Abrir cuaderno'));
      const ps = el('small', '', '[ press start ]');
      ps.setAttribute('translate', 'no'); ps.setAttribute('aria-hidden', 'true');
      boton.appendChild(ps);
      a.appendChild(boton);

      a.setAttribute('aria-label', 'Abrir ' + it.nombre + (it.m ? ': ' + it.n + ' de ' + it.m + ' ' + it.que : '') +
        (ses ? (ses.hoy ? '. Hoy: ' : '. Próxima: ') + ((ses.s && ses.s.titulo) || ses.id) : ''));
      nav.appendChild(a);
    });
  }

  /* Tablón de avisos de corcho (08/12/2026, del mismo modelo de
     Gemini), al lado de los cuadernos. lista: avisos de la tabla
     «avisos» { tipo, asignatura_id, titulo, dia, desde }; salen los
     que están en vigor (desde ≤ hoy ≤ dia), los 4 más próximos. */
  function tablon(caja, lista, nombreDe) {
    if (!caja) return;
    const HOY = hoyIso();
    const vivos = (lista || []).filter(a => a.dia >= HOY && (!a.desde || a.desde <= HOY))
      .sort((x, y) => x.dia.localeCompare(y.dia)).slice(0, 4);
    caja.textContent = '';
    caja.appendChild(el('h2', 'tablon__titulo', 'Tablón de avisos'));
    const ul = el('ul', 'tablon__notas');
    if (!vivos.length) {
      const li = el('li', 'tablon__nota tablon__nota--vacia');
      li.appendChild(el('b', '', 'Nada nuevo por aquí'));
      ul.appendChild(li);
    }
    vivos.forEach(a => {
      const li = el('li', 'tablon__nota' + (a.tipo === 'examen' ? ' tablon__nota--examen' : ''));
      const asig = a.asignatura_id ? (nombreDe ? nombreDe(a.asignatura_id) : a.asignatura_id) : '';
      li.appendChild(el('b', '', a.tipo === 'examen' ? 'Examen' + (asig ? ' de ' + asig : '') : a.titulo));
      const det = [];
      if (a.tipo !== 'examen' && asig) det.push(asig);
      det.push(a.dia === HOY ? 'hoy' : corta(a.dia));
      li.appendChild(el('span', '', '(' + det.join(' · ') + ')'));
      ul.appendChild(li);
    });
    caja.appendChild(ul);
  }

  window.cuadernos = { pintar, actual, partesUnidad, tablon };
})();
