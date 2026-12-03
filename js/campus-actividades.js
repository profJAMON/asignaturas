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
    return lista;
  }

  /* Alto del cuadro en rayas enteras de la hoja (--paso-linea), para
     que el texto que va detrás siga cayendo encima de las rayas. */
  function ajustarAltura(area) {
    const raya = parseFloat(getComputedStyle(area).lineHeight) || 28;
    area.style.height = 'auto';
    const rayas = Math.max(3, Math.ceil((area.scrollHeight - 1) / raya));
    area.style.height = (rayas * raya) + 'px';
  }

  /* ---------- Un cuadro de respuesta ---------- */

  function crearCuadro(p, guardado, alGuardar) {
    const caja = document.createElement('div');
    caja.className = 'campus-resp';

    const id = `campus-resp-${p.clave.replace(/\W/g, '-')}`;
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

  /* ---------- Rótulos que mandan al cuaderno ----------
     Las sesiones dicen «a mano, en el cuaderno» y «Apunta en tu cuaderno
     (pregunta N)». Con el alumno dentro, se cambian al vuelo, sin tocar
     el HTML. Las preguntas de cuaderno conservan su texto. */
  function cambiarRotulos(raiz, preguntas) {
    raiz.querySelectorAll('.papel__titulo').forEach(t => {
      t.textContent = t.textContent.replace('a mano, en el cuaderno', 'respóndelas aquí; dibujos y tablas, en el cuaderno');
    });
    const deCuaderno = new Set(preguntas.filter(p => p.cuaderno).map(p => p.n));
    raiz.querySelectorAll('ol.instr li[data-tipo="apunta"] .instr__que').forEach(q => {
      const m = q.textContent.match(/^Apunta en tu cuaderno \(pregunta (\d+)\)$/);
      if (m && !deCuaderno.has(m[1])) q.textContent = `Responde la pregunta ${m[1]}, en su cuadro`;
    });
  }

  /* ---------- Para el profesor ---------- */

  function avisoProfesor(raiz, sesionId) {
    const primero = raiz.querySelector('.papel, .pregunta[data-n]');
    if (!primero) return;
    const aviso = document.createElement('p');
    aviso.className = 'campus-aviso';
    const a = document.createElement('a');
    a.href = `revisar.html?s=${encodeURIComponent(sesionId)}`;
    a.textContent = 'Ver las respuestas de esta sesión';
    aviso.append('Campus: ', a);
    primero.before(aviso);
  }

  /* ---------- Todo junto ---------- */

  async function iniciar(raiz, asignatura, sesionId) {
    const campus = window.campus;
    if (!campus || !campus.activo || !raiz || !asignatura || !sesionId) return;
    const yo = campus.sesion();
    if (!yo) return;

    if (yo.rol === 'profesor') { avisoProfesor(raiz, sesionId); return; }
    if (!(yo.asignaturas || []).includes(asignatura.id)) return;

    const preguntas = buscarPreguntas(raiz);
    if (!preguntas.length) return;

    let sb;
    let guardadas = [];
    let entregada = null;
    try {
      sb = await campus.cliente();
      const [r, e] = await Promise.all([
        sb.from('respuestas').select('pregunta, texto, intentos_pegar, cambios_pestana, segundos').eq('correo', yo.correo).eq('sesion_id', sesionId),
        sb.from('entregas').select('entregada').eq('correo', yo.correo).eq('sesion_id', sesionId).maybeSingle()
      ]);
      if (r.error) throw r.error;
      if (e.error) throw e.error;
      guardadas = r.data;
      entregada = e.data ? e.data.entregada : null;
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

    async function guardar(d) {
      d.pendiente = false;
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
        d.estado.textContent = 'No se ha podido guardar. Revisa la conexión; se volverá a intentar.';
        d.estado.dataset.tipo = 'error';
        d.pendiente = true;
        clearTimeout(d.temporizador);
        d.temporizador = setTimeout(() => guardar(d), 8000);
        return;
      }
      if (!d.pendiente) {
        d.estado.textContent = 'Guardada';
        d.estado.dataset.tipo = 'ok';
      }
    }

    preguntas.filter(p => p.cuaderno).forEach(p => p.ancla.appendChild(crearCuadroCuaderno(p)));
    const cuadros = preguntas.filter(p => !p.cuaderno).map(p => {
      const { caja, datos } = crearCuadro(p, porClave[p.clave], guardar);
      p.ancla.appendChild(caja);
      return datos;
    });
    cambiarRotulos(raiz, preguntas);

    /* Ajustar la altura de los que ya traen texto. */
    cuadros.forEach(d => { if (d.area.value) ajustarAltura(d.area); });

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
    aviso.textContent = 'Campus: responde en los cuadros de cada pregunta. Se guarda solo. Pegar está desactivado. Las de dibujar o hacer tablas, a mano en el cuaderno.';
    primero.before(aviso);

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
      cuadros.forEach(d => { d.area.readOnly = true; });
      boton.hidden = true;
      const fecha = new Date(cuando);
      nota.textContent = `Entregada el ${fecha.toLocaleDateString('es-ES')} a las ${fecha.toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit' })}. Ya no se puede cambiar; si tienes que corregir algo, pídeselo a tu profesor.`;
      nota.dataset.tipo = 'ok';
    }
    if (typeof retraducir === 'function') retraducir();
    if (entregada) { cerrar(entregada); return; }

    let confirmando = false;
    boton.addEventListener('click', async () => {
      const vacias = cuadros.filter(d => !d.area.value.trim()).length;
      if (!confirmando) {
        confirmando = true;
        boton.textContent = 'Sí, entregar';
        nota.textContent = (vacias ? `Te faltan ${vacias} por responder. ` : '') + 'Después de entregar no se puede cambiar. Pulsa otra vez para confirmar.';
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
      const { error } = await sb.from('entregas').insert({ correo: yo.correo, asignatura_id: asignatura.id, sesion_id: sesionId });
      boton.disabled = false;
      if (error && error.code !== '23505') {
        console.warn('[campus]', error);
        nota.textContent = 'No se ha podido entregar. Inténtalo otra vez.';
        nota.dataset.tipo = 'error';
        boton.textContent = 'Entregar respuestas';
        return;
      }
      cerrar(new Date().toISOString());
    });

    /* Al salir de la página con algo sin guardar, se intenta guardar. */
    window.addEventListener('pagehide', () => { cuadros.forEach(d => { if (d.pendiente) guardar(d); }); });
  }

  window.campusActividades = iniciar;
})();
