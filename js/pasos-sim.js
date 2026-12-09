/* ============================================================
   Barra de pasos fija en las simulaciones (09/12/2026, Carles)
   ============================================================
   Los alumnos no veían que la lista de pasos de la actividad
   (ol.instr) iba con la simulación: la tenían encima (o debajo) y,
   al usar la pantalla de mentira, ya no la veían. Ahora los pasos
   van DENTRO de la simulación, en una barra pegada arriba que se
   queda a la vista al bajar: «📋 Paso 2 de 6», el paso de ahora en
   grande, ‹ Anterior · ✓ Hecho, siguiente › · Ver todos ▾.

   - No hay que tocar el HTML de las sesiones: se monta solo con el
     ol.instr de la actividad de la simulación (el de su misma
     subsección, o el de la actividad que va justo detrás si la
     simulación está antes del título: entonces la simulación se
     mueve debajo del título).
   - En las simulaciones con misión (js/simulador.js) la barra
     SUSTITUYE al pósit «Tu misión»: los pasos que la simulación
     comprueba se marcan solos al cumplir la misión (se miran las
     casillas .sim__casilla--hecha, que siguen en la página, ocultas).
     El paso «Mira tu misión» sobra y no sale. Si los pasos no casan
     con la misión, el pósit se queda y la barra va a mano.
   - Lo que no se puede comprobar (👀, ✍️) se marca con «Hecho».
   - En su sitio, la lista se cambia por una línea que dice dónde
     están los pasos. Al imprimir sale la lista de siempre.
   - No guarda nada en el navegador. Sin colores nuevos.

   Lo llama js/tema.js (pintarLeccion) después de iniciarLaboratorios.
   ============================================================ */
