/* Pinta tema.html a partir del parámetro ?id=.
   1. Pinta la barra lateral (Temario), marcando esta sesión como activa.
   2. Busca en data/curso.json a qué unidad pertenece.
   3. Carga los datos desde data/unidades/<unidad>/<id>.json.
   4. El contenido de la lección vive en un archivo .html hermano
      (data/unidades/<unidad>/<id>.html) — así se puede editar como HTML
      normal, con saltos de línea reales. Si ese archivo no existe,
      se usa el campo "contenido" del json como respaldo (formato antiguo).
   5. Agrupa cada h3 y su contenido en un contenedor "subseccion" (sangría visual).
   6. Genera el índice "En esta página" a partir de los h2/h3 del contenido. */

const ICONOS = { pdf: 'PDF', enlace: 'WEB', video: 'VID' };

async function cargarTema() {
  const params = new URLSearchParams(window.location.search);
  const id = params.get('id');
  const raiz = document.getElementById('tema-raiz');

  if (!id) {
    cargarBarraLateral(null, asignaturaDeLaUrl());
    raiz.innerHTML = '<p class="vacio">No se ha especificado ninguna sesión.</p>';
    return;
  }

  try {
    /* La sesión puede ser de cualquier asignatura: se busca en todas,
       así los enlaces antiguos (sin ?a=) siguen funcionando. */
    const ubicacion = await localizarSesion(id, asignaturaDeLaUrl());

    if (!ubicacion) {
      cargarBarraLateral(null, asignaturaDeLaUrl());
      raiz.innerHTML = '<p class="vacio">No se ha encontrado esta sesión.</p>';
      return;
    }

    const { asignatura, unidad: unidadDeLaSesion } = ubicacion;
    cargarBarraLateral(id, asignatura);

    /* Ahora ya se sabe de qué asignatura es esta sesión, así que la
       barra de arriba puede dejar de enseñar la versión neutra.
       Ver js/barra.js. */
    if (typeof pintarBarra === 'function') pintarBarra(asignatura);

    const enlaceVolver = document.getElementById('tema-volver');
    if (enlaceVolver) {
      enlaceVolver.href = urlPortadaAsignatura(asignatura);
      enlaceVolver.textContent = `← ${asignatura.nombre}`;
    }

    const sesionResp = await fetch(rutaSesionJson(asignatura, unidadDeLaSesion.id, id));

    if (!sesionResp.ok) {
      raiz.innerHTML = '<p class="vacio">No se ha encontrado esta sesión.</p>';
      return;
    }
    const tema = await sesionResp.json();

    /* Sesiones especiales (p. ej. "especial": "navidad" en el .json):
       solo ellas cargan su hoja de estilo, css/especial-<nombre>.css,
       que se activa con <html data-especial="<nombre>">. */
    if (tema.especial && /^[a-z-]+$/.test(tema.especial)) {
      const hoja = document.createElement('link');
      hoja.rel = 'stylesheet';
      hoja.href = `css/especial-${tema.especial}.css`;
      document.head.appendChild(hoja);
      document.documentElement.dataset.especial = tema.especial;
    }

    let contenidoHtml = tema.contenido || '';
    if (!contenidoHtml) {
      // Formato nuevo: el contenido vive en un archivo .html hermano del .json.
      const leccionResp = await fetch(rutaSesionHtml(asignatura, unidadDeLaSesion.id, id));
      if (leccionResp.ok) contenidoHtml = await leccionResp.text();
    }

    document.title = `${tema.titulo} · ${asignatura.nombre}`;
    document.getElementById('tema-unidad').textContent = unidadDeLaSesion.titulo;
    pintarAsignaturaCabecera(asignatura);
    if (typeof pintarEscenaCabecera === 'function') {
      pintarEscenaCabecera(document.querySelector('.card--sesion'), iconoDeUnidad(unidadDeLaSesion.id, asignatura.id));
    }
    /* Cabecera: pizarra en los repasos ("repaso": true en el .json de la
       sesión) o ilustración de Canva de la unidad ("ilustracion" en
       data/curso-*.json). Las sesiones especiales llevan la suya.
       Estilos en css/cabeceras.css. */
    const cabeceraSesion = document.querySelector('.card--sesion');
    if (cabeceraSesion && !tema.especial) {
      if (tema.repaso) {
        cabeceraSesion.classList.add('card--repaso');
      } else if (unidadDeLaSesion.ilustracion) {
        cabeceraSesion.classList.add('card--ilustrada');
        // URL absoluta: un url() relativo dentro de una variable se
        // resolvería desde css/ (donde se usa) y no encontraría la imagen.
        const rutaIlustracion = new URL(unidadDeLaSesion.ilustracion, document.baseURI).href;
        cabeceraSesion.style.setProperty('--unidad-img', `url("${rutaIlustracion}")`);
      }
    }
    document.getElementById('tema-titulo').textContent = pintarCabeceraSesion(tema.titulo);
    document.getElementById('tema-descripcion').textContent = tema.descripcion || '';

    /* Para el "sigue donde lo dejaste": uno por asignatura, en la
       portada general y en la de cada asignatura.
       Ver js/asignaturas.js y js/main.js. */
    guardarUltimaSesion({
      id,
      titulo: tema.titulo,
      asignatura: asignatura.id,
      unidad: unidadDeLaSesion.titulo,
      /* El día, para poder decir "lo dejaste aquí el jueves". Se guarda
         en ISO local, no con toISOString(), que se va a UTC y de noche
         cambia de día. */
      fecha: typeof calendarioRitmo !== 'undefined' && calendarioRitmo
        ? calendarioRitmo.hoyIso()
        : null,
    });

    /* Qué sesión es esta, a la vista de todos. Lo usan las actividades
       para recordar lo contestado (ver js/actividades.js) y el resto
       de este archivo. */
    window.SESION_ACTUAL = id;

    pintarLeccion(contenidoHtml);
    /* Campus: cuadros para responder las preguntas en la web, si el
       alumno ha entrado y cursa esta asignatura. Ver js/campus-actividades.js. */
    if (typeof window.campusActividades === 'function') {
      window.campusActividades(document.getElementById('leccion-contenido'), asignatura, id);
    }
    pintarMateriales(tema.materiales || []);
    pintarActividades(tema.actividades || []);
    pintarIndicePagina();

    /* Por aquí ya pasó. Se marca al abrirla, no al terminarla: la web
       no sabe cuándo se ha terminado una sesión. Ver js/progreso.js. */
    if (window.progreso) window.progreso.marcarVisitada(id);

    /* El pie con la anterior y la siguiente, y la oferta de volver
       donde lo dejó. Los dos van al final a propósito: necesitan la
       página ya montada para medirla. */
    await pintarPasos(asignatura, id);
    vigilarLectura(id);

    /* Fecha prevista de esta sesión (asignaturas con calendario, ver js/calendario.js).
       Si ese archivo no está cargado en esta página, no hace nada. */
    /* El selector 1r/2n vive en la cabecera de la asignatura, no en la
       barra lateral: solo se pinta si ESTA asignatura tiene grupos. */
    if (typeof pintarSelectorGrupo === 'function') pintarSelectorGrupo(asignatura.id);
    if (typeof pintarFechaPrevista === 'function') {
      pintarFechaPrevista(asignatura.id, id, unidadDeLaSesion.id);
    }
    /* El aviso grande «Examen … · faltan N días» de cada sesión se quitó
       el 09/12/2026 (Carles): los exámenes se avisan con los post-its
       del tablón de avisos del campus. */

    /* La sesión se ha cargado por fetch, después de la primera pasada del
       traductor: hay que avisarle de que hay texto nuevo en pantalla. */
    if (typeof protegerCodigo === 'function') protegerCodigo(document.body);
    if (typeof retraducir === 'function') retraducir();
  } catch (error) {
    raiz.innerHTML = '<p class="vacio">No se ha podido cargar la sesión. Si estás probando el sitio en tu ordenador, recuerda abrirlo con un servidor local (ver README).</p>';
    console.error(error);
  }
}

