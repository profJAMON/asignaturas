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
   - 19/12/2026 (Carles: se pierden y pulsan al azar): botón
     «🧭 ¿Dónde toco?» debajo del paso. Enciende una flecha verde sobre
     lo siguiente que hay que tocar (rutas en js/flechas-sim.js) y se
     apaga al cambiar de paso. Solo sale en los pasos con ruta.
   - 29/12/2026 (Carles): tras FALLOS_FLECHA (3) fallos seguidos en un
     paso, la flecha sale sola. Un fallo es una línea roja en «Lo que
     has hecho» (ctx.falla) o un aviso de error nuevo (ctx.aviso) justo
     después de tocar algo, o pulsar en la pantalla de la simulación
     donde no pasa nada. Al avanzar, la cuenta vuelve a cero.

   Lo llama js/tema.js (pintarLeccion) después de iniciarLaboratorios.
   ============================================================ */
(function () {
  'use strict';

  const TIPOS = /^(simulacion|instalador|averias-instalacion)$/;
  const FALLOS_FLECHA = 3;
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


    /* ---------- Flecha «🧭 ¿Dónde toco?» (19/12/2026) ---------- */
    const clave = lab.dataset.lab === 'simulacion' ? lab.dataset.sim
      : lab.dataset.lab + ':' + (lab.dataset.actividad || lab.dataset.so || lab.dataset.sim || '');
    const rutas = (window.RUTAS_FLECHA || {})[clave] || null;
    const SEL_TEXTO = 'button, a, input, select, textarea, label, summary, [role="menuitem"], [role="tab"], [role="option"], [role="button"], [tabindex], li';
    const seVe = n => {
      if (!n || !n.isConnected || !lab.contains(n) || n.disabled) return false;
      const r = n.getBoundingClientRect();
      if (r.width < 2 || r.height < 2) return false;
      for (let a = n; a && a !== lab; a = a.parentElement) {
        const cs = getComputedStyle(a);
        if (cs.display === 'none' || cs.visibility === 'hidden' || +cs.opacity === 0) return false;
      }
      /* tapado por una ventana o un menú de la simulación: no cuenta */
      const cx = r.left + r.width / 2, cy = r.top + Math.min(r.height / 2, 12);
      if (cx < 0 || cy < 0 || cx > innerWidth || cy > innerHeight) return true;
      const h = document.elementFromPoint(cx, cy);
      if (!h || h === n || n.contains(h) || h.contains(n)) return true;
      return !lab.contains(h) || !!h.closest('.pasos-sim');
    };
    const norm = t => (t || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/\s+/g, ' ').trim();
    function resolver(cosa) {
      if (cosa && typeof cosa === 'object') return (!cosa.si || cosa.si(lab)) ? resolver(cosa.en) : null;
      if (typeof cosa === 'function') { const n = cosa(lab); return seVe(n) ? n : null; }
      const [sel, txt] = String(cosa).split('|');
      let cand = Array.from(lab.querySelectorAll(sel || SEL_TEXTO)).filter(seVe);
      if (txt != null) {
        const t = norm(txt);
        cand = cand.filter(n => norm(n.textContent || n.value || n.getAttribute('aria-label') || n.title).includes(t) ||
          norm(n.getAttribute('aria-label')).includes(t) || norm(n.title).includes(t));
        /* el más pequeño que lo contiene (el botón, no la lista entera) */
        cand = cand.filter(n => !cand.some(m => m !== n && n.contains(m)));
        /* si alguno dice justo eso, ese (para «Ver» no vale «Ver más») */
        const exacto = cand.filter(n => norm(n.textContent || n.value || n.getAttribute('aria-label')) === t);
        if (exacto.length) cand = exacto;
      }
      return cand[0] || null;
    }
    function rutaDelPaso(i) {
      if (!rutas) return null;
      if (rutas.todos) return pasos[i].tipo === 'apunta' ? null : rutas.todos;
      if (rutas.pasos) return rutas.pasos[i] || null;
      const cs = deCasillas[i] || [];
      const pendiente = cs.find(c => !c.classList.contains('sim__casilla--hecha'));
      if (!pendiente) return null;
      return (rutas.mision || [])[casillas.indexOf(pendiente)] || null;
    }
    /* Qué señalar: lo último de la ruta que se ve. Pero si ya han tocado
       algo de la ruta, no más allá de lo que va justo después (así no se
       salta a «Aplicar» o «Pegar», que se ven desde el principio). */
    let tocado = -1, rutaTocada = null;
    function objetivo(i) {
      const ruta = rutaDelPaso(i);
      if (!ruta) return null;
      if (ruta !== rutaTocada) { rutaTocada = ruta; tocado = -1; }
      const vistos = ruta.map(c => resolver(c));
      /* una pestaña o un menú que ya está elegido cuenta como tocado */
      const elegido = n => n && (/--(actual|sel|activa|activo|elegida|elegido|on)\b/.test(n.className) ||
        ['aria-selected', 'aria-pressed', 'aria-current'].some(a => /^(true|page|step)$/.test(n.getAttribute(a) || '')));
      while (tocado + 1 < ruta.length && elegido(vistos[tocado + 1])) tocado++;
      let k = -1;
      if (tocado >= 0) for (let j = Math.min(tocado + 1, ruta.length - 1); j >= 0; j--) if (vistos[j]) { k = j; break; }
      if (k < 0) for (let j = ruta.length - 1; j >= 0; j--) if (vistos[j]) { k = j; break; }
      if (k < 0) return null;
      return { n: vistos[k], pista: ruta[k] && typeof ruta[k] === 'object' ? ruta[k].pista : '' };
    }
    /* lo que tocan dentro de la simulación: ¿es un punto de la ruta? */
    lab.addEventListener('pointerdown', e => {
      if (!flechaOn) return;
      const ruta = rutaDelPaso(flechaPaso);
      if (!ruta) return;
      if (ruta !== rutaTocada) { rutaTocada = ruta; tocado = -1; }
      for (let j = ruta.length - 1; j >= 0; j--) {
        const n = resolver(ruta[j]);
        if (n && n.contains(e.target)) { tocado = j; break; }
      }
    }, true);
    const capa = el('div', 'flecha-sim');
    capa.hidden = true;
    capa.setAttribute('aria-hidden', 'true');
    const anillo = el('div', 'flecha-sim__anillo');
    const flecha = el('div', 'flecha-sim__flecha');
    flecha.innerHTML = '<svg viewBox="0 0 56 64"><path d="M18 3h20v29h15L28 61 3 32h15z"/></svg>';
    const pista = el('span', 'flecha-sim__pista');
    capa.append(anillo, flecha, pista);
    lab.appendChild(capa);
    const bDonde = el('button', 'pasos-sim__donde', '🧭 ¿Dónde toco?');
    bDonde.type = 'button';
    bDonde.setAttribute('aria-pressed', 'false');
    let flechaOn = false, flechaPaso = -1, raf = 0;
    /* fallos seguidos en el paso de ahora, y si la flecha ha salido por ellos */
    let fallos = 0, porFallos = false;
    const avisoFallos = el('p', 'pasos-sim__fallos', `Llevas ${FALLOS_FLECHA} fallos en este paso. Mira la flecha.`);
    function colocar() {
      raf = 0;
      if (!flechaOn) { capa.hidden = true; return; }
      const o = objetivo(flechaPaso);
      if (!o) { capa.hidden = true; raf = requestAnimationFrame(colocar); return; }
      const n = o.n;
      const rl = lab.getBoundingClientRect(), r = n.getBoundingClientRect();
      const rb = barra.getBoundingClientRect();
      const x = r.left - rl.left, y = r.top - rl.top;
      Object.assign(anillo.style, { left: (x - 5) + 'px', top: (y - 5) + 'px', width: (r.width + 10) + 'px', height: (r.height + 10) + 'px' });
      /* encima, salvo que la tape la barra de pasos: entonces debajo */
      const arriba = r.top - 66 < Math.max(rb.bottom, 0) + 4;
      flecha.classList.toggle('flecha-sim__flecha--arriba', arriba);
      const fx = Math.max(-rl.left + 4, Math.min(x + r.width / 2 - 24, rl.width - 52));
      const fy = arriba ? y + r.height + 8 : y - 64;
      Object.assign(flecha.style, { left: fx + 'px', top: fy + 'px' });
      /* «clic derecho», «arrastra»…: una etiqueta junto a la flecha */
      if (pista.textContent !== (o.pista || '')) pista.textContent = o.pista || '';
      pista.hidden = !o.pista;
      if (o.pista) {
        const der = fx + 52 + pista.offsetWidth < rl.width;
        Object.assign(pista.style, { left: (der ? fx + 52 : fx - pista.offsetWidth - 4) + 'px', top: (fy + 14) + 'px' });
      }
      capa.hidden = false;
      raf = requestAnimationFrame(colocar);
    }
    function apagarFlecha() {
      flechaOn = false;
      porFallos = false;
      tocado = -1;
      bDonde.setAttribute('aria-pressed', 'false');
      bDonde.textContent = '🧭 ¿Dónde toco?';
      capa.hidden = true;
      if (raf) { cancelAnimationFrame(raf); raf = 0; }
    }
    function encenderFlecha() {
      flechaOn = true;
      flechaPaso = ver;
      bDonde.setAttribute('aria-pressed', 'true');
      bDonde.textContent = '🧭 Ocultar la flecha';
      if (!raf) raf = requestAnimationFrame(colocar);
    }
    /* que lo señalado no quede tapado por la barra ni fuera de la pantalla */
    function acercar() {
      const o = objetivo(ver);
      if (o) {
        const n = o.n, r = n.getBoundingClientRect();
        if (r.top < barra.getBoundingClientRect().bottom + 70 || r.bottom > innerHeight - 20) n.scrollIntoView({ block: 'center' });
        const falta = barra.getBoundingClientRect().bottom + 75 - n.getBoundingClientRect().top;
        if (falta > 0) window.scrollBy(0, -falta);
      }
    }
    bDonde.addEventListener('click', () => {
      fallos = 0;
      if (flechaOn) { apagarFlecha(); avisoFallos.remove(); } else { encenderFlecha(); acercar(); }
    });
    /* Cada acción (clic, soltar una pieza, Intro) cuenta como mucho un
       fallo. Se mira un momento después: si la acción ha hecho avanzar la
       misión, no es un fallo. Un aviso que ya estaba a la vista solo
       cuenta otra vez si repiten el mismo botón. */
    const textoAviso = n => n.textContent.replace(/\d+/g, '#');
    const avisosMal = () => Array.from(lab.querySelectorAll('.sim__aviso:not(.sim__aviso--ok)')).filter(n => !n.textContent.startsWith('⏳'));
    const rojas = () => lab.querySelectorAll('.sim__registro .sim__mal').length;
    let antes = null, espera = 0, mirar = null, botonFallo = null, avance = 0;
    /* Pulsar donde no pasa nada: tras el clic, ni cambia la pantalla de
       la simulación ni el foco. No cuentan los campos de escribir ni
       salir de uno. Un doble clic es una sola pulsación. */
    const VENTANA = '.sim__ventana, .inst__ventana, .sim__pantalla';
    const CAMPO = 'input, select, textarea, label, [contenteditable]';
    let vacio = null;
    const dibujo = () => Array.from(lab.querySelectorAll('.sim__ventana, .inst__ventana')).map(v => v.innerHTML).join('');
    const foto = () => ({ dibujo: dibujo(), foco: document.activeElement, enCampo: document.activeElement.matches(CAMPO), rojas: rojas(), nodos: new Set(avisosMal()), textos: new Set(avisosMal().map(textoAviso)), avance });
    function mirarFallo(e) {
      const a = antes;
      if (!a) return;
      const b = e.target.closest && e.target.closest('button');
      if (/^(click|contextmenu)$/.test(e.type) && e.target.closest(VENTANA) && !e.target.closest(CAMPO)) a.clic = e.target;
      /* al soltar el ratón llega también el clic: se mira una sola vez */
      clearTimeout(espera);
      mirar = () => {
        clearTimeout(espera);
        antes = null; mirar = null;
        if (a.avance !== avance) { botonFallo = null; return; }
        const nuevos = avisosMal().filter(n => !a.nodos.has(n));
        const clave = b ? b.textContent : null;
        const mal = rojas() > a.rojas || nuevos.some(n => !a.textos.has(textoAviso(n)) || (clave && clave === botonFallo));
        const nada = !mal && a.clic && !a.enCampo && dibujo() === a.dibujo && (document.activeElement === a.foco || !document.activeElement.matches(CAMPO));
        const doble = vacio && vacio.n === a.clic && Date.now() - vacio.t < 500;
        if (!mal && !nada) {
          if (doble) fallos = Math.max(0, fallos - 1); // el segundo clic sí ha hecho algo
          vacio = null;
          return;
        }
        if (nada && doble) return;
        vacio = nada ? { n: a.clic, t: Date.now() } : null;
        if (mal) botonFallo = clave;
        fallos++;
        if (fallos < FALLOS_FLECHA || flechaOn) return;
        if (!rutaDelPaso(ver) || hecho(ver)) ver = pasoActual();
        if (!rutaDelPaso(ver) || hecho(ver)) return;
        porFallos = true;
        encenderFlecha();
        pintar();
        acercar();
      };
      espera = setTimeout(mirar, 120);
    }
    /* .lab__fila fuera de la ventana es la de «Empezar otra vez» */
    const enPantalla = e => !!e.target.closest(VENTANA) || !e.target.closest('.pasos-sim, .lab__fila');
    /* la foto de antes, en captura: todavía no ha pasado nada */
    ['pointerdown', 'keydown', 'click', 'contextmenu'].forEach(t => lab.addEventListener(t, e => {
      if (!enPantalla(e) || (t === 'keydown' && e.key !== 'Enter')) return;
      if (t === 'pointerdown' && mirar) mirar(); // tocan muy deprisa
      if (!antes || t === 'pointerdown') antes = foto();
      if (t !== 'pointerdown') mirarFallo(e);
    }, true));
    window.addEventListener('pointerup', e => { if (antes && lab.isConnected) mirarFallo(e); });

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
      /* la flecha es de un paso: al cambiar de paso se apaga */
      if (flechaOn && flechaPaso !== ver) apagarFlecha();
      if (flechaOn && rutaDelPaso(ver) == null) apagarFlecha();
      if (comprobado(ver) && !hecho(ver)) {
        const llevas = cs.length > 1 ? ` Llevas ${cs.filter(marcada).length} de ${cs.length}.` : '';
        ahora.appendChild(el('p', 'pasos-sim__solo', (sigueSim ? 'Pasa solo al siguiente cuando lo hagas en la simulación.' : 'Se marca solo cuando lo hagas bien.') + llevas));
      }
      if (rutaDelPaso(ver) && !hecho(ver)) {
        const f = el('div', 'pasos-sim__ayuda');
        if (porFallos) f.appendChild(avisoFallos);
        f.appendChild(bDonde);
        ahora.appendChild(f);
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
      fallos = 0;
      avance++;
      if (porFallos) apagarFlecha(); // ha avanzado: vuelve a intentarlo solo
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
