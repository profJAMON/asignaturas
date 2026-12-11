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
     El paso «Mira tu misión» sobra y no sale.
   - 11/12/2026 (Carles: no sabían que había que pulsar los números):
     la barra SIGUE A LA SIMULACIÓN. Cada casilla de la misión va con
     el paso que más se le parece (en orden; un paso puede tener varias
     o ninguna) y, al marcarse o desmarcarse una, la barra salta sola al
     primer paso que falta (los de antes se dan por hechos). El
     instalador y las averías, que no tienen misión, dicen en qué paso
     están con data-paso-sim en su caja. Un paso de mirar (👀) sin
     casilla se da por hecho al empezar a usar la pantalla.
   - Lo que no se puede comprobar (👀, ✍️) se marca con «Hecho»; los
     botones siguen para mirar otro paso.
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
    /* Con misión, «Mira tu misión» sobra (el pósit se quita). */
    const pasos = casillas.length ? todos.filter(p => !MIRA_MISION.test(p.texto)) : todos;
    if (!pasos.length) return;
    /* Cada casilla de la misión va con un paso (11/12/2026): el que más
       palabras comparte con ella, sin volver atrás (van en orden). Si no
       se parece a ninguno, va con el mismo que la anterior o, si es la
       primera, con el primer paso de hacer algo. Un paso puede tener
       varias casillas («Arregla cada problema») o ninguna (👀, ✍️). */
    const palabras = t => new Set((t.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').match(/[a-z0-9ñ]{4,}/g)) || []);
    const comunes = (a, b) => { const pb = palabras(b); return Array.from(palabras(a)).filter(x => pb.has(x)).length; };
    const deCasillas = pasos.map(() => []);
    /* Una simulación que ya dice en qué paso está (data-paso-sim, como
       instala-windows o arranque-dual, 11/12/2026) no necesita enlazar
       casillas con pasos: manda ella. */
    const diceSuPaso = lab.dataset.pasoSim != null;
    if (casillas.length && !diceSuPaso) {
      const noCuaderno = pasos.map((p, i) => i).filter(i => pasos[i].tipo !== 'apunta');
      /* los de mirar (👀) solo si no hay otros */
      const hacer = noCuaderno.filter(i => pasos[i].tipo !== 'mira');
      const candidatos = hacer.length ? hacer : noCuaderno;
      const primeroHacer = candidatos[0];
      let pos = candidatos.length ? candidatos[0] : 0;
      let hayAlguna = false;
      /* Si hay tantos pasos de hacer como casillas y cada uno se parece a
         la suya, uno a uno (lo de siempre, 09/12/2026). */
      const unoAUno = noCuaderno.length === casillas.length &&
        noCuaderno.every((i, k) => comunes(pasos[i].texto, casillas[k].textContent) > 0);
      if (unoAUno) noCuaderno.forEach((i, k) => deCasillas[i].push(casillas[k]));
      else casillas.forEach(c => {
        let mejor = -1, puntos = 0;
        candidatos.filter(i => i >= pos).forEach(i => {
          const v = comunes(pasos[i].texto + ' ' + pasos[i].mas.map(m => m.textContent).join(' '), c.textContent);
          if (v > puntos) { puntos = v; mejor = i; }
        });
        if (mejor < 0) mejor = hayAlguna ? pos : (primeroHacer != null ? Math.max(pos, primeroHacer) : pos);
        deCasillas[mejor].push(c);
        pos = mejor;
        hayAlguna = true;
      });
    }
    /* Las simulaciones sin misión (instalador, averías) dicen ellas en qué
       paso están con data-paso-sim (1, 2…, contando desde el primero). */
    const pasoDeLaSim = () => { const v = parseInt(lab.dataset.pasoSim, 10); return v > 0 ? v - 1 : -1; };
    const sigueSim = diceSuPaso || /^(instalador|averias-instalacion)$/.test(lab.dataset.lab);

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

    const marcada = c => c.classList.contains('sim__casilla--hecha');
    const misionHecha = () => casillas.length > 0 && casillas.every(marcada);
    /* Un paso está hecho si: lo has marcado tú; o la simulación ya ha
       pasado de él (una casilla de un paso de más abajo, o data-paso-sim
       más adelante); o tiene casillas y están todas; o la misión está
       cumplida (todos menos el del cuaderno). */
    const hecho = i => {
      if (hechoMano[i]) return true;
      if (pasos[i].tipo !== 'apunta' && misionHecha()) return true;
      if (deCasillas[i].length && deCasillas[i].every(marcada)) return true;
      for (let j = i + 1; j < total; j++) if (deCasillas[j].some(marcada)) return true;
      const ps = pasoDeLaSim();
      return ps > i;
    };
    const comprobado = i => deCasillas[i].length > 0 || (sigueSim && !/^(apunta|mira)$/.test(pasos[i].tipo));
    /* Dónde tiene que estar la barra: el primer paso que falta. */
    const pasoActual = () => {
      const ps = pasoDeLaSim();
      if (ps >= 0 && !hecho(Math.min(ps, total - 1))) return Math.min(ps, total - 1);
      for (let k = 0; k < total; k++) if (!hecho(k)) return k;
      return total - 1;
    };
    const contador = casillas.length > 0;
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
      /* Un paso con varias cosas que hacer («Arregla cada problema»): la
         lista de esas cosas, con ✓ en las hechas (11/12/2026). */
      const cs = deCasillas[ver];
      if (cs.length > 1) {
        const ul = el('ul', 'pasos-sim__sub');
        cs.forEach(c => {
          const li = el('li', marcada(c) ? 'pasos-sim__sub--hecha' : null);
          li.appendChild(el('span', 'pasos-sim__sub-marca', marcada(c) ? '✓' : ''));
          li.appendChild(el('span', 'solo-lector', marcada(c) ? 'Hecho: ' : 'Pendiente: '));
          li.appendChild(document.createTextNode(c.textContent.replace(/^(Pendiente|Hecho): /, '')));
          ul.appendChild(li);
        });
        ahora.appendChild(ul);
      }
      if (comprobado(ver) && !hecho(ver)) {
        const llevas = cs.length > 1 ? ` Llevas ${cs.filter(marcada).length} de ${cs.length}.` : '';
        ahora.appendChild(el('p', 'pasos-sim__solo', (sigueSim ? 'Pasa solo al siguiente cuando lo hagas en la simulación.' : 'Se marca solo cuando lo hagas bien.') + llevas));
      }
      bAnt.disabled = ver === 0;
      bHecho.classList.add('pasos-sim__boton--si');
      if (hecho(ver)) {
        bHecho.textContent = ver < total - 1 ? 'Siguiente ›' : '✓ Hecho';
        bHecho.disabled = ver === total - 1;
      } else if (comprobado(ver)) {
        /* pasa solo: el botón, discreto, para que no se salten el paso */
        bHecho.textContent = 'Siguiente ›';
        bHecho.disabled = ver === total - 1;
        bHecho.classList.remove('pasos-sim__boton--si');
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

    /* La barra sigue a la simulación (11/12/2026, Carles: los alumnos no
       sabían que había que pulsar los números). Cada vez que se marca o
       desmarca una casilla, o la simulación cambia de pantalla, la barra
       salta sola al primer paso que falta. Los botones siguen ahí por si
       quieren mirar otro paso o marcar uno de 👀 a mano. */
    let ultimo = -2;
    const seguir = () => {
      const ahoraEs = pasoActual();
      const firma = ahoraEs + '|' + casillas.filter(marcada).length + '|' + (lab.dataset.pasoSim || '');
      if (firma === ultimo) return;
      const cambia = ultimo !== -2 && ver !== ahoraEs;
      ultimo = firma;
      ver = ahoraEs;
      pintar();
      /* que se note que ha cambiado de paso */
      if (cambia) {
        barra.classList.remove('pasos-sim--salta');
        void barra.offsetWidth;
        barra.classList.add('pasos-sim--salta');
      }
    };
    const obs = new MutationObserver(seguir);
    casillas.forEach(c => obs.observe(c, { attributes: true, attributeFilter: ['class'] }));
    if (sigueSim) obs.observe(lab, { attributes: true, attributeFilter: ['data-paso-sim'] });
    /* Un paso de mirar (👀) sin casilla se da por hecho en cuanto empiezan
       a usar la pantalla de la simulación. */
    const alUsar = e => {
      if (sigueSim) return; // ahí la simulación ya dice en qué paso está
      if (!e.target.closest('.sim__ventana, .inst__ventana, .sim__pantalla')) return;
      const i = pasoActual();
      if (pasos[i].tipo === 'mira' && !deCasillas[i].length && !hecho(i)) { hechoMano[i] = true; ultimo = -2; seguir(); }
    };
    lab.addEventListener('pointerdown', alUsar);
    lab.addEventListener('keydown', alUsar);
    if (casillas.length) {
      const posit = lab.querySelector('.sim__mision');
      if (posit) posit.classList.add('sim__mision--en-barra');
    }
    /* «↺ Empezar otra vez»: también la barra vuelve al principio. */
    lab.addEventListener('click', e => {
      const b = e.target.closest('button');
      if (b && /empezar otra vez/i.test(b.textContent)) {
        hechoMano.fill(false);
        ultimo = -2;
        setTimeout(seguir, 0);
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
    ver = pasoActual();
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