/* La cabecera de la sesión: el número grande y el título ya sin él.

   El número sale del TÍTULO, no del id. Es la única fuente que sirve
   para las tres asignaturas: los id de instalaciones van por unidad
   ("inst-u4-hoja-practica") y no llevan el número de sesión, pero el
   título sí ("Sesión 5 — Práctica en papel"). Conviven dos maneras de
   escribirlo ("Sesión 5 — ..." y "Sesión 1. ..."), así que el
   separador puede ser raya, guion, punto o dos puntos. El número
   puede llevar una letra («9b») y otra cifra detrás («3D1», las
   sesiones de la impresora 3D de Proyecto, 25/11/2026).

   Lo que no empieza así (glosarios, "Formas de evaluar", "Cómo se
   evalúa") se queda sin número: se esconde el hueco y el título se
   pinta entero, que es como estaba antes.

   Devuelve el título que hay que enseñar. */
function pintarCabeceraSesion(titulo) {
  const caja = document.getElementById('tema-numero');
  const cifra = document.getElementById('tema-numero-cifra');
  const texto = titulo || '';
  const encontrado = /^sesi[oó]n\s*(\d+[a-z]?\d*)\s*[—–\-.:]\s*(.+)$/i.exec(texto.trim());

  if (!caja || !cifra) return texto;

  if (!encontrado) {
    caja.hidden = true;
    return texto;
  }

  /* Un solo dígito se escribe con cero delante ("05"), que en
     monoespaciada queda mucho mejor que un "5" suelto. */
  const numero = encontrado[1];
  cifra.textContent = numero.length === 1 ? `0${numero}` : numero;
  caja.hidden = false;

  /* El título pierde su "Sesión 5 —" para no decir dos veces lo mismo
     al lado del número. En la pestaña del navegador se queda entero. */
  return encontrado[2];
}

