/* ============================================================
   Averías para abrir el repaso de cada unidad (22/12/2026, Carles)
   ============================================================
   El repaso empieza con avisos de avería: el alumno ve los
   conceptos de la unidad resolviendo casos. Va en tema.html
   después de js/simulador.js (usa su marco).

   Cada aviso: 1) leer qué pasa, 2) mirar con un aparato (cada uno
   cuesta minutos), 3) arreglar. No se arregla nada sin haber visto
   antes el fallo, y un arreglo malo suma 20 minutos sin red: así no
   sirve pulsar al azar.

   Otra unidad = otro registrarAverias(nombre, datos):
     ventana, sitio, foto { src, alt }, luces [[x %, y %, nombre], …]
     mirar:    [{ id, icono, nombre, min }]
     arreglos: [{ id, nombre }]          (los mismos en todos los avisos)
     avisos:   [{ quien, texto, estado: 'apagado' | 'ratos', luz,
                  fallo: 'id del aparato que lo enseña',
                  vistas: { id: { html, texto } },
                  cuenta: { en, pregunta, opciones: [[texto, bien, porque]] },  // opcional
                  arreglo: 'id', porque, no: { id: 'por qué no' },
                  sesion: { id, nombre } }]
     mision:   [una frase por aviso]

   Colores: --av-* y los de siempre (--fibra-*, --conector-*,
   --sim-*). No guarda nada en el navegador.
   ============================================================ */
