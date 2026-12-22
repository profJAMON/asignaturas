/* ============================================================
   Campus — responder las preguntas en la web
   ============================================================

   Para qué
   --------
   Las sesiones acaban con sus preguntas obligatorias y las de «Sube
   nota», pensadas para el cuaderno (bloques .papel con un <ol>, o las
   preguntas por el camino .pregunta[data-n]). Si el alumno ha entrado
   en el campus y cursa la asignatura, debajo de cada pregunta aparece
   un cuadro para responder AQUÍ, tecleando:

     · Pegar está desactivado (y arrastrar texto también). Si lo copia
       de una IA, lo tiene que teclear: es como hacerlo a mano.
     · Se guarda solo, poco después de dejar de escribir.
     · Al final, «Entregar» cierra la sesión: desde ese momento la base
       de datos ya no le deja cambiar nada (supabase/02-respuestas.sql).

   Indicadores que ve el profesor (pistas, no pruebas):
     intentos_pegar   veces que intentó pegar en esa pregunta
     cambios_pestana  veces que se fue a otra pestaña o ventana con esa
                      pregunta abierta
     segundos         tiempo escribiendo (las pausas de más de 30 s no
                      cuentan)

   Sin sesión de campus, o sin matrícula en la asignatura, no se toca
   nada: la sesión se ve como siempre, con sus preguntas para el
   cuaderno. El profesor ve un enlace a las respuestas de la sesión.

   Simulaciones (06/12/2026): la pregunta enlazada a una simulación
   (su caja lleva data-pregunta="N") no lleva cuadro: se puntúa sola
   con los pasos de la misión hechos (supabase/12-simulaciones.sql).
   Cada paso se guarda al momento con la hora; Gemini no la corrige.

   No cambia el HTML de ninguna sesión: lo lee tal cual. Lo llama
   cargarTema (js/tema.js) después de pintar la lección.
   ============================================================ */