function pintarLeccion(contenidoHtml) {
  if (!contenidoHtml) return;
  const contenedor = document.getElementById('leccion-contenido');
  contenedor.innerHTML = contenidoHtml;
  agruparSubsecciones(contenedor);
  /* Preguntas por el camino: cabecera de cada una y lista del final. */
  pintarPreguntas(contenedor);
  /* Actividades, retos y ejercicios resaltados + enlace desde la pregunta. */
  marcarTareas(contenedor);
  /* Pasos de las actividades (ol.instr): el contador empieza en su start. */
  contenedor.querySelectorAll('ol.instr').forEach((ol) => ol.style.setProperty('--start', ol.start || 1));
  /* «📋 Cómo trabajar esta sesión» en pasos con dibujo. */
  pintarComoTrabajar(contenedor);
  /* Carruseles de diapositivas paso a paso. Ver js/diapos.js. */
  if (typeof iniciarDiapos === 'function') iniciarDiapos(contenedor);
  /* Animaciones que se mueven solas (con ‹ ⏸ ›). Ver js/animaciones.js. */
  if (typeof iniciarAnimaciones === 'function') iniciarAnimaciones(contenedor);
  /* «Toca y mira»: código que se puede cambiar con su resultado. Ver js/probador.js. */
  if (typeof iniciarProbadores === 'function') iniciarProbadores(contenedor);
  /* Laboratorios de teoría (terminal, URL, petición, viaje). Ver js/laboratorios.js. */
  if (typeof iniciarLaboratorios === 'function') iniciarLaboratorios(contenedor);
  /* Pasos de la actividad en una barra fija dentro de su simulación. Ver js/pasos-sim.js. */
  if (typeof iniciarPasosSim === 'function') iniciarPasosSim(contenedor);
  /* Escenas guiadas y preguntas de votación (clase en la pantalla grande). Ver js/escenas.js. */
  if (typeof iniciarEscenas === 'function') iniciarEscenas(contenedor);
  /* Marca código y salidas como no traducibles ANTES de que el traductor
     automático vea el contenido recién insertado. Ver js/idioma.js. */
  if (typeof protegerCodigo === 'function') protegerCodigo(contenedor);
  document.getElementById('seccion-leccion').hidden = false;
}

