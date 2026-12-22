/* ============================================================
   Campus — avisos en post-it (03/12/2026)
   ============================================================

   · Al alumno que ha entrado, cada aviso nuevo le tapa la pantalla
     como un post-it, con la cuenta atrás, hasta que pulsa su botón («Vale», «Que sí, pesado»…, al azar).
     Ese «Vale» se apunta en la tabla avisos_vistos (el profesor ve
     quién lo ha visto) y ya no vuelve a salir grande.
   · En la portada (#avisos-mini) siguen pegados en pequeño todos
     sus avisos hasta que pasa el día.
   · Los avisos los pone el profesor en avisos.html. Tablas y reglas
     en supabase/06-avisos.sql. Sin esa tabla no sale nada y la web
     funciona igual.
   · El profesor no recibe post-its; avisos.html usa
     campusAvisos.probar() para enseñarle cómo se verá.
   · Todo lo que viene de la base de datos se pinta con textContent.
   ============================================================ */

(function () {
  'use strict';
  const FRASES_VALE = ['Vale', 'Que sí, pesado', 'Entendido', 'Me lo apunto', 'Ya voy, ya voy', 'Pillado'];

  const CORTOS = { operaciones: 'Operaciones', instalaciones: 'Instalaciones', proyecto: 'Proyecto' };
  const DIA_MS = 86400000;

  function el(tag, clase, texto) {
    const n = document.createElement(tag);
    if (clase) n.className = clase;
    if (texto !== undefined && texto !== null && texto !== '') n.textContent = texto;
    return n;
  }
  /* '2027-01-14' → fecha local (sin líos de zona horaria). */
  function fechaLocal(dia) {
    const [a, m, d] = String(dia).split('-').map(Number);
    return new Date(a, m - 1, d);
  }
  function hoy() { const d = new Date(); return new Date(d.getFullYear(), d.getMonth(), d.getDate()); }
  function hoyISO() {
    const d = hoy();
    return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  }
  function diasHasta(dia) { return Math.round((fechaLocal(dia) - hoy()) / DIA_MS); }
  function cuenta(dia) {
    const n = diasHasta(dia);
    if (n <= 0) return 'Es hoy';
    if (n === 1) return 'Es mañana';
    return 'Faltan ' + n + ' días';
  }
  function fechaLarga(dia) {
    return fechaLocal(dia).toLocaleDateString('es-ES', { weekday: 'long', day: 'numeric', month: 'long' });
  }
  function fechaCorta(dia) {
    return fechaLocal(dia).toLocaleDateString('es-ES', { weekday: 'long', day: 'numeric' });
  }
  function nombreAsig(id) { return id ? (CORTOS[id] || id) : ''; }
  function retraducir() { if (typeof window.retraducir === 'function') window.retraducir(); }

  /* ---------- El post-it grande ---------- */
  function postit(a, alPulsar) {
    const examen = a.tipo === 'examen';
    const p = el('div', 'postit' + (examen ? '' : ' postit--aviso'));
    p.setAttribute('role', 'alertdialog');
    p.setAttribute('aria-modal', 'true');
    const idT = 'postit-t-' + a.id;
    p.setAttribute('aria-labelledby', idT);
    p.appendChild(el('div', 'postit__tipo', examen ? 'Recuerda' : 'Aviso'));
    const grande = el('div', 'postit__grande', examen ? 'Examen' : a.titulo);
    grande.id = idT;
    p.appendChild(grande);
    if (examen) {
      p.appendChild(el('div', 'postit__cuando', fechaLarga(a.dia)));
      p.appendChild(el('div', 'postit__que', [nombreAsig(a.asignatura_id), a.titulo].filter(Boolean).join(' · ')));
    } else {
      p.appendChild(el('div', 'postit__que', [fechaLarga(a.dia), nombreAsig(a.asignatura_id)].filter(Boolean).join(' · ')));
    }
    if (a.texto) p.appendChild(el('div', 'postit__texto', a.texto));
    const faltan = el('div', 'postit__faltan');
    faltan.appendChild(el('span', '', cuenta(a.dia)));
    p.appendChild(faltan);
    /* Un solo botón, con una frase distinta cada vez (Carles, 03/12/2026). */
    const vale = el('button', 'postit__vale', FRASES_VALE[Math.floor(Math.random() * FRASES_VALE.length)]);
    vale.type = 'button';
    vale.addEventListener('click', () => alPulsar(p, a));
    p.appendChild(vale);
    return p;
  }

  /* Capa que tapa la pantalla. Mientras está, el resto de la página
     queda «inert» (ni se lee ni se puede pulsar). */
  function mostrar(lista, alVer) {
    if (!lista.length) return;
    const capa = el('div', 'postit-capa');
    const caja = el('div', 'postit-capa__lista');
    capa.appendChild(caja);
    const fuera = Array.from(document.body.children);
    fuera.forEach(n => { n.inert = true; });
    document.body.appendChild(capa);
    const antes = document.activeElement;

    function quitar(p, a) {
      if (alVer) alVer(a);
      p.remove();
      const sig = caja.querySelector('.postit__vale');
      if (sig) { sig.focus(); return; }
      capa.remove();
      fuera.forEach(n => { n.inert = false; });
      if (antes && antes.focus) antes.focus();
    }
    lista.forEach(a => caja.appendChild(postit(a, quitar)));
    retraducir();
    const primero = caja.querySelector('.postit__vale');
    if (primero) primero.focus();
  }

  /* ---------- En pequeño (portada) ---------- */
  function minis(lista) {
    const sitio = document.getElementById('avisos-mini');
    if (!sitio) return;
    sitio.textContent = '';
    lista.forEach(a => sitio.appendChild(mini(a)));
    sitio.hidden = !lista.length;
    retraducir();
  }
  function mini(a) {
    const examen = a.tipo === 'examen';
    const m = el('div', 'postit-mini' + (examen ? '' : ' postit-mini--aviso'));
    m.appendChild(el('b', '', examen ? 'Examen ' + fechaCorta(a.dia) : a.titulo));
    const partes = examen ? [nombreAsig(a.asignatura_id), a.titulo] : [fechaCorta(a.dia), nombreAsig(a.asignatura_id)];
    partes.push(cuenta(a.dia).toLowerCase());
    m.appendChild(el('span', '', partes.filter(Boolean).join(' · ')));
    return m;
  }

  window.campusAvisos = {
    /* Para avisos.html: enseña el post-it sin apuntar nada. */
    probar: (a) => mostrar([a], null),
    mini,
    cuenta,
    fechaLarga
  };

  /* ---------- Alumno ---------- */
  const campus = window.campus;
  const yo = campus && campus.activo ? campus.sesion() : null;
  if (!yo || yo.rol === 'profesor') return;

  async function cargar() {
    const sb = await campus.cliente();
    const [av, vi] = await Promise.all([
      sb.from('avisos').select('id, tipo, asignatura_id, titulo, texto, dia').gte('dia', hoyISO()).order('dia'),
      sb.from('avisos_vistos').select('aviso_id').eq('correo', yo.correo)
    ]);
    if (av.error || vi.error) return;   // sin la tabla (06-avisos.sql) o sin red: nada
    const vistos = new Set(vi.data.map(v => v.aviso_id));
    minis(av.data);
    mostrar(av.data.filter(a => !vistos.has(a.id)), (a) => {
      sb.from('avisos_vistos').insert({ aviso_id: a.id }).then(() => {}, () => {});
    });
  }

  function empezar() { cargar().catch(e => console.warn('[campus avisos]', e)); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', empezar);
  else empezar();
})();