(function () {
  'use strict';
  if (typeof window.registrarSimulacion !== 'function') return;

  const COSTE_BIEN = 5;
  const COSTE_MAL = 20;

  function registrarAverias(nombre, d) {
    /* Lo que se tarda mirando en orden, de lo fácil a lo difícil */
    const enOrden = d.avisos.reduce((t, a) => {
      const usar = [a.fallo].concat(a.cuenta ? [a.cuenta.en] : []);
      const hasta = Math.max(...usar.map(id => d.mirar.findIndex(m => m.id === id)));
      return t + d.mirar.slice(0, hasta + 1).reduce((s, m) => s + m.min, 0) + COSTE_BIEN;
    }, 0);

    registrarSimulacion(nombre, {
      ventana: d.ventana,
      mision: d.mision,
      final: d.final,
      crear(ctx) {
        const { el, boton, pantalla } = ctx;
        const caja = el('div', 'av');
        pantalla.appendChild(caja);
        let n = 0;
        let minutos = 0;

        function pintar(conFoco) {
          const a = d.avisos[n];
          const vistos = new Set();
          let cuentaHecha = !a.cuenta;
          let resuelto = false;
          caja.innerHTML = '';

          const cab = el('div', 'av__cab');
          const titulo = el('p', 'av__num', `Aviso ${n + 1} de ${d.avisos.length}`);
          titulo.tabIndex = -1;
          const reloj = el('p', 'av__reloj');
          cab.append(titulo, reloj);
          caja.appendChild(cab);
          const pintaReloj = () => { reloj.textContent = `⏱ ${minutos} min ${d.sitio}`; };
          pintaReloj();

          const parte = el('div', 'av__parte');
          const foto = el('div', 'av__foto');
          const img = document.createElement('img');
          Object.assign(img, { src: d.foto.src, alt: d.foto.alt, width: 900, height: 508 });
          foto.appendChild(img);
          const luces = d.luces.map(([x, y, quien]) => {
            const l = el('span', 'av__luz');
            l.style.setProperty('--x', x + '%');
            l.style.setProperty('--y', y + '%');
            l.quien = quien;
            foto.appendChild(l);
            return l;
          });
          const poner = (estado, texto) => luces.forEach(l => {
            l.className = `av__luz av__luz--${estado}`;
            l.textContent = `${l.quien}: ${texto}`;
          });
          poner(a.estado, a.luz);
          const dice = el('div', 'av__dice');
          dice.appendChild(el('p', 'av__quien', a.quien));
          dice.appendChild(el('p', 'av__texto', a.texto));
          parte.append(foto, dice);
          caja.appendChild(parte);

          caja.appendChild(el('p', 'sim__h', '1. Mira: ¿con qué?'));
          const filaMirar = el('div', 'av__botones av__mirar');
          filaMirar.setAttribute('role', 'group');
          filaMirar.setAttribute('aria-label', 'Mirar con un aparato');
          caja.appendChild(filaMirar);
          const vista = el('div', 'av__vista');
          vista.setAttribute('aria-live', 'polite');
          vista.appendChild(el('p', 'sim__ayuda', 'Aún no has mirado nada. Empieza por lo más fácil.'));
          caja.appendChild(vista);

          caja.appendChild(el('p', 'sim__h', '2. Arregla: ¿qué haces?'));
          const filaArreglos = el('div', 'av__botones av__arreglos');
          filaArreglos.setAttribute('role', 'group');
          filaArreglos.setAttribute('aria-label', 'Arreglos');
          caja.appendChild(filaArreglos);
          const dicho = el('div', 'av__dicho');
          caja.appendChild(dicho);

          /* Dónde va la flecha «¿Dónde toco?» (js/flechas-sim.js) */
          const listo = () => vistos.has(a.fallo) && cuentaHecha;
          const ahora = () => {
            caja.dataset.toca = resuelto ? 'siguiente' : listo() ? 'arreglos'
              : (!cuentaHecha && vista.querySelector('.av__opciones')) ? 'opciones' : 'mirar';
          };

          function pintarCuenta() {
            const c = a.cuenta;
            vista.appendChild(el('p', 'av__pregunta', c.pregunta));
            const ops = el('div', 'av__botones av__opciones');
            const res = el('div');
            c.opciones.forEach(([texto, bien, porque]) => {
              const b = boton(texto);
              b.setAttribute('translate', 'no');
              b.addEventListener('click', () => {
                res.innerHTML = '';
                res.appendChild(ctx.aviso(porque, bien ? 'ok' : ''));
                if (bien) {
                  cuentaHecha = true;
                  ops.querySelectorAll('button').forEach(o => { o.disabled = true; });
                  b.classList.add('lab__boton--activo');
                  ctx.apunta(`Margen: ${texto}.`);
                } else {
                  ctx.falla(`Margen: ${texto}. No sale.`);
                }
                ahora();
              });
              ops.appendChild(b);
            });
            vista.append(ops, res);
          }

          d.mirar.forEach(m => {
            const b = boton('');
            b.append(el('span', 'av__icono', m.icono), el('span', null, m.nombre), el('small', null, `${m.min} min`));
            b.firstChild.setAttribute('aria-hidden', 'true');
            b.setAttribute('aria-pressed', 'false');
            b.addEventListener('click', () => {
              filaMirar.querySelectorAll('button').forEach(o => {
                o.classList.toggle('lab__boton--activo', o === b);
                o.setAttribute('aria-pressed', String(o === b));
              });
              const v = a.vistas[m.id];
              if (!vistos.has(m.id)) {
                vistos.add(m.id);
                if (!resuelto) { minutos += m.min; pintaReloj(); }
                ctx.apunta(`${m.nombre} (${m.min} min).`);
              }
              vista.innerHTML = v.html;
              vista.appendChild(el('p', 'av__ves', v.texto));
              dicho.innerHTML = '';
              if (a.cuenta && a.cuenta.en === m.id && !cuentaHecha) pintarCuenta();
              ahora();
            });
            filaMirar.appendChild(b);
          });

          d.arreglos.forEach(r => {
            const b = boton(r.nombre);
            b.addEventListener('click', () => {
              dicho.innerHTML = '';
              /* Primero se ve el fallo. El aviso es el mismo para todos
                 los arreglos: no dice si este era el bueno. */
              if (!vistos.has(a.fallo)) {
                dicho.appendChild(ctx.aviso('Todavía no has visto el fallo. Mira con otro aparato antes de tocar nada.', 'cuidado'));
                return;
              }
              if (!cuentaHecha) {
                dicho.appendChild(ctx.aviso('Te falta la cuenta del margen: usa el medidor.', 'cuidado'));
                return;
              }
              if (r.id !== a.arreglo) {
                minutos += COSTE_MAL;
                pintaReloj();
                b.disabled = true;
                ctx.falla(`${r.nombre}: no era eso (+${COSTE_MAL} min).`);
                dicho.appendChild(ctx.aviso(`${a.no[r.id]} Has perdido ${COSTE_MAL} minutos.`));
                return;
              }
              resuelto = true;
              minutos += COSTE_BIEN;
              pintaReloj();
              poner('bien', 'funciona');
              filaArreglos.querySelectorAll('button').forEach(o => { o.disabled = true; });
              b.classList.add('lab__boton--activo');
              const ok = ctx.aviso(`✓ ${a.porque}`, 'ok');
              dicho.appendChild(ok);
              const repasa = el('p', 'sim__ayuda', '¿Te ha costado? Vuelve a la ');
              const enlace = el('a', null, a.sesion.nombre);
              enlace.href = `tema.html?id=${a.sesion.id}`;
              repasa.append(enlace, '.');
              dicho.appendChild(repasa);
              if (n < d.avisos.length - 1) {
                const s = boton('Siguiente aviso ›');
                s.classList.add('av__siguiente');
                /* La casilla se marca al pasar de aviso: así la barra de
                   pasos no se adelanta a lo que hay en pantalla. */
                s.addEventListener('click', () => { ctx.cumple(n); n += 1; pintar(true); });
                dicho.appendChild(s);
              } else {
                dicho.appendChild(el('p', 'av__total', `En total, ${minutos} min ${d.sitio}. Mirando en orden, de lo fácil a lo difícil, salen ${enOrden}.`));
              }
              ctx.apunta(`Aviso ${n + 1} arreglado: ${r.nombre.toLowerCase()}.`);
              if (n === d.avisos.length - 1) ctx.cumple(n);
              ahora();
            });
            filaArreglos.appendChild(b);
          });

          ahora();
          if (conFoco) {
            titulo.focus({ preventScroll: true });
            titulo.scrollIntoView({ block: 'center' });
          }
        }
        pintar(false);
      },
    });
  }
  window.registrarAverias = registrarAverias;

  /* ============================================================
     UT4 · Fibra óptica (repaso)
     ============================================================ */
  const T = (x, y, t, clase) => `<text x="${x}" y="${y}" text-anchor="middle" class="${clase || 'av-t'}">${t}</text>`;

  /* El enlace de cerca. o.lat = color del latiguillo del edificio A;
     o.cruz = sus dos fibras se cruzan; o.tapa = el armario tapa el de B. */
  function cables(o) {
    const lat = o.lat || 'amarillo';
    const hilo = (d, c) => `<path d="${d}" class="av-hilo av-hilo--${c}"></path>`;
    const con = (x, y) => `<rect x="${x - 9}" y="${y - 7}" width="18" height="14" rx="2" class="av-upc"></rect>`;
    const [y1, y2] = [88, 138];
    const [a1, a2] = o.cruz ? [y2, y1] : [y1, y2];
    const sw = (x, t) => `<rect x="${x}" y="52" width="120" height="122" rx="8" class="av-caja"></rect>${T(x + 60, 40, t)}`;
    const panel = x => `<rect x="${x - 10}" y="60" width="20" height="106" rx="3" class="av-panel"></rect>`;
    const alt = `El enlace de cerca: switch A, latiguillo ${lat}, troncal amarilla, latiguillo amarillo y switch B. `
      + (o.cruz ? 'El TX de A acaba en el TX de B.' : 'El TX de cada lado acaba en el RX del otro.')
      + (o.tapa ? ' El latiguillo de B pasa por detrás del armario y no se ve.' : '');
    return `<svg viewBox="0 0 720 215" role="img" aria-label="${alt}" translate="no" class="av-svg">`
      + sw(8, 'Edificio A') + sw(592, 'Edificio B') + panel(260) + panel(460)
      + hilo(`M128 ${y1} C 190 ${y1} 190 ${a1} 250 ${a1}`, lat) + hilo(`M128 ${y2} C 190 ${y2} 190 ${a2} 250 ${a2}`, lat)
      + hilo(`M270 ${y1} H450`, 'amarillo') + hilo(`M270 ${y2} H450`, 'amarillo')
      + hilo(`M470 ${y1} H592`, 'amarillo') + hilo(`M470 ${y2} H592`, 'amarillo')
      + [137, 246, 274, 446, 474, 583].map(x => con(x, y1) + con(x, y2)).join('')
      + (o.tapa ? `<rect x="496" y="52" width="66" height="122" rx="4" class="av-tapa"></rect>${T(529, 118, 'armario', 'av-t av-t--peq')}` : '')
      + T(98, y1 + 6, 'TX') + T(98, y2 + 6, 'RX') + T(622, y1 + 6, 'RX') + T(622, y2 + 6, 'TX')
      + T(190, 200, 'latiguillo', 'av-t av-t--peq') + T(360, 200, 'troncal', 'av-t av-t--peq') + T(530, 200, 'latiguillo', 'av-t av-t--peq')
      + '</svg>';
  }

  /* La punta de los dos conectores, ampliada */
  function microscopio(sucio) {
    const punta = (x, t, mal) => `<circle cx="${x}" cy="98" r="66" class="av-ferula"></circle><circle cx="${x}" cy="98" r="24" class="av-reves"></circle><circle cx="${x}" cy="98" r="5" class="av-nucleo"></circle>`
      + (mal ? [[-3, -4, 9], [15, 11, 6], [-22, 14, 7], [28, -25, 5], [-36, -20, 6], [6, 36, 5], [40, 18, 4]].map(([dx, dy, r]) => `<circle cx="${x + dx}" cy="${98 + dy}" r="${r}" class="av-mota"></circle>`).join('') : '')
      + T(x, 198, t);
    return `<svg viewBox="0 0 720 215" role="img" aria-label="Las puntas de los dos conectores ampliadas. La de A está limpia. ${sucio ? 'La de B tiene motas oscuras encima del núcleo.' : 'La de B también está limpia.'}" translate="no" class="av-svg">`
      + punta(210, 'Conector A') + punta(510, 'Conector B', sucio) + '</svg>';
  }

  const LASER_BIEN = '<svg viewBox="0 0 720 215" role="img" aria-label="El localizador visual mete luz roja por un extremo y sale entera por el otro" translate="no" class="av-svg">'
    + '<rect x="40" y="88" width="130" height="34" rx="14" class="av-panel"></rect><path d="M170 105 H600" class="av-hilo av-hilo--amarillo"></path><circle cx="612" cy="105" r="16" class="av-laser"></circle>'
    + T(105, 158, 'localizador') + T(612, 158, 'sale la luz') + '</svg>';
  const LASER_CURVA = '<img class="av-img" src="data/instalaciones/fibra-optica/img/u4/localizador-visual.webp" width="900" height="508" alt="El localizador visual enchufado a un latiguillo amarillo. A mitad del cable, en un doblez muy cerrado, se escapa una luz roja">';

  function medidor(db) {
    return `<svg viewBox="0 0 720 215" role="img" aria-label="El ticket dice que se pierden 3 dB. El medidor marca ${db} dB. El módulo aguanta 10 dB" translate="no" class="av-svg">`
      + [['Ticket', '3 dB', 130], ['Medidor', `${db} dB`, 360], ['El módulo aguanta', '10 dB', 590]].map(([t, v, x], i) =>
        `<rect x="${x - 98}" y="62" width="196" height="96" rx="10" class="${i === 1 ? 'av-pantalla' : 'av-caja'}"></rect>${T(x, 46, t)}${T(x, 124, v, i === 1 ? 'av-t av-t--cifra av-t--medida' : 'av-t av-t--cifra')}`).join('')
      + '</svg>';
  }

  const LIMPIO = { html: microscopio(false), texto: 'Las dos puntas están limpias.' };
  const ENTERO = { html: LASER_BIEN, texto: 'La luz roja llega entera al otro lado. No se escapa por el camino.' };
  const BIEN_PUESTO = { html: cables({}), texto: 'Los tres cables son amarillos, y el TX de un lado va al RX del otro.' };

  registrarAverias('averias-fibra', {
    ventana: 'Avisos de avería · Fibra entre edificios',
    sitio: 'con mala red',
    foto: {
      src: 'data/instalaciones/fibra-optica/img/u4/enlace-dos-armarios.webp',
      alt: 'Dos armarios de red en dos edificios, unidos por un cable de fibra enterrado',
    },
    luces: [[21, 9, 'A'], [79, 9, 'B']],
    mision: [
      'Aviso 1: arregla el enlace que no enciende desde que cambiaron un cable.',
      'Aviso 2: arregla el enlace recién montado.',
      'Aviso 3: arregla el enlace que va a ratos desde que lo desenchufaron.',
      'Aviso 4: calcula el margen y arregla el enlace que va fatal desde que movieron el armario.',
    ],
    final: 'Los cuatro avisos están arreglados. Has usado casi toda la unidad: colores de la fibra, conectores, TX y RX, margen y aparatos.',
    mirar: [
      { id: 'cables', icono: '👀', nombre: 'Los cables, de cerca', min: 2 },
      { id: 'micro', icono: '🔬', nombre: 'Microscopio', min: 5 },
      { id: 'laser', icono: '🔦', nombre: 'Localizador visual', min: 10 },
      { id: 'medidor', icono: '📟', nombre: 'Medidor de potencia', min: 15 },
    ],
    arreglos: [
      { id: 'latiguillo', nombre: 'Poner otro latiguillo, del color de la troncal' },
      { id: 'vuelta', nombre: 'Dar la vuelta a la pareja en un extremo' },
      { id: 'limpiar', nombre: 'Limpiar el conector con su limpiador' },
      { id: 'soplar', nombre: 'Soplar el conector' },
      { id: 'curva', nombre: 'Deshacer la curva cerrada' },
      { id: 'verde', nombre: 'Poner un conector verde' },
    ],
    avisos: [
      {
        quien: 'Secretaría', texto: 'Ayer cambiaron un cable del armario A. Desde entonces no tenemos red.',
        estado: 'apagado', luz: 'apagado', fallo: 'cables', arreglo: 'latiguillo',
        vistas: {
          cables: { html: cables({ lat: 'aguamarina' }), texto: 'Fíjate en el color de cada cable.' },
          micro: LIMPIO, laser: ENTERO,
          medidor: { html: medidor(22), texto: 'Se pierde muchísima luz. El medidor dice cuánta, pero no por qué.' },
        },
        porque: 'La troncal es monomodo (amarilla) y el latiguillo era multimodo (aguamarina). No se mezclan, aunque el conector encaje.',
        no: {
          vuelta: 'El TX ya iba al RX.', limpiar: 'Los conectores no tienen la culpa.',
          soplar: 'Un conector no se sopla nunca: lo ensucias.', curva: 'No hay ninguna curva cerrada.',
          verde: 'Verde solo con verde. Aquí todos los conectores son azules.',
        },
        sesion: { id: 'inst-u4-monomodo-multimodo', nombre: 'Sesión 2' },
      },
      {
        quien: 'Biblioteca', texto: 'Hoy han montado nuestro enlace. Todo es nuevo, pero no enciende.',
        estado: 'apagado', luz: 'apagado', fallo: 'cables', arreglo: 'vuelta',
        vistas: {
          cables: { html: cables({ cruz: true }), texto: 'Sigue con el dedo cada fibra, de un switch al otro.' },
          micro: LIMPIO, laser: ENTERO,
          medidor: { html: medidor(3), texto: 'Se pierde lo mismo que dice el ticket. La luz llega bien.' },
        },
        porque: 'El TX iba al TX: los dos hablaban por la misma fibra y nadie escuchaba. Ahora el TX de cada lado va al RX del otro.',
        no: {
          latiguillo: 'Los tres cables ya son amarillos.', limpiar: 'Las puntas ya estaban limpias.',
          soplar: 'Un conector no se sopla nunca: lo ensucias.', curva: 'No hay ninguna curva cerrada.',
          verde: 'Verde solo con verde. Aquí todos los conectores son azules.',
        },
        sesion: { id: 'inst-u4-empalmes-equipos', nombre: 'Sesión 4' },
      },
      {
        quien: 'Taller', texto: 'Ayer desenchufaron la fibra y la dejaron sin tapón encima de la mesa. Hoy la red va a ratos.',
        estado: 'ratos', luz: 'a ratos', fallo: 'micro', arreglo: 'limpiar',
        vistas: {
          cables: BIEN_PUESTO,
          micro: { html: microscopio(true), texto: 'Compara las dos puntas.' },
          laser: ENTERO,
          medidor: { html: medidor(8), texto: 'Se pierde más de lo que dice el ticket. El medidor no dice por qué.' },
        },
        porque: 'El conector estaba sucio, que es el fallo número uno. Se limpia con su limpiador y, si no se usa, se le pone el tapón.',
        no: {
          latiguillo: 'Los tres cables ya son amarillos.', vuelta: 'El TX ya iba al RX.',
          soplar: 'Soplando le echas saliva y polvo: ahora está peor.', curva: 'No hay ninguna curva cerrada.',
          verde: 'Verde solo con verde. Aquí todos los conectores son azules.',
        },
        sesion: { id: 'inst-u4-conectores-empalmes', nombre: 'Sesión 3' },
      },
      {
        quien: 'Gimnasio', texto: 'El lunes movieron el armario B para pintar la pared. La red va fatal desde ese día.',
        estado: 'ratos', luz: 'a ratos', fallo: 'laser', arreglo: 'curva',
        vistas: {
          cables: { html: cables({ tapa: true }), texto: 'Los colores están bien, y el TX va al RX. Pero el armario tapa un trozo de cable.' },
          micro: LIMPIO,
          laser: { html: LASER_CURVA, texto: 'Detrás del armario, la luz roja se escapa.' },
          medidor: { html: medidor(9), texto: 'Se pierde mucho más de lo que dice el ticket.' },
        },
        cuenta: {
          en: 'medidor',
          pregunta: '¿Cuánto margen queda? Lo que aguanta el módulo menos lo que se pierde.',
          opciones: [
            ['7 dB', false, 'Has restado el ticket. Usa lo que marca el medidor: es lo que se pierde de verdad.'],
            ['1 dB', true, '10 − 9 = 1 dB. Entre 0 y 3: ámbar. Funciona, pero muy justo.'],
            ['19 dB', false, 'Has sumado. El margen se resta.'],
          ],
        },
        porque: 'Al mover el armario doblaron la fibra y la luz se escapaba por la curva. Sin la curva se pierden 3 dB: margen de 7 dB, verde.',
        no: {
          latiguillo: 'Los tres cables ya son amarillos.', vuelta: 'El TX ya iba al RX.',
          limpiar: 'Las puntas ya estaban limpias.', soplar: 'Un conector no se sopla nunca: lo ensucias.',
          verde: 'Verde solo con verde. Aquí todos los conectores son azules.',
        },
        sesion: { id: 'inst-u4-aparatos-medida', nombre: 'Sesión 6' },
      },
    ],
  });
})();