/* ============================================================
   «📋 Cómo trabajar esta sesión» en pasos con dibujo (03/10/2026)
   ============================================================
   El recuadro eran 5-7 párrafos y los alumnos no lo leían. Ahora se
   ve como una tira de pasos: número, dibujo y la PRIMERA frase de
   cada punto. El texto entero sigue ahí, en un desplegable debajo.
   No hay que tocar el HTML de ninguna sesión: se monta solo a partir
   del <ol> que ya tiene el recuadro. El dibujo se elige por palabras
   del texto; si ninguna casa, sale un punto. */
const _PASO_SVG = (d) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
const _ICONOS_PASO = [
  [/sube nota/i, _PASO_SVG('<path d="M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1-4.4-4.3 6.1-.9z"/>')],
  [/levanta la mano|pregúnta|atascas|no sabes por dónde/i, _PASO_SVG('<path d="M8 13V5.5a1.5 1.5 0 0 1 3 0V11M11 10V4a1.5 1.5 0 0 1 3 0v6M14 10V5a1.5 1.5 0 0 1 3 0v7M8 12a1.5 1.5 0 0 0-3 0v2a8 8 0 0 0 8 8h1a6 6 0 0 0 6-6v-6a1.5 1.5 0 0 0-3 0"/>')],
  [/corrij|arregla/i, _PASO_SVG('<path d="M4 12l5 5L20 6"/>')],
  [/antes de seguir/i, _PASO_SVG('<path d="M9 18h6M10 21h4M12 3a6 6 0 0 0-4 10.5c.8.8 1 1.5 1 2.5h6c0-1 .2-1.7 1-2.5A6 6 0 0 0 12 3z"/>')],
  [/pantalla|ordenador|actividades se hacen|entrena/i, _PASO_SVG('<rect x="3" y="4" width="18" height="12" rx="1.5"/><path d="M8 20h8M12 16v4"/>')],
  [/pregunta|cuaderno|papel|a mano/i, _PASO_SVG('<path d="M4 20l1-4L16 5l3 3L8 19z"/><path d="M14 7l3 3"/>')],
  [/lee|resumen|dibujo/i, _PASO_SVG('<path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>')],
];
const _ICONO_PASO_DEFECTO = _PASO_SVG('<circle cx="12" cy="12" r="3"/>');

function pintarComoTrabajar(raiz) {
  const caja = raiz.querySelector('#como-trabajar');
  const lista = caja && caja.querySelector(':scope > ol');
  if (!lista || caja.dataset.pasos) return;
  const items = Array.from(lista.children).filter(li => li.tagName === 'LI');
  if (items.length < 2) return;
  caja.dataset.pasos = 'si';

  const tira = document.createElement('ol');
  tira.className = 'pasos';
  items.forEach(li => {
    const texto = li.textContent.replace(/\s+/g, ' ').trim();
    /* Primera frase: hasta el primer punto o dos puntos seguido de
       espacio. Si acaba en dos puntos, se cierra con punto. */
    let corto = (texto.match(/^.*?[.:](?=\s|$)/) || [texto])[0].replace(/:$/, '.');
    const icono = (_ICONOS_PASO.find(([re]) => re.test(texto)) || [null, _ICONO_PASO_DEFECTO])[1];
    const paso = document.createElement('li');
    paso.className = 'paso';
    paso.innerHTML = `<span class="paso__icono">${icono}</span>`;
    const p = document.createElement('span');
    p.className = 'paso__texto';
    p.textContent = corto;
    paso.appendChild(p);
    tira.appendChild(paso);
  });

  const mas = document.createElement('details');
  mas.className = 'pasos__mas';
  const resumen = document.createElement('summary');
  resumen.textContent = 'Leer las instrucciones completas';
  mas.appendChild(resumen);
  lista.replaceWith(tira);
  mas.appendChild(lista);
  tira.after(mas);
}

/* ============================================================
   Actividades que se encuentran (06/10/2026)
   ============================================================
   Los alumnos no encontraban la «Actividad 2» de la explicación: era
   un h3 gris como cualquier otro, y muchos esconden el índice de la
   derecha. Ahora todo h3 que empieza por Actividad, Reto o Ejercicio
   (con número) se pinta como bloque de actividad (cian), y en las
   preguntas a mano «(Actividad 2)» lleva a él. Sin tocar el HTML de
   ninguna sesión. */