(function () {
  'use strict';

  const TIPOS = /^(simulacion|instalador|averias-instalacion)$/;
  const MIRA_MISION = /^\s*mira tu misi[oó]n/i;

  function el(tag, clase, texto) {
    const n = document.createElement(tag);
    if (clase) n.className = clase;
    if (texto != null) n.textContent = texto;
    return n;
  }

  /* El ol.instr que va con esta simulación (o null). */
  function buscarPasos(lab, usados) {
    const libre = ol => ol && !usados.has(ol);
    const sub = lab.closest('.subseccion');
    if (sub) {
      const ols = Array.from(sub.querySelectorAll(':scope > ol.instr'));
      /* el más cercano por encima; si no, el primero por debajo */
      const antes = ols.filter(ol => ol.compareDocumentPosition(lab) & Node.DOCUMENT_POSITION_FOLLOWING);
      const ol = antes.reverse().find(libre) || ols.find(libre);
      if (ol) return { ol, mover: false };
      return null;
    }
    /* simulación suelta antes de su actividad: el título y los pasos van
       justo detrás (puede haber un párrafo o un aviso por medio) */
    let n = lab.nextElementSibling;
    for (let i = 0; n && i < 3; i++, n = n.nextElementSibling) {
      if (n.tagName === 'H2' || n.matches('.lab')) break;
      if (n.matches('.subseccion')) {
        if (n.querySelector('.lab[data-lab]')) break;
        const ol = n.querySelector(':scope > ol.instr');
        if (libre(ol)) return { ol, mover: true };
        break;
      }
    }
    return null;
  }

  function montar(lab, ol, mover) {
    const lis = Array.from(ol.children).filter(li => li.tagName === 'LI');
    const inicio = parseInt(ol.getAttribute('start'), 10) || 1;
    const todos = lis.map((li, i) => {
      const que = li.querySelector('.instr__que');
      const mas = Array.from(li.querySelectorAll(':scope > p:not(.instr__que)'));
      return { n: inicio + i, tipo: li.dataset.tipo || '', que, mas, texto: (que ? que.textContent : li.textContent).trim() };
    });

    const casillas = Array.from(lab.querySelectorAll('.sim__casilla'));
    let pasos = todos;
    let enlace = null; // enlace[i] = casilla del paso i (o null)
    if (casillas.length) {
      const sinMira = todos.filter(p => !MIRA_MISION.test(p.texto));
      const comprobables = sinMira.filter(p => p.tipo !== 'apunta');
      /* se enlazan en orden solo si cada paso se parece a su casilla
         (comparten alguna palabra de 4 letras o más) */
      const palabras = t => new Set((t.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').match(/[a-z0-9ñ]{4,}/g)) || []);
      const parecido = (a, b) => { const pb = palabras(b); return Array.from(palabras(a)).some(x => pb.has(x)); };
      if (comprobables.length === casillas.length &&
          comprobables.every((p, k) => parecido(p.texto, casillas[k].textContent))) {
        pasos = sinMira;
        enlace = pasos.map(p => { const k = comprobables.indexOf(p); return k >= 0 ? casillas[k] : null; });
      }
    }
    /* Si los pasos no casan uno a uno con la misión, la barra dice cuántas
       cosas lleva comprobadas la simulación (🎯 2 de 5) y, al cumplirla
       entera, da por hechos los pasos que no son del cuaderno. */
    const contador = casillas.length && !enlace;
    if (contador) pasos = todos.filter(p => !MIRA_MISION.test(p.texto));
    if (!pasos.length) return;

    const total = pasos.length;
    const hechoMano = pasos.map(() => false);
    let ver = 0;

    const barra = el('div', 'pasos-sim');
    barra.setAttribute('role', 'region');
    barra.setAttribute('aria-label', 'Pasos de la actividad');
    const fila = el('div', 'pasos-sim__fila');
    const titulo = el('p', 'pasos-sim__titulo');
    const puntos = el('div', 'pasos-sim__puntos');
    const mandos = el('div', 'pasos-sim__mandos');
    const bAnt = el('button', 'pasos-sim__boton', '‹');
    bAnt.type = 'button';
    bAnt.setAttribute('aria-label', 'Paso anterior');
    bAnt.title = 'Paso anterior';
    const bHecho = el('button', 'pasos-sim__boton pasos-sim__boton--si');
    bHecho.type = 'button';
    const bTodos = el('button', 'pasos-sim__boton', 'Ver todos ▾');
    bTodos.type = 'button';
    bTodos.setAttribute('aria-expanded', 'false');
    mandos.append(bAnt, bHecho, bTodos);
    fila.append(titulo, puntos, mandos);
    const ahora = el('div', 'pasos-sim__ahora');
    ahora.setAttribute('aria-live', 'polite');
    const lista = el('ol', 'pasos-sim__lista');
    lista.hidden = true;
    barra.append(fila, ahora, lista);

    const botonesPunto = pasos.map((p, i) => {
      const b = el('button', 'pasos-sim__punto', String(i + 1));
      b.type = 'button';
      b.setAttribute('aria-label', 'Ver el paso ' + (i + 1));
      b.addEventListener('click', () => { ver = i; pintar(); });
      puntos.appendChild(b);
      return b;
    });
    const filasLista = pasos.map((p, i) => {
      const li = el('li', 'pasos-sim__item');
      li.dataset.tipo = p.tipo;
      const b = el('button', 'pasos-sim__item-boton');
      b.type = 'button';
      b.appendChild(el('span', 'pasos-sim__n', String(i + 1)));
      const t = el('span', 'pasos-sim__item-texto');
      if (p.que) Array.from(p.que.childNodes).forEach(c => t.appendChild(c.cloneNode(true)));
      else t.textContent = p.texto;
      b.appendChild(t);
      b.addEventListener('click', () => { ver = i; pintar(); });
      li.appendChild(b);
      lista.appendChild(li);
      return li;
    });

    const misionHecha = () => casillas.length > 0 && casillas.every(c => c.classList.contains('sim__casilla--hecha'));
    const hecho = i => hechoMano[i] || !!(enlace && enlace[i] && enlace[i].classList.contains('sim__casilla--hecha')) ||
      (contador && pasos[i].tipo !== 'apunta' && misionHecha());
    const siguiente = desde => {
      for (let k = desde; k < total; k++) if (!hecho(k)) return k;
      for (let k = 0; k < total; k++) if (!hecho(k)) return k;
      return -1;
    };
    const comprobado = i => !!(enlace && enlace[i]);
    const cuenta = el('span', 'pasos-sim__cuenta');
    if (contador) fila.insertBefore(cuenta, mandos);

    function pintar() {
      const n = pasos.filter((p, i) => hecho(i)).length;
      if (contador) {
        const k = casillas.filter(c => c.classList.contains('sim__casilla--hecha')).length;
        cuenta.textContent = `🎯 Comprobado: ${k} de ${casillas.length}`;
        cuenta.classList.toggle('pasos-sim__cuenta--ok', k === casillas.length);
      }
      titulo.textContent = n === total ? '📋 ¡Todos los pasos hechos!' : `📋 Paso ${ver + 1} de ${total}`;
      botonesPunto.forEach((b, i) => {
        b.classList.toggle('pasos-sim__punto--hecho', hecho(i));
        b.classList.toggle('pasos-sim__punto--ahora', i === ver);
        b.classList.toggle('pasos-sim__punto--apunta', pasos[i].tipo === 'apunta');
        b.textContent = hecho(i) ? '✓' : String(i + 1);
        b.setAttribute('aria-label', `Ver el paso ${i + 1}${hecho(i) ? ' (hecho)' : ''}`);
        if (i === ver) b.setAttribute('aria-current', 'step'); else b.removeAttribute('aria-current');
      });
      filasLista.forEach((li, i) => {
        li.classList.toggle('pasos-sim__item--hecho', hecho(i));
        li.classList.toggle('pasos-sim__item--ahora', i === ver);
      });
      const p = pasos[ver];
      ahora.innerHTML = '';
      ahora.dataset.tipo = p.tipo;
      const que = el('p', 'pasos-sim__que');
      if (p.que) Array.from(p.que.childNodes).forEach(c => que.appendChild(c.cloneNode(true)));
      else que.textContent = p.texto;
      ahora.appendChild(que);
      p.mas.forEach(m => { const c = m.cloneNode(true); c.className = 'pasos-sim__mas'; ahora.appendChild(c); });
      if (comprobado(ver) && !hecho(ver)) ahora.appendChild(el('p', 'pasos-sim__solo', 'Se marca solo cuando lo hagas bien.'));
      bAnt.disabled = ver === 0;
      if (hecho(ver)) {
        bHecho.textContent = ver < total - 1 ? 'Siguiente ›' : '✓ Hecho';
        bHecho.disabled = ver === total - 1;
      } else if (comprobado(ver)) {
        bHecho.textContent = 'Siguiente ›';
        bHecho.disabled = ver === total - 1;
      } else {
        bHecho.textContent = '✓ Hecho, siguiente ›';
        bHecho.disabled = false;
      }
    }

    bAnt.addEventListener('click', () => { if (ver > 0) { ver--; pintar(); } });
    bHecho.addEventListener('click', () => {
      if (!hecho(ver) && !comprobado(ver)) hechoMano[ver] = true;
      if (ver < total - 1) ver++;
      pintar();
    });
    bTodos.addEventListener('click', () => {
      lista.hidden = !lista.hidden;
      bTodos.setAttribute('aria-expanded', String(!lista.hidden));
      bTodos.textContent = lista.hidden ? 'Ver todos ▾' : 'Ocultar ▴';
    });

    /* La misión se cumple en la simulación: si el paso que se ve acaba
       de hacerse, se pasa solo al siguiente que falte. */
    if (casillas.length) {
      const antes = pasos.map((p, i) => hecho(i));
      const obs = new MutationObserver(() => {
        let cambio = false;
        pasos.forEach((p, i) => {
          const h = hecho(i);
          if (h !== antes[i]) {
            cambio = true;
            if (h && i === ver) { const s = siguiente(i + 1); if (s >= 0) ver = s; else ver = total - 1; }
            antes[i] = h;
          }
        });
        if (cambio || contador) pintar();
      });
      casillas.forEach(c => obs.observe(c, { attributes: true, attributeFilter: ['class'] }));
      const posit = lab.querySelector('.sim__mision');
      if (posit) posit.classList.add('sim__mision--en-barra');
    }
    /* «↺ Empezar otra vez»: también la barra vuelve al principio. */
    lab.addEventListener('click', e => {
      const b = e.target.closest('button');
      if (b && /empezar otra vez/i.test(b.textContent)) {
        hechoMano.fill(false);
        ver = 0;
        setTimeout(pintar, 0);
      }
    });

    /* Dónde va: debajo de la cabecera «Simulación» de la caja. */
    const cab = lab.querySelector(':scope > .probador__cabecera');
    if (cab) cab.insertAdjacentElement('afterend', barra);
    else lab.insertBefore(barra, lab.firstChild);
    lab.classList.add('lab--con-pasos');

    /* La lista de siempre, oculta en pantalla (sale al imprimir), y en su
       sitio una línea que dice dónde están ahora los pasos. */
    const aviso = el('p', 'pasos-sim__aviso');
    ol.classList.add('instr--en-sim');
    aviso.textContent = '📋 Los pasos de esta actividad van dentro de la simulación de abajo, en la barra azul. Se quedan a la vista mientras la usas.';
    ol.insertAdjacentElement('beforebegin', aviso);
    /* La simulación estaba antes del título: se pone donde estaba la
       lista, para que título, pasos y simulación vayan juntos. */
    if (mover) ol.insertAdjacentElement('afterend', lab);
    const sub = lab.closest('.subseccion');
    const donde = sub && sub.querySelector('.tarea-donde');
    if (donde) donde.remove();
    pintar();
  }

  function iniciarPasosSim(raiz) {
    const usados = new Set();
    (raiz || document).querySelectorAll('.lab[data-lab]').forEach(lab => {
      if (!TIPOS.test(lab.dataset.lab) || lab.dataset.pasos) return;
      const r = buscarPasos(lab, usados);
      if (!r) return;
      usados.add(r.ol);
      lab.dataset.pasos = 'si';
      montar(lab, r.ol, r.mover);
    });
  }
  window.iniciarPasosSim = iniciarPasosSim;
})();