(function () {
  'use strict';

  const ESPERA_GUARDAR = 1500;   // ms sin teclear antes de guardar
  const PAUSA_MAXIMA = 30;       // s: una pausa más larga no cuenta como "escribiendo"

  /* ---------- Encontrar las preguntas ---------- */

  function textoLimpio(el) {
    const copia = el.cloneNode(true);
    copia.querySelectorAll('.campus-resp, .pregunta__cab, .tarea-enlace').forEach(n => n.remove());
    return copia.textContent.replace(/\s+/g, ' ').trim().slice(0, 2000);
  }

  /* Dibujos, esquemas y tablas se hacen a mano en el cuaderno (decisión
     del 03/12/2026): la pregunta, o su bloque, lleva data-campus="cuaderno". */
  function esDeCuaderno(el) {
    return !!el.closest('[data-campus="cuaderno"]');
  }

  /* Cuadro que se ve pero no se puede usar, con el aviso encima. */
  function crearCuadroCuaderno(p) {
    const caja = document.createElement('div');
    caja.className = 'campus-resp campus-resp--cuaderno';
    const aviso = document.createElement('p');
    aviso.className = 'campus-resp__cuaderno';
    aviso.textContent = '✍️ Esta se hace a mano, en tu cuaderno.';
    const area = document.createElement('textarea');
    area.className = 'campus-resp__texto';
    area.rows = 2;
    area.disabled = true;
    area.setAttribute('aria-label', `Pregunta ${p.n}: se responde en el cuaderno`);
    caja.append(aviso, area);
    return caja;
  }

  /* Devuelve [{ clave, enunciado, ancla }]: ancla es el elemento
     debajo del cual va el cuadro. */
  function buscarPreguntas(raiz) {
    const lista = [];

    /* Formato 1: bloques .papel con una lista numerada de preguntas. */
    raiz.querySelectorAll('.papel').forEach((papel, iBloque) => {
      if (papel.classList.contains('pregunta') || papel.classList.contains('papel--lista')) return;
      papel.querySelectorAll(':scope > ol').forEach(ol => {
        const inicio = ol.start || 1;
        Array.from(ol.children).filter(li => li.tagName === 'LI').forEach((li, i) => {
          const n = li.value || (inicio + i);
          /* Las de repaso con «Ver respuesta» son para repasar en casa:
             sin cuadro (no cuentan para la numeración de claves). */
          if (li.querySelector(':scope > details.respuesta')) return;
          lista.push({ n: String(n), bloque: iBloque + 1, enunciado: textoLimpio(li), ancla: li, extra: papel.classList.contains('papel--extra'), cuaderno: esDeCuaderno(li) });
        });
      });
    });

    /* Formato 2: preguntas por el camino. */
    raiz.querySelectorAll('.pregunta[data-n]').forEach(p => {
      lista.push({ n: String(p.dataset.n), bloque: 0, enunciado: textoLimpio(p), ancla: p, extra: false, cuaderno: esDeCuaderno(p) });
    });

    /* La clave es el número de la pregunta. Solo si una sesión repite
       números (pasa en una), se le antepone el bloque: "2.4". */
    const vistos = {};
    lista.forEach(p => { vistos[p.n] = (vistos[p.n] || 0) + 1; });
    lista.forEach(p => { p.clave = vistos[p.n] > 1 ? `${p.bloque}.${p.n}` : p.n; });

    /* Las enlazadas a una simulación: <div data-sim="…" data-pregunta="N">.
       Va a la obligatoria con ese número (no a «Sube nota» ni a cuaderno). */
    raiz.querySelectorAll('[data-sim][data-pregunta]').forEach(caja => {
      const p = lista.find(x => x.n === caja.dataset.pregunta && !x.extra && !x.cuaderno && !x.sim);
      if (p) p.sim = { nombre: caja.dataset.sim, titulo: caja.getAttribute('aria-label') || '', caja };
    });
    return lista;
  }

  /* El cuadro crece solo mientras escribe, sin scroll (07/12/2026).
     Donde el navegador sabe hacerlo (field-sizing: content, en el CSS)
     no hace falta nada. Donde no, se ajusta aquí: alto en rayas enteras
     de la hoja (--paso-linea), para que el texto que va detrás siga
     cayendo encima de las rayas. Se repite si cambia el ancho (girar el
     móvil, abrir el menú) o al acabar de cargar las fuentes. */
  const CRECE_SOLO = !!(window.CSS && CSS.supports && CSS.supports('field-sizing', 'content'));
  const vigilarAncho = (!CRECE_SOLO && 'ResizeObserver' in window)
    ? new ResizeObserver(entradas => entradas.forEach(e => {
        const ancho = Math.round(e.contentRect.width);
        if (e.target._ancho === ancho) return;   /* solo si cambia el ancho */
        e.target._ancho = ancho;
        ajustarAltura(e.target);
      }))
    : null;

  function ajustarAltura(area) {
    if (CRECE_SOLO || !area.offsetParent) return;
    const raya = parseFloat(getComputedStyle(area).lineHeight) || 28;
    area.style.height = 'auto';
    const rayas = Math.max(3, Math.ceil((area.scrollHeight - 1) / raya));
    area.style.height = (rayas * raya) + 'px';
  }

  /* ---------- Un cuadro de respuesta ---------- */

  function crearCuadro(p, guardado, alGuardar, sufijo) {
    const caja = document.createElement('div');
    caja.className = 'campus-resp';

    const id = `campus-resp-${p.clave.replace(/\W/g, '-')}${sufijo ? '-' + sufijo : ''}`;
    const label = document.createElement('label');
    label.className = 'campus-resp__label';
    label.htmlFor = id;
    label.textContent = `Tu respuesta a la ${p.n}`;

    const area = document.createElement('textarea');
    area.id = id;
    area.className = 'campus-resp__texto';
    area.rows = 3;
    area.maxLength = 6000;
    area.spellcheck = true;
    area.setAttribute('autocomplete', 'off');
    area.value = guardado ? guardado.texto : '';

    const estado = document.createElement('p');
    estado.className = 'campus-resp__estado';
    estado.setAttribute('aria-live', 'polite');
    estado.textContent = guardado && guardado.texto ? 'Guardada' : '';

    caja.append(label, area, estado);

    const datos = {
      clave: p.clave,
      enunciado: p.enunciado,
      area,
      estado,
      intentos_pegar: guardado ? guardado.intentos_pegar : 0,
      cambios_pestana: guardado ? guardado.cambios_pestana : 0,
      segundos: guardado ? guardado.segundos : 0,
      ultimaTecla: 0,
      temporizador: null,
      pendiente: false
    };

    /* Pegar y arrastrar, fuera. */
    const bloquear = (e) => {
      e.preventDefault();
      datos.intentos_pegar += 1;
      estado.textContent = 'Aquí no se pega: se teclea.';
      estado.dataset.tipo = 'aviso';
      programar();
    };
    area.addEventListener('paste', bloquear);
    area.addEventListener('drop', bloquear);
    area.addEventListener('beforeinput', (e) => {
      if (e.inputType === 'insertFromPaste' || e.inputType === 'insertFromDrop' || e.inputType === 'insertFromPasteAsQuotation') bloquear(e);
    });

    function programar() {
      datos.pendiente = true;
      clearTimeout(datos.temporizador);
      datos.temporizador = setTimeout(() => alGuardar(datos), ESPERA_GUARDAR);
    }

    area.addEventListener('input', () => {
      const ahora = Date.now();
      if (datos.ultimaTecla) {
        const s = (ahora - datos.ultimaTecla) / 1000;
        if (s <= PAUSA_MAXIMA) datos.segundos += s;
      }
      datos.ultimaTecla = ahora;
      estado.textContent = 'Escribiendo…';
      estado.dataset.tipo = '';
      /* Que el cuadro crezca con el texto, de raya en raya. */
      ajustarAltura(area);
      programar();
    });
    area.addEventListener('blur', () => { datos.ultimaTecla = 0; if (datos.pendiente) { clearTimeout(datos.temporizador); alGuardar(datos); } });

    datos.programar = programar;
    return { caja, datos };
  }

  /* ---------- Pregunta de simulación: marcador de pasos ----------
     En vez de cuadro, «🎮 Llevas 2 de 4 pasos». Se pinta con lo que
     hay guardado y se actualiza con cada paso nuevo. */
  function crearMarcador(p, guardado) {
    const caja = document.createElement('div');
    caja.className = 'campus-resp campus-resp--sim';
    const aviso = document.createElement('p');
    aviso.className = 'campus-resp__sim';
    aviso.textContent = `🎮 Esta pregunta se puntúa sola con la simulación «${p.sim.titulo || p.sim.nombre}»: cada paso de la misión que hagas cuenta.` +
      (p.sim.caja._simDato ? ' Debajo, escribe el dato que te sale a ti en la simulación: cada uno tiene el suyo. Si no está bien, la pregunta vale la mitad.' : ' No hay que escribir nada.');
    const estado = document.createElement('p');
    estado.className = 'campus-resp__estado';
    estado.setAttribute('aria-live', 'polite');
    caja.append(aviso, estado);
    /* Dato al azar de la simulación (06/12/2026): un campo corto. */
    const sd = p.sim.caja._simDato;
    let campo = null;
    if (sd) {
      const id = `campus-dato-${p.clave.replace(/\W/g, '-')}`;
      const label = document.createElement('label');
      label.className = 'campus-resp__label';
      label.htmlFor = id;
      label.textContent = `🔑 ${sd.pregunta}`;
      campo = document.createElement('input');
      campo.type = 'text';
      campo.id = id;
      campo.className = 'campus-resp__dato';
      campo.maxLength = 200;
      campo.spellcheck = false;
      campo.setAttribute('autocomplete', 'off');
      campo.setAttribute('translate', 'no');
      campo.placeholder = 'Lo ves en la simulación cuando haces la misión';
      campo.value = (guardado && guardado.dato_alumno) || '';
      caja.insertBefore(label, estado);
      caja.insertBefore(campo, estado);
    }
    const datos = { p, estado, campo, sd, hechos: new Set(Object.keys((guardado && guardado.hechos) || {})), total: (guardado && guardado.total) || p.sim.caja.querySelectorAll('.sim__casilla').length || null };
    datos.pintar = function (tipo, texto) {
      const total = datos.total || '?';
      estado.textContent = texto || (datos.hechos.size
        ? `Llevas ${datos.hechos.size} de ${total} pasos guardados.` + (datos.total && datos.hechos.size >= datos.total ? ' ✓ ¡Completa!' : '')
        : 'Todavía no has hecho ningún paso.');
      estado.dataset.tipo = tipo || (datos.total && datos.hechos.size >= datos.total ? 'ok' : '');
    };
    datos.pintar();
    return { caja, datos };
  }

  /* ---------- Rótulos que mandan al cuaderno ----------
     Las sesiones dicen «a mano, en el cuaderno» y «Apunta en tu cuaderno
     (pregunta N)». Con el alumno dentro, se cambian al vuelo, sin tocar
     el HTML. Las preguntas de cuaderno conservan su texto. */
  function cambiarRotulos(raiz, preguntas) {
    raiz.querySelectorAll('.papel__titulo').forEach(t => {
      t.textContent = t.textContent.replace('a mano, en el cuaderno', 'respóndelas aquí; dibujos y tablas, en el cuaderno');
    });
    const deCuaderno = new Set(preguntas.filter(p => p.cuaderno).map(p => p.n));
    const deSim = new Set(preguntas.filter(p => p.sim).map(p => p.n));
    raiz.querySelectorAll('ol.instr li[data-tipo="apunta"] .instr__que').forEach(q => {
      const m = q.textContent.match(/^Apunta en tu cuaderno \(pregunta (\d+)\)$/);
      if (!m || deCuaderno.has(m[1])) return;
      if (deSim.has(m[1])) {
        q.textContent = `La pregunta ${m[1]} se puntúa sola con esta simulación`;
        const det = q.nextElementSibling;
        if (det && det.tagName === 'P') det.textContent = 'Cada paso de la misión que hagas se guarda al momento y cuenta para la nota. Si quieres, apunta igualmente en tu cuaderno lo que has hecho: te sirve para estudiar.';
        return;
      }
      q.textContent = `Responde la pregunta ${m[1]}, en su cuadro`;
    });
  }

  /* ---------- Segunda oportunidad (22/12/2026, supabase/21-segunda.sql) ----------
     Con la nota enviada, debajo de sus dos peores respuestas sale un
     segundo cuadro. La anterior se queda a la vista, sin tocar. La base
     de datos decide cuáles son, el plazo y que solo haya un intento. */
  const diaCorto = (iso) => new Date(iso).toLocaleDateString('es-ES', { weekday: 'long', day: 'numeric', month: 'long' });

  async function segundaOportunidad(sb, raiz, preguntas, sesionId) {
    const { data, error } = await sb.rpc('segunda_mias', { p_sesion: sesionId });
    /* Sin 21-segunda.sql (o sin nada que rehacer): no se enseña nada. */
    if (error) { console.warn('[campus] segunda', error); return; }
    if (!data || !data.length) return;
    const filas = data.map(f => ({ f, p: preguntas.find(x => x.clave === f.pregunta) })).filter(x => x.p);
    if (!filas.length) return;

    const hecha = filas.some(x => x.f.entregada);
    const vencida = !hecha && new Date(filas[0].f.hasta).getTime() <= Date.now();
    const cerrada = hecha || vencida;

    let fallo = false;
    async function guardar(d) {
      d.pendiente = false;
      d.estado.textContent = 'Guardando…';
      d.estado.dataset.tipo = '';
      const { error } = await sb.rpc('segunda_guardar', {
        p_sesion: sesionId, p_pregunta: d.clave, p_texto: d.area.value,
        p_pegar: d.intentos_pegar, p_pestana: d.cambios_pestana, p_segundos: Math.round(d.segundos)
      });
      if (error) {
        console.warn('[campus]', error);
        fallo = true;
        d.pendiente = true;
        d.estado.textContent = /cerrada/.test(error.message || '') ? 'Ya está cerrada: no se guarda.' : 'No se ha podido guardar. Se volverá a intentar.';
        d.estado.dataset.tipo = 'error';
        if (!/cerrada/.test(error.message || '')) { clearTimeout(d.temporizador); d.temporizador = setTimeout(() => guardar(d), 8000); }
        return;
      }
      fallo = false;
      if (!d.pendiente) { d.estado.textContent = 'Guardada'; d.estado.dataset.tipo = 'ok'; }
    }

    const cuadros = filas.map(({ f, p }) => {
      const { caja, datos } = crearCuadro(p, f, guardar, 'segunda');
      caja.classList.add('campus-resp--segunda');
      caja.querySelector('label').textContent = `🔁 Segunda oportunidad: rehaz la ${p.n}`;
      if (f.comentario_antes) {
        const c = document.createElement('p');
        c.className = 'campus-resp__antes';
        c.textContent = `En la primera: ${f.comentario_antes}`;
        caja.insertBefore(c, datos.area);
      }
      if (cerrada) datos.area.readOnly = true;
      if (f.aplicada) datos.estado.textContent = f.aceptada ? (f.comentario || 'Corregida.') : 'Revisada: tu nota se queda como estaba.';
      else if (hecha) datos.estado.textContent = f.entregada && f.texto ? 'Entregada. Falta corregirla.' : '';
      p.ancla.appendChild(caja);
      return datos;
    });

    const aviso = document.createElement('p');
    aviso.className = 'campus-aviso';
    aviso.textContent = hecha ? '🔁 Segunda oportunidad entregada.'
      : vencida ? '🔁 El plazo de la segunda oportunidad ya ha pasado.'
      : `🔁 Segunda oportunidad: puedes rehacer ${cuadros.length === 1 ? 'una respuesta' : 'dos respuestas'} hasta el ${diaCorto(filas[0].f.hasta)}. En cada una puedes sacar como mucho un 5. Tu nota no baja. Solo se entrega una vez.`;
    (filas[0].p.ancla.closest('.papel, .pregunta') || filas[0].p.ancla).before(aviso);
    if (cerrada) return;

    const ultima = filas[filas.length - 1].p.ancla;
    const pie = document.createElement('div');
    pie.className = 'campus-entrega campus-entrega--segunda';
    const boton = document.createElement('button');
    boton.type = 'button';
    boton.className = 'boton';
    boton.textContent = 'Entregar segunda oportunidad';
    const nota = document.createElement('p');
    nota.className = 'campus-entrega__nota';
    nota.setAttribute('aria-live', 'polite');
    pie.append(boton, nota);
    /* Detrás del mensaje de «Entregada» de la primera vez, si va ahí. */
    let detras = ultima.closest('.papel, .pregunta') || ultima;
    if (detras.nextElementSibling && detras.nextElementSibling.matches('.campus-entrega')) detras = detras.nextElementSibling;
    detras.after(pie);

    let confirmando = false;
    boton.addEventListener('click', async () => {
      const vacias = cuadros.filter(d => !d.area.value.trim()).length;
      if (vacias === cuadros.length) { nota.textContent = 'Escribe algo antes de entregar.'; nota.dataset.tipo = 'aviso'; return; }
      if (!confirmando) {
        confirmando = true;
        boton.textContent = 'Sí, entregar';
        nota.textContent = (vacias ? 'Te falta una. ' : '') + 'Solo se entrega una vez. Pulsa otra vez para confirmar.';
        nota.dataset.tipo = 'aviso';
        setTimeout(() => { if (confirmando) { confirmando = false; boton.textContent = 'Entregar segunda oportunidad'; nota.textContent = ''; } }, 8000);
        return;
      }
      confirmando = false;
      boton.disabled = true;
      nota.textContent = 'Entregando…';
      for (const d of cuadros) { clearTimeout(d.temporizador); if (d.pendiente) await guardar(d); }
      const { error } = fallo ? { error: new Error('sin guardar') } : await sb.rpc('segunda_entregar', { p_sesion: sesionId });
      boton.disabled = false;
      if (error) {
        console.warn('[campus]', error);
        boton.textContent = 'Entregar segunda oportunidad';
        nota.textContent = /cerrada/.test(error.message || '') ? 'El plazo ya ha pasado.' : 'No se ha podido entregar. Inténtalo otra vez.';
        nota.dataset.tipo = 'error';
        return;
      }
      cuadros.forEach(d => { d.area.readOnly = true; });
      boton.hidden = true;
      nota.textContent = 'Entregada. Cuando esté revisada, lo verás en tu nota.';
      nota.dataset.tipo = 'ok';
    });
    window.addEventListener('pagehide', () => { cuadros.forEach(d => { if (d.pendiente) guardar(d); }); });
  }

  /* ---------- Para el profesor ---------- */

  /* «Ver como alumno» (08/12/2026, Carles): el profesor ve la sesión
     con los cuadros, el botón de entregar y los marcadores de las
     simulaciones, para comprobar que todo va bien. Es una PRUEBA: no
     lee ni escribe nada en Supabase (cliente falso, abajo). Se queda
     encendido en esta pestaña (sessionStorage) hasta que lo apaga. */
  const CLAVE_PRUEBA = 'ob-campus-como-alumno';
  function comoAlumno() {
    try { return sessionStorage.getItem(CLAVE_PRUEBA) === '1'; } catch (e) { return false; }
  }
  function cambiarComoAlumno(si) {
    try { if (si) sessionStorage.setItem(CLAVE_PRUEBA, '1'); else sessionStorage.removeItem(CLAVE_PRUEBA); } catch (e) { /* da igual */ }
    location.reload();
  }

  /* Cliente de mentira: las lecturas devuelven vacío y las escrituras
     dicen que sí. Así el resto del código funciona igual que con un
     alumno, sin tocar la base de datos. */
  function clientePrueba() {
    const consulta = (vacio) => {
      const q = {};
      ['select', 'eq', 'order', 'limit', 'in'].forEach(m => { q[m] = () => q; });
      q.maybeSingle = () => Promise.resolve({ data: null, error: null });
      q.then = (ok, mal) => Promise.resolve({ data: vacio, error: null }).then(ok, mal);
      return q;
    };
    return {
      from: () => Object.assign(consulta([]), {
        upsert: () => Promise.resolve({ error: null }),
        insert: () => Promise.resolve({ error: null })
      }),
      rpc: (nombre, args) => Promise.resolve(nombre === 'dato_sim'
        ? { data: args && args.p_propuesta, error: null }
        : { data: null, error: null })
    };
  }

  function botonModo(texto, si) {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'campus-aviso__boton';
    b.textContent = texto;
    b.addEventListener('click', () => cambiarComoAlumno(si));
    return b;
  }

  function enlaceRespuestas(sesionId) {
    const a = document.createElement('a');
    a.href = `revisar.html?s=${encodeURIComponent(sesionId)}`;
    a.textContent = 'Ver las respuestas de esta sesión';
    return a;
  }

  function avisoProfesor(raiz, sesionId) {
    const primero = raiz.querySelector('.papel, .pregunta[data-n]');
    if (!primero) return;
    const aviso = document.createElement('p');
    aviso.className = 'campus-aviso';
    aviso.append('Campus: ', enlaceRespuestas(sesionId), ' · ', botonModo('👁 Ver como alumno', true));
    primero.before(aviso);
  }

  /* ---------- Todo junto ---------- */

  async function iniciar(raiz, asignatura, sesionId) {
    const campus = window.campus;
    if (!campus || !campus.activo || !raiz || !asignatura || !sesionId) return;
    const yo = campus.sesion();
    if (!yo) return;

    const prueba = yo.rol === 'profesor' && comoAlumno();
    if (yo.rol === 'profesor' && !prueba) { avisoProfesor(raiz, sesionId); return; }
    if (!prueba && !(yo.asignaturas || []).includes(asignatura.id)) return;

    const preguntas = buscarPreguntas(raiz);
    if (!preguntas.length) {
      if (prueba) avisoProfesor(raiz, sesionId);
      else if (campus.apuntarSinPreguntas) campus.apuntarSinPreguntas(sesionId);
      return;
    }

    let sb;
    let guardadas = [];
    let entregada = null;
    const simGuardadas = {};
    try {
      sb = prueba ? clientePrueba() : await campus.cliente();
      const haySims = preguntas.some(p => p.sim);
      const [r, e, sc] = await Promise.all([
        sb.from('respuestas').select('pregunta, texto, intentos_pegar, cambios_pestana, segundos').eq('correo', yo.correo).eq('sesion_id', sesionId),
        sb.from('entregas').select('entregada').eq('correo', yo.correo).eq('sesion_id', sesionId).maybeSingle(),
        haySims ? sb.from('sim_checks').select('sim, total, hechos, dato_alumno').eq('correo', yo.correo).eq('sesion_id', sesionId) : Promise.resolve({ data: [] })
      ]);
      if (r.error) throw r.error;
      if (e.error) throw e.error;
      guardadas = r.data;
      entregada = e.data ? e.data.entregada : null;
      /* Sin 12-simulaciones.sql todavía: las de simulación, con cuadro como siempre. */
      if (sc.error) { console.warn('[campus] sim_checks', sc.error); preguntas.forEach(p => { delete p.sim; }); }
      else sc.data.forEach(x => { simGuardadas[x.sim] = x; });
    } catch (err) {
      console.warn('[campus]', err);
      const aviso = document.createElement('p');
      aviso.className = 'campus-aviso campus-aviso--error';
      aviso.textContent = 'Campus: no se han podido cargar tus respuestas. Recarga la página; si sigue igual, responde en el cuaderno.';
      (raiz.querySelector('.papel, .pregunta[data-n]') || raiz).before(aviso);
      return;
    }

    const porClave = {};
    guardadas.forEach(g => { porClave[g.pregunta] = g; });
    if (entregada && campus.apuntarEntregada) campus.apuntarEntregada(sesionId);

    /* ---------- Copia en este ordenador por si se cae internet (07/12/2026) ----------
       Cada tecla se guarda también en localStorage (clave
       «ob-campus-borradores», por correo, sesión y pregunta). Al
       guardarse en el campus, se borra. Si al volver a abrir la sesión
       hay algo que no llegó al campus, se recupera y se envía. */
    const CLAVE_BORR = 'ob-campus-borradores';
    const kBorr = (d) => (prueba ? 'prueba:' : '') + yo.correo + '|' + sesionId + '|' + d.clave;
    const leerBorr = () => { try { return JSON.parse(localStorage.getItem(CLAVE_BORR) || '{}') || {}; } catch (e) { return {}; } };
    const escribirBorr = (b) => { try { localStorage.setItem(CLAVE_BORR, JSON.stringify(b)); } catch (e) { /* lleno o bloqueado */ } };
    function guardarLocal(d) {
      const b = leerBorr();
      b[kBorr(d)] = { texto: d.area.value, intentos_pegar: d.intentos_pegar, cambios_pestana: d.cambios_pestana, segundos: Math.round(d.segundos), t: Date.now() };
      escribirBorr(b);
    }
    function borrarLocal(d, texto) {
      const b = leerBorr(), k = kBorr(d);
      if (b[k] && b[k].texto === texto) { delete b[k]; escribirBorr(b); }
    }
    function borrarLocalSesion() {
      const b = leerBorr(), pre = (prueba ? 'prueba:' : '') + yo.correo + '|' + sesionId + '|';
      let cambia = false;
      Object.keys(b).forEach(k => { if (k.startsWith(pre)) { delete b[k]; cambia = true; } });
      if (cambia) escribirBorr(b);
    }

    async function guardar(d) {
      d.pendiente = false;
      const enviado = d.area.value;
      d.estado.textContent = 'Guardando…';
      d.estado.dataset.tipo = '';
      const fila = {
        correo: yo.correo,
        asignatura_id: asignatura.id,
        sesion_id: sesionId,
        pregunta: d.clave,
        enunciado: d.enunciado,
        texto: d.area.value,
        intentos_pegar: d.intentos_pegar,
        cambios_pestana: d.cambios_pestana,
        segundos: Math.round(d.segundos)
      };
      const { error } = await sb.from('respuestas').upsert(fila, { onConflict: 'correo,sesion_id,pregunta' });
      if (error) {
        console.warn('[campus]', error);
        guardarLocal(d);
        d.estado.textContent = navigator.onLine === false
          ? 'Sin internet: tu respuesta está guardada en este ordenador. Se enviará sola cuando vuelva la conexión.'
          : 'No se ha podido guardar en el campus (está guardada en este ordenador). Se volverá a intentar.';
        d.estado.dataset.tipo = 'error';
        d.pendiente = true;
        clearTimeout(d.temporizador);
        d.temporizador = setTimeout(() => guardar(d), 8000);
        return;
      }
      borrarLocal(d, enviado);
      if (!d.pendiente) {
        d.estado.textContent = prueba ? 'Guardada (prueba: no se envía)' : 'Guardada';
        d.estado.dataset.tipo = 'ok';
      }
    }

    preguntas.filter(p => p.cuaderno).forEach(p => p.ancla.appendChild(crearCuadroCuaderno(p)));
    const marcadores = preguntas.filter(p => p.sim).map(p => {
      const { caja, datos } = crearMarcador(p, simGuardadas[p.sim.nombre]);
      p.ancla.appendChild(caja);
      return datos;
    });
    const cuadros = preguntas.filter(p => !p.cuaderno && !p.sim).map(p => {
      const { caja, datos } = crearCuadro(p, porClave[p.clave], guardar);
      datos.extra = !!p.extra;
      p.ancla.appendChild(caja);
      return datos;
    });
    cambiarRotulos(raiz, preguntas);

    /* Copia local: cada tecla, y recuperar lo que no llegó al campus. */
    if (entregada) borrarLocalSesion();
    else {
      const b = leerBorr();
      cuadros.forEach(d => {
        d.area.addEventListener('input', () => guardarLocal(d));
        const x = b[kBorr(d)];
        if (!x || x.texto === d.area.value) { if (x) borrarLocal(d, x.texto); return; }
        d.area.value = x.texto;
        d.intentos_pegar = Math.max(d.intentos_pegar || 0, x.intentos_pegar || 0);
        d.cambios_pestana = Math.max(d.cambios_pestana || 0, x.cambios_pestana || 0);
        d.segundos = Math.max(d.segundos || 0, x.segundos || 0);
        ajustarAltura(d.area);
        d.estado.textContent = 'Recuperada de este ordenador: enviándola…';
        guardar(d);
      });
    }
    /* Vuelve internet: se envía ya lo pendiente, sin esperar. */
    window.addEventListener('online', () => {
      cuadros.forEach(d => { if (d.pendiente) { clearTimeout(d.temporizador); guardar(d); } });
    });

    /* Cada paso de una simulación, a la base de datos (con su hora). */
    let cerrada = !!entregada;
    raiz.addEventListener('simulacion-paso', async ev => {
      const d = marcadores.find(m => m.p.sim.caja === ev.target || m.p.sim.nombre === ev.detail.sim);
      if (!d || cerrada) return;
      const { paso, total } = ev.detail;
      d.total = total;
      if (d.hechos.has(String(paso))) { d.pintar(); return; }
      for (let intento = 0; intento < 3; intento++) {
        const { error } = await sb.rpc('marcar_check', {
          p_asignatura: asignatura.id, p_sesion: sesionId, p_sim: d.p.sim.nombre, p_pregunta: d.p.clave,
          p_titulo: d.p.sim.titulo, p_total: total, p_paso: paso
        });
        if (!error) { d.hechos.add(String(paso)); d.pintar(); return; }
        console.warn('[campus]', error);
        if (/entregada/.test(error.message || '')) { d.pintar('aviso', 'Ya has entregado: este paso no se guarda.'); return; }
        await new Promise(res => setTimeout(res, 3000));
      }
      d.pintar('error', 'No se ha podido guardar el último paso. Revisa la conexión y vuelve a hacerlo.');
    });

    /* El dato de cada alumno: el que tenga guardado, o se guarda el
       que propone la simulación. Y lo que escribe, al dejar de teclear. */
    marcadores.filter(d => d.sd).forEach(async d => {
      const pedir = () => sb.rpc('dato_sim', {
        p_asignatura: asignatura.id, p_sesion: sesionId, p_sim: d.p.sim.nombre, p_pregunta: d.p.clave,
        p_titulo: d.p.sim.titulo, p_total: d.total || 1, p_propuesta: d.sd.propuesta()
      });
      let r = await pedir();
      if (r.error) { await new Promise(res => setTimeout(res, 2000)); r = await pedir(); }
      if (r.error) { console.warn('[campus]', r.error); d.pintar('error', 'No se ha podido preparar tu simulación. Recarga la página.'); return; }
      d.sd.fijar(r.data);
      d.listo = true;
      let t = null;
      const guardarDato = async () => {
        const { error } = await sb.rpc('responder_dato', { p_asignatura: asignatura.id, p_sesion: sesionId, p_sim: d.p.sim.nombre, p_texto: d.campo.value.trim() });
        if (error) { console.warn('[campus]', error); d.pintar('error', /entregada/.test(error.message || '') ? 'Ya has entregado: no se guarda.' : 'No se ha podido guardar el dato. Revisa la conexión.'); return; }
        d.pintar(null, null);
      };
      d.campo.addEventListener('input', () => { clearTimeout(t); t = setTimeout(guardarDato, ESPERA_GUARDAR); });
      d.campo.addEventListener('blur', () => { if (t) { clearTimeout(t); t = null; guardarDato(); } });
      d.guardarDato = () => { if (t) { clearTimeout(t); t = null; return guardarDato(); } };
    });

    /* Ajustar la altura de los que ya traen texto (sin field-sizing). */
    if (!CRECE_SOLO) {
      cuadros.forEach(d => { ajustarAltura(d.area); if (vigilarAncho) vigilarAncho.observe(d.area); });
      if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => cuadros.forEach(d => ajustarAltura(d.area)));
    }

    /* Cambios de pestaña: cuenta para la pregunta que tenía el foco. */
    let enfocada = null;
    cuadros.forEach(d => d.area.addEventListener('focus', () => { enfocada = d; }));
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState !== 'hidden' || !enfocada || enfocada.area.readOnly) return;
      if (document.activeElement !== enfocada.area) return;
      enfocada.cambios_pestana += 1;
      enfocada.ultimaTecla = 0;
      clearTimeout(enfocada.temporizador);
      guardar(enfocada);
    });

    /* Aviso arriba del primer bloque. */
    const primero = preguntas[0].ancla.closest('.papel, .pregunta') || preguntas[0].ancla;
    const aviso = document.createElement('p');
    aviso.className = 'campus-aviso';
    aviso.textContent = 'Campus: responde en los cuadros de cada pregunta. Se guarda solo. Pegar está desactivado. Las de dibujar o hacer tablas, a mano en el cuaderno. Cuando acabes, pulsa «Entregar respuestas». Cada pregunta obligatoria en blanco te baja 1 punto la nota máxima (como mucho, 6).';
    primero.before(aviso);
    if (prueba) {
      const p = document.createElement('p');
      p.className = 'campus-aviso campus-aviso--prueba';
      p.append('👁 Vista de alumno (prueba): lo que escribas y entregues aquí no se guarda ni se envía. ', botonModo('Volver a la vista de profesor', false), ' · ', enlaceRespuestas(sesionId));
      aviso.before(p);
    }

    /* Botón de entregar, al final del último bloque de preguntas. */
    const ultimo = preguntas[preguntas.length - 1].ancla.closest('.papel, .pregunta') || preguntas[preguntas.length - 1].ancla;
    const pie = document.createElement('div');
    pie.className = 'campus-entrega';
    const boton = document.createElement('button');
    boton.type = 'button';
    boton.className = 'boton';
    boton.textContent = 'Entregar respuestas';
    const nota = document.createElement('p');
    nota.className = 'campus-entrega__nota';
    nota.setAttribute('aria-live', 'polite');
    pie.append(boton, nota);
    ultimo.after(pie);

    function cerrar(cuando) {
      cerrada = true;
      cuadros.forEach(d => { d.area.readOnly = true; });
      marcadores.forEach(d => { if (d.campo) d.campo.readOnly = true; });
      boton.hidden = true;
      const fecha = new Date(cuando);
      nota.textContent = `Entregada el ${fecha.toLocaleDateString('es-ES')} a las ${fecha.toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit' })}. Ya no se puede cambiar; si tienes que corregir algo, pídeselo a tu profesor.`;
      nota.dataset.tipo = 'ok';
    }
    if (typeof retraducir === 'function') retraducir();
    if (entregada) {
      cerrar(entregada);
      if (!prueba) await segundaOportunidad(sb, raiz, preguntas, sesionId);
      if (typeof retraducir === 'function') retraducir();
      return;
    }

    let confirmando = false;
    boton.addEventListener('click', async () => {
      const vacias = cuadros.filter(d => !d.extra && !d.area.value.trim()).length;
      if (!confirmando) {
        confirmando = true;
        boton.textContent = 'Sí, entregar';
        const simsAMedias = marcadores.filter(m => !m.total || m.hechos.size < m.total).length;
        const sinDato = marcadores.filter(m => m.campo && !m.campo.value.trim()).length;
        nota.textContent = (vacias ? (vacias === 1
          ? 'Te falta 1 pregunta obligatoria: tu nota máxima baja a 9. '
          : `Te faltan ${vacias} preguntas obligatorias: tu nota máxima baja a ${Math.max(4, 10 - vacias)}. `) : '') +
          (simsAMedias ? `Tienes ${simsAMedias === 1 ? 'una simulación sin acabar' : simsAMedias + ' simulaciones sin acabar'}. ` : '') +
          (sinDato ? `Falta el dato de ${sinDato === 1 ? 'una simulación' : sinDato + ' simulaciones'}. ` : '') +
          'Después de entregar no se puede cambiar. Pulsa otra vez para confirmar.';
        nota.dataset.tipo = 'aviso';
        setTimeout(() => { if (confirmando) { confirmando = false; boton.textContent = 'Entregar respuestas'; nota.textContent = ''; } }, 8000);
        return;
      }
      confirmando = false;
      boton.disabled = true;
      nota.textContent = 'Entregando…';
      /* Primero, lo que quede sin guardar. */
      for (const d of cuadros) {
        if (d.pendiente) { clearTimeout(d.temporizador); await guardar(d); }
      }
      for (const d of marcadores) { if (d.guardarDato) await d.guardarDato(); }
      const { error } = await sb.from('entregas').insert({ correo: yo.correo, asignatura_id: asignatura.id, sesion_id: sesionId });
      boton.disabled = false;
      if (error && error.code !== '23505') {
        console.warn('[campus]', error);
        nota.textContent = navigator.onLine === false
          ? 'Sin internet: no se ha podido entregar. Tus respuestas están guardadas en este ordenador; cuando vuelva la conexión, pulsa otra vez «Entregar respuestas».'
          : 'No se ha podido entregar. Inténtalo otra vez.';
        nota.dataset.tipo = 'error';
        boton.textContent = 'Entregar respuestas';
        return;
      }
      cerrar(new Date().toISOString());
      borrarLocalSesion();
      if (prueba) { nota.textContent = 'Prueba: así lo vería el alumno al entregar. No se ha enviado nada. Recarga la página para empezar otra vez.'; return; }
      if (campus.apuntarEntregada) campus.apuntarEntregada(sesionId);
    });

    /* Al salir de la página con algo sin guardar, se intenta guardar. */
    window.addEventListener('pagehide', () => { cuadros.forEach(d => { if (d.pendiente) guardar(d); }); });
  }

  window.campusActividades = iniciar;
})();