const _TAREA = /^(Actividad|Reto|Ejercicio)\s+(\d+)\b/i;
/* 03/12/2026 (Carles): los juegos («Juego: Flexbox Froggy») y los
   «Arregla» de Proyecto no llevan número, pero también son actividad:
   sin el bloque cian, los alumnos no los hacían. */
const _TAREA_SIN_NUM = /^(Juego|Arregla)\b/i;

/* ============================================================
   Preguntas por el camino (02/11/2026)
   ============================================================
   Los alumnos iban directos a las preguntas del final, no leían la
   sesión y las contestaban con ChatGPT. Ahora cada pregunta obligatoria
   va justo debajo de lo que la responde, en una tira de hoja de rayas:
     <div class="papel pregunta" data-n="4"><p>Texto…</p></div>
   (y, si es ABC, su <ul> dentro). Aquí se le pone la cabecera
   «✏️ Pregunta 4 · a mano, en tu cuaderno» y el id pregunta-4, y se
   rellena la lista del final (<ol data-lista-preguntas></ol>) con un
   enlace a cada una. El texto de la lista sale de data-titulo o, si no
   lo lleva, del principio de la pregunta. */
function pintarPreguntas(raiz) {
  const preguntas = Array.from(raiz.querySelectorAll('.pregunta[data-n]'));
  if (!preguntas.length) return;
  preguntas.forEach(p => {
    const n = p.dataset.n;
    if (!p.id) p.id = `pregunta-${n}`;
    if (p.querySelector(':scope > .pregunta__cab')) return;
    const cab = document.createElement('p');
    cab.className = 'papel__titulo pregunta__cab';
    cab.innerHTML = `<span aria-hidden="true">✏️</span> Pregunta ${n} <small>a mano, en tu cuaderno</small>`;
    p.prepend(cab);
    p.setAttribute('aria-label', `Pregunta ${n}`);
  });
  raiz.querySelectorAll('ol[data-lista-preguntas]').forEach(ol => {
    ol.innerHTML = '';
    preguntas.forEach(p => {
      const li = document.createElement('li');
      li.value = Number(p.dataset.n);
      const a = document.createElement('a');
      a.href = `#${p.id}`;
      let texto = p.dataset.titulo;
      if (!texto) {
        const primero = p.querySelector(':scope > p:not(.pregunta__cab)');
        texto = (primero ? primero.textContent : '').trim().replace(/\s+/g, ' ');
        if (texto.length > 80) texto = texto.slice(0, texto.lastIndexOf(' ', 78)) + '…';
      }
      a.textContent = texto;
      li.appendChild(a);
      ol.appendChild(li);
    });
  });
}

/* ¿Este h3 va detrás de un h2 «Sube nota»? Se mira el último h2 anterior. */
function _enSubeNota(h) {
  let n = h.parentElement.classList.contains('subseccion') ? h.parentElement : h;
  while ((n = n.previousElementSibling)) {
    if (n.tagName === 'H2') return /sube nota/i.test(n.textContent);
  }
  return false;
}

function marcarTareas(raiz) {
  const destinos = {};
  /* Sesión voluntaria entera (21/12/2026): sus actividades no llevan
     «Obligatorio». Se marca con data-voluntaria en el primer aviso. */
  const voluntaria = !!raiz.querySelector('[data-voluntaria]');
  raiz.querySelectorAll('h3').forEach(h => {
    const texto = h.textContent.trim();
    const m = texto.match(_TAREA);
    if (!m && !_TAREA_SIN_NUM.test(texto)) return;
    h.classList.add('h3--tarea');
    if (h.parentElement.classList.contains('subseccion')) h.parentElement.classList.add('subseccion--tarea');
    /* «Obligatorio» (03/12/2026, Carles): etiqueta encima del título de
       todo lo que el alumno tiene que hacer, salvo lo que va detrás de
       un «⭐ Sube nota» (voluntario). Va fuera del h3 para no entrar en
       el índice «En esta página». */
    if (!voluntaria && !_enSubeNota(h) && !(h.previousElementSibling && h.previousElementSibling.classList.contains('etq-obligatorio'))) {
      const etq = document.createElement('p');
      etq.className = 'etq-obligatorio';
      etq.textContent = 'Obligatorio';
      h.insertAdjacentElement('beforebegin', etq);
    }
    if (m) {
      const clave = `${m[1].toLowerCase()}-${m[2]}`;
      if (!h.id) h.id = clave;
      if (!destinos[clave]) destinos[clave] = h.id;
    }
    /* Si la actividad se hace en una simulación (o en un laboratorio) de
       la propia página, se dice debajo del título: los pasos son para
       la pantalla de mentira, no para su ordenador (16/11/2026). */
    const grupo = h.parentElement.classList.contains('subseccion') ? h.parentElement : null;
    const lab = grupo && grupo.querySelector('.lab[data-lab]');
    if (lab && !grupo.querySelector('.tarea-donde')) {
      const sim = /^(simulacion|instalador|averias-instalacion)$/.test(lab.dataset.lab);
      const p = document.createElement('p');
      p.className = 'tarea-donde';
      p.textContent = sim ? '🎮 Hazlo en la simulación de abajo ↓' : '🧪 Hazlo en el «Toca y mira» de abajo ↓';
      h.insertAdjacentElement('afterend', p);
    }
  });
  raiz.querySelectorAll('.papel strong').forEach(s => {
    const m = s.textContent.trim().match(/^\((Actividad|Reto|Ejercicio)\s+(\d+)\)$/i);
    const id = m && destinos[`${m[1].toLowerCase()}-${m[2]}`];
    if (!id || s.closest('a')) return;
    const a = document.createElement('a');
    a.href = `#${id}`;
    a.className = 'papel__tarea';
    a.title = 'Ir a la actividad en la explicación';
    s.replaceWith(a);
    a.appendChild(s);
  });
}

function agruparSubsecciones(raiz) {
  let grupoActual = null;
  Array.from(raiz.children).forEach(nodo => {
    if (nodo.tagName === 'H3') {
      grupoActual = document.createElement('div');
      grupoActual.className = 'subseccion';
      nodo.parentNode.insertBefore(grupoActual, nodo);
      grupoActual.appendChild(nodo);
    } else if (nodo.tagName === 'H2') {
      grupoActual = null;
    } else if (grupoActual) {
      grupoActual.appendChild(nodo);
    }
  });
}

function pintarMateriales(materiales) {
  const seccion = document.getElementById('seccion-materiales');
  const lista = document.getElementById('lista-materiales');

  if (materiales.length === 0) {
    seccion.hidden = true;
    return;
  }

  materiales.forEach(m => {
    const item = document.createElement('li');
    const enlace = document.createElement('a');
    enlace.className = 'material';
    enlace.href = m.url;
    enlace.target = '_blank';
    enlace.rel = 'noopener';

    const icono = document.createElement('span');
    icono.className = 'material__icono';
    icono.textContent = ICONOS[m.tipo] || 'DOC';

    const titulo = document.createElement('span');
    titulo.className = 'material__titulo';
    titulo.textContent = m.titulo;

    enlace.appendChild(icono);
    enlace.appendChild(titulo);
    item.appendChild(enlace);
    lista.appendChild(item);
  });
}

/* Coloca cada actividad en su sitio.

   Una actividad puede ir PEGADA al punto de la lección al que
   pertenece, en vez de amontonada al final. Para eso el .html de la
   sesión deja un hueco donde la quiere:

     <div data-actividad="practica-cidr"></div>

   y el .json le pone ese mismo id a la actividad:

     { "id": "practica-cidr", "tipo": "generador", ... }

   Si el id casa, la actividad se pinta ahí dentro. Si la actividad no
   lleva id, o su hueco no existe (por ejemplo porque se editó el json
   y no el html), cae al bloque "Actividades" del final: nunca se pierde
   una actividad por un id mal escrito.

   Los huecos que se queden sin actividad se borran, para no dejar un
   agujero en medio del texto. */
function pintarActividades(actividades) {
  const seccion = document.getElementById('seccion-actividades');
  const contenedor = document.getElementById('lista-actividades');
  const leccion = document.getElementById('leccion-contenido');

  let alFinal = 0;

  actividades.forEach((actividad, indice) => {
    /* Con qué nombre se recuerda lo contestado en esta actividad.
       No vale usar "id" a secas: muchas actividades no lo llevan (solo
       lo necesitan las que van incrustadas en la lección), y entonces
       dos tests de la misma sesión compartirían sitio y se pisarían
       las respuestas. La posición dentro del json sirve de apaño y es
       estable mientras no se reordene la sesión. */
    actividad._clave = actividad.id || `act-${indice}`;

    const hueco = actividad.id && leccion
      ? leccion.querySelector(`[data-actividad="${CSS.escape(actividad.id)}"]`)
      : null;

    if (hueco) {
      hueco.classList.add('actividad-incrustada');
      renderActividad(hueco, actividad);
    } else {
      renderActividad(contenedor, actividad);
      alFinal++;
    }
  });

  /* Huecos que han quedado vacíos: sobran. */
  if (leccion) {
    leccion.querySelectorAll('[data-actividad]').forEach(hueco => {
      if (hueco.children.length === 0) hueco.remove();
    });
  }

  /* La sección del final solo se enseña si algo ha caído en ella. */
  seccion.hidden = alFinal === 0;
}

/* ============================================================
   Anterior y siguiente
   ============================================================
   Al acabar una sesión el alumno se quedaba sin salida: volver al
   menú y acordarse de cuál tocaba. Ahora el pie lleva las dos, con
   su título de verdad ("Siguiente: Modelo de caja"), porque "→
   Siguiente" a secas no dice a dónde se va.

   La lista va de corrido por TODO el temario, no por unidad: la
   siguiente sesión de la última de una unidad es la primera de la
   siguiente, que es como se dan las clases.
   ============================================================ */

async function pintarPasos(asignatura, idActual) {
  const raiz = document.getElementById('tema-raiz');
  const pie = raiz ? raiz.querySelector('.pie') : null;
  if (!raiz) return;

  let todas;
  try {
    todas = await cargarSesionesDeAsignatura(asignatura);
  } catch (e) {
    return; // sin lista no hay pie; no es motivo para romper la sesión
  }

  const donde = todas.findIndex(e => e.sesion.id === idActual);
  if (donde === -1) return;

  const anterior = todas[donde - 1];
  const siguiente = todas[donde + 1];

  const caja = document.createElement('nav');
  caja.className = 'pasos';
  caja.setAttribute('aria-label', 'Sesión anterior y siguiente');

  if (anterior) caja.appendChild(crearPaso('Anterior', anterior, 'anterior'));
  if (siguiente) caja.appendChild(crearPaso('Siguiente', siguiente, 'siguiente'));

  if (!anterior && !siguiente) return;

  /* Última del temario: decirlo, en vez de dejar media fila vacía que
     parece que falta algo. */
  if (!siguiente) {
    const fin = document.createElement('p');
    fin.className = 'pasos__fin';
    fin.textContent = 'Es la última sesión publicada de esta asignatura.';
    caja.appendChild(fin);
  }

  if (pie) raiz.insertBefore(caja, pie);
  else raiz.appendChild(caja);

  if (typeof retraducir === 'function') retraducir();
}

function crearPaso(etiqueta, entrada, clase) {
  const enlace = document.createElement('a');
  enlace.className = `paso paso--${clase}`;
  enlace.href = `${urlSesion(entrada.sesion.id)}&a=${encodeURIComponent(entrada.asignatura.id)}`;

  const cual = document.createElement('span');
  cual.className = 'paso__cual';
  cual.textContent = etiqueta;

  const titulo = document.createElement('span');
  titulo.className = 'paso__titulo';
  titulo.textContent = entrada.sesion.titulo || entrada.sesion.id;

  const unidad = document.createElement('span');
  unidad.className = 'paso__unidad';
  unidad.textContent = entrada.unidad.titulo || '';

  enlace.appendChild(cual);
  enlace.appendChild(titulo);
  enlace.appendChild(unidad);
  return enlace;
}

/* ============================================================
   Por dónde iba
   ============================================================
   Se guarda cuánto ha bajado y, al volver, se OFRECE seguir por ahí.
   No se salta solo: una página que se mueve sola nada más cargar
   parece rota, y además pelearía con los enlaces del índice "En esta
   página" cuando se llega con un #ancla.
   ============================================================ */

function vigilarLectura(id) {
  if (!window.progreso) return;

  const guardado = window.progreso.leerLectura(id);
  /* Con un #ancla en la URL el alumno ya ha dicho a dónde quiere ir. */
  if (guardado && !window.location.hash) ofrecerRetomar(id, guardado);

  /* El scroll dispara muchísimo; se apunta la posición y se guarda una
     vez cada segundo y medio, no en cada píxel. */
  let pendiente = null;
  window.addEventListener('scroll', () => {
    if (pendiente) return;
    pendiente = setTimeout(() => {
      pendiente = null;
      window.progreso.guardarLectura(id, window.scrollY);
    }, 1500);
  }, { passive: true });

  /* Al salir, la última posición buena. */
  window.addEventListener('pagehide', () => {
    window.progreso.guardarLectura(id, window.scrollY);
  });
}

function ofrecerRetomar(id, y) {
  const boton = document.createElement('button');
  boton.type = 'button';
  boton.className = 'retomar';
  boton.textContent = '↓ Seguías por aquí';

  let fuera = null;
  function quitar() {
    clearTimeout(fuera);
    boton.remove();
  }

  boton.addEventListener('click', () => {
    /* 'instant' y no 'smooth': con el scroll suave del sitio, bajar
       3000 px tarda segundos y parece que se ha colgado. */
    window.scrollTo({ top: y, behavior: 'instant' });
    quitar();
  });

  /* Si el alumno ya se ha puesto a bajar por su cuenta, la oferta
     sobra: sabe dónde está. */
  window.addEventListener('scroll', () => {
    if (Math.abs(window.scrollY - y) < 300 || window.scrollY > y) quitar();
  }, { passive: true, once: false });

  fuera = setTimeout(quitar, 12000);
  document.body.appendChild(boton);
}

function pintarIndicePagina() {
  const aside = document.getElementById('indice-pagina');
  if (!aside) return;

  /* Se excluye el h3 que renderActividad pone como título de cada
     actividad incrustada: el índice es el mapa de la lección, y si
     entraran las actividades una sesión como inst-u1-ip sumaría cinco
     entradas que no son secciones. */
  const encabezados = document.querySelectorAll(
    '#leccion-contenido h2:not(.actividad__titulo), #leccion-contenido h3:not(.actividad__titulo)'
  );
  if (encabezados.length === 0) {
    aside.hidden = true;
    return;
  }

  const titulo = document.createElement('p');
  titulo.className = 'indice__titulo';
  titulo.textContent = 'En esta página';
  aside.appendChild(titulo);

  encabezados.forEach((h, i) => {
    if (!h.id) h.id = `seccion-${i}`;
    const enlace = document.createElement('a');
    enlace.href = `#${h.id}`;
    enlace.textContent = h.textContent;
    if (h.tagName === 'H3') enlace.classList.add('indice__sub');
    aside.appendChild(enlace);
  });
}

cargarTema();

/* Encima del título de la sesión, de qué asignatura es: icono y
   nombre en su color. La esquina de la barra ya lo dice, pero el
   alumno está mirando aquí cuando llega a la página, no a la esquina. */
function pintarAsignaturaCabecera(asignatura) {
  const caja = document.getElementById('tema-asignatura');
  if (!caja) return;
  caja.textContent = '';
  if (typeof iconoDeAsignatura === 'function') {
    const icono = document.createElement('span');
    icono.className = 'tema-asignatura__icono';
    icono.innerHTML = iconoDeAsignatura(asignatura.id);
    caja.appendChild(icono);
  }
  const nombre = document.createElement('span');
  nombre.textContent = asignatura.nombre;
  caja.appendChild(nombre);
  caja.hidden = false;
  if (typeof retraducir === 'function') retraducir();
}
